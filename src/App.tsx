import { useState, useRef, useEffect } from 'react';
import { motion, useMotionValue, animate } from 'motion/react';
import { useGesture } from '@use-gesture/react';
import { X, ChevronDown } from 'lucide-react';

const mockImages = [
  "https://images.unsplash.com/photo-1695653420508-f9b291535780?q=80&w=600&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1500829243541-74b677fecc30?q=80&w=600&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?q=80&w=600&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=80&w=600&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?q=80&w=600&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1523712999610-f77fbcfc3843?q=80&w=600&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1466853817435-05b43def14f2?q=80&w=600&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1601004890684-d8cbf643f5f2?q=80&w=600&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1549646875-e87504f29ed3?q=80&w=600&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1510798831971-661eb04b3739?q=80&w=600&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1444459094717-a28fb4671abb?q=80&w=600&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=600&auto=format&fit=crop"
];

export default function App() {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  if (selectedImage) {
    return (
      <CropView 
        imageUrl={selectedImage} 
        onCancel={() => setSelectedImage(null)} 
        onSave={() => alert('Photo cropped and saved!')} 
      />
    );
  }

  return (
    <div className="min-h-screen bg-black text-white pb-10">
      {/* Top Bar */}
      <div className="flex items-center justify-between p-4 sticky top-0 bg-black/90 z-10">
        <button className="p-2 -ml-2 rounded-full hover:bg-zinc-800 transition">
          <X className="w-6 h-6" />
        </button>
        <button className="flex items-center gap-1 font-semibold text-lg hover:opacity-80 transition">
          All
          <ChevronDown className="w-5 h-5 text-gray-400" />
        </button>
        <div className="w-10"></div> {/* Spacer to center title */}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-3 gap-0.5">
        {mockImages.map((src, i) => (
          <div 
            key={i} 
            className="aspect-square cursor-pointer active:opacity-60 transition-opacity"
            onClick={() => setSelectedImage(src)}
          >
            <img src={src} className="w-full h-full object-cover" alt="" />
          </div>
        ))}
      </div>
    </div>
  );
}

function CropView({ imageUrl, onCancel, onSave }: { imageUrl: string, onCancel: () => void, onSave: () => void }) {
  const [imgSize, setImgSize] = useState({ w: 0, h: 0 });
  const [isInteracting, setIsInteracting] = useState(false);
  const [isIdle, setIsIdle] = useState(true);
  
  const idleTimeoutId = useRef<NodeJS.Timeout>(null);
  
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const scale = useMotionValue(1);

  // Using ~85% of screen width max for crop size, typical for mobile sizing
  const cropSize = Math.min(window.innerWidth * 0.9, 360);

  const startIdleTimeout = () => {
    setIsInteracting(false);
    if (idleTimeoutId.current) clearTimeout(idleTimeoutId.current);
    idleTimeoutId.current = setTimeout(() => {
      setIsIdle(true);
    }, 1000); // Wait 1s without interaction to restore blur
  };

  const handleInteractionStart = () => {
    setIsInteracting(true);
    setIsIdle(false);
    if (idleTimeoutId.current) clearTimeout(idleTimeoutId.current);
  };

  const snapBack = () => {
    let s = scale.get();
    const minS = Math.max(cropSize / imgSize.w, cropSize / imgSize.h);
    let targetScale = s;
    
    // Bounce back if completely zoomed out
    if (s < minS) {
      targetScale = minS;
      animate(scale, targetScale, { type: 'spring', bounce: 0.25, duration: 0.4 });
    }

    let cx = x.get();
    let cy = y.get();
    
    // Calculate boundaries matching the current scale
    const maxX = Math.max(0, (imgSize.w * targetScale - cropSize) / 2);
    const maxY = Math.max(0, (imgSize.h * targetScale - cropSize) / 2);

    let targetX = Math.min(Math.max(cx, -maxX), maxX);
    let targetY = Math.min(Math.max(cy, -maxY), maxY);

    if (cx !== targetX) animate(x, targetX, { type: 'spring', bounce: 0.25, duration: 0.4 });
    if (cy !== targetY) animate(y, targetY, { type: 'spring', bounce: 0.25, duration: 0.4 });
  };

  const dragBase = useRef({ x: 0, y: 0 });

  const bind = useGesture({
    onDragStart: () => {
      handleInteractionStart();
      dragBase.current = { x: x.get(), y: y.get() };
    },
    onDrag: ({ movement: [mx, my] }) => {
      let nx = dragBase.current.x + mx;
      let ny = dragBase.current.y + my;
      
      const s = scale.get();
      const maxX = Math.max(0, (imgSize.w * s - cropSize) / 2);
      const maxY = Math.max(0, (imgSize.h * s - cropSize) / 2);
      
      const applyRubberBand = (val: number, max: number, min: number) => {
        const stiffness = 0.35;
        if (val > max) return max + (val - max) * stiffness;
        if (val < min) return min + (val - min) * stiffness;
        return val;
      };

      x.set(applyRubberBand(nx, maxX, -maxX));
      y.set(applyRubberBand(ny, maxY, -maxY));
    },
    onDragEnd: () => {
      snapBack();
      startIdleTimeout();
    },
    onPinchStart: () => {
      handleInteractionStart();
    },
    onPinch: ({ offset: [s] }) => {
      const minS = Math.max(cropSize / imgSize.w, cropSize / imgSize.h);
      let nextScale = s;
      if (s < minS) {
        nextScale = minS + (s - minS) * 0.35; // gentle resistance out of bounds
      }
      scale.set(nextScale);
    },
    onPinchEnd: () => {
      snapBack();
      startIdleTimeout();
    }
  }, {
    pinch: { 
      // Sync the internal gesture scale state with framer-motion value
      from: () => [scale.get(), 0] 
    }
  });

  const onImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth, naturalHeight } = e.currentTarget;
    const aspect = naturalWidth / naturalHeight;
    const screenW = window.innerWidth;
    
    let w = screenW;
    let h = screenW / aspect;
    
    // Ensure the default image size covers the crop circle out-of-the-box
    if (w < cropSize) {
      w = cropSize;
      h = cropSize / aspect;
    }
    if (h < cropSize) {
      h = cropSize;
      w = cropSize * aspect;
    }
    
    setImgSize({ w, h });
    
    // Rest positions
    x.set(0);
    y.set(0);
    scale.set(1);
  };

  return (
    <div className="h-[100dvh] bg-black text-white flex flex-col fixed inset-0 overflow-hidden touch-none" {...bind()}>
      {/* Top Bar */}
      <div className="flex items-center justify-center pt-14 pb-4 w-full bg-black shrink-0 relative z-20">
        <span className="font-semibold text-lg">Crop</span>
      </div>

      {/* Image Container */}
      <div className="flex-1 flex items-center justify-center relative select-none bg-black overflow-hidden z-10 w-full">
        
        {/* Blurred & Darkened Background Image */}
        {imgSize.w > 0 && (
          <>
            {/* 1. Base Image (moved by user) */}
            <motion.img 
              src={imageUrl} 
              className="absolute max-w-none origin-center pointer-events-none"
              style={{ 
                width: imgSize.w, 
                height: imgSize.h,
                x, 
                y, 
                scale 
              }}
              draggable={false}
            />

            {/* 2. Base Dark Overlay (Interactive State) */}
            <div className="absolute inset-0 pointer-events-none bg-black/60" />

            {/* 3. Idle Overlay (Blur + Extra Darkness) */}
            <motion.div
              className="absolute inset-0 pointer-events-none bg-black/40 backdrop-blur-[16px]"
              initial={{ opacity: 1 }}
              animate={{ opacity: isIdle ? 1 : 0 }}
              transition={{ duration: 0.3, ease: 'easeInOut' }}
            />

            {/* 4. Clear Center Circle Config */}
            <div 
              className="absolute inset-0 flex items-center justify-center pointer-events-none"
              style={{
                 clipPath: `circle(${cropSize / 2}px at center)`,
                 WebkitClipPath: `circle(${cropSize / 2}px at center)`
              }}
            >
              <motion.img 
                src={imageUrl} 
                className="absolute max-w-none origin-center pointer-events-none"
                style={{ 
                  width: imgSize.w, 
                  height: imgSize.h,
                  x, 
                  y, 
                  scale 
                }}
                draggable={false}
              />
            </div>
          </>
        )}

        {/* Border stroke for the circle */}
        <div 
           className="absolute pointer-events-none border border-white/50 rounded-full"
           style={{
              width: cropSize,
              height: cropSize,
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)'
           }}
        />

        {/* Hidden original image just to ping natural size */}
        <img 
          src={imageUrl} 
          className="hidden" 
          onLoad={onImageLoad}
          alt="Hidden src for size calculation"
        />
      </div>

      {/* Bottom Bar */}
      <div className="px-5 pt-4 flex items-center justify-between gap-4 w-full bg-black shrink-0 pb-6 relative z-20">
        <button 
          onClick={onCancel}
          className="flex-1 py-3.5 bg-[#1c1c1e] rounded-full font-semibold text-white/90 hover:bg-zinc-800 transition-colors"
        >
          Cancel
        </button>
        <button 
          onClick={onSave}
          className="flex-1 py-3.5 bg-[#ff3b6a] rounded-full font-semibold text-white hover:bg-[#e0315a] transition-colors"
        >
          Save
        </button>
      </div>
    </div>
  );
}

