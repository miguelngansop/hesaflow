import React from 'react';
import { Code, FileText, UploadCloud } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useCycle } from './useCycle';

const FILES = ['facture-2041.pdf', 'recu-mars.jpg', 'bon-de-livraison.pdf'];

/** The two ways in: files dropped in the app, or a request from another program. */
const UploadVisual: React.FC = () => {
  const { t } = useTranslation();
  const step = useCycle(FILES.length + 3, 800);

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-950/40">
        <div className="mb-3 flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
          <UploadCloud className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          {t('landing.visuals.upload.drop')}
        </div>
        <div className="space-y-1.5">
          {FILES.map((name, i) => (
            <div
              key={name}
              className={`flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 transition-all duration-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 ${
                step >= i ? 'opacity-100' : 'translate-y-1 opacity-0'
              }`}
            >
              <FileText className="h-3.5 w-3.5 text-slate-400" />
              {name}
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 font-mono text-[11px] text-slate-200 dark:bg-slate-950">
        <Code className="h-3.5 w-3.5 flex-shrink-0 text-blue-400" />
        POST /api/instances/7/upload
      </div>
    </div>
  );
};

export default UploadVisual;
