import React from 'react';
import { Download, X } from 'lucide-react';
import { csvBlob } from '../../lib/csv';
import { displayValue, splitExtractedData, tableColumns } from '../../lib/extractedData';
import { plural } from '../../lib/text';
import { saveBlob } from '../../services/fileService';
import type { InstanceExtraction, InstanceModel } from '../../types/instance';
import ExtractedTable from '../document/ExtractedTable';
import Button from '../ui/Button';
import IconButton from '../ui/IconButton';
import Modal from '../ui/Modal';

interface TableModalProps {
  instance: InstanceModel;
  extraction: InstanceExtraction;
  onClose: () => void;
}

/** Line items read in a document. */
const TableModal: React.FC<TableModalProps> = ({ instance, extraction, onClose }) => {
  const { rows } = splitExtractedData(extraction.extracted_data);
  const columns = tableColumns(rows, (instance.table_fields ?? []).map(column => column.name));

  const exportCsv = () =>
    saveBlob(
      csvBlob(columns, rows.map(row => columns.map(column => displayValue(row[column])))),
      `${extraction.filename.replace(/\.[^.]+$/, '')}.csv`,
    );

  return (
    <Modal onClose={onClose} labelledBy="table-title" width="max-w-5xl">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 id="table-title" className="truncate text-lg font-semibold text-slate-900 dark:text-gray-100">
            {extraction.filename}
          </h2>
          <p className="text-sm text-slate-500 dark:text-gray-400">{plural(rows.length, 'ligne')}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" icon={Download} onClick={exportCsv}>
            Exporter
          </Button>
          <IconButton icon={X} label="Fermer" onClick={onClose} />
        </div>
      </div>
      <div className="rounded-xl border border-slate-200 dark:border-slate-700">
        <ExtractedTable columns={columns} rows={rows} />
      </div>
    </Modal>
  );
};

export default TableModal;
