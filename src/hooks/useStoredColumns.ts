import { useState } from 'react';

const storageKey = (instanceId: number) => `hesaflow.extractionColumns.${instanceId}`;

function readColumns(instanceId: number, fallback: string[]): string[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(storageKey(instanceId)) ?? 'null');
    return Array.isArray(stored) ? stored.filter(key => typeof key === 'string') : fallback;
  } catch {
    return fallback;
  }
}

/** Columns chosen for an instance, remembered in this browser. */
export function useStoredColumns(instanceId: number, fallback: string[]) {
  const [columns, setColumns] = useState(() => readColumns(instanceId, fallback));

  const save = (next: string[]) => {
    setColumns(next);
    try {
      localStorage.setItem(storageKey(instanceId), JSON.stringify(next));
    } catch {
      // Storage may be full or blocked: the choice then lasts until the page is closed.
    }
  };

  return [columns, save] as const;
}
