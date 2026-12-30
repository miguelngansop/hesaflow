import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage } from '../../lib/errors';
import { templateService } from '../../services/templateService';
import type { DocumentTemplate } from '../../types/template';
import type { SaveStatus } from '../ui/SaveIndicator';
import { serialize, toPayload } from './templatePayload';

const AUTOSAVE_DELAY_MS = 1200;

/** Template being edited, saved on its own shortly after each change. */
export function useTemplateDraft(initial: DocumentTemplate) {
  const [draft, setDraft] = useState(initial);
  const [status, setStatus] = useState<SaveStatus>('idle');
  const [error, setError] = useState<string | null>(null);

  const latest = useRef(initial);
  const savedVersion = useRef(serialize(initial));
  // Saves run one after the other: the server never ends up with an older version.
  const queue = useRef<Promise<boolean>>(Promise.resolve(true));

  /** Saves the latest version if needed. Resolves to `false` when the server refuses it. */
  const save = useCallback((): Promise<boolean> => {
    queue.current = queue.current.then(async () => {
      const template = latest.current;
      const version = serialize(template);
      if (version === savedVersion.current) return true;
      setStatus('saving');
      try {
        await templateService.update(template.id, toPayload(template));
        savedVersion.current = version;
        setError(null);
        setStatus(serialize(latest.current) === version ? 'saved' : 'dirty');
        return true;
      } catch (reason) {
        setError(errorMessage(reason));
        setStatus('error');
        return false;
      }
    });
    return queue.current;
  }, []);

  useEffect(() => {
    latest.current = draft;
    if (serialize(draft) === savedVersion.current) return;
    setStatus('dirty');
    const timer = setTimeout(save, AUTOSAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [draft, save]);

  // Leaving the screen saves what the timer had not saved yet.
  useEffect(() => () => void save(), [save]);

  useEffect(() => {
    const warnBeforeClosing = (event: BeforeUnloadEvent) => {
      if (serialize(latest.current) !== savedVersion.current) event.preventDefault();
    };
    window.addEventListener('beforeunload', warnBeforeClosing);
    return () => window.removeEventListener('beforeunload', warnBeforeClosing);
  }, []);

  /** Replaces the draft with what the server just returned. */
  const reset = useCallback((template: DocumentTemplate) => {
    savedVersion.current = serialize(template);
    latest.current = template;
    setDraft(template);
    setError(null);
    setStatus('saved');
  }, []);

  return { draft, setDraft, reset, save, status, error };
}
