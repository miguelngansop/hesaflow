import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  message: string;
  action?: React.ReactNode;
}

const EmptyState: React.FC<EmptyStateProps> = ({ icon: Icon, title, message, action }) => (
  <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
    <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800">
      <Icon className="h-6 w-6 text-slate-400 dark:text-slate-500" />
    </span>
    <h3 className="mb-2 text-lg font-medium text-slate-900 dark:text-gray-100">{title}</h3>
    <p className="mx-auto mb-4 max-w-sm text-sm text-slate-500 dark:text-gray-400">{message}</p>
    {action}
  </div>
);

export default EmptyState;
