import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage } from '../../lib/errors';
import { validateDocument } from '../../services/fileService';
import { instanceService, type InstanceUploadResult } from '../../services/instanceService';
import { isFinished, type ExtractionStatus } from '../../types/instance';

export const MAX_BATCH_FILES = 10;

const POLL_INTERVAL_MS = 4000;
/** After that, the batch moves on; the extraction itself goes on on the server. */
const FOLLOW_LIMIT_MS = 10 * 60 * 1000;
const PAUSE_CHECK_MS = 300;

export type BatchFileStatus = 'waiting' | 'uploading' | ExtractionStatus;

export interface BatchFile {
  id: string;
  file: File;
  status: BatchFileStatus;
  error?: string;
  extractionId?: number;
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/** Sends files to an instance, a few at a time, and follows each one until it is read. */
export function useBatchUpload(instanceId: number, onUploaded: (result: InstanceUploadResult) => void) {
  const [files, setFiles] = useState<BatchFile[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  // Read by the running loops, which would only see the values of the render that started them.
  const paused = useRef(false);
  const stopped = useRef(false);
  useEffect(() => {
    stopped.current = false;
    return () => {
      stopped.current = true;
    };
  }, []);

  const update = useCallback((id: string, patch: Partial<BatchFile>) => {
    setFiles(previous => previous.map(f => (f.id === id ? { ...f, ...patch } : f)));
  }, []);

  const addFiles = useCallback((added: File[]) => {
    setFiles(previous => {
      const isKnown = (file: File) => previous.some(f => f.file.name === file.name && f.file.size === file.size);
      const next = added.filter(file => !isKnown(file)).map((file): BatchFile => {
        const problem = validateDocument(file);
        return { id: crypto.randomUUID(), file, status: problem ? 'error' : 'waiting', error: problem ?? undefined };
      });
      return [...previous, ...next].slice(0, MAX_BATCH_FILES);
    });
  }, []);

  const removeFile = useCallback((id: string) => {
    setFiles(previous => previous.filter(f => f.id !== id));
  }, []);

  const processFile = async ({ id, file }: BatchFile) => {
    update(id, { status: 'uploading' });
    try {
      const result = await instanceService.uploadDocument(instanceId, file, 'batch');
      onUploaded(result);
      update(id, { status: 'processing', extractionId: result.extraction_id });

      const deadline = Date.now() + FOLLOW_LIMIT_MS;
      while (!stopped.current && Date.now() < deadline) {
        await sleep(POLL_INTERVAL_MS);
        // A failed poll is ignored: the next one tries again.
        const extraction = await instanceService.getExtraction(instanceId, result.extraction_id).catch(() => null);
        if (extraction && isFinished(extraction.status)) {
          update(id, { status: extraction.status, error: extraction.extraction_metadata?.error });
          return;
        }
      }
    } catch (reason) {
      update(id, { status: 'error', error: errorMessage(reason, "Le document n'a pas pu être envoyé.") });
    }
  };

  const start = async (concurrency: number) => {
    const queue = files.filter(f => f.status === 'waiting');
    setIsRunning(true);
    const work = async () => {
      while (!stopped.current) {
        if (paused.current) {
          await sleep(PAUSE_CHECK_MS);
          continue;
        }
        const next = queue.shift();
        if (!next) return;
        await processFile(next);
      }
    };
    await Promise.all(Array.from({ length: Math.min(concurrency, queue.length) }, work));
    if (!stopped.current) setIsRunning(false);
  };

  const togglePause = () => {
    paused.current = !paused.current;
    setIsPaused(paused.current);
  };

  return { files, isRunning, isPaused, addFiles, removeFile, start, togglePause };
}
