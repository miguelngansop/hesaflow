import React from 'react';
import { motion } from 'framer-motion';
import { Calculator, Check, Database, FileSpreadsheet, FileText, Zap } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useCycle } from './useCycle';

const DESTINATIONS = [
  { key: 'erp', icon: Database },
  { key: 'accounting', icon: Calculator },
  { key: 'spreadsheet', icon: FileSpreadsheet },
];

/** Dot that travels along a connector. */
const TravelingDot: React.FC<{ delay?: number }> = ({ delay = 0 }) => (
  <div className="relative h-px min-w-[24px] flex-1 bg-slate-200 dark:bg-slate-700">
    <motion.span
      className="absolute top-1/2 h-2 w-2 -translate-y-1/2 rounded-full bg-blue-500"
      animate={{ left: ['0%', '100%'], opacity: [0, 1, 1, 0] }}
      transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut', delay, times: [0, 0.1, 0.9, 1] }}
    />
  </div>
);

/** From the document to the customer's own programs. */
const DeliveryVisual: React.FC = () => {
  const { t } = useTranslation();
  const active = useCycle(DESTINATIONS.length, 1600);

  return (
    <div className="flex flex-col items-stretch gap-3 text-xs font-medium sm:flex-row sm:items-center">
      <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-700 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-200">
        <FileText className="h-4 w-4 text-slate-500 dark:text-slate-400" />
        {t('landing.visuals.delivery.document')}
      </div>
      <TravelingDot />
      <div className="flex items-center gap-2.5 rounded-xl bg-blue-600 px-4 py-3 text-white">
        <Zap className="h-4 w-4" />
        Hesaflow
      </div>
      <TravelingDot delay={0.4} />
      <div className="flex flex-wrap gap-2 sm:flex-col">
        {DESTINATIONS.map(({ key, icon: Icon }, i) => (
          <div
            key={key}
            className={`flex flex-1 items-center gap-2 whitespace-nowrap rounded-lg border px-3 py-2 text-slate-700 transition-colors duration-300 dark:text-slate-200 sm:flex-none ${
              active === i ? 'border-blue-500/60 bg-blue-600/5' : 'border-slate-200 dark:border-slate-700'
            }`}
          >
            <Icon className={`h-3.5 w-3.5 ${active === i ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400'}`} />
            {t(`landing.visuals.delivery.${key}`)}
            <Check className={`ml-auto h-3 w-3 text-emerald-500 ${active === i ? '' : 'invisible'}`} />
          </div>
        ))}
      </div>
    </div>
  );
};

export default DeliveryVisual;
