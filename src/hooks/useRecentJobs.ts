import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage } from '../lib/errors';
import { instanceService } from '../services/instanceService';
import { isFinished, type InstanceExtraction } from '../types/instance';

const REFRESH_INTERVAL_MS = 5000;
/** The API lists extractions by instance: only the most active ones are read. */
const MAX_INSTANCES = 10;
const PER_INSTANCE = 30;

export interface Job extends InstanceExtraction {
  instanceName: string;
}

async function loadJobs(): Promise<Job[]> {
  const instances = (await instanceService.list())
    .filter(instance => instance.extraction_count > 0)
    .sort((a, b) => Date.parse(b.last_extraction_date ?? '') - Date.parse(a.last_extraction_date ?? '') || 0)
    .slice(0, MAX_INSTANCES);
  const jobs = await Promise.all(
    instances.map(async ({ id, name }) => {
      const extractions = await instanceService.listLatestExtractions(id, PER_INSTANCE);
      return extractions.map((extraction): Job => ({ ...extraction, instanceName: name }));
    }),
  );
  return jobs.flat().sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
}

/** Latest extractions of every instance, refreshed while one of them runs. */
export function useRecentJobs() {
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const isMounted = useRef(false);

  const refresh = useCallback(async () => {
    try {
      const loaded = await loadJobs();
      if (!isMounted.current) return;
      setJobs(loaded);
      setError(null);
    } catch (reason) {
      if (isMounted.current) setError(errorMessage(reason));
    }
  }, []);

  useEffect(() => {
    isMounted.current = true;
    void refresh();
    return () => {
      isMounted.current = false;
    };
  }, [refresh]);

  useEffect(() => {
    if (!jobs?.some(job => !isFinished(job.status))) return;
    const timer = setTimeout(refresh, REFRESH_INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [jobs, refresh]);

  return { jobs, error, refresh };
}
