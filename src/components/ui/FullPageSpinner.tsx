import React from 'react';

const FullPageSpinner: React.FC = () => (
  <div role="status" aria-label="Chargement" className="min-h-screen flex items-center justify-center bg-slate-100 dark:bg-slate-950">
    <div className="h-8 w-8 rounded-full border-2 border-slate-300 border-t-blue-600 animate-spin" />
  </div>
);

export default FullPageSpinner;
