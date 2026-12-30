import React from 'react';
import type { LucideIcon } from 'lucide-react';

const COLORS = {
  neutral: 'text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:text-gray-500 dark:hover:bg-slate-800 dark:hover:text-gray-200',
  accent: 'text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/40',
  danger: 'text-slate-400 hover:bg-red-50 hover:text-red-600 dark:text-gray-500 dark:hover:bg-red-950/40',
};

interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon: LucideIcon;
  /** Read by screen readers and shown on hover. */
  label: string;
  color?: keyof typeof COLORS;
}

const IconButton: React.FC<IconButtonProps> = ({ icon: Icon, label, color = 'neutral', className = '', ...props }) => (
  <button
    {...props}
    type="button"
    title={label}
    aria-label={label}
    className={`flex-shrink-0 rounded-lg p-2 transition-colors disabled:cursor-not-allowed disabled:opacity-30 ${COLORS[color]} ${className}`}
  >
    <Icon className="h-4 w-4" />
  </button>
);

export default IconButton;
