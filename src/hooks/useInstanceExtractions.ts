import { useCallback, useEffect, useRef, useState } from 'react';
import { useSnackbar } from '../contexts/SnackbarContext';
import { errorMessage } from '../lib/errors';
import { instanceService } from '../services/instanceService';
import { isFinished, type InstanceExtraction } from '../types/instance';

const POLL_INTERVAL_MS = 4000;

/** Extractions of an instance. Those still running are followed until they end. */
export function useInstanceExtractions(instanceId: number) {
  const { showSuccess, showError, showInfo } = useSnackbar();
  const [extractions, setExtractions] = useState<InstanceExtraction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const latestLoad = useRef(0);

  const reload = useCallback(async () => {
    const load = ++latestLoad.current;
    try {
      const loaded = await instanceService.listExtractions(instanceId);
      if (load !== latestLoad.current) return;
      setExtractions(loaded);
      setError(null);
    } catch (reason) {
      if (load === latestLoad.current) setError(errorMessage(reason));
    } finally {
      if (load === latestLoad.current) setIsLoading(false);
    }
  }, [instanceId]);

  useEffect(() => {
    setIsLoading(true);
    void reload();
  }, [reload]);

  useEffect(() => {
    const running = extractions.filter(e => !isFinished(e.status));
    if (running.length === 0) return;
    let stale = false;

    const timer = setTimeout(async () => {
      const results = await Promise.allSettled(running.map(e => instanceService.getExtraction(instanceId, e.id)));
      if (stale) return;
      // A failed poll is ignored: the next one tries again.
      const updates = new Map(results.flatMap(r => (r.status === 'fulfilled' ? [[r.value.id, r.value] as const] : [])));
      for (const { status, filename } of updates.values()) {
        if (status === 'completed') showSuccess(`« ${filename} » est lu.`);
        if (status === 'invalid') showInfo(`« ${filename} » est à vérifier.`);
        if (status === 'error') showError(`« ${filename} » n'a pas pu être lu.`);
      }
      setExtractions(previous => previous.map(e => updates.get(e.id) ?? e));
    }, POLL_INTERVAL_MS);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [extractions, instanceId, showSuccess, showError, showInfo]);

  const removeExtraction = useCallback(
    async (extractionId: number) => {
      await instanceService.removeExtraction(instanceId, extractionId);
      setExtractions(previous => previous.filter(e => e.id !== extractionId));
    },
    [instanceId],
  );

  return { extractions, isLoading, error, reload, removeExtraction };
}
