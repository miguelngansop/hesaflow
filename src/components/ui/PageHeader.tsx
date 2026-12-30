import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface PageHeaderProps {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  /** Main button of the page. */
  action?: React.ReactNode;
}

const PageHeader: React.FC<PageHeaderProps> = ({ icon: Icon, title, subtitle, action }) => (
  <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-slate-700 dark:bg-slate-900/95">
    <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 py-4 pl-14 pr-4 md:pl-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-slate-900 to-slate-700">
          <Icon className="h-5 w-5 text-white" />
        </span>
        <div className="min-w-0">
          <h1 className="truncate text-lg font-medium text-slate-900 dark:text-gray-100 sm:text-xl">{title}</h1>
          <p className="hidden text-sm text-slate-500 dark:text-gray-400 sm:block">{subtitle}</p>
        </div>
      </div>
      {action}
    </div>
  </header>
);

export default PageHeader;
