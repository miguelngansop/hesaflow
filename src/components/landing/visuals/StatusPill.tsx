import React from 'react';
import { AlertCircle, Check } from 'lucide-react';

/** Green or amber label, as in the review screen. */
const StatusPill: React.FC<{ ok: boolean; label: string }> = ({ ok, label }) => {
  const Icon = ok ? Check : AlertCircle;
  return (
    <span
      className={`inline-flex flex-shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
        ok
          ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400'
          : 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400'
      }`}
    >
      <Icon className="h-3 w-3" />
      {label}
    </span>
  );
};

export default StatusPill;
