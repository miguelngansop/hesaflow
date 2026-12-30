import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FileText, ScanLine, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useCycle } from './useCycle';

const BLUE = 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40';
const GREEN = 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40';
const EVENTS = [
  { key: 'received', icon: FileText, color: BLUE },
  { key: 'extracted', icon: ScanLine, color: GREEN },
  { key: 'validated', icon: ShieldCheck, color: GREEN },
];

/** Steps of a document, the latest on top. */
const ActivityVisual: React.FC = () => {
  const { t } = useTranslation();
  const step = useCycle(EVENTS.length, 2200);
  const ordered = EVENTS.map((_, i) => EVENTS[(i + step) % EVENTS.length]);

  return (
    <div className="space-y-2">
      <AnimatePresence mode="popLayout" initial={false}>
        {ordered.map(({ key, icon: Icon, color }, i) => (
          <motion.div
            key={key}
            layout
            animate={{ opacity: i === 0 ? 1 : 0.55 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 dark:border-slate-800 dark:bg-slate-950/40"
          >
            <div className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg ${color}`}>
              <Icon className="h-3.5 w-3.5" />
            </div>
            <span className="truncate text-xs font-medium text-slate-700 dark:text-slate-200">
              {t(`landing.visuals.activity.${key}`)}
            </span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

export default ActivityVisual;
