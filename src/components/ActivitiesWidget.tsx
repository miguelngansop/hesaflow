import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Activity, X } from 'lucide-react';
import { useActivities } from '../contexts/ActivitiesContext';
import { canBeReviewed } from '../lib/extractionStatus';
import { isFinished } from '../types/instance';
import StatusBadge from './ui/StatusBadge';

/** Floating list of the extractions started from this tab, visible on every screen. */
const ActivitiesWidget: React.FC = () => {
  const navigate = useNavigate();
  const { extractions, processingCount, isWidgetOpen, toggleWidget, dismiss, dismissFinished } = useActivities();

  return (
    <AnimatePresence>
      {isWidgetOpen && (
        <motion.section
          aria-label="Extractions en cours"
          className="fixed bottom-4 right-4 z-[60] w-80 bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-gray-200 dark:border-slate-700 overflow-hidden"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
        >
          <header className="flex items-center gap-2 px-4 py-3 border-b border-gray-200 dark:border-slate-700">
            <Activity className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Extractions en cours</h3>
            <span className="px-2 py-0.5 bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400 text-xs rounded-full">
              {processingCount}
            </span>
            <button
              onClick={toggleWidget}
              aria-label="Fermer"
              className="ml-auto p-1 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </header>

          {extractions.length === 0 ? (
            <p className="px-6 py-10 text-center text-xs text-gray-500 dark:text-gray-400">
              Les documents que vous envoyez apparaîtront ici, avec l'état de leur extraction.
            </p>
          ) : (
            <ul className="max-h-80 overflow-y-auto divide-y divide-gray-100 dark:divide-slate-800">
              {extractions.map(extraction => (
                <li key={extraction.extractionId} className="flex items-start gap-2 px-4 py-3">
                  <button
                    disabled={!canBeReviewed(extraction.status)}
                    onClick={() =>
                      navigate(`/instances/${extraction.instanceId}/extractions/${extraction.extractionId}/validate`)
                    }
                    className="min-w-0 flex-1 text-left enabled:hover:opacity-75"
                  >
                    <span className="block text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                      {extraction.filename}
                    </span>
                    <span className="block text-xs text-gray-500 dark:text-gray-400 truncate mb-1.5">
                      {extraction.instanceName}
                    </span>
                    <StatusBadge status={extraction.status} />
                  </button>
                  {isFinished(extraction.status) && (
                    <button
                      onClick={() => dismiss(extraction.extractionId)}
                      aria-label={`Retirer ${extraction.filename} de la liste`}
                      className="p-1 text-gray-400 dark:text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-800 rounded transition-colors"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}

          {extractions.some(e => isFinished(e.status)) && (
            <button
              onClick={dismissFinished}
              className="w-full py-2.5 text-xs text-gray-600 dark:text-gray-300 border-t border-gray-200 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
            >
              Retirer les extractions terminées
            </button>
          )}
        </motion.section>
      )}
    </AnimatePresence>
  );
};

export default ActivitiesWidget;
