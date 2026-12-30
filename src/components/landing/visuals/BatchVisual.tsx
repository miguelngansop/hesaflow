import React from 'react';
import { useTranslation } from 'react-i18next';
import StatusPill from './StatusPill';
import { useCycle } from './useCycle';

const BATCH_SIZE = 50;
/** Steps with the batch done, before the loop starts again. */
const PAUSE = 25;

/** A batch being read, document after document. */
const BatchVisual: React.FC = () => {
  const { t } = useTranslation();
  const count = Math.min(useCycle(BATCH_SIZE + PAUSE, 90), BATCH_SIZE);

  return (
    <div>
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <div className="text-4xl font-bold tabular-nums tracking-tight text-slate-900 dark:text-white">
            {count}
            <span className="text-xl text-slate-400 dark:text-slate-500"> / {BATCH_SIZE}</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t('landing.visuals.batch.count')}</div>
        </div>
        {count === BATCH_SIZE && <StatusPill ok label={t('landing.visuals.batch.done')} />}
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-blue-600 dark:bg-blue-500"
          style={{ width: `${(count / BATCH_SIZE) * 100}%` }}
        />
      </div>
    </div>
  );
};

export default BatchVisual;
