import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '../lib/errors';
import { templateService } from '../services/templateService';
import type { DocumentTemplate } from '../types/template';

/** Templates of the workspace. */
export function useTemplates() {
  const [templates, setTemplates] = useState<DocumentTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    templateService
      .list()
      .then(setTemplates)
      .catch((reason: unknown) => setError(errorMessage(reason, 'Chargement impossible.')))
      .finally(() => setLoading(false));
  }, []);

  const removeTemplate = useCallback(async (id: number) => {
    await templateService.remove(id);
    setTemplates(previous => previous.filter(template => template.id !== id));
  }, []);

  return { templates, loading, error, removeTemplate };
}
