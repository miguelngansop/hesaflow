import React, { useRef, useState } from 'react';
import { UploadCloud } from 'lucide-react';
import { MAX_DOCUMENT_SIZE_MB } from '../../services/fileService';

interface FileDropzoneProps {
  title: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
}

/** Drop documents, or click to choose them. */
const FileDropzone: React.FC<FileDropzoneProps> = ({ title, multiple = false, onFiles }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png"
        multiple={multiple}
        className="hidden"
        onChange={event => {
          onFiles(Array.from(event.target.files ?? []));
          // Lets the same file be chosen again.
          event.target.value = '';
        }}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={event => {
          event.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={event => {
          event.preventDefault();
          setIsDragOver(false);
          onFiles(Array.from(event.dataTransfer.files));
        }}
        className={`w-full rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
          isDragOver
            ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40'
            : 'border-slate-300 hover:border-slate-400 dark:border-slate-600 dark:hover:border-slate-500'
        }`}
      >
        <UploadCloud className="mx-auto mb-3 h-8 w-8 text-blue-600 dark:text-blue-400" />
        <span className="block font-medium text-slate-900 dark:text-gray-100">{title}</span>
        <span className="mt-1 block text-sm text-slate-500 dark:text-gray-400">
          Glissez-déposez ou cliquez. PDF, JPG ou PNG, {MAX_DOCUMENT_SIZE_MB} Mo maximum.
        </span>
      </button>
    </>
  );
};

export default FileDropzone;
