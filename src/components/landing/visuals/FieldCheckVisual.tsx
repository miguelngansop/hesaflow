import React from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import StatusPill from './StatusPill';
import { useCycle } from './useCycle';

const FIELDS = [
  { key: 'number', value: 'F-2041', ok: true },
  { key: 'total', value: '1 892,49 $', ok: true },
  { key: 'dueDate', value: '…', ok: false },
];

/** Fields checked one after the other; the last one needs a person. */
const FieldCheckVisual: React.FC = () => {
  const { t } = useTranslation();
  const step = useCycle(FIELDS.length + 3, 1300);

  return (
    <div className="space-y-2">
      {FIELDS.map(({ key, value, ok }, i) => (
        <div
          key={key}
          className="flex h-11 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs dark:border-slate-800 dark:bg-slate-950/40"
        >
          <span className="text-slate-500 dark:text-slate-400">{t(`landing.visuals.fields.${key}`)}</span>
          <span className="h-px min-w-[12px] flex-1 bg-slate-200 dark:bg-slate-700" />
          <span className="font-medium text-slate-700 dark:text-slate-200">{value}</span>
          <span className="flex w-24 justify-end">
            {step > i && (
              <motion.span initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}>
                <StatusPill ok={ok} label={t(ok ? 'landing.visuals.read' : 'landing.visuals.toReview')} />
              </motion.span>
            )}
          </span>
        </div>
      ))}
    </div>
  );
};

export default FieldCheckVisual;
