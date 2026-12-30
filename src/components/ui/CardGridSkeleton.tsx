import React from 'react';

/** Placeholder shown while a grid of cards loads. */
const CardGridSkeleton: React.FC<{ count?: number }> = ({ count = 6 }) => (
  <div role="status" aria-label="Chargement" className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className="animate-pulse rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-900">
        <div className="mb-4 flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-slate-200 dark:bg-slate-700" />
          <div className="h-5 w-32 rounded bg-slate-200 dark:bg-slate-700" />
        </div>
        <div className="mb-2 h-4 rounded bg-slate-200 dark:bg-slate-700" />
        <div className="mb-6 h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-700" />
        <div className="h-9 rounded-lg bg-slate-200 dark:bg-slate-700" />
      </div>
    ))}
  </div>
);

export default CardGridSkeleton;
