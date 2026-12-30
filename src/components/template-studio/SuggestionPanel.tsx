import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import IndeterminateBar from '../ui/IndeterminateBar';

export interface Notice {
  kind: 'success' | 'error';
  text: string;
}

interface SuggestionPanelProps {
  /** Name of the document to read, when there is one. */
  filename: string | null;
  isRunning: boolean;
  notice: Notice | null;
  onRun: (prompt: string) => void;
}

/** Asks the model to propose fields from the sample document. */
const SuggestionPanel: React.FC<SuggestionPanelProps> = ({ filename, isRunning, notice, onRun }) => {
  const [prompt, setPrompt] = useState('');

  return (
    <section className="space-y-2.5 rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800">
      <h2 className="flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-gray-200">
        <Sparkles className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
        Proposer des champs
      </h2>
      {isRunning ? (
        <IndeterminateBar label="Le modèle lit le document. Cela peut prendre une minute." />
      ) : (
        <>
          <textarea
            rows={2}
            maxLength={2000}
            value={prompt}
            onChange={event => setPrompt(event.target.value)}
            aria-label="Consigne"
            placeholder="Ce que vous voulez extraire (facultatif) : numéro de facture, montant TTC, coordonnées du fournisseur…"
            className="w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-600 dark:bg-slate-900 dark:text-gray-100 dark:placeholder-gray-500"
          />
          <div className="flex items-center justify-between gap-3">
            <p
              className={`text-xs ${
                notice?.kind === 'error'
                  ? 'text-red-600 dark:text-red-400'
                  : notice
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-500 dark:text-gray-400'
              }`}
            >
              {notice?.text ?? (filename ? `À partir de ${filename}` : "Déposez d'abord un document à gauche.")}
            </p>
            <button
              onClick={() => onRun(prompt.trim())}
              disabled={!filename}
              className="flex-shrink-0 rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Proposer
            </button>
          </div>
        </>
      )}
    </section>
  );
};

export default SuggestionPanel;
