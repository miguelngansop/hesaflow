import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Play, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const RATIO = 16 / 9;

/** The 40 second presentation, in the displayed language. */
const useVideoFiles = () => {
  const { i18n } = useTranslation();
  const base = `/video/hesaflow-${i18n.language.startsWith('en') ? 'en' : 'fr'}`;
  return { src: `${base}.mp4`, poster: `${base}-poster.jpg` };
};

/** Largest width that keeps the whole video on screen, next to `reserved` other content. */
const fitToScreen = (reserved: string) => ({ maxWidth: `max(15rem, calc((100svh - ${reserved}) * ${RATIO}))` });

/** Video in the page. The controls appear with the first play: they would hide the poster. */
export const InlineProductVideo: React.FC = () => {
  const { t } = useTranslation();
  const { src, poster } = useVideoFiles();
  const [isStarted, setIsStarted] = useState(false);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => setIsStarted(false), [src]);

  return (
    <div
      className="relative mx-auto overflow-hidden rounded-2xl bg-slate-950 shadow-2xl shadow-black/40 ring-1 ring-white/10"
      style={fitToScreen('8rem')}
    >
      <video
        ref={video}
        key={src}
        src={src}
        poster={poster}
        controls={isStarted}
        playsInline
        preload="metadata"
        onPlay={() => setIsStarted(true)}
        className="aspect-video w-full"
      />
      {!isStarted && (
        <button
          type="button"
          onClick={() => video.current?.play()}
          aria-label={t('landing.hero.watchVideo')}
          className="group absolute inset-0 flex items-center justify-center focus-visible:outline-none"
        >
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-600 text-white shadow-2xl shadow-black/50 transition-transform group-hover:scale-105 group-focus-visible:ring-4 group-focus-visible:ring-white sm:h-20 sm:w-20">
            <Play className="h-7 w-7 translate-x-0.5 fill-current sm:h-8 sm:w-8" />
          </span>
        </button>
      )}
    </div>
  );
};

/** The same video above the page, played at once. */
export const ProductVideoDialog: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { t } = useTranslation();
  const { src, poster } = useVideoFiles();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('landing.hero.watchVideo')}
      onClick={onClose}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm sm:p-6"
    >
      <div className="w-full" style={fitToScreen('6.5rem')} onClick={event => event.stopPropagation()}>
        <button
          autoFocus
          onClick={onClose}
          className="mb-3 ml-auto flex items-center gap-1.5 text-sm text-white/70 transition-colors hover:text-white"
        >
          {t('common.close')}
          <X className="h-5 w-5" />
        </button>
        <video
          src={src}
          poster={poster}
          controls
          autoPlay
          playsInline
          className="aspect-video w-full rounded-2xl bg-black ring-1 ring-white/10"
        />
      </div>
    </div>,
    document.body,
  );
};
