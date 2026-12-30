import React from 'react';
import { useResizablePanel } from '../../hooks/useResizablePanel';

interface SplitViewProps {
  main: React.ReactNode;
  aside: React.ReactNode;
}

/** A document next to its data. Side by side on a wide screen, stacked on a narrow one. */
const SplitView: React.FC<SplitViewProps> = ({ main, aside }) => {
  const { containerRef, width, isResizing, startResizing, resetWidth } = useResizablePanel({
    initialWidth: 480,
    minWidth: 340,
    minRemaining: 420,
  });

  return (
    <div ref={containerRef} className="flex min-h-0 flex-1 flex-col lg:flex-row">
      <section className="min-h-[360px] min-w-0 flex-1 lg:min-h-0">{main}</section>
      <div
        role="separator"
        aria-orientation="vertical"
        title="Glisser pour redimensionner, double-cliquer pour réinitialiser"
        onPointerDown={startResizing}
        onDoubleClick={resetWidth}
        className="group hidden w-1.5 shrink-0 cursor-col-resize touch-none justify-center lg:flex"
      >
        <div
          className={`h-full w-px transition-colors ${
            isResizing ? 'bg-blue-500' : 'bg-slate-200 group-hover:bg-blue-400 dark:bg-slate-700'
          }`}
        />
      </div>
      <aside
        style={{ '--aside-width': `${width}px` } as React.CSSProperties}
        className="flex min-h-0 min-w-0 flex-1 flex-col border-t border-slate-200 dark:border-slate-700 lg:w-[var(--aside-width)] lg:flex-none lg:border-t-0"
      >
        {aside}
      </aside>
    </div>
  );
};

export default SplitView;
