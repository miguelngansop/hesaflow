import React from 'react';
import { motion } from 'framer-motion';

const FADE_OUT =
  'linear-gradient(to bottom, black 45%, rgba(0,0,0,0.85) 62%, rgba(0,0,0,0.45) 78%, rgba(0,0,0,0.15) 90%, transparent 100%)';

/** Inline noise, so that the dark gradient does not show bands. */
const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;

/** Decorative dark band behind the title of the public pages. */
const DarkHeroBand: React.FC<{ heightClass?: string }> = ({ heightClass = 'h-[34rem]' }) => (
  <div
    aria-hidden
    className={`pointer-events-none absolute inset-x-0 top-0 ${heightClass} overflow-hidden`}
    style={{ maskImage: FADE_OUT, WebkitMaskImage: FADE_OUT }}
  >
    <div className="absolute inset-0 bg-slate-950" />
    <motion.div
      animate={{ opacity: [0.3, 0.5, 0.3] }}
      transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
      className="absolute -top-56 left-1/2 h-[44rem] w-[64rem] -translate-x-1/2 rounded-full blur-3xl"
      style={{
        background:
          'radial-gradient(closest-side, rgba(59,130,246,0.35), rgba(37,99,235,0.12) 55%, transparent 75%)',
      }}
    />
    <div
      className="absolute inset-0 opacity-[0.07] mix-blend-soft-light"
      style={{ backgroundImage: GRAIN, backgroundSize: '180px 180px' }}
    />
  </div>
);

export default DarkHeroBand;
