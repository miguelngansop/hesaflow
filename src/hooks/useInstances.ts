import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '../lib/errors';
import { instanceService } from '../services/instanceService';
import type { InstanceModel } from '../types/instance';

/** Instances of the workspace. */
export function useInstances() {
  const [instances, setInstances] = useState<InstanceModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    instanceService
      .list()
      .then(setInstances)
      .catch((reason: unknown) => setError(errorMessage(reason, 'Chargement impossible.')))
      .finally(() => setLoading(false));
  }, []);

  const removeInstance = useCallback(async (id: number) => {
    await instanceService.remove(id);
    setInstances(previous => previous.filter(instance => instance.id !== id));
  }, []);

  return { instances, loading, error, removeInstance };
}
