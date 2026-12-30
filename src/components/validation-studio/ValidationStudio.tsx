import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, CheckCircle2, ChevronLeft, ChevronRight, FileX2, Loader2 } from 'lucide-react';
import { displayValue, splitExtractedData, tableColumns } from '../../lib/extractedData';
import { matchesSearch, plural } from '../../lib/text';
import DocumentCanvas from '../document/DocumentCanvas';
import type { HighlightRequest } from '../document/documentHighlight';
import ExtractedTable from '../document/ExtractedTable';
import EmptyState from '../ui/EmptyState';
import FullPageSpinner from '../ui/FullPageSpinner';
import SaveIndicator from '../ui/SaveIndicator';
import SearchInput from '../ui/SearchInput';
import SplitView from '../ui/SplitView';
import StatusBadge from '../ui/StatusBadge';
import FieldRow from './FieldRow';
import { useDocumentFile } from './useDocumentFile';
import { useReview } from './useReview';

const iconButtonClass =
  'rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30 dark:text-gray-500 dark:hover:bg-slate-800 dark:hover:text-gray-200';

/** Checks an extraction against its document, field by field. */
const ValidationStudio: React.FC = () => {
  const params = useParams();
  const instanceId = Number(params.instanceId);
  const extractionId = Number(params.extractionId);
  const navigate = useNavigate();

  const { extractions, extraction, fields, isLoading, error, saveStatus, saveError, changeField, save } = useReview(
    instanceId,
    extractionId,
  );
  const { file, error: fileError } = useDocumentFile(extraction?.file_id);

  const [search, setSearch] = useState('');
  const [hoveredField, setHoveredField] = useState<string | null>(null);
  const [pinnedField, setPinnedField] = useState<string | null>(null);
  const [hoveredCell, setHoveredCell] = useState<HighlightRequest | null>(null);

  useEffect(() => {
    setHoveredField(null);
    setPinnedField(null);
    setHoveredCell(null);
  }, [extractionId]);

  const highlight = useMemo<HighlightRequest | null>(() => {
    if (hoveredCell) return hoveredCell;
    const field = fields.find(f => f.name === (hoveredField ?? pinnedField));
    if (!field) return null;
    const text = displayValue(field.value);
    return text || field.location ? { key: field.name, text, bbox: field.location } : null;
  }, [fields, hoveredField, pinnedField, hoveredCell]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === 's') {
        event.preventDefault();
        void save(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [save]);

  if (isLoading) return <FullPageSpinner />;
  if (!extraction) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24">
        <EmptyState
          icon={FileX2}
          title="Extraction introuvable"
          message={error ?? "Elle a peut-être été supprimée."}
          action={
            <Link to={`/instances/${instanceId}`} className="text-sm font-medium text-blue-600 hover:underline dark:text-blue-400">
              Retour à l'instance
            </Link>
          }
        />
      </div>
    );
  }

  const position = extractions.indexOf(extraction);
  const openExtraction = (index: number) =>
    navigate(`/instances/${instanceId}/extractions/${extractions[index].id}/validate`);
  /** Leaving with unsaved changes saves them first. */
  const leaveTo = async (open: () => void) => {
    if (saveStatus !== 'dirty' || (await save(false))) open();
  };

  const metadata = extraction.extraction_metadata;
  const { rows } = splitExtractedData(extraction.extracted_data);
  const visibleFields = fields.filter(f => matchesSearch(search, f.name, displayValue(f.value)));
  const validCount = fields.filter(f => f.isValid).length;
  const isPartial = Boolean(metadata?.pages_read && metadata.pages && metadata.pages_read < metadata.pages);
  const isSaving = saveStatus === 'saving';
  const canSave = extraction.status !== 'processing' && fields.length > 0 && !isSaving;

  const renderDocument = () => {
    if (file) {
      return (
        <DocumentCanvas
          key={file.url}
          url={file.url}
          filename={extraction.filename}
          isPdf={file.isPdf}
          highlight={highlight}
        />
      );
    }
    return (
      <div className="flex h-full items-center justify-center bg-slate-50 px-8 text-center text-sm text-slate-500 dark:bg-slate-900 dark:text-gray-400">
        {fileError ? `Document indisponible. ${fileError}` : <Loader2 className="h-6 w-6 animate-spin text-slate-400" />}
      </div>
    );
  };

  return (
    <div className="flex h-screen flex-col bg-white dark:bg-slate-900">
      <header className="flex h-14 flex-shrink-0 items-center gap-3 border-b border-slate-200 pl-12 pr-4 dark:border-slate-700 md:pl-3">
        <button
          onClick={() => leaveTo(() => navigate(`/instances/${instanceId}`))}
          title="Retour à l'instance"
          aria-label="Retour à l'instance"
          className={iconButtonClass}
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <h1 className="truncate text-sm font-semibold text-slate-900 dark:text-gray-100">{extraction.filename}</h1>
        <StatusBadge status={extraction.status} />
        {extractions.length > 1 && (
          <div className="ml-auto flex flex-shrink-0 items-center text-xs tabular-nums text-slate-500 dark:text-gray-400">
            <button
              onClick={() => leaveTo(() => openExtraction(position - 1))}
              disabled={position <= 0}
              title="Extraction précédente"
              aria-label="Extraction précédente"
              className={iconButtonClass}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            {position + 1} / {extractions.length}
            <button
              onClick={() => leaveTo(() => openExtraction(position + 1))}
              disabled={position >= extractions.length - 1}
              title="Extraction suivante"
              aria-label="Extraction suivante"
              className={iconButtonClass}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </header>

      <SplitView
        main={renderDocument()}
        aside={
          <>
            <div className="flex-shrink-0 space-y-2 border-b border-slate-200 px-4 py-3 dark:border-slate-700">
              <SearchInput value={search} onChange={setSearch} placeholder="Rechercher un champ ou une valeur" />
              <div className="flex justify-between text-xs text-slate-500 dark:text-gray-400">
                <span>{plural(fields.length, 'champ')}</span>
                {fields.length > 0 && (
                  <span className={validCount === fields.length ? 'text-emerald-600 dark:text-emerald-400' : ''}>
                    {validCount} sur {fields.length} {validCount > 1 ? 'vérifiés' : 'vérifié'}
                  </span>
                )}
              </div>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              {metadata?.error && (
                <p role="alert" className="flex gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-400">
                  <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" />
                  {metadata.error}
                </p>
              )}
              {isPartial && (
                <p className="flex gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/40 dark:text-amber-400">
                  <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" />
                  Seules les {metadata?.pages_read} premières pages sur {metadata?.pages} ont été lues.
                </p>
              )}

              <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
                {visibleFields.length === 0 && (
                  <li className="py-8 text-center text-xs text-slate-400 dark:text-gray-500">
                    {fields.length ? 'Aucun champ ne correspond à la recherche.' : 'Aucun champ lu.'}
                  </li>
                )}
                {visibleFields.map(field => (
                  <FieldRow
                    key={`${extraction.id}:${field.name}`}
                    field={field}
                    isPinned={pinnedField === field.name}
                    onHover={isHovered => setHoveredField(isHovered ? field.name : null)}
                    onTogglePin={() => setPinnedField(pinned => (pinned === field.name ? null : field.name))}
                    onChange={patch => changeField(field.name, patch)}
                  />
                ))}
              </ul>

              {rows.length > 0 && (
                <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
                  <h2 className="border-b border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-gray-300">
                    Tableau, {plural(rows.length, 'ligne')}
                  </h2>
                  <ExtractedTable
                    columns={tableColumns(rows)}
                    rows={rows}
                    locations={metadata?.table_row_locations}
                    onHover={setHoveredCell}
                  />
                </div>
              )}
            </div>

            <footer className="flex flex-shrink-0 items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 dark:border-slate-700">
              <SaveIndicator status={saveStatus} error={saveError} />
              <div className="flex flex-shrink-0 items-center gap-2">
                <button
                  onClick={() => save(false)}
                  disabled={!canSave || saveStatus === 'idle' || saveStatus === 'saved'}
                  title="Ctrl+S"
                  className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-gray-200 dark:hover:bg-slate-800"
                >
                  Enregistrer
                </button>
                <button
                  onClick={() => save(true)}
                  disabled={!canSave}
                  title="Marque tous les champs comme vérifiés et termine l'extraction"
                  className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-40"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Valider l'extraction
                </button>
              </div>
            </footer>
          </>
        }
      />
    </div>
  );
};

export default ValidationStudio;
