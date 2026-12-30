import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, FileText, Loader2, Pause, Play, Trash2, X } from 'lucide-react';
import { canBeReviewed } from '../../lib/extractionStatus';
import { formatFileSize, plural } from '../../lib/text';
import type { InstanceUploadResult } from '../../services/instanceService';
import type { InstanceModel } from '../../types/instance';
import Button from '../ui/Button';
import FileDropzone from '../ui/FileDropzone';
import IconButton from '../ui/IconButton';
import Modal from '../ui/Modal';
import StatusBadge from '../ui/StatusBadge';
import { inputClass, linkClass } from '../ui/styles';
import { MAX_BATCH_FILES, useBatchUpload, type BatchFile, type BatchFileStatus } from './useBatchUpload';

const CONCURRENCY_CHOICES = [1, 2, 3, 5];

const BatchStatus: React.FC<{ status: BatchFileStatus }> = ({ status }) => {
  if (status !== 'waiting' && status !== 'uploading') return <StatusBadge status={status} />;
  const Icon = status === 'waiting' ? Clock : Loader2;
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-gray-300">
      <Icon className={`h-3 w-3 ${status === 'uploading' ? 'animate-spin' : ''}`} />
      {status === 'waiting' ? 'En attente' : 'Envoi'}
    </span>
  );
};

const isActive = ({ status }: BatchFile) => status === 'uploading' || status === 'processing';

interface BatchExtractionModalProps {
  instance: InstanceModel;
  onClose: () => void;
  onUploaded: (result: InstanceUploadResult) => void;
}

const BatchExtractionModal: React.FC<BatchExtractionModalProps> = ({ instance, onClose, onUploaded }) => {
  const { files, isRunning, isPaused, addFiles, removeFile, start, togglePause } = useBatchUpload(
    instance.id,
    onUploaded,
  );
  const [concurrency, setConcurrency] = useState(3);

  const waitingCount = files.filter(f => f.status === 'waiting').length;
  const doneCount = files.filter(f => f.status !== 'waiting' && !isActive(f)).length;

  const close = () => {
    const isLosingFiles = isRunning && waitingCount > 0;
    if (isLosingFiles && !window.confirm('Les documents en attente ne seront pas envoyés. Fermer ?')) return;
    onClose();
  };

  return (
    <Modal onClose={close} labelledBy="batch-title" width="max-w-3xl">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 id="batch-title" className="text-lg font-semibold text-slate-900 dark:text-gray-100">
            Envoyer un lot
          </h2>
          <p className="truncate text-sm text-slate-500 dark:text-gray-400">{instance.name}</p>
        </div>
        <IconButton icon={X} label="Fermer" onClick={close} />
      </div>

      {!isRunning && files.length < MAX_BATCH_FILES && (
        <FileDropzone multiple title={`Choisissez jusqu'à ${MAX_BATCH_FILES} documents`} onFiles={addFiles} />
      )}

      {files.length > 0 && (
        <ul className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
          {files.map(item => (
            <li key={item.id} className="flex items-center gap-3 px-4 py-2.5">
              <FileText className="h-4 w-4 flex-shrink-0 text-slate-400 dark:text-slate-500" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">{item.file.name}</p>
                {item.error ? (
                  <p title={item.error} className="truncate text-xs text-red-600 dark:text-red-400">{item.error}</p>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-gray-400">{formatFileSize(item.file.size)}</p>
                )}
              </div>
              <BatchStatus status={item.status} />
              {item.status !== 'waiting' && item.status !== 'uploading' && canBeReviewed(item.status) && (
                <Link to={`/instances/${instance.id}/extractions/${item.extractionId}/validate`} className={linkClass}>
                  Vérifier
                </Link>
              )}
              {!isRunning && !item.extractionId && (
                <IconButton icon={Trash2} label="Retirer" color="danger" onClick={() => removeFile(item.id)} />
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        {isRunning ? (
          <p role="status" className="text-sm text-slate-500 dark:text-gray-400">
            {isPaused ? 'En pause : les documents déjà envoyés se terminent.' : `${doneCount} sur ${files.length} traités`}
          </p>
        ) : (
          <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-gray-300">
            Documents en même temps
            <select
              value={concurrency}
              onChange={event => setConcurrency(Number(event.target.value))}
              className={`${inputClass} w-auto`}
            >
              {CONCURRENCY_CHOICES.map(count => (
                <option key={count}>{count}</option>
              ))}
            </select>
          </label>
        )}
        <div className="flex gap-3">
          <Button variant="secondary" onClick={close}>
            Fermer
          </Button>
          {isRunning && waitingCount > 0 && (
            <Button variant="secondary" icon={isPaused ? Play : Pause} onClick={togglePause}>
              {isPaused ? 'Reprendre' : 'Mettre en pause'}
            </Button>
          )}
          {!isRunning && (
            <Button variant="accent" icon={Play} onClick={() => start(concurrency)} disabled={waitingCount === 0}>
              Envoyer {waitingCount > 0 && plural(waitingCount, 'document')}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default BatchExtractionModal;
