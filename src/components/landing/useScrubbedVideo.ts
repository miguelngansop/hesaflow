import { useEffect, type RefObject } from 'react';
import type { MotionValue } from 'framer-motion';

const FPS = 24;
/** The video ends before the section does: its last frame stays on screen for a while. */
const SCROLL_END = 0.82;
/** Part of the remaining distance covered on each frame: smooths the steps of a mouse wheel. */
const CATCH_UP = 0.22;

/**
 * Ties the position of a video to the scroll. Every frame of the file is a key
 * frame and the file is loaded in memory first, so a seek is immediate.
 */
export function useScrubbedVideo(
  ref: RefObject<HTMLVideoElement>,
  src: string,
  progress: MotionValue<number>,
  enabled: boolean,
) {
  useEffect(() => {
    const video = ref.current;
    if (!enabled || !video) return;
    const controller = new AbortController();
    let objectUrl: string | null = null;

    fetch(src, { signal: controller.signal })
      .then(response => response.blob())
      .then(blob => {
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(blob);
        video.src = objectUrl;
      })
      // Not loaded, or page left: the poster stays on screen.
      .catch(() => undefined);

    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [ref, src, enabled]);

  useEffect(() => {
    const video = ref.current;
    if (!enabled || !video) return;
    let position: number | null = null;
    let frame = 0;

    const tick = () => {
      frame = requestAnimationFrame(tick);
      if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || video.seeking) return;
      const target = Math.min(progress.get() / SCROLL_END, 1) * (video.duration - 1 / FPS);
      position = position === null ? target : position + (target - position) * CATCH_UP;
      const time = Math.round(position * FPS) / FPS;
      if (Math.abs(video.currentTime - time) > 1 / (FPS * 2)) video.currentTime = time;
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [ref, progress, enabled]);
}
