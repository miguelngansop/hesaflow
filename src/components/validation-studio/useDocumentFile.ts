import { useEffect, useState } from 'react';
import { errorMessage } from '../../lib/errors';
import { fetchDocument } from '../../services/fileService';

interface LoadedFile {
  url: string;
  isPdf: boolean;
}

/** Downloads a stored document (the request needs the user's token) as a local address. */
export function useDocumentFile(fileId: string | undefined) {
  const [file, setFile] = useState<LoadedFile | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setFile(null);
    setError(null);
    if (!fileId) return;
    let stale = false;
    let url: string | null = null;

    fetchDocument(fileId)
      .then(blob => {
        if (stale) return;
        url = URL.createObjectURL(blob);
        setFile({ url, isPdf: blob.type.includes('pdf') });
      })
      .catch((reason: unknown) => !stale && setError(errorMessage(reason)));
    return () => {
      stale = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [fileId]);

  return { file, error };
}
