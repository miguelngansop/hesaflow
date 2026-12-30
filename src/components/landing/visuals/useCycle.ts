import { useEffect, useState } from 'react';

/** Step of a looping illustration: 0, 1, … `length - 1`, 0, … */
export function useCycle(length: number, intervalMs: number): number {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setStep(previous => (previous + 1) % length), intervalMs);
    return () => clearInterval(timer);
  }, [length, intervalMs]);
  return step;
}
