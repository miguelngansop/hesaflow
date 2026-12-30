import React from 'react';

interface SectionTitleProps {
  badge: string;
  title: string;
  subtitle: string;
  as?: 'h1' | 'h2';
  className?: string;
}

/** Badge, title and introduction of a section of the public pages. */
const SectionTitle: React.FC<SectionTitleProps> = ({ badge, title, subtitle, as: Heading = 'h2', className = '' }) => (
  <div className={`max-w-2xl ${className}`}>
    <div className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 dark:text-blue-400 mb-4">
      <span className="h-1.5 w-1.5 rounded-full bg-blue-600 dark:bg-blue-400" />
      {badge}
    </div>
    <Heading className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white mb-4">
      {title}
    </Heading>
    <p className="text-lg text-slate-600 dark:text-slate-400">{subtitle}</p>
  </div>
);

export default SectionTitle;
