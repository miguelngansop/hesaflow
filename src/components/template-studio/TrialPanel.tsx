import React from 'react';
import { FlaskConical, Play } from 'lucide-react';
import { displayValue, tableColumns } from '../../lib/extractedData';
import { plural } from '../../lib/text';
import type { TrialExtraction } from '../../services/templateService';
import type { DocumentTemplate } from '../../types/template';
import type { HighlightRequest } from '../document/documentHighlight';
import ExtractedTable from '../document/ExtractedTable';
import ConfidenceBadge from '../ui/ConfidenceBadge';
import IndeterminateBar from '../ui/IndeterminateBar';

interface TrialPanelProps {
  template: DocumentTemplate;
  /** Name of the document to read, when there is one. */
  filename: string | null;
  isRunning: boolean;
  result: TrialExtraction | null;
  error: string | null;
  onRun: () => void;
  onHover: (highlight: HighlightRequest | null) => void;
}

/** Reads the sample document with the current fields, to check them. Nothing is stored. */
const TrialPanel: React.FC<TrialPanelProps> = ({ template, filename, isRunning, result, error, onRun, onHover }) => {
  if (!filename) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 px-6 py-12 text-center dark:border-slate-700">
        <FlaskConical className="mx-auto mb-3 h-6 w-6 text-slate-300 dark:text-gray-600" />
        <p className="text-sm font-medium text-slate-500 dark:text-gray-400">Aucun document à lire</p>
        <p className="mt-1 text-xs text-slate-400 dark:text-gray-500">
          Déposez un document à gauche pour essayer le modèle.
        </p>
      </div>
    );
  }

  const values = Object.entries(result?.extracted_data ?? {}).map(([name, value]) => ({
    name,
    text: displayValue(value),
  }));
  const rows = result?.table_data ?? [];
  const columns = tableColumns(rows, template.table_fields.map(column => column.name));
  const summary = [plural(values.filter(({ text }) => text).length, 'valeur trouvée', 'valeurs trouvées')];
  if (rows.length) summary.push(plural(rows.length, 'ligne'));

  return (
    <>
      <section className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800">
        {isRunning ? (
          <IndeterminateBar label={`Lecture de ${filename}…`} />
        ) : (
          <div className="flex items-center justify-between gap-3">
            {error ? (
              <p role="alert" className="text-xs text-red-600 dark:text-red-400">{error}</p>
            ) : (
              <p className="text-xs text-slate-500 dark:text-gray-400">
                {result ? summary.join(', ') : `Lit ${filename} avec les champs actuels, sans rien enregistrer.`}
              </p>
            )}
            <button
              onClick={onRun}
              className="flex flex-shrink-0 items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-blue-700"
            >
              <Play className="h-3.5 w-3.5" />
              {result ? 'Relancer' : 'Lancer'}
            </button>
          </div>
        )}
      </section>

      {result && !isRunning && (
        <>
          <ul
            onMouseLeave={() => onHover(null)}
            className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700"
          >
            {values.map(({ name, text }) => (
              <li
                key={name}
                onMouseEnter={() =>
                  onHover(text ? { key: `field:${name}`, text, bbox: result.field_locations?.[name] } : null)
                }
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 transition-colors hover:bg-blue-50/70 dark:hover:bg-blue-950/30"
              >
                <span className="w-2/5 flex-shrink-0 truncate text-xs font-medium text-slate-500 dark:text-gray-400">
                  {name}
                </span>
                {text ? (
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="truncate text-sm text-slate-800 dark:text-gray-100" title={text}>{text}</span>
                    <ConfidenceBadge score={result.confidence_scores[name]} />
                  </span>
                ) : (
                  <span className="text-xs text-slate-400 dark:text-gray-500">Non trouvé</span>
                )}
              </li>
            ))}
          </ul>

          {rows.length > 0 && (
            <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
              <ExtractedTable columns={columns} rows={rows} locations={result.table_row_locations} onHover={onHover} />
            </div>
          )}
        </>
      )}
    </>
  );
};

export default TrialPanel;
