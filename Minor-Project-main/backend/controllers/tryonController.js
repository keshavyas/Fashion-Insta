// SSL bypass is handled per-request via axiosNoSSL instance below

const cloudinary = require("../config/cloudinary");
const Replicate = require("replicate");
const { logActivity } = require("./activityController");

const replicate = new Replicate({
  auth: process.env.REPLICATE_API_TOKEN,
});

// VTON Orchestrator using Replicate
const generateTryOn = async (req, res) => {
  try {
    const { personImage, garmentImage } = req.body;

    if (!personImage || !garmentImage) {
      return res
        .status(400)
        .json({ message: "Both personImage and garmentImage URLs are required." });
    }

    console.log("Running Replicate AI Try-On... This may take a few seconds.");

    const output = await replicate.run(
      "cuuupid/idm-vton:c871bb9b046607b680449ecbae55fd8c6d945e0a1948644bf2361b3d021d3ff4",
      {
        input: {
          crop: false,
          seed: 42,
          steps: 30,
          category: "upper_body", // Default approximation
          force_dc: false,
          garm_img: garmentImage,
          human_img: personImage,
          mask_only: false,
          garment_des: "a piece of clothing"
        }
      }
    );

    let generatedImageUrl = Array.isArray(output) ? output[0] : output;
    
    console.log("✅ AI Try-On complete! Result URL:", generatedImageUrl);

    // Log activity
    await logActivity(req.user._id, "tryon", {
      garmentName: "AI Validated Virtual Try-On",
    });

    res.json({
      success: true,
      mocked: false,
      generatedImage: generatedImageUrl,
    });
  } catch (error) {
    console.error("VTON Error:", error.message);

    // Graceful fallback — return the person image as a preview
    res.status(200).json({
      success: false,
      mocked: true,
      error: error.message,
      generatedImage: req.body.personImage,
    });
  }
};

// 3D Generation Orchestrator
const generate3DModel = async (req, res) => {
  try {
    const { image } = req.body; // The 2D try-on result image URL
    if (!image) {
      return res.status(400).json({ message: "An input image URL is required." });
    }

    console.log("Running Replicate Image-to-3D... This may take up to 20 seconds.");

    // Using stable-fast-3d to generate the .glb mesh. 
    // It accepts an image URL and outputs a 3D model.
    const output = await replicate.run(
      "stability-ai/stable-fast-3d:000a442e3b2b8c56fa24726cdcc0440fb83aa0373ab14d7a8e57ee8c7db7de66", // fallback hash
      {
        input: {
          image: image,
          texture_resolution: 1024,
          foreground_ratio: 0.85
        }
      }
    ).catch(async () => {
        // Fallback to name resolution if hash fails
        return await replicate.run("stability-ai/stable-fast-3d", {
          input: { image: image }
        });
    });

    // Replicate returns the URL of the generated .glb file
    const glbUrl = typeof output === "string" ? output : (output || [])[0];

    // Log activity
    await logActivity(req.user._id, "3d-generation", {
      garmentName: "Generated 3D Avatar Mesh",
    });

    res.json({
      success: true,
      glbUrl: glbUrl || output
    });
  } catch (error) {
    console.error("3D Generation Error:", error.message);
    res.status(500).json({ success: false, message: "3D model generation failed", error: error.message });
  }
};

module.exports = { generateTryOn, generate3DModel };
