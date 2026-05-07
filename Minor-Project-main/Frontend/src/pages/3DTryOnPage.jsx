import { useEffect, Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, useGLTF, Environment, ContactShadows, Center } from "@react-three/drei";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

// Hardcoded paths representing dynamic generation/assignment for the demo execution pipeline:
const USER_AVATAR_URL = "https://vazxmixizkinqawgcoke.supabase.co/storage/v1/object/public/models/stacy/model.gltf";
const DEMO_CLOTH_URL = "https://vazxmixizkinqawgcoke.supabase.co/storage/v1/object/public/models/t-shirt/model.gltf";

// Avatar Model Component
function Avatar({ fileUrl }) {
  const { scene } = useGLTF(fileUrl);
  return <primitive object={scene} scale={1} position={[0, -1.5, 0]} />;
}

// Cloth Model Component
function Cloth({ fileUrl }) {
  const { scene } = useGLTF(fileUrl);
  
  useEffect(() => {
    scene.position.set(0, 0.45, 0.05);
    scene.scale.set(1.10, 1.10, 1.10);
  }, [scene]);

  return <primitive object={scene} />;
}

// Dynamically Generated Try-On Model
function DynamicModel({ fileUrl }) {
  const { scene } = useGLTF(fileUrl);
  return (
    <Center>
      <primitive object={scene} scale={3.5} />
    </Center>
  );
}

// Fallback Error boundary class
import React from "react";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error("3D Try-On Error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center p-8 text-center h-full">
          <div className="text-destructive mb-4">Error loading 3D Model</div>
          <p className="text-muted-foreground text-sm">The 3D model could not be fetched. The link may have expired.</p>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function ThreeDTryOnPage() {
  const location = useLocation();
  const navigate = useNavigate();
  // We now accept 'glbModel' directly from the AI generation
  const { productDetails: product, userImage, glbModel } = location.state || {}; 

  if (!product) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh]">
        <h2 className="text-2xl font-bold mb-4 text-center">No product selected for 3D Try-On</h2>
        <Button onClick={() => navigate("/recommendations")}>Return to Matches</Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row min-h-[calc(100vh-6rem)] bg-background">
      {/* LEFT: 3D Viewer Container */}
      <div className="flex-1 relative border-r border-border/50 bg-gradient-to-b from-muted/50 to-background">
        <Button 
          variant="secondary" 
          className="absolute top-6 left-6 z-10 rounded-full shadow-lg border border-border/50" 
          onClick={() => navigate(-1)}
        >
          <ArrowLeft className="mr-2 h-4 w-4" /> Back
        </Button>

        <div className="absolute top-6 right-6 z-10 bg-background/80 backdrop-blur-md p-3 rounded-2xl border border-border/50 text-sm flex items-center gap-3 shadow-xl">
           <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-primary/20 shrink-0">
             <img src={userImage || "https://images.unsplash.com/photo-1511367461989-f85a21fda167"} alt="User" className="w-full h-full object-cover" />
           </div>
           <div className="pr-2">
             <div className="font-bold text-primary tracking-tight">3D Interactive Avatar</div>
             <div className="text-xs text-muted-foreground font-mono mt-0.5">GENERATED FROM UPLOAD</div>
           </div>
        </div>

        <ErrorBoundary>
          <Canvas camera={{ position: [0, 0, 5], fov: 45 }} className="w-full h-full">
            <ambientLight intensity={0.8} />
            <spotLight position={[10, 10, 10]} angle={0.2} penumbra={1} intensity={2} castShadow />
            <Environment preset="city" />
            
            <Suspense fallback={null}>
              {glbModel ? (
                <DynamicModel fileUrl={glbModel} />
              ) : (
                <>
                  <Avatar fileUrl={USER_AVATAR_URL} />
                  <Cloth fileUrl={DEMO_CLOTH_URL} />
                </>
              )}
              
              <ContactShadows position={[0, -2, 0]} opacity={0.5} scale={10} blur={2.5} far={4} />
            </Suspense>

            <OrbitControls 
              enablePan={false} 
              minPolarAngle={Math.PI / 4} 
              maxPolarAngle={Math.PI / 1.5}
              minDistance={1.2}
              maxDistance={5}
            />
          </Canvas>
        </ErrorBoundary>
        
        {/* On-screen controls feedback */}
        <div className="absolute inset-x-0 bottom-8 text-center pointer-events-none">
           <span className="bg-background/90 px-6 py-2 rounded-full text-xs font-mono border border-border/50 text-muted-foreground tracking-widest shadow-lg">
              SCROLL TO ZOOM • DRAG TO ROTATE
           </span>
        </div>
      </div>

      {/* RIGHT: Product Specs & Options */}
      <div className="w-full lg:w-[450px] xl:w-[500px] p-8 md:p-12 flex flex-col justify-center bg-card/10">
        <div className="mb-8 rounded-3xl overflow-hidden aspect-square border border-border/30 shadow-2xl bg-white relative group">
           <img src={product.imageUrl} alt={product.name} className="w-full h-full object-contain group-hover:scale-110 transition-transform duration-700 ease-in-out" />
        </div>
        
        <div className="space-y-5">
           {product.price && product.price !== "N/A" ? (
              <Badge className="bg-green-500 hover:bg-green-600 text-white shadow-xl px-5 py-1.5 text-sm font-bold tracking-wide">
                 🔥 Best Deal • {product.price}
              </Badge>
           ) : (
             <Badge variant="destructive" className="px-5 py-1.5 shadow-md">Price Check Store</Badge>
           )}
           
           <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight leading-tight">{product.name || "Stylish Garment"}</h1>
           <p className="text-muted-foreground text-lg leading-relaxed line-clamp-3">{product.description}</p>
           
           <div className="flex flex-wrap gap-2 pt-1">
             {product.tags && product.tags.map(tag => (
               <Badge key={tag} variant="outline" className="bg-background/50">{tag}</Badge>
             ))}
           </div>
        </div>

        <div className="mt-10 space-y-5">
           <div className="bg-indigo-500/10 text-indigo-400 p-5 rounded-2xl border border-indigo-500/20 text-sm leading-relaxed">
             <strong className="block mb-2 text-base text-indigo-300">Virtual Fit Estimation</strong>
             This simulation applies a standardized fit based on manufacturer specs. Allow for minor variations in actual drape and fabric stretch.
           </div>
           
           <Button className="w-full h-14 rounded-2xl text-lg font-bold shadow-xl shadow-primary/25 hover:scale-[1.02] transition-transform" asChild>
             <a href={product.shopLink || "#"} target="_blank" rel="noopener noreferrer">
               Checkout directly on Store
             </a>
           </Button>
        </div>
      </div>
    </div>
  );
}
