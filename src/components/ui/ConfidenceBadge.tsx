import React from 'react';

const HIGH = 0.8;
const MEDIUM = 0.5;

const colorFor = (score: number): string => {
  if (score >= HIGH) return 'text-emerald-700 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-950/40';
  if (score >= MEDIUM) return 'text-amber-700 bg-amber-50 dark:text-amber-400 dark:bg-amber-950/40';
  return 'text-red-700 bg-red-50 dark:text-red-400 dark:bg-red-950/40';
};

/** Score given by the model, from 0 to 1. Without one, it says so: a score is never guessed. */
const ConfidenceBadge: React.FC<{ score: number | null | undefined }> = ({ score }) =>
  score === null || score === undefined ? (
    <span
      title="Le modèle n'a pas donné de score pour ce champ : à vérifier."
      className="flex-shrink-0 rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 dark:bg-slate-800 dark:text-gray-400"
    >
      Non évalué
    </span>
  ) : (
    <span
      title="Confiance indiquée par le modèle"
      className={`flex-shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${colorFor(score)}`}
    >
      {Math.round(score * 100)} %
    </span>
  );

export default ConfidenceBadge;
