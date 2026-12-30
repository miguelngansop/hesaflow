import React from 'react';

/** For work whose length is unknown: it shows that something runs, not how far it is. */
const IndeterminateBar: React.FC<{ label: string }> = ({ label }) => (
  <div role="status" className="space-y-2.5 py-2">
    <div className="h-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
      <div className="h-full w-1/3 animate-indeterminate rounded-full bg-blue-600" />
    </div>
    <p className="text-xs text-slate-500 dark:text-gray-400">{label}</p>
  </div>
);

export default IndeterminateBar;
