import React from 'react';
import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import StatusPill from './StatusPill';
import { useCycle } from './useCycle';

/** A doubtful field, before and after someone checks it. */
const ReviewVisual: React.FC = () => {
  const { t } = useTranslation();
  const isValidated = useCycle(2, 2600) === 1;
  const status = t(isValidated ? 'landing.visuals.review.validated' : 'landing.visuals.toReview');

  return (
    <div className="space-y-3">
      <div
        className={`flex items-center justify-between gap-2 rounded-xl border bg-slate-50 px-3 py-2.5 transition-colors duration-300 dark:bg-slate-950/40 ${
          isValidated ? 'border-emerald-500/50' : 'border-amber-500/50'
        }`}
      >
        <div>
          <div className="text-[11px] text-slate-400 dark:text-slate-500">{t('landing.visuals.fields.total')}</div>
          <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">4 280,00 $</div>
        </div>
        <StatusPill ok={isValidated} label={status} />
      </div>
      <div
        className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold text-white transition-colors duration-300 ${
          isValidated ? 'bg-emerald-500' : 'bg-blue-600'
        }`}
      >
        <Check className="h-3.5 w-3.5" />
        {t(isValidated ? 'landing.visuals.review.validated' : 'landing.visuals.review.validate')}
      </div>
    </div>
  );
};

export default ReviewVisual;
