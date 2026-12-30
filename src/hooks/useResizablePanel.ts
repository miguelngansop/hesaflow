import { useCallback, useEffect, useRef, useState } from 'react';

interface Options {
  initialWidth: number;
  minWidth: number;
  /** Room always left to the other panel. */
  minRemaining: number;
}

/** Width of a right-hand panel that the user can drag. */
export function useResizablePanel({ initialWidth, minWidth, minRemaining }: Options) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(initialWidth);
  const [isResizing, setIsResizing] = useState(false);

  const clamp = useCallback(
    (wanted: number) => {
      const available = (containerRef.current?.clientWidth ?? Infinity) - minRemaining;
      return Math.max(minWidth, Math.min(wanted, available));
    },
    [minWidth, minRemaining],
  );

  useEffect(() => {
    const onResize = () => setWidth(clamp);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [clamp]);

  useEffect(() => {
    if (!isResizing) return;
    const onMove = (event: PointerEvent) => {
      const right = containerRef.current?.getBoundingClientRect().right ?? 0;
      setWidth(clamp(right - event.clientX));
    };
    const onUp = () => setIsResizing(false);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    document.body.classList.add('select-none', 'cursor-col-resize');
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      document.body.classList.remove('select-none', 'cursor-col-resize');
    };
  }, [isResizing, clamp]);

  return {
    containerRef,
    width,
    isResizing,
    startResizing: () => setIsResizing(true),
    resetWidth: () => setWidth(clamp(initialWidth)),
  };
}
