import React, { useState } from 'react';
import { Check, Pencil, X } from 'lucide-react';
import { displayValue } from '../../lib/extractedData';
import ConfidenceBadge from '../ui/ConfidenceBadge';
import type { ReviewField } from './reviewFields';

interface FieldRowProps {
  field: ReviewField;
  isPinned: boolean;
  onHover: (isHovered: boolean) => void;
  onTogglePin: () => void;
  onChange: (patch: Partial<ReviewField>) => void;
}

/** One value to check: compare it with the document, correct it, approve it. */
const FieldRow: React.FC<FieldRowProps> = ({ field, isPinned, onHover, onTogglePin, onChange }) => {
  const [draft, setDraft] = useState<string | null>(null);
  const text = displayValue(field.value);

  const applyDraft = (event: React.FormEvent) => {
    event.preventDefault();
    if (draft !== null && draft !== text) onChange({ value: draft, isEdited: true, isValid: true });
    setDraft(null);
  };

  return (
    <li
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      className={`group px-3.5 py-2.5 transition-colors ${
        isPinned ? 'bg-blue-50 dark:bg-blue-950/40' : 'hover:bg-blue-50/50 dark:hover:bg-blue-950/30'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <button
          onClick={onTogglePin}
          aria-pressed={isPinned}
          title={isPinned ? 'Ne plus garder en évidence' : 'Garder en évidence dans le document'}
          className="flex min-w-0 items-baseline gap-2 text-left text-xs"
        >
          <span className="truncate font-medium text-slate-500 dark:text-gray-400">{field.name}</span>
          {field.isEdited && <span className="flex-shrink-0 text-[11px] text-amber-600 dark:text-amber-400">modifié</span>}
          {field.isMissing && !text && (
            <span className="flex-shrink-0 text-[11px] text-red-600 dark:text-red-400">obligatoire, non trouvé</span>
          )}
        </button>
        <div className="flex flex-shrink-0 items-center gap-1.5">
          {!field.isEdited && text && <ConfidenceBadge score={field.confidence} />}
          <button
            onClick={() => onChange({ isValid: !field.isValid })}
            aria-pressed={field.isValid}
            title={field.isValid ? 'Vérifié. Cliquer pour annuler' : 'Marquer comme vérifié'}
            aria-label={`${field.name} vérifié`}
            className={`rounded-md p-1 transition-colors hover:bg-emerald-50 dark:hover:bg-emerald-950/40 ${
              field.isValid
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-slate-300 hover:text-emerald-600 dark:text-gray-600'
            }`}
          >
            <Check className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => setDraft(text)}
            title="Corriger"
            aria-label={`Corriger ${field.name}`}
            className="rounded-md p-1 text-slate-300 transition-colors hover:text-slate-700 group-hover:text-slate-500 dark:text-gray-600 dark:hover:text-gray-200"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {draft === null ? (
        <p
          title={text}
          className={`mt-0.5 truncate text-sm ${text ? 'text-slate-800 dark:text-gray-100' : 'text-slate-300 dark:text-gray-600'}`}
        >
          {text || '—'}
        </p>
      ) : (
        <form onSubmit={applyDraft} className="mt-1.5 flex items-center gap-1.5">
          <input
            autoFocus
            aria-label={field.name}
            value={draft}
            onChange={event => setDraft(event.target.value)}
            onKeyDown={event => event.key === 'Escape' && setDraft(null)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-600 dark:bg-slate-800 dark:text-gray-100"
          />
          <button type="submit" title="Appliquer" aria-label="Appliquer" className="rounded-md p-1.5 text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40">
            <Check className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => setDraft(null)} title="Annuler" aria-label="Annuler" className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 dark:text-gray-500 dark:hover:bg-slate-800">
            <X className="h-4 w-4" />
          </button>
        </form>
      )}
    </li>
  );
};

export default FieldRow;
