import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface SectionProps {
  icon?: LucideIcon;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  /** Without padding, for tables and lists that touch the border. */
  flush?: boolean;
  children: React.ReactNode;
}

/** Titled block of a screen. */
const Section: React.FC<SectionProps> = ({ icon: Icon, title, subtitle, action, flush = false, children }) => (
  <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-700 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        {Icon && <Icon className="h-5 w-5 flex-shrink-0 text-slate-400 dark:text-slate-500" />}
        <div className="min-w-0">
          <h2 className="font-semibold text-slate-900 dark:text-gray-100">{title}</h2>
          {subtitle && <p className="text-sm text-slate-500 dark:text-gray-400">{subtitle}</p>}
        </div>
      </div>
      {action}
    </header>
    <div className={flush ? '' : 'p-4 sm:p-6'}>{children}</div>
  </section>
);

export default Section;
