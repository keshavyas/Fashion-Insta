const cloudinary = require("../config/cloudinary");
const axios = require("axios");
const sharp = require("sharp");
const cheerio = require("cheerio");
const { logActivity } = require("./activityController");
const { saveSearchHistory } = require("./historyController");
const User = require("../models/User");

// List of reputable e-commerce domains to filter for
const REPUTABLE_DOMAINS = [
  "amazon.in", "amazon.com", "flipkart.com", "myntra.com", "meesho.com",
  "ajio.com", "nykaa.com", "zara.com", "hm.com", "asos.com", "shein.com",
  "nike.com", "adidas.com", "puma.com", "ebay.com", "etsy.com",
  "limeroad.com", "bewakoof.com", "urbanic.com", "tatacliq.com",
  "snapdeal.com", "shopclues.com", "koovs.com", "pantaloons.com",
  "maxfashion.com", "lifestylestores.com", "shoppersstop.com",
];

// Core orchestration method
const visualSearch = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No image provided for search" });
    }

    // Validate file type
    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowedTypes.includes(req.file.mimetype)) {
      return res.status(400).json({ message: "Invalid file type. Only JPEG, PNG, WebP, and GIF are allowed." });
    }

    // 1. Compress image with sharp before uploading to Cloudinary
    let imageBuffer = req.file.buffer;
    try {
      imageBuffer = await sharp(req.file.buffer)
        .resize(1200, 1200, { fit: "inside", withoutEnlargement: true })
        .jpeg({ quality: 85 })
        .toBuffer();
    } catch (compressErr) {
      console.warn("Image compression skipped:", compressErr.message);
    }

    // 2. Upload to Cloudinary
    const b64 = Buffer.from(imageBuffer).toString("base64");
    const dataURI = "data:image/jpeg;base64," + b64;

    const cldRes = await cloudinary.uploader.upload(dataURI, {
      resource_type: "auto",
    });

    const imageUrl = cldRes.secure_url;

    // 3. Query SerpApi Google Lens
    console.log("Analyzing uploaded image via Google Lens:", imageUrl);
    const serpApiKey = process.env.SERPAPI_KEY;

    if (!serpApiKey) {
      return res.status(500).json({ message: "SERPAPI_KEY is missing from environment variables." });
    }

    const response = await axios.get("https://serpapi.com/search.json", {
      params: {
        engine: "google_lens",
        url: imageUrl,
        api_key: serpApiKey,
      },
    });

    const visualMatches = response.data.visual_matches || [];

    // 4. Filter matches to only include reputable e-commerce sites
    const filteredMatches = visualMatches.filter((match) => {
      const link = (match.link || "").toLowerCase();
      const source = (match.source || "").toLowerCase();

      return REPUTABLE_DOMAINS.some(
        (domain) =>
          link.includes(domain) || source.includes(domain.split(".")[0])
      );
    });

    // Fallback: remove social media if no reputable matches found
    const finalMatches =
      filteredMatches.length > 0
        ? filteredMatches
        : visualMatches.filter((match) => {
            const link = (match.link || "").toLowerCase();
            return (
              !link.includes("facebook.com") &&
              !link.includes("instagram.com") &&
              !link.includes("pinterest.com")
            );
          });

    // 5. Format the final matches for the frontend
    const formattedMatches = finalMatches.slice(0, 12).map((match, index) => {
      let priceStr = "";
      if (match.price) {
        if (typeof match.price === "string") {
            priceStr = match.price;
        } else {
            const currency = match.price.currency || '₹';
            const val = match.price.value || match.price.extracted_value || '';
            priceStr = val ? `${currency}${val}` : "";
        }
      }

      return {
        id: match.position || index,
        name: match.title,
        matchScore: 99 - index * 2,
        imageUrl: match.thumbnail,
        description: `${match.source || "Verified Store"} • ${priceStr || "Visit Site"}`,
        tags: [match.source || "Shop", "Premium"],
        shopLink: match.link,
        price: priceStr,
      };
    });

    // 5.1 Scrape real-time prices using ScrapingBee
    const scrapingBeeKey = process.env.SCRAPINGBEE_API_KEY || process.env.SCRAPING_BEE_KEY;
    const scrapePrice = async (url) => {
      try {
         const res = await axios.get("https://app.scrapingbee.com/api/v1", {
            params: {
              api_key: scrapingBeeKey,
              url: url,
              render_js: true,
            },
            timeout: 15000 
         });
         const html = res.data;
         const $ = cheerio.load(html);
         
         let priceText = '';
         let currencySymbol = '';

         // 1. Try JSON-LD structured data (Most reliable)
         $('script[type="application/ld+json"]').each((_, el) => {
             try {
                 const data = JSON.parse($(el).html());
                 const items = Array.isArray(data) ? data : [data];
                 for (const item of items) {
                     if (item['@type'] === 'Product' || item['@type'] === 'ProductGroup') {
                         if (item.offers) {
                             const offer = Array.isArray(item.offers) ? item.offers[0] : item.offers;
                             if (offer.price) {
                                 priceText = offer.price.toString();
                                 const ccy = offer.priceCurrency;
                                 currencySymbol = ccy === 'USD' ? '$' : ccy === 'INR' ? '₹' : ccy === 'GBP' ? '£' : ccy === 'EUR' ? '€' : '';
                                 return false;
                             }
                         }
                     }
                 }
             } catch (e) { }
         });

         // 2. Try Standard Meta Tags
         if (!priceText) {
             priceText = $('meta[property="product:price:amount"]').attr('content') || 
                         $('meta[property="og:price:amount"]').attr('content') ||
                         $('[itemprop="price"]').attr('content');
                         
             if (priceText) {
                 const ccy = $('meta[property="product:price:currency"]').attr('content') || 
                             $('meta[property="og:price:currency"]').attr('content') ||
                             $('[itemprop="priceCurrency"]').attr('content');
                 currencySymbol = ccy === 'USD' ? '$' : ccy === 'INR' ? '₹' : ccy === 'GBP' ? '£' : ccy === 'EUR' ? '€' : '';
             }
         }
         
         // 3. Fallback to specific UI element selectors
         if (!priceText) {
             const selectors = ['.a-price .a-offscreen', '.a-price-whole', '._30jeq3', '.pdp-price', '.prod-sp', '[data-testid="current-price"]', '.price', '.product-price'];
             for (const sel of selectors) {
                 const txt = $(sel).first().text();
                 if (txt && /[\d]/.test(txt)) {
                     priceText = txt;
                     currencySymbol = $('.a-price-symbol').first().text() || '';
                     break;
                 }
             }
         }
         
         // 4. Regex fallback
         if (!priceText) {
             const currencyMatch = $('body').text().match(/([₹$€£])[\s]*([\d,]+(\.\d+)?)/);
             if (currencyMatch) {
                 currencySymbol = currencyMatch[1];
                 priceText = currencyMatch[2];
             }
         }
         
         if (priceText) {
             if (/^[₹$€£]/.test(priceText.trim())) {
                 return priceText.trim();
             }
             currencySymbol = currencySymbol.trim() || '₹';
             return `${currencySymbol}${priceText.trim()}`;
         }
         return "N/A";
      } catch (err) {
         return "N/A";
      }
    };

    let processedMatches = await Promise.all(formattedMatches.map(async (match) => {
       const scrapedPrice = await scrapePrice(match.shopLink);
       const finalPrice = scrapedPrice !== "N/A" ? scrapedPrice : (match.price || "N/A");
       
       let numericPrice = Infinity;
       if (finalPrice !== "N/A") {
          numericPrice = parseFloat(finalPrice.replace(/[^\d.]/g, ''));
       }
       return { 
          ...match, 
          price: finalPrice, 
          numericPrice,
          description: match.description.replace(match.price, finalPrice) 
       };
    }));

    // Sort ascending by price
    processedMatches.sort((a, b) => a.numericPrice - b.numericPrice);

    // Reconstruct final matches 
    processedMatches = processedMatches.map((m, index) => {
       delete m.numericPrice;
       m.id = m.position || index; 
       return m;
    });

    const itemsDetected =
      finalMatches.length > 0 ? (finalMatches.length > 5 ? 3 : 1) : 0;

    // 6. Log activity and save search history
    await Promise.all([
      logActivity(req.user._id, "search", {
        imageUrl,
        matchesCount: processedMatches.length,
      }),
      saveSearchHistory(req.user._id, imageUrl, processedMatches),
    ]);

    // 7. Increment user upload count
    await User.findByIdAndUpdate(req.user._id, {
      $inc: { uploadsCount: 1 },
    });

    res.json({
      uploadUrl: imageUrl,
      itemsDetected,
      matches: processedMatches,
    });
  } catch (error) {
    console.error("Search Error:", error.response?.data || error.message);
    res.status(500).json({
      message: "Visual Search failed. Ensure API keys are valid.",
      error: error.message,
    });
  }
};

module.exports = {
  visualSearch,
};
