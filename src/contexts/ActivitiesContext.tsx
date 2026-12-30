import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { instanceService } from '../services/instanceService';
import { isFinished, type ExtractionStatus } from '../types/instance';

const POLL_INTERVAL_MS = 4000;

/** An extraction started from this browser tab, followed on every screen. */
interface TrackedExtraction {
  extractionId: number;
  instanceId: number;
  instanceName: string;
  filename: string;
  status: ExtractionStatus;
}

interface ActivitiesContextValue {
  extractions: TrackedExtraction[];
  processingCount: number;
  isWidgetOpen: boolean;
  toggleWidget: () => void;
  trackExtraction: (extraction: Omit<TrackedExtraction, 'status'>) => void;
  dismiss: (extractionId: number) => void;
  dismissFinished: () => void;
}

const ActivitiesContext = createContext<ActivitiesContextValue | null>(null);

export const ActivitiesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [extractions, setExtractions] = useState<TrackedExtraction[]>([]);
  const [isWidgetOpen, setIsWidgetOpen] = useState(false);

  const processingCount = extractions.filter(e => !isFinished(e.status)).length;

  useEffect(() => {
    const running = extractions.filter(e => !isFinished(e.status));
    if (running.length === 0) return;

    const timer = setTimeout(async () => {
      // A failed poll is ignored: the next one tries again.
      const results = await Promise.allSettled(
        running.map(e => instanceService.getExtraction(e.instanceId, e.extractionId)),
      );
      const statuses = new Map<number, ExtractionStatus>();
      for (const result of results) {
        if (result.status === 'fulfilled') statuses.set(result.value.id, result.value.status);
      }
      setExtractions(previous =>
        previous.map(e => ({ ...e, status: statuses.get(e.extractionId) ?? e.status })),
      );
    }, POLL_INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [extractions]);

  const trackExtraction = useCallback((extraction: Omit<TrackedExtraction, 'status'>) => {
    setExtractions(previous => [
      { ...extraction, status: 'processing' },
      ...previous.filter(e => e.extractionId !== extraction.extractionId),
    ]);
  }, []);

  const value = useMemo<ActivitiesContextValue>(
    () => ({
      extractions,
      processingCount,
      isWidgetOpen,
      toggleWidget: () => setIsWidgetOpen(open => !open),
      trackExtraction,
      dismiss: id => setExtractions(previous => previous.filter(e => e.extractionId !== id)),
      dismissFinished: () => setExtractions(previous => previous.filter(e => !isFinished(e.status))),
    }),
    [extractions, processingCount, isWidgetOpen, trackExtraction],
  );

  return <ActivitiesContext.Provider value={value}>{children}</ActivitiesContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components -- a context and its hook belong together
export function useActivities(): ActivitiesContextValue {
  const context = useContext(ActivitiesContext);
  if (!context) throw new Error('useActivities must be used inside <ActivitiesProvider>');
  return context;
}
