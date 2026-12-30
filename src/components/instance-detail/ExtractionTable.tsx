import React from 'react';
import { ClipboardCheck, Download, FileText, Table as TableIcon, Trash2 } from 'lucide-react';
import { splitExtractedData } from '../../lib/extractedData';
import { canBeReviewed } from '../../lib/extractionStatus';
import { formatDateTime } from '../../lib/dates';
import { formatFileSize, plural } from '../../lib/text';
import { isFinished, type InstanceExtraction } from '../../types/instance';
import ConfidenceBadge from '../ui/ConfidenceBadge';
import IconButton from '../ui/IconButton';
import StatusBadge from '../ui/StatusBadge';
import { pageCount, type Column } from './columns';

type RowAction = (extraction: InstanceExtraction) => void;

interface RowActions {
  onReview: RowAction;
  onShowTable: RowAction;
  onDownload: RowAction;
  onDelete: RowAction;
}

interface ExtractionTableProps extends RowActions {
  extractions: InstanceExtraction[];
  columns: Column[];
}

const Actions: React.FC<RowActions & { extraction: InstanceExtraction }> = ({
  extraction,
  onReview,
  onShowTable,
  onDownload,
  onDelete,
}) => (
  <div className="flex justify-end">
    {canBeReviewed(extraction.status) && (
      <IconButton icon={ClipboardCheck} label="Vérifier" color="accent" onClick={() => onReview(extraction)} />
    )}
    {splitExtractedData(extraction.extracted_data).rows.length > 0 && (
      <IconButton icon={TableIcon} label="Voir le tableau" onClick={() => onShowTable(extraction)} />
    )}
    <IconButton icon={Download} label="Télécharger" onClick={() => onDownload(extraction)} />
    <IconButton
      icon={Trash2}
      label="Supprimer"
      color="danger"
      disabled={!isFinished(extraction.status)}
      onClick={() => onDelete(extraction)}
    />
  </div>
);

/** File name, which opens the review when there is something to review. */
const DocumentName: React.FC<{ extraction: InstanceExtraction; onReview: RowAction }> = ({ extraction, onReview }) => {
  const pages = pageCount(extraction);
  return (
    <div className="flex min-w-0 items-center gap-3">
      <FileText className="h-5 w-5 flex-shrink-0 text-slate-400 dark:text-slate-500" />
      <div className="min-w-0">
        {canBeReviewed(extraction.status) ? (
          <button
            onClick={() => onReview(extraction)}
            title={extraction.filename}
            className="block max-w-[280px] truncate font-medium text-slate-900 hover:text-blue-600 dark:text-gray-100 dark:hover:text-blue-400"
          >
            {extraction.filename}
          </button>
        ) : (
          <span title={extraction.filename} className="block max-w-[280px] truncate font-medium text-slate-900 dark:text-gray-100">
            {extraction.filename}
          </span>
        )}
        <span className="text-xs text-slate-500 dark:text-gray-400">
          {formatFileSize(extraction.file_size)}
          {pages !== null && `, ${plural(pages, 'page')}`}
        </span>
      </div>
    </div>
  );
};

const Status: React.FC<{ extraction: InstanceExtraction }> = ({ extraction }) => {
  const { error, confidence_score: score } = extraction.extraction_metadata ?? {};
  return (
    <div className="flex flex-col items-start gap-1">
      <span className="flex items-center gap-1.5">
        <StatusBadge status={extraction.status} />
        {typeof score === 'number' && <ConfidenceBadge score={score} />}
      </span>
      {error && (
        <span title={error} className="max-w-[240px] truncate text-xs text-red-600 dark:text-red-400">
          {error}
        </span>
      )}
    </div>
  );
};

/** Table on a wide screen, cards on a phone. */
const ExtractionTable: React.FC<ExtractionTableProps> = ({ extractions, columns, ...actions }) => {
  const renderCell = (column: Column, extraction: InstanceExtraction) => {
    if (column.key === 'document') return <DocumentName extraction={extraction} onReview={actions.onReview} />;
    if (column.key === 'status') return <Status extraction={extraction} />;
    const text = column.value(extraction);
    return (
      <span title={text} className="block max-w-[220px] truncate">
        {text || <span className="text-slate-300 dark:text-gray-600">—</span>}
      </span>
    );
  };

  return (
    <>
      <ul className="divide-y divide-slate-100 dark:divide-slate-800 lg:hidden">
        {extractions.map(extraction => (
          <li key={extraction.id} className="space-y-2 px-4 py-3">
            <DocumentName extraction={extraction} onReview={actions.onReview} />
            <div className="flex items-center justify-between gap-2">
              <Status extraction={extraction} />
              <span className="text-xs text-slate-500 dark:text-gray-400">{formatDateTime(extraction.created_at)}</span>
            </div>
            <Actions extraction={extraction} {...actions} />
          </li>
        ))}
      </ul>

      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-medium text-slate-500 dark:border-slate-700 dark:bg-slate-800/50 dark:text-gray-400">
              {columns.map(column => (
                <th key={column.key} className="whitespace-nowrap px-4 py-2.5 first:pl-6">
                  {column.label}
                </th>
              ))}
              <th className="px-4 py-2.5 pr-6 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {extractions.map(extraction => (
              <tr key={extraction.id} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50">
                {columns.map(column => (
                  <td key={column.key} className="px-4 py-3 text-slate-700 first:pl-6 dark:text-gray-200">
                    {renderCell(column, extraction)}
                  </td>
                ))}
                <td className="px-4 py-3 pr-6">
                  <Actions extraction={extraction} {...actions} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
};

export default ExtractionTable;
