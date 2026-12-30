import React, { useState } from 'react';
import { Check, FileText, ScanLine } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useCycle } from './useCycle';

const LINES = [
  { key: 'freight', amount: '1 250,00 $' },
  { key: 'fuel', amount: '300,00 $' },
  { key: 'waiting', amount: '96,00 $' },
  { key: 'taxes', amount: '246,49 $' },
];
/** Steps with the whole invoice read, before the loop starts again. */
const PAUSE = 3;

const panelClass = 'rounded-xl border border-slate-200 p-4 dark:border-slate-800';
const titleClass =
  'mb-2.5 flex items-center gap-2 border-b border-slate-200/70 pb-2.5 text-[11px] font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400';
const lineClass =
  'flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-[11px] transition-colors duration-300';

/** The invoice on the left, the same lines as data on the right. Hovering one shows its match. */
const InvoiceLinesVisual: React.FC = () => {
  const { t } = useTranslation();
  const step = useCycle(LINES.length + PAUSE, 900);
  const [hovered, setHovered] = useState<number | null>(null);
  const current = hovered ?? step;

  return (
    <div className="grid items-stretch gap-4 sm:grid-cols-2">
      <div className={`${panelClass} bg-slate-50 dark:bg-slate-950/40`}>
        <div className={titleClass}>
          <FileText className="h-3.5 w-3.5" />
          {t('landing.visuals.invoice.file')}
        </div>
        {LINES.map(({ key, amount }, i) => (
          <div
            key={key}
            onMouseEnter={() => setHovered(i)}
            onMouseLeave={() => setHovered(null)}
            className={`${lineClass} text-slate-600 dark:text-slate-300 ${current === i ? 'bg-blue-600/10' : ''}`}
          >
            <span className="truncate">{t(`landing.visuals.invoice.${key}`)}</span>
            <span className="flex-shrink-0 font-medium">{amount}</span>
          </div>
        ))}
      </div>

      <div className={`${panelClass} bg-white dark:bg-slate-900`}>
        <div className={titleClass}>
          <ScanLine className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
          {t('landing.visuals.invoice.data')}
        </div>
        {LINES.map(({ key, amount }, i) => {
          const isRead = hovered === null ? i <= step : i === hovered;
          return (
            <div key={key} className={lineClass}>
              <span className="truncate text-slate-400 dark:text-slate-500">
                {t(`landing.visuals.invoice.${key}`)}
              </span>
              <span
                className={`flex flex-shrink-0 items-center gap-1 font-semibold text-slate-800 transition-opacity duration-300 dark:text-slate-100 ${
                  isRead ? 'opacity-100' : 'opacity-0'
                }`}
              >
                {amount}
                <Check className="h-3 w-3 text-emerald-500" />
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default InvoiceLinesVisual;
