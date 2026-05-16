import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, Sparkles, User, Shirt, RefreshCw, Download, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { API_BASE_URL } from "@/config";
import { useAppContext } from "@/context/AppContext";

export default function ThreeDTryOn() {
  const { user } = useAppContext();
  const [personImage, setPersonImage] = useState(null);
  const [clothImage, setClothImage] = useState(null);
  const [personPreview, setPersonPreview] = useState(null);
  const [clothPreview, setClothPreview] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [resultImage, setResultImage] = useState(null);
  const [error, setError] = useState(null);

  const personInputRef = useRef(null);
  const clothInputRef = useRef(null);

  const handlePersonUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setPersonImage(file);
      setPersonPreview(URL.createObjectURL(file));
      setError(null);
    }
  };

  const handleClothUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setClothImage(file);
      setClothPreview(URL.createObjectURL(file));
      setError(null);
    }
  };

  const startTryOn = async () => {
    if (!personImage || !clothImage) {
      setError("Please upload both your photo and the cloth image.");
      return;
    }

    setIsProcessing(true);
    setError(null);
    setResultImage(null);

    const formData = new FormData();
    formData.append("personImage", personImage);
    formData.append("clothImage", clothImage);

    try {
      const response = await fetch(`${API_BASE_URL}/api/tryon/3d-tryon`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${user?.token}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (response.ok && data.generatedImage) {
        setResultImage(data.generatedImage);
      } else {
        throw new Error(data.details || data.message || "Failed to process try-on");
      }

    } catch (err) {
      console.error(err);
      setError(err.message || "Something went wrong during processing.");
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => {
    setPersonImage(null);
    setClothImage(null);
    setPersonPreview(null);
    setClothPreview(null);
    setResultImage(null);
    setError(null);
  };

  return (
    <div className="container mx-auto p-4 py-8 md:py-12 max-w-7xl min-h-[calc(100vh-6rem)]">
      <div className="text-center mb-12 space-y-4">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold tracking-wider uppercase mb-2"
        >
          <Sparkles className="h-3 w-3" />
          AI Powered 3D Technology
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-4xl md:text-6xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-500"
        >
          3D Reality Try-On
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="text-muted-foreground text-lg max-w-2xl mx-auto"
        >
          Experience the future of fashion. Upload your photo and any garment to see a photorealistic 3D fit in seconds.
        </motion.p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
        {/* Upload Section */}
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Person Upload */}
            <div className="space-y-4">
              <label className="text-sm font-semibold flex items-center gap-2">
                <User className="h-4 w-4 text-primary" />
                Step 1: Your Photo
              </label>
              <div
                onClick={() => personInputRef.current?.click()}
                className={`relative aspect-[3/4] rounded-3xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer overflow-hidden transition-all duration-300 ${
                  personPreview ? "border-primary/50 bg-primary/5" : "border-muted-foreground/20 hover:border-primary/40 bg-muted/20"
                }`}
              >
                {personPreview ? (
                  <>
                    <img src={personPreview} alt="Person" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center">
                      <RefreshCw className="text-white h-8 w-8" />
                    </div>
                  </>
                ) : (
                  <div className="text-center p-6 space-y-2">
                    <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-2">
                      <Upload className="h-6 w-6 text-primary" />
                    </div>
                    <p className="text-sm font-medium">Upload Face/Body</p>
                    <p className="text-xs text-muted-foreground">High quality, clear view</p>
                  </div>
                )}
                <input type="file" ref={personInputRef} className="hidden" accept="image/*" onChange={handlePersonUpload} />
              </div>
            </div>

            {/* Cloth Upload */}
            <div className="space-y-4">
              <label className="text-sm font-semibold flex items-center gap-2">
                <Shirt className="h-4 w-4 text-pink-400" />
                Step 2: Cloth Image
              </label>
              <div
                onClick={() => clothInputRef.current?.click()}
                className={`relative aspect-[3/4] rounded-3xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer overflow-hidden transition-all duration-300 ${
                  clothPreview ? "border-pink-400/50 bg-pink-400/5" : "border-muted-foreground/20 hover:border-pink-400/40 bg-muted/20"
                }`}
              >
                {clothPreview ? (
                  <>
                    <img src={clothPreview} alt="Cloth" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center">
                      <RefreshCw className="text-white h-8 w-8" />
                    </div>
                  </>
                ) : (
                  <div className="text-center p-6 space-y-2">
                    <div className="h-12 w-12 rounded-2xl bg-pink-400/10 flex items-center justify-center mx-auto mb-2">
                      <Upload className="h-6 w-6 text-pink-400" />
                    </div>
                    <p className="text-sm font-medium">Upload Garment</p>
                    <p className="text-xs text-muted-foreground">White/Solid background</p>
                  </div>
                )}
                <input type="file" ref={clothInputRef} className="hidden" accept="image/*" onChange={handleClothUpload} />
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            {error && (
              <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm font-medium">
                {error}
              </motion.div>
            )}
            
            <div className="flex gap-4">
              <Button
                onClick={startTryOn}
                disabled={isProcessing || !personImage || !clothImage}
                className="flex-1 h-14 rounded-2xl text-lg font-bold shadow-xl shadow-primary/20 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                {isProcessing ? (
                  <span className="flex items-center gap-3">
                    <RefreshCw className="h-5 w-5 animate-spin" />
                    Analyzing Pose & Warping...
                  </span>
                ) : (
                  <span className="flex items-center gap-3">
                    <Sparkles className="h-5 w-5" />
                    Generate 3D Try-On
                  </span>
                )}
              </Button>
              <Button variant="outline" onClick={reset} className="h-14 w-14 rounded-2xl border-white/10 bg-white/5 hover:bg-white/10 p-0">
                <RefreshCw className="h-6 w-6 text-muted-foreground" />
              </Button>
            </div>
          </div>

          <div className="p-6 rounded-3xl bg-indigo-500/5 border border-indigo-500/10 space-y-3">
            <h4 className="text-sm font-bold flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-400" />
              How it works
            </h4>
            <ul className="text-xs text-muted-foreground space-y-2 font-medium">
              <li>• MediaPipe detects 33 unique body landmarks for perfect alignment.</li>
              <li>• OpenCV performs affine transformations to warp fabric to your silhouette.</li>
              <li>• 3D perspective mapping ensures the cloth follows your body contours.</li>
            </ul>
          </div>
        </div>

        {/* Result Section */}
        <div className="relative">
          <AnimatePresence mode="wait">
            {!resultImage && !isProcessing && (
              <motion.div
                key="placeholder"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="aspect-[3/4] w-full max-w-md mx-auto rounded-[3rem] bg-black/20 border border-white/5 flex flex-col items-center justify-center text-center p-12 space-y-4 backdrop-blur-xl"
              >
                <div className="h-20 w-20 rounded-full bg-white/5 flex items-center justify-center">
                  <Sparkles className="h-10 w-10 text-muted-foreground/20" />
                </div>
                <h3 className="text-xl font-bold text-muted-foreground/40">Visual Preview Area</h3>
                <p className="text-sm text-muted-foreground/30">Your 3D generated fit will appear here once you start the processing.</p>
              </motion.div>
            )}

            {isProcessing && (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="aspect-[3/4] w-full max-w-md mx-auto rounded-[3rem] bg-indigo-500/5 border border-indigo-500/20 flex flex-col items-center justify-center p-12 space-y-8 overflow-hidden relative"
              >
                <div className="relative">
                  <div className="h-32 w-32 rounded-full border-4 border-indigo-500/20 border-t-indigo-500 animate-spin" />
                  <Sparkles className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-12 w-12 text-indigo-400 animate-pulse" />
                </div>
                <div className="space-y-2 text-center">
                  <h3 className="text-xl font-bold animate-pulse">Rendering 3D Mesh...</h3>
                  <p className="text-sm text-muted-foreground">Applying OpenCV transformations</p>
                </div>
                
                {/* Scanning Line Effect */}
                <motion.div
                  initial={{ top: "0%" }}
                  animate={{ top: "100%" }}
                  transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                  className="absolute left-0 right-0 h-[2px] bg-indigo-400 shadow-[0_0_15px_indigo]"
                />
              </motion.div>
            )}

            {resultImage && (
              <motion.div
                key="result"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="group relative aspect-[3/4] w-full max-w-md mx-auto rounded-[3rem] overflow-hidden border border-white/10 shadow-[0_0_50px_rgba(99,102,241,0.2)]"
              >
                <img src={resultImage} alt="Try-On Result" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-8">
                  <div className="flex gap-4">
                    <Button className="flex-1 rounded-xl bg-white text-black hover:bg-white/90 font-bold">
                      <Download className="h-4 w-4 mr-2" />
                      Save Fit
                    </Button>
                    <Button variant="outline" className="flex-1 rounded-xl border-white/20 text-white hover:bg-white/10 backdrop-blur-md">
                      Share Look
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
