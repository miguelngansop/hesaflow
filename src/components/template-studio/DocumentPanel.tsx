import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Trash2, Upload, UploadCloud } from 'lucide-react';
import { errorMessage } from '../../lib/errors';
import { MAX_DOCUMENT_SIZE_MB, uploadDocument, validateDocument } from '../../services/fileService';
import DocumentCanvas from '../document/DocumentCanvas';
import type { HighlightRequest } from '../document/documentHighlight';
import ScanOverlay from './ScanOverlay';

/** Document used to design a template. */
export interface SampleDocument {
  file: File;
  /** Name of the copy stored on the server, which the model reads. */
  fileId: string;
}

interface DocumentPanelProps {
  /** Called with `null` as soon as the current document no longer applies. */
  onDocumentChange: (document: SampleDocument | null) => void;
  isReading: boolean;
  highlight: HighlightRequest | null;
}

interface LocalFile {
  file: File;
  url: string;
}

/** Left side of the studio: drop a document, then look at it. */
const DocumentPanel: React.FC<DocumentPanelProps> = ({ onDocumentChange, isReading, highlight }) => {
  const [local, setLocal] = useState<LocalFile | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  // Answers of an upload that was replaced or removed meanwhile are ignored.
  const currentFile = useRef<File | null>(null);

  useEffect(() => {
    const url = local?.url;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [local]);

  const openFile = async (file: File) => {
    const problem = validateDocument(file);
    setError(problem);
    if (problem) return;

    currentFile.current = file;
    setLocal({ file, url: URL.createObjectURL(file) });
    onDocumentChange(null);
    setIsUploading(true);
    try {
      const { file_id } = await uploadDocument(file);
      if (currentFile.current === file) onDocumentChange({ file, fileId: file_id });
    } catch (reason) {
      if (currentFile.current === file) setError(errorMessage(reason, "Le document n'a pas pu être envoyé."));
    } finally {
      if (currentFile.current === file) setIsUploading(false);
    }
  };

  const removeFile = () => {
    currentFile.current = null;
    setLocal(null);
    setIsUploading(false);
    setError(null);
    onDocumentChange(null);
  };

  const pickFile = () => inputRef.current?.click();

  return (
    <div
      className="flex h-full flex-col"
      onDragOver={event => {
        event.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={event => {
        event.preventDefault();
        setIsDragOver(false);
        const file = event.dataTransfer.files[0];
        if (file) void openFile(file);
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png"
        className="hidden"
        onChange={event => {
          const file = event.target.files?.[0];
          if (file) void openFile(file);
          event.target.value = '';
        }}
      />

      {(local || error) && (
        <div className="flex flex-shrink-0 items-center gap-3 border-b border-slate-200 px-4 py-2 dark:border-slate-700">
          {local && (
            <span className="flex min-w-0 items-center gap-2 rounded-lg border border-blue-100 bg-blue-50 py-1 pl-3 pr-1.5 text-sm font-medium text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-400">
              <span className="max-w-[220px] truncate">{local.file.name}</span>
              {isUploading ? (
                <Loader2 className="m-1 h-3.5 w-3.5 animate-spin" />
              ) : (
                <button
                  onClick={removeFile}
                  title="Retirer le document"
                  aria-label="Retirer le document"
                  className="rounded-md p-1 text-blue-400 transition-colors hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </span>
          )}
          {error && (
            <span role="alert" className="truncate text-xs text-red-600 dark:text-red-400" title={error}>
              {error}
            </span>
          )}
          {local && (
            <button
              onClick={pickFile}
              className="ml-auto flex flex-shrink-0 items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-800 dark:text-gray-400 dark:hover:text-gray-100"
            >
              <Upload className="h-3.5 w-3.5" />
              Changer de document
            </button>
          )}
        </div>
      )}

      <div className="min-h-0 flex-1">
        {local ? (
          <DocumentCanvas
            key={local.url}
            url={local.url}
            filename={local.file.name}
            isPdf={local.file.type === 'application/pdf'}
            highlight={highlight}
            overlay={isReading && <ScanOverlay />}
          />
        ) : (
          <button
            onClick={pickFile}
            className={`flex h-full w-full flex-col items-center justify-center px-8 text-center transition-colors ${
              isDragOver ? 'bg-blue-50 dark:bg-blue-950/40' : 'bg-slate-50 dark:bg-slate-900'
            }`}
          >
            <span className="mb-4 rounded-full border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
              <UploadCloud className={`h-8 w-8 ${isDragOver ? 'text-blue-600' : 'text-slate-400 dark:text-gray-500'}`} />
            </span>
            <span className="mb-1 text-base font-semibold text-slate-900 dark:text-gray-100">
              Déposez un document d'exemple
            </span>
            <span className="text-sm text-slate-500 dark:text-gray-400">
              ou cliquez pour choisir un fichier PDF, JPG ou PNG ({MAX_DOCUMENT_SIZE_MB} Mo maximum)
            </span>
          </button>
        )}
      </div>
    </div>
  );
};

export default DocumentPanel;
