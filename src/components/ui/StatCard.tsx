import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon: LucideIcon;
  /** Tailwind classes of the icon's background. */
  color: string;
}

const StatCard: React.FC<StatCardProps> = ({ label, value, hint, icon: Icon, color }) => (
  <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
    <div>
      <p className="mb-1 text-sm font-medium text-slate-500 dark:text-gray-400">{label}</p>
      <p className="text-xl font-semibold tabular-nums text-slate-900 dark:text-gray-100">{value}</p>
      {hint && <p className="mt-1 hidden text-xs text-slate-500 dark:text-gray-400 sm:block">{hint}</p>}
    </div>
    <span className={`flex h-10 w-10 items-center justify-center rounded-lg ${color}`}>
      <Icon className="h-5 w-5 text-white" />
    </span>
  </div>
);

export default StatCard;
