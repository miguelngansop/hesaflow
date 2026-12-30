import React, { useCallback, useState } from 'react';
import { ArrowLeft, Braces, FlaskConical, ListChecks, Lock, Table as TableIcon, type LucideIcon } from 'lucide-react';
import { errorMessage } from '../../lib/errors';
import { plural } from '../../lib/text';
import { templateService, type TrialExtraction } from '../../services/templateService';
import type { DocumentTemplate } from '../../types/template';
import type { HighlightRequest } from '../document/documentHighlight';
import SaveIndicator from '../ui/SaveIndicator';
import SplitView from '../ui/SplitView';
import DocumentPanel, { type SampleDocument } from './DocumentPanel';
import FieldList from './FieldList';
import SchemaJson from './SchemaJson';
import SuggestionPanel, { type Notice } from './SuggestionPanel';
import TrialPanel from './TrialPanel';
import { useTemplateDraft } from './useTemplateDraft';

type Tab = 'fields' | 'table' | 'trial' | 'json';

const DEFAULT_COLUMN_WIDTH = 120;

/** Negative ids mark the fields the server has not numbered yet. */
let lastLocalId = 0;
const nextLocalId = () => --lastLocalId;

interface TemplateStudioProps {
  template: DocumentTemplate;
  onBack: () => void;
}

/** Template editor: a sample document on the left, the fields to read on the right. */
const TemplateStudio: React.FC<TemplateStudioProps> = ({ template, onBack }) => {
  const { draft, setDraft, reset, save, status, error: saveError } = useTemplateDraft(template);
  const [tab, setTab] = useState<Tab>('fields');
  const [sample, setSample] = useState<SampleDocument | null>(null);
  const [highlight, setHighlight] = useState<HighlightRequest | null>(null);

  const [isSuggesting, setIsSuggesting] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [isTrying, setIsTrying] = useState(false);
  const [trial, setTrial] = useState<TrialExtraction | null>(null);
  const [trialError, setTrialError] = useState<string | null>(null);

  const isReadOnly = template.is_system || isSuggesting;

  const changeDocument = useCallback((document: SampleDocument | null) => {
    setSample(document);
    setHighlight(null);
    setNotice(null);
    setTrial(null);
    setTrialError(null);
  }, []);

  const suggestFields = async (prompt: string) => {
    if (!sample) return;
    setIsSuggesting(true);
    setNotice(null);
    try {
      // The server adds the suggestions to the saved template: it must be up to date.
      if (!(await save())) throw new Error("Le modèle n'a pas pu être enregistré avant la lecture.");
      const { fields_count, table_fields_count } = await templateService.suggestFields(
        draft.id,
        sample.fileId,
        prompt,
      );
      reset(await templateService.get(draft.id));
      const count = fields_count + table_fields_count;
      setNotice({
        kind: 'success',
        text: count ? `${plural(count, 'champ ajouté', 'champs ajoutés')}.` : 'Aucun champ supplémentaire trouvé.',
      });
    } catch (reason) {
      setNotice({ kind: 'error', text: errorMessage(reason, "La lecture du document a échoué.") });
    } finally {
      setIsSuggesting(false);
    }
  };

  const tryTemplate = async () => {
    if (!sample) return;
    setIsTrying(true);
    setTrialError(null);
    setHighlight(null);
    try {
      if (!(await save())) throw new Error("Le modèle n'a pas pu être enregistré avant la lecture.");
      setTrial(await templateService.tryExtraction(draft.id, sample.file));
    } catch (reason) {
      setTrialError(errorMessage(reason, 'La lecture du document a échoué.'));
    } finally {
      setIsTrying(false);
    }
  };

  const tabs: Array<{ id: Tab; label: string; icon: LucideIcon; count?: number }> = [
    { id: 'fields', label: 'Champs', icon: ListChecks, count: draft.fields.length },
    { id: 'table', label: 'Tableau', icon: TableIcon, count: draft.table_fields.length },
    { id: 'trial', label: 'Essai', icon: FlaskConical },
    { id: 'json', label: 'JSON', icon: Braces },
  ];

  return (
    <div className="flex h-screen min-w-0 flex-col bg-white dark:bg-slate-900">
      <header className="flex h-14 flex-shrink-0 items-center gap-2 border-b border-slate-200 pl-12 pr-4 dark:border-slate-700 md:pl-3">
        <button
          onClick={onBack}
          title="Retour aux modèles"
          aria-label="Retour aux modèles"
          className="flex-shrink-0 rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:text-gray-500 dark:hover:bg-slate-800 dark:hover:text-gray-200"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <input
          aria-label="Nom du modèle"
          value={draft.name}
          maxLength={255}
          readOnly={isReadOnly}
          onChange={event => setDraft(previous => ({ ...previous, name: event.target.value }))}
          className="w-full min-w-0 max-w-sm rounded-md border border-transparent bg-transparent px-2 py-1 text-sm font-semibold text-slate-900 hover:border-slate-200 focus:border-blue-500 focus:outline-none dark:text-gray-100 dark:hover:border-slate-700"
        />
        <div className="ml-auto flex min-w-0 items-center gap-4">
          {template.is_system ? (
            <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-gray-400">
              <Lock className="h-3.5 w-3.5" />
              Modèle fourni, en lecture seule
            </span>
          ) : (
            <>
              <SaveIndicator status={status} error={saveError} />
              <button
                onClick={() => void save()}
                disabled={status !== 'dirty' && status !== 'error'}
                className="rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-blue-600 dark:hover:bg-blue-700"
              >
                Enregistrer
              </button>
            </>
          )}
        </div>
      </header>

      <SplitView
        main={<DocumentPanel onDocumentChange={changeDocument} isReading={isSuggesting || isTrying} highlight={highlight} />}
        aside={
          <>
            <nav className="scrollbar-hide flex flex-shrink-0 gap-1 overflow-x-auto border-b border-slate-200 px-4 pt-3 dark:border-slate-700">
              {tabs.map(({ id, label, icon: Icon, count }) => (
                <button
                  key={id}
                  onClick={() => {
                    setTab(id);
                    setHighlight(null);
                  }}
                  aria-current={tab === id ? 'page' : undefined}
                  className={`-mb-px inline-flex flex-shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
                    tab === id
                      ? 'border-blue-600 text-blue-700 dark:text-blue-400'
                      : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-gray-400 dark:hover:text-gray-100'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                  {Boolean(count) && (
                    <span className="rounded-full bg-slate-100 px-1.5 text-[11px] font-semibold tabular-nums text-slate-500 dark:bg-slate-800 dark:text-gray-400">
                      {count}
                    </span>
                  )}
                </button>
              ))}
            </nav>

            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              {(tab === 'fields' || tab === 'table') && !template.is_system && (
                <SuggestionPanel
                  filename={sample?.file.name ?? null}
                  isRunning={isSuggesting}
                  notice={notice}
                  onRun={suggestFields}
                />
              )}
              {tab === 'fields' && (
                <FieldList
                  key="fields"
                  items={draft.fields}
                  emptyMessage="Aucun champ. Ajoutez-en un, ou demandez une proposition à partir d'un document."
                  addLabel="Ajouter un champ"
                  readOnly={isReadOnly}
                  create={field => ({ ...field, id: nextLocalId(), order_index: draft.fields.length })}
                  onChange={fields => setDraft(previous => ({ ...previous, fields }))}
                />
              )}
              {tab === 'table' && (
                <FieldList
                  key="table"
                  items={draft.table_fields}
                  emptyMessage="Aucune colonne. Ajoutez-en si le document contient des lignes, comme des articles."
                  addLabel="Ajouter une colonne"
                  readOnly={isReadOnly}
                  create={column => ({
                    ...column,
                    id: nextLocalId(),
                    width: DEFAULT_COLUMN_WIDTH,
                    order_index: draft.table_fields.length,
                  })}
                  onChange={table_fields => setDraft(previous => ({ ...previous, table_fields }))}
                />
              )}
              {tab === 'trial' && (
                <TrialPanel
                  template={draft}
                  filename={sample?.file.name ?? null}
                  isRunning={isTrying}
                  result={trial}
                  error={trialError}
                  onRun={tryTemplate}
                  onHover={setHighlight}
                />
              )}
              {tab === 'json' && <SchemaJson template={draft} />}
            </div>
          </>
        }
      />
    </div>
  );
};

export default TemplateStudio;
