import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, Check, ChevronDown, Play, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { riseItem, stagger } from '../public/motion';
import { ProductVideoDialog } from './ProductVideo';
import { useScrubbedVideo } from './useScrubbedVideo';

const BACKGROUND_VIDEO = '/video/hero-scrub.mp4';
const BENEFITS = ['ownDocuments', 'noCommitment', 'support'];

/**
 * First screen. The section is taller than the window: its content stays in
 * place while the scroll moves the background video, then the text fades out.
 */
const Hero: React.FC = () => {
  const { t } = useTranslation();
  const isStatic = useReducedMotion() ?? false;
  const section = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [isVideoOpen, setIsVideoOpen] = useState(false);

  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end end'] });
  // The browser runs these fades itself: without a value at 1, it would fade back in.
  const opacity = useTransform(scrollYProgress, [0, 0.4, 0.7, 1], [1, 1, 0, 0]);
  const y = useTransform(scrollYProgress, [0, 0.7], [0, -48]);
  const hintOpacity = useTransform(scrollYProgress, [0, 0.1, 1], [1, 0, 0]);
  useScrubbedVideo(video, BACKGROUND_VIDEO, scrollYProgress, !isStatic);

  return (
    <section
      ref={section}
      className={`relative -mt-[68px] bg-slate-950 sm:-mt-[80px] ${isStatic ? '' : 'h-[190vh] sm:h-[210vh]'}`}
    >
      <div
        className={`flex h-[100svh] min-h-[560px] items-center overflow-hidden pb-16 pt-20 sm:py-0 ${
          isStatic ? 'relative' : 'sticky top-0'
        }`}
      >
        <video
          ref={video}
          muted
          playsInline
          poster="/video/hero-poster.jpg"
          className="absolute inset-0 h-full w-full object-cover"
        />
        {/* Darkens the video behind the text, and leaves with it. */}
        <motion.div
          style={isStatic ? undefined : { opacity }}
          className="absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_50%,rgba(2,6,23,0.75),rgba(2,6,23,0.35))]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/50 via-transparent to-slate-950" />

        <motion.div
          style={isStatic ? undefined : { opacity, y }}
          className="relative z-10 mx-auto w-full max-w-3xl px-5 text-center sm:px-8"
        >
          <motion.div variants={stagger} initial="hidden" animate="show">
            <motion.p
              variants={riseItem}
              className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white/90 backdrop-blur sm:mb-8 sm:text-sm"
            >
              <Sparkles className="h-3.5 w-3.5 text-blue-300" />
              {t('landing.hero.audience')}
            </motion.p>
            <motion.h1
              variants={riseItem}
              className="mb-4 text-4xl font-bold leading-[1.1] tracking-tight text-white [text-shadow:0_2px_30px_rgba(0,0,0,0.4)] sm:mb-6 sm:text-5xl lg:text-6xl"
            >
              {t('landing.hero.title')}
            </motion.h1>
            <motion.p
              variants={riseItem}
              className="mx-auto mb-6 max-w-2xl text-base leading-relaxed text-slate-200 sm:mb-9 sm:text-xl"
            >
              {t('landing.hero.subtitle')}
            </motion.p>
            <motion.div
              variants={riseItem}
              className="mb-6 flex flex-col items-center justify-center gap-3 sm:mb-8 sm:flex-row"
            >
              <Link
                to="/demo"
                className="group flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition-colors hover:bg-blue-700 sm:w-auto"
              >
                {t('landing.nav.bookDemo')}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <button
                onClick={() => setIsVideoOpen(true)}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/10 px-6 py-3 font-semibold text-white backdrop-blur transition-colors hover:bg-white/15 sm:w-auto"
              >
                <Play className="h-4 w-4 fill-current" />
                {t('landing.hero.watchVideo')}
              </button>
            </motion.div>
            <motion.ul
              variants={riseItem}
              className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-slate-300"
            >
              {BENEFITS.map(key => (
                <li key={key} className="flex items-center gap-1.5">
                  <Check className="h-4 w-4 flex-shrink-0 text-blue-300" />
                  {t(`landing.benefits.${key}`)}
                </li>
              ))}
            </motion.ul>
          </motion.div>
        </motion.div>

        {!isStatic && (
          <motion.div
            style={{ opacity: hintOpacity }}
            className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-1 text-white/60"
          >
            <span className="text-[10px] uppercase tracking-[0.2em]">{t('landing.hero.scroll')}</span>
            <ChevronDown className="h-4 w-4 animate-bounce" />
          </motion.div>
        )}
      </div>

      {isVideoOpen && <ProductVideoDialog onClose={() => setIsVideoOpen(false)} />}
    </section>
  );
};

export default Hero;
