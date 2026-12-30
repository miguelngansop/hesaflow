import React, { useState } from 'react';
import { FileText, X } from 'lucide-react';
import { errorMessage } from '../../lib/errors';
import { formatFileSize } from '../../lib/text';
import { validateDocument } from '../../services/fileService';
import { instanceService, type InstanceUploadResult } from '../../services/instanceService';
import type { InstanceModel } from '../../types/instance';
import Button from '../ui/Button';
import FileDropzone from '../ui/FileDropzone';
import IconButton from '../ui/IconButton';
import IndeterminateBar from '../ui/IndeterminateBar';
import Modal from '../ui/Modal';

interface NewExtractionModalProps {
  instance: InstanceModel;
  onClose: () => void;
  onUploaded: (result: InstanceUploadResult) => void;
}

const NewExtractionModal: React.FC<NewExtractionModalProps> = ({ instance, onClose, onUploaded }) => {
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const chooseFile = ([chosen]: File[]) => {
    if (!chosen) return;
    const problem = validateDocument(chosen);
    setError(problem);
    setFile(problem ? null : chosen);
  };

  const upload = async () => {
    if (!file) return;
    setIsUploading(true);
    setError(null);
    try {
      onUploaded(await instanceService.uploadDocument(instance.id, file));
    } catch (reason) {
      setError(errorMessage(reason, "Le document n'a pas pu être envoyé."));
      setIsUploading(false);
    }
  };

  return (
    <Modal onClose={isUploading ? () => {} : onClose} labelledBy="new-extraction-title" width="max-w-xl">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 id="new-extraction-title" className="text-lg font-semibold text-slate-900 dark:text-gray-100">
            Envoyer un document
          </h2>
          <p className="truncate text-sm text-slate-500 dark:text-gray-400">{instance.name}</p>
        </div>
        <IconButton icon={X} label="Fermer" onClick={onClose} disabled={isUploading} />
      </div>

      {file ? (
        <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-800">
          <FileText className="h-5 w-5 flex-shrink-0 text-blue-600 dark:text-blue-400" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-900 dark:text-gray-100">{file.name}</p>
            <p className="text-xs text-slate-500 dark:text-gray-400">{formatFileSize(file.size)}</p>
          </div>
          {!isUploading && <IconButton icon={X} label="Retirer" onClick={() => setFile(null)} />}
        </div>
      ) : (
        <FileDropzone title="Choisissez un document" onFiles={chooseFile} />
      )}

      {isUploading && <IndeterminateBar label="Envoi du document…" />}
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <div className="mt-6 flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose} disabled={isUploading}>
          Annuler
        </Button>
        <Button variant="accent" onClick={upload} disabled={!file} busy={isUploading}>
          Lire le document
        </Button>
      </div>
    </Modal>
  );
};

export default NewExtractionModal;
