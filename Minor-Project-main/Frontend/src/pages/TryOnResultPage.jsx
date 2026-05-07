import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Sparkles, Loader2, Download, ArrowLeft, Image as ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppContext } from "@/context/AppContext";
import { API_BASE_URL } from "@/config";
import { Badge } from "@/components/ui/badge";

export default function TryOnResultPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { userImage, clothImage, productDetails } = location.state || {};
  const { user } = useAppContext();

  const [isLoading, setIsLoading] = useState(true);
  const [resultImage, setResultImage] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!userImage || !clothImage) {
      navigate("/recommendations");
      return;
    }

    const fetchTryOn = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/tryon`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${user?.token}`,
          },
          body: JSON.stringify({
            personImage: userImage,
            garmentImage: clothImage,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || data.message || "Failed to generate try-on");

        setResultImage(data.generatedImage);
      } catch (err) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchTryOn();
  }, [userImage, clothImage, user?.token, navigate]);

  const [isGenerating3D, setIsGenerating3D] = useState(false);

  const handleDownload = async () => {
    if (!resultImage) return;
    try {
      const response = await fetch(resultImage);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `tryon-${Date.now()}.png`;
      a.click();
    } catch (err) {
      console.error("Failed to download image", err);
    }
  };

  const handleGenerate3D = async () => {
    if (!resultImage) return;
    setIsGenerating3D(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/tryon/generate-3d`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user?.token}`,
        },
        body: JSON.stringify({ image: resultImage }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.message || "Failed to generate 3D model");
      
      // Navigate to the 3D Try On view with the new generated 3D mesh
      navigate("/3d-try-on", { state: { glbModel: data.glbUrl, productDetails: productDetails, userImage } });
    } catch (err) {
      alert("Failed to generate 3D model: " + err.message);
    } finally {
      setIsGenerating3D(false);
    }
  };

  if (!userImage || !clothImage) return null;

  return (
    <div className="container mx-auto p-4 py-8 max-w-6xl">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">3D Virtual Try-On</h1>
          <div className="flex items-center gap-3 mt-2">
            <span className="text-xl font-medium text-foreground">{productDetails?.name || "Selected Item"}</span>
            {productDetails?.price && productDetails.price !== "N/A" && (
              <Badge className="text-sm font-bold bg-primary text-primary-foreground">
                {productDetails.price}
              </Badge>
            )}
            <Badge variant="outline" className="text-xs">{productDetails?.tags?.[0] || "Fashion"}</Badge>
          </div>
        </div>
        <Button variant="ghost" onClick={() => navigate(-1)} className="rounded-full shadow-sm hover:bg-muted/50 transition-colors">
          <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
        </Button>
      </motion.div>

      <div className="grid md:grid-cols-4 gap-6 min-h-[600px]">
        {/* Left: Input Images (User + Cloth) */}
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="md:col-span-1 space-y-6 flex flex-col">
          <div className="bg-card/40 backdrop-blur-sm border border-border/50 rounded-3xl p-4 shadow-lg flex-1 flex flex-col">
            <h3 className="text-sm font-medium text-muted-foreground flex items-center mb-3">
              <ImageIcon className="w-4 h-4 mr-2" /> Your Profile Photo
            </h3>
            <div className="w-full relative flex-1 rounded-2xl overflow-hidden border border-border bg-black/10">
              <img src={userImage} alt="User Profile" className="absolute inset-0 w-full h-full object-cover" />
            </div>
          </div>
          
          <div className="bg-card/40 backdrop-blur-sm border border-border/50 rounded-3xl p-4 shadow-lg flex-1 flex flex-col">
            <h3 className="text-sm font-medium text-muted-foreground flex items-center mb-3">
              <ImageIcon className="w-4 h-4 mr-2" /> Garment Image
            </h3>
            <div className="w-full relative flex-1 rounded-2xl overflow-hidden border border-border bg-black/10">
              <img src={clothImage} alt="Garment" className="absolute inset-0 w-full h-full object-contain bg-background" />
            </div>
          </div>
        </motion.div>

        {/* Center/Right: Result Image */}
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="md:col-span-3 bg-card/60 backdrop-blur-xl border-2 border-border/60 rounded-3xl p-6 shadow-2xl flex flex-col items-center justify-center relative overflow-hidden">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center space-y-8 p-12">
              <div className="relative">
                <Loader2 className="w-20 h-20 text-indigo-500 animate-spin" />
                <Sparkles className="absolute -top-4 -right-4 w-8 h-8 text-purple-400 animate-pulse" />
              </div>
              <div className="text-center space-y-2 relative z-10">
                <h3 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-purple-400 animate-pulse">
                  Applying Garment...
                </h3>
                <p className="text-muted-foreground max-w-sm">
                  Our AI is carefully measuring, matching, and compositing this item onto your profile picture.
                </p>
              </div>
              <div className="w-full max-w-xs h-2 bg-secondary rounded-full overflow-hidden mt-8">
                <motion.div initial={{ width: "0%" }} animate={{ width: "100%" }} transition={{ duration: 10, ease: "easeInOut", repeat: Infinity }} className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full" />
              </div>
            </div>
          ) : error ? (
            <div className="bg-destructive/10 border border-destructive/20 p-6 rounded-2xl text-center max-w-md">
              <p className="text-destructive font-medium mb-4">{error}</p>
              <Button variant="outline" onClick={() => window.location.reload()} className="border-destructive/30 hover:bg-destructive/10">Retry</Button>
            </div>
          ) : (
            <div className="relative w-full h-full flex flex-col items-center justify-center">
              <div className="w-full h-full max-h-[80vh] relative rounded-xl overflow-hidden group">
                <img src={resultImage} alt="Try-On Result" className="absolute inset-0 w-full h-full object-contain" />
              </div>
            </div>
          )}
        </motion.div>
      </div>

      {!isLoading && !error && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="flex flex-wrap justify-center gap-4 mt-8">
          <Button onClick={handleGenerate3D} disabled={isGenerating3D} className="h-12 px-8 rounded-full text-base font-bold shadow-lg shadow-indigo-500/20 bg-gradient-to-r from-indigo-500 to-blue-500 hover:from-indigo-600 hover:to-blue-600 transition-all hover:scale-105 text-white disabled:opacity-80">
            {isGenerating3D ? <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Generating 3D Mesh...</> : <><Sparkles className="w-5 h-5 mr-2" /> Show Me in 3D 🪄</>}
          </Button>
          <Button onClick={handleDownload} variant="secondary" className="h-12 px-8 rounded-full text-base font-bold transition-all hover:scale-105">
            <Download className="mr-2 h-5 w-5" /> Download
          </Button>
          <Button variant="outline" onClick={() => navigate("/recommendations")} className="h-12 px-8 rounded-full text-base font-medium shadow-sm hover:scale-105 transition-transform bg-card/50 backdrop-blur-sm">
            Try Another Item
          </Button>
        </motion.div>
      )}
    </div>
  );
}
