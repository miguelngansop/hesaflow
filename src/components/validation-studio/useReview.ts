import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '../../lib/errors';
import { instanceService } from '../../services/instanceService';
import type { InstanceExtraction } from '../../types/instance';
import type { SaveStatus } from '../ui/SaveIndicator';
import { markAllValid, toReviewFields, toValidationResult, type ReviewField } from './reviewFields';

/** An extraction being checked: its fields, the changes made to them, and saving. */
export function useReview(instanceId: number, extractionId: number) {
  const [extractions, setExtractions] = useState<InstanceExtraction[]>([]);
  const [fields, setFields] = useState<ReviewField[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);

  // The whole list is needed to go from one extraction to the next.
  useEffect(() => {
    let stale = false;
    setIsLoading(true);
    setError(null);
    instanceService
      .listExtractions(instanceId)
      .then(loaded => !stale && setExtractions(loaded))
      .catch((reason: unknown) => !stale && setError(errorMessage(reason)))
      .finally(() => !stale && setIsLoading(false));
    return () => {
      stale = true;
    };
  }, [instanceId]);

  const extraction = extractions.find(e => e.id === extractionId) ?? null;

  useEffect(() => {
    setFields(extraction ? toReviewFields(extraction) : []);
  }, [extraction]);

  useEffect(() => {
    setSaveStatus('idle');
    setSaveError(null);
  }, [extractionId]);

  const changeField = useCallback((name: string, patch: Partial<ReviewField>) => {
    setFields(previous => previous.map(field => (field.name === name ? { ...field, ...patch } : field)));
    setSaveStatus('dirty');
  }, []);

  /** `finalize` also approves every field and completes the extraction. Resolves to `false` on failure. */
  const save = useCallback(
    async (finalize: boolean): Promise<boolean> => {
      if (!extraction) return false;
      setSaveStatus('saving');
      setSaveError(null);
      const reviewed = finalize ? markAllValid(fields) : fields;
      try {
        const updated = await instanceService.updateExtraction(extraction.id, {
          extracted_data: {
            ...extraction.extracted_data,
            ...Object.fromEntries(reviewed.map(field => [field.name, field.value])),
          },
          validation_result: toValidationResult(reviewed),
          ...(finalize && { status: 'completed' as const }),
        });
        setExtractions(previous => previous.map(e => (e.id === updated.id ? updated : e)));
        setSaveStatus('saved');
        return true;
      } catch (reason) {
        setSaveError(errorMessage(reason));
        setSaveStatus('error');
        return false;
      }
    },
    [extraction, fields],
  );

  return { extractions, extraction, fields, isLoading, error, saveStatus, saveError, changeField, save };
}
