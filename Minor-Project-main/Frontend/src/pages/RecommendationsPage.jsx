import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppContext } from "@/context/AppContext";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Heart, Reply, ShoppingBag, ImageIcon, Sparkles, Box, Loader2, X } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { API_BASE_URL } from "@/config";

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.1 } },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

export default function RecommendationsPage() {
  const { recommendations, latestUpload, addFavorite, favorites, user } = useAppContext();
  const outfits = recommendations?.length > 0 ? recommendations : [];
  const [savingId, setSavingId] = useState(null);
  const navigate = useNavigate();

  // AI Try-On overlay state
  const [aiState, setAiState] = useState({ isOpen: false, isLoading: false, result: null, garment: null, error: null });

  const handleAITryOn = async (outfit) => {
    if (!latestUpload?.imageUrl) {
        alert("Please upload a person's photo first to use AI Try-On.");
        return navigate("/upload");
    }
    setAiState({ isOpen: true, isLoading: true, result: null, garment: outfit, error: null });
    
    try {
      const res = await fetch(`${API_BASE_URL}/api/search/try-on`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user?.token}`,
        },
        body: JSON.stringify({
          personImage: latestUpload.imageUrl,
          garmentImage: outfit.imageUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.mocked) throw new Error(data.error || data.message || "Failed to generate realistic try-on. (Model might be booting)");
      
      setAiState(prev => ({ ...prev, isLoading: false, result: data.generatedImage }));
    } catch (err) {
      setAiState(prev => ({ ...prev, isLoading: false, error: err.message }));
    }
  };

  const handle3DTryOn = (outfit) => {
    if (!user?.profileImage) return navigate("/upload-photo");
    // navigate to the new 3D Try-On dedicated page (user profile image + garment overlay)
    navigate("/try-on-result", { state: { productDetails: outfit, userImage: user.profileImage, clothImage: outfit.imageUrl } });
  };

  const handleFavorite = async (outfit) => {
    setSavingId(outfit.id);
    await addFavorite({
      imageUrl: outfit.imageUrl,
      name: outfit.name,
      shopLink: outfit.shopLink,
      price: outfit.price,
      matchScore: outfit.matchScore,
      description: outfit.description,
      tags: outfit.tags,
    });
    setSavingId(null);
  };

  const isFavorited = (outfit) => {
    return favorites.some(
      (fav) => fav.imageUrl === outfit.imageUrl || (outfit.shopLink && fav.shopLink === outfit.shopLink)
    );
  };

  if (outfits.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center space-y-6 max-w-md"
        >
          <div className="h-24 w-24 mx-auto rounded-full bg-muted/50 flex items-center justify-center">
            <ShoppingBag className="h-12 w-12 text-muted-foreground/40" />
          </div>
          <h2 className="text-3xl font-bold tracking-tight">No Matches Yet</h2>
          <p className="text-muted-foreground text-lg">
            Upload an outfit photo to get AI-powered style recommendations from top fashion retailers.
          </p>
          <Link to="/upload">
            <Button size="lg" className="rounded-full h-12 px-8 text-base font-bold shadow-lg shadow-primary/20 hover:scale-105 transition-transform">
              Upload an Outfit
            </Button>
          </Link>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 py-8 md:py-12 max-w-7xl">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10"
      >
        <div className="flex gap-6 items-center">
          {latestUpload?.imageUrl && (
            <div className="hidden md:block h-24 w-24 rounded-2xl overflow-hidden shadow-xl border-2 border-primary/20 shrink-0">
              <img src={latestUpload.imageUrl} alt="Source upload" className="h-full w-full object-cover" loading="lazy" />
            </div>
          )}
          <div>
            <h1 className="text-4xl font-bold tracking-tight mb-2">Style Matches</h1>
            <p className="text-muted-foreground text-lg">
              {outfits.length} curated matches based on your upload.
            </p>
          </div>
        </div>
        <Link to="/upload">
          <Button variant="outline" className="rounded-full shadow-sm hover:scale-105 transition-transform bg-background/50 backdrop-blur-sm">
            <Reply className="mr-2 h-4 w-4" /> Try Another Upload
          </Button>
        </Link>
      </motion.div>

      <motion.div variants={container} initial="hidden" animate="show" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {outfits.map((outfit, index) => (
          <motion.div key={outfit.id} variants={item}>
            <Card className="overflow-hidden bg-card/40 backdrop-blur-sm border-border/50 hover:shadow-2xl hover:border-primary/30 transition-all duration-300 group flex flex-col h-full rounded-3xl">
              <div className="relative overflow-hidden aspect-[3/4]">
                <div className="absolute top-3 right-3 z-10 flex flex-col items-end gap-2">
                  {index === 0 && outfit.price !== "N/A" && (
                    <Badge className="bg-orange-500 hover:bg-orange-600 text-white font-bold shadow-lg border-0 px-3 py-1 text-sm animate-pulse">
                      🔥 Best Deal
                    </Badge>
                  )}
                  <Badge variant="secondary" className="bg-background/80 backdrop-blur-md shadow-sm border-0 font-semibold text-primary px-3 py-1 text-sm">
                    {outfit.matchScore}% Match
                  </Badge>
                </div>
                <img
                  src={outfit.imageUrl}
                  alt={outfit.name}
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-in-out"
                  loading="lazy"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-background/90 via-background/40 to-transparent p-6 pt-24 translate-y-8 group-hover:translate-y-0 transition-transform duration-300">
                  <div className="flex gap-2 flex-wrap mb-1">
                    {outfit.tags && outfit.tags.map((tag) => (
                      <Badge key={tag} variant="outline" className="bg-background/50 backdrop-blur-sm border-border/50 text-xs text-white">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                  {outfit.price && outfit.price !== "N/A" ? (
                    <Badge variant="default" className="font-bold shadow-md">{outfit.price}</Badge>
                  ) : (
                    <span className="text-red-500 font-bold mb-1 block text-sm">Price not available</span>
                  )}
                  <h3 className="font-bold text-xl leading-tight mb-1 text-white shadow-sm">{outfit.name || "Unnamed match"}</h3>
                </div>
              </div>
              <CardContent className="pt-4 flex-1">
                <p className="text-sm text-muted-foreground line-clamp-2">{outfit.description}</p>
              </CardContent>
              <CardFooter className="flex flex-col pt-0 pb-6 px-6 gap-3">
                <div className="flex w-full gap-2">
                  <Button asChild className="flex-1 rounded-xl shadow-lg hover:scale-[1.02] transition-transform">
                    <a href={outfit.shopLink || "#"} target="_blank" rel="noopener noreferrer">
                      <ShoppingBag className="mr-2 h-4 w-4" /> Shop Look
                    </a>
                  </Button>
                  <Button
                    variant={isFavorited(outfit) ? "default" : "secondary"}
                    size="icon"
                    className={`rounded-xl shrink-0 hover:scale-105 transition-transform ${isFavorited(outfit) ? "bg-pink-500 hover:bg-pink-600 text-white" : "bg-secondary/80"}`}
                    onClick={() => handleFavorite(outfit)}
                    disabled={savingId === outfit.id || isFavorited(outfit)}
                  >
                    {savingId === outfit.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Heart className={`h-4 w-4 ${isFavorited(outfit) ? "fill-current" : ""}`} />}
                  </Button>
                </div>
                <div className="flex w-full gap-2">
                  {/* <Button variant="outline" className="flex-1 rounded-xl border-indigo-500/30 hover:bg-indigo-500/10 hover:text-indigo-400 transition-colors group" onClick={() => handleAITryOn(outfit)}>
                    <Sparkles className="mr-2 h-4 w-4 text-indigo-400 group-hover:animate-pulse" /> AI Try-On
                  </Button> */}
                  <Button variant="outline" className="flex-1 rounded-xl border-cyan-500/30 hover:bg-cyan-500/10 hover:text-cyan-400 transition-colors group" onClick={() => handle3DTryOn(outfit)}>
                    <Box className="mr-2 h-4 w-4 text-cyan-400 group-hover:rotate-12 transition-transform" /> 3D Try-On
                  </Button>
                </div>
              </CardFooter>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      {/* AI Try-On Full Screen Overlay */}
      <AnimatePresence>
        {aiState.isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-xl"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-card w-full max-w-4xl max-h-[90vh] overflow-hidden rounded-3xl shadow-2xl border border-border/50 flex flex-col"
            >
              <div className="p-4 border-b border-border/50 flex justify-between items-center bg-muted/20">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-indigo-400" />
                  <h3 className="font-bold text-lg">Real-time AI Virtual Try-On</h3>
                </div>
                <Button variant="ghost" size="icon" className="rounded-full" onClick={() => setAiState({ isOpen: false, isLoading: false, result: null, garment: null, error: null })}>
                  <X className="h-5 w-5" />
                </Button>
              </div>
              
              <div className="flex-1 p-6 overflow-y-auto flex flex-col md:flex-row gap-6">
                 <div className="flex-1 flex flex-col gap-4">
                    <div className="bg-muted/30 rounded-2xl p-4 flex items-center gap-4 border border-border/50">
                       <img src={aiState.garment?.imageUrl} className="w-20 h-20 rounded-xl object-contain bg-background" alt="Garment" />
                       <div>
                          <div className="font-medium line-clamp-2">{aiState.garment?.name || "Selected Item"}</div>
                          <Badge className="mt-2">{aiState.garment?.price || "N/A"}</Badge>
                       </div>
                    </div>
                    <div className="bg-indigo-500/10 text-indigo-400 rounded-2xl p-6 text-sm border border-indigo-500/20">
                       <p className="font-bold mb-2">Generating Photorealistic Render.</p>
                       <p className="opacity-80">Our Replicate AI engine is currently masking the garment onto your uploaded image while preserving pose, lighting, and background details.</p>
                       {aiState.error && (
                         <div className="mt-4 bg-red-500/10 text-red-500 p-3 rounded-lg border border-red-500/20">
                           {aiState.error}
                         </div>
                       )}
                    </div>
                 </div>
                 
                 <div className="flex-[1.5] relative min-h-[400px] bg-black/10 rounded-2xl overflow-hidden flex items-center justify-center border border-border/50 shadow-inner">
                    {aiState.isLoading ? (
                      <div className="flex flex-col items-center justify-center gap-6 text-center p-6">
                        <Loader2 className="h-12 w-12 animate-spin text-indigo-500" />
                        <div className="font-mono text-sm uppercase tracking-widest text-indigo-500 bg-indigo-500/10 px-4 py-2 rounded-full animate-pulse border border-indigo-500/20">
                          Neural Cloud Processing...
                        </div>
                      </div>
                    ) : aiState.result ? (
                      <img src={aiState.result} className="w-full h-full object-contain" alt="Try-On Result" />
                    ) : null}
                 </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}