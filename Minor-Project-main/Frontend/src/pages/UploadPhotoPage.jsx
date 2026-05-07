import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { UploadCloud, Loader2, User, CheckCircle2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAppContext } from "@/context/AppContext";
import { API_BASE_URL } from "@/config";
import { Button } from "@/components/ui/button";

export default function UploadPhotoPage() {
  const [isUploading, setIsUploading] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const fileInputRef = useRef(null);

  const navigate = useNavigate();
  const { user, loginUser } = useAppContext();

  const handleUpload = async (file, url) => {
    setIsUploading(true);
    try {
      if (!user) throw new Error("You must be logged in to upload a profile photo.");

      const formData = new FormData();
      formData.append("image", file);

      const response = await fetch(`${API_BASE_URL}/api/users/profile-image`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${user.token}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.message || "Failed to upload image");

      // Update global state
      loginUser({ ...user, profileImage: data.profileImage });

      setIsDone(true);

      // Redirect back after short delay
      setTimeout(() => {
        navigate(-1);
      }, 1500);

    } catch (error) {
      console.error("Upload Error:", error);
      alert(error.message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      handleUpload(file, url);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      handleUpload(file, url);
    }
  };

  return (
    <div className="container mx-auto p-4 py-12 flex flex-col items-center justify-center min-h-[calc(100vh-8rem)]">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-2xl text-center space-y-8">
        <div className="space-y-4">
          <h1 className="text-4xl font-bold tracking-tight">Set Profile Photo</h1>
          <p className="text-lg text-muted-foreground">
            A profile photo is required to use the virtual 3D Try-On feature. Upload a clear, front-facing photo of yourself.
          </p>
        </div>

        <input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={handleFileChange} />

        <div onClick={() => !isUploading && fileInputRef.current?.click()} onDragOver={e => e.preventDefault()} onDrop={handleDrop} className="relative group cursor-pointer max-w-md mx-auto">
          <div className={`absolute -inset-1 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-[2.5rem] blur opacity-25 transition duration-500 ${isUploading ? "animate-pulse opacity-75" : "group-hover:opacity-50"}`} />
          <div className="relative border-2 border-dashed border-border/60 rounded-[2rem] p-8 text-center bg-card/60 hover:bg-card/80 transition-all backdrop-blur-xl flex flex-col items-center justify-center min-h-[350px] shadow-2xl overflow-hidden">
            
            {previewUrl && (
              <div className="absolute inset-0 z-0 opacity-20">
                <img src={previewUrl} alt="preview" className="w-full h-full object-cover blur-sm" />
              </div>
            )}

            <AnimatePresence mode="wait">
              {!isUploading && !isDone && (
                <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center space-y-4 relative z-10">
                  <div className="h-24 w-24 rounded-full bg-blue-500/10 flex items-center justify-center">
                    <User className="h-10 w-10 text-blue-500" />
                  </div>
                  <h3 className="text-xl font-semibold">Click or drag your photo</h3>
                  <p className="text-sm text-muted-foreground">JPEG, PNG up to 10MB</p>
                  <Button variant="outline" className="mt-4 rounded-full">Select Image</Button>
                </motion.div>
              )}

              {isUploading && (
                <motion.div key="uploading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center space-y-4 relative z-10">
                  <Loader2 className="h-12 w-12 text-blue-500 animate-spin" />
                  <h3 className="text-xl font-semibold">Uploading photo...</h3>
                </motion.div>
              )}

              {isDone && (
                <motion.div key="done" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center space-y-4 relative z-10">
                  <div className="h-20 w-20 rounded-full bg-green-500/10 flex items-center justify-center">
                    <CheckCircle2 className="h-10 w-10 text-green-500" />
                  </div>
                  <h3 className="text-xl font-semibold text-green-500">Upload Complete!</h3>
                  <p className="text-sm text-muted-foreground">Redirecting...</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
        
        <Button variant="ghost" onClick={() => navigate(-1)} className="mt-8 rounded-full">Go Back</Button>
      </motion.div>
    </div>
  );
}
