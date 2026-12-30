import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, ClipboardCheck, Download, FileText, Upload } from 'lucide-react';
import { useSnackbar } from '../../contexts/SnackbarContext';
import { useStoredColumns } from '../../hooks/useStoredColumns';
import { csvBlob } from '../../lib/csv';
import { errorMessage } from '../../lib/errors';
import { EXTRACTION_STATUS } from '../../lib/extractionStatus';
import { plural } from '../../lib/text';
import { downloadDocument, saveBlob } from '../../services/fileService';
import type { ExtractionStatus, InstanceExtraction, InstanceModel } from '../../types/instance';
import Button from '../ui/Button';
import ConfirmModal from '../ui/ConfirmModal';
import EmptyState from '../ui/EmptyState';
import IndeterminateBar from '../ui/IndeterminateBar';
import Pagination from '../ui/Pagination';
import StatCard from '../ui/StatCard';
import { controlClass } from '../ui/styles';
import { DEFAULT_COLUMNS, DOCUMENT_COLUMNS, fieldColumns } from './columns';
import ColumnSelector from './ColumnSelector';
import ExtractionTable from './ExtractionTable';
import TableModal from './TableModal';

const PER_PAGE = 10;

const CARDS: Array<{ status: ExtractionStatus; label: string; color: string }> = [
  { status: 'completed', label: 'Terminées', color: 'bg-emerald-500' },
  { status: 'invalid', label: 'À vérifier', color: 'bg-amber-500' },
  { status: 'processing', label: 'En cours', color: 'bg-blue-500' },
  { status: 'error', label: 'Erreurs', color: 'bg-red-500' },
];

interface ExtractionsTabProps {
  instance: InstanceModel;
  extractions: InstanceExtraction[];
  error: string | null;
  onDelete: (extractionId: number) => Promise<void>;
  onNewExtraction: () => void;
}

const ExtractionsTab: React.FC<ExtractionsTabProps> = ({ instance, extractions, error, onDelete, onNewExtraction }) => {
  const navigate = useNavigate();
  const { showSuccess, showError } = useSnackbar();
  const [status, setStatus] = useState<ExtractionStatus | ''>('');
  const [page, setPage] = useState(1);
  const [selectedKeys, setSelectedKeys] = useStoredColumns(instance.id, DEFAULT_COLUMNS);
  const [tableOf, setTableOf] = useState<InstanceExtraction | null>(null);
  const [toDelete, setToDelete] = useState<InstanceExtraction | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const ownColumns = useMemo(() => fieldColumns(instance.fields ?? [], extractions), [instance.fields, extractions]);
  const visibleColumns = [...DOCUMENT_COLUMNS, ...ownColumns].filter(column => selectedKeys.includes(column.key));

  const filtered = status ? extractions.filter(e => e.status === status) : extractions;
  // Deleting the last row of the last page must not leave an empty page.
  const currentPage = Math.min(page, Math.max(1, Math.ceil(filtered.length / PER_PAGE)));
  const rows = filtered.slice((currentPage - 1) * PER_PAGE, currentPage * PER_PAGE);
  const countOf = (wanted: ExtractionStatus) => extractions.filter(e => e.status === wanted).length;
  const processingCount = countOf('processing');
  const firstToReview = extractions.find(e => e.status === 'invalid');

  const openReview = (extraction: InstanceExtraction) =>
    navigate(`/instances/${instance.id}/extractions/${extraction.id}/validate`);

  const exportCsv = () => {
    const columns = [...DOCUMENT_COLUMNS, ...ownColumns];
    const lines = filtered.map(extraction => columns.map(column => column.value(extraction)));
    saveBlob(csvBlob(columns.map(column => column.label), lines), `${instance.name}.csv`);
  };

  const download = ({ file_id, filename }: InstanceExtraction) =>
    downloadDocument(file_id, filename).catch((reason: unknown) => showError(errorMessage(reason)));

  const confirmDelete = async () => {
    if (!toDelete) return;
    setIsDeleting(true);
    try {
      await onDelete(toDelete.id);
      showSuccess(`« ${toDelete.filename} » supprimé.`);
      setToDelete(null);
    } catch (reason) {
      showError(errorMessage(reason, "Impossible de supprimer l'extraction."));
    } finally {
      setIsDeleting(false);
    }
  };

  if (error) return <EmptyState icon={AlertTriangle} title="Chargement impossible" message={error} />;
  if (extractions.length === 0) {
    return (
      <EmptyState
        icon={Upload}
        title="Aucun document"
        message="Envoyez un premier document : ses champs seront lus et affichés ici."
        action={
          instance.status !== 'inactive' && (
            <Button icon={Upload} onClick={onNewExtraction}>
              Envoyer un document
            </Button>
          )
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5 lg:gap-4">
        <StatCard label="Documents" value={extractions.length} icon={FileText} color="bg-slate-800 dark:bg-slate-700" />
        {CARDS.map(({ status: id, label, color }) => (
          <StatCard key={id} label={label} value={countOf(id)} icon={EXTRACTION_STATUS[id].icon} color={color} />
        ))}
      </div>

      <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-700 sm:px-6">
          <h2 className="font-semibold text-slate-900 dark:text-gray-100">Documents reçus</h2>
          <div className="flex flex-wrap items-center gap-2">
            {firstToReview && (
              <Button variant="accent" icon={ClipboardCheck} onClick={() => openReview(firstToReview)}>
                Vérifier
              </Button>
            )}
            <ColumnSelector
              groups={[
                { title: 'Document', columns: DOCUMENT_COLUMNS },
                { title: 'Champs lus', columns: ownColumns },
              ]}
              selected={selectedKeys}
              onChange={setSelectedKeys}
            />
            <select
              aria-label="Statut"
              value={status}
              onChange={event => {
                setStatus(event.target.value as ExtractionStatus | '');
                setPage(1);
              }}
              className={controlClass}
            >
              <option value="">Tous les statuts</option>
              {Object.entries(EXTRACTION_STATUS).map(([id, { label }]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
            <Button variant="secondary" icon={Download} onClick={exportCsv} disabled={filtered.length === 0}>
              Exporter
            </Button>
          </div>
        </header>

        {processingCount > 0 && (
          <div className="border-b border-slate-200 px-4 py-2 dark:border-slate-700 sm:px-6">
            <IndeterminateBar label={`${plural(processingCount, 'document')} en cours de lecture`} />
          </div>
        )}

        {rows.length > 0 ? (
          <ExtractionTable
            extractions={rows}
            columns={visibleColumns}
            onReview={openReview}
            onShowTable={setTableOf}
            onDownload={download}
            onDelete={setToDelete}
          />
        ) : (
          <p className="py-12 text-center text-sm text-slate-500 dark:text-gray-400">Aucun document avec ce statut.</p>
        )}
        <Pagination page={currentPage} perPage={PER_PAGE} total={filtered.length} onChange={setPage} />
      </section>

      {tableOf && <TableModal instance={instance} extraction={tableOf} onClose={() => setTableOf(null)} />}
      {toDelete && (
        <ConfirmModal
          title="Supprimer l'extraction ?"
          busy={isDeleting}
          onConfirm={confirmDelete}
          onCancel={() => setToDelete(null)}
        >
          « {toDelete.filename} » et les données lues seront supprimés.
        </ConfirmModal>
      )}
    </div>
  );
};

export default ExtractionsTab;
