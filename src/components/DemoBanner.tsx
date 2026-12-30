import React from 'react';

/** Small reminder, on every screen of the app, that the data is not real. At the top on phones, away from the buttons. */
const DemoBanner: React.FC = () => (
  <div className="pointer-events-none fixed left-1/2 top-0 z-40 -translate-x-1/2 whitespace-nowrap rounded-b-md border border-slate-200 bg-white/90 px-2 text-[10px] text-slate-500 shadow-sm backdrop-blur dark:border-slate-700 dark:bg-slate-900/90 dark:text-gray-400 sm:bottom-3 sm:top-auto sm:rounded-full sm:px-3 sm:py-1 sm:text-xs">
    Démo · données d'exemple
  </div>
);

export default DemoBanner;
