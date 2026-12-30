import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';

interface Pixel {
  x: number;
  y: number;
  size: number;
  life: number;
  decay: number;
}

const GRID = 4;
const MAX_PIXELS = 900;

/** Pixels that twinkle behind the beam. Drawn on a canvas, off when motion is reduced. */
const PixelTrail: React.FC<{ beamRef: React.RefObject<HTMLDivElement> }> = ({ beamRef }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let pixels: Pixel[] = [];
    let frame = 0;

    const draw = () => {
      frame = requestAnimationFrame(draw);
      const { width, height, top } = canvas.getBoundingClientRect();
      if (!beamRef.current || !width || !height) return;

      const density = window.devicePixelRatio || 1;
      if (canvas.width !== Math.round(width * density) || canvas.height !== Math.round(height * density)) {
        canvas.width = Math.round(width * density);
        canvas.height = Math.round(height * density);
      }

      const beam = beamRef.current.getBoundingClientRect().bottom - top;
      if (beam > 0 && beam < height && pixels.length < MAX_PIXELS) {
        for (let i = 0; i < 22; i++) {
          pixels.push({
            x: Math.random() * width,
            y: beam - Math.random() * 60,
            size: 4 + Math.random() * 6,
            life: 0.6 + Math.random() * 0.4,
            decay: 0.012 + Math.random() * 0.03,
          });
        }
      }

      context.setTransform(density, 0, 0, density, 0, 0);
      context.clearRect(0, 0, width, height);
      context.fillStyle = '#3b82f6';
      pixels = pixels.filter(pixel => (pixel.life -= pixel.decay) > 0);
      for (const { x, y, size, life } of pixels) {
        context.globalAlpha = life * 0.7;
        context.fillRect(Math.round(x / GRID) * GRID, Math.round(y / GRID) * GRID, size, size);
      }
    };

    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [beamRef]);

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />;
};

/** Beam that sweeps the page while the model reads it. */
const ScanOverlay: React.FC = () => {
  const beamRef = useRef<HTMLDivElement>(null);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      className="pointer-events-none absolute inset-0 z-10 overflow-hidden bg-blue-500/[0.04]"
    >
      <PixelTrail beamRef={beamRef} />
      <motion.div
        ref={beamRef}
        className="absolute inset-x-0 h-36 border-b-2 border-blue-500 bg-gradient-to-b from-transparent to-blue-500/15 shadow-[0_4px_24px_rgba(59,130,246,0.5)]"
        initial={{ top: '-30%' }}
        animate={{ top: '115%' }}
        transition={{ duration: 2.4, repeat: Infinity, ease: [0.45, 0.05, 0.55, 0.95] }}
      />
      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-slate-200 bg-white/90 px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm dark:border-slate-700 dark:bg-slate-900/90 dark:text-gray-200">
        <span className="h-2 w-2 animate-pulse rounded-full bg-blue-600" />
        Lecture du document…
      </div>
    </motion.div>
  );
};

export default ScanOverlay;
