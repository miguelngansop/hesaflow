import React from 'react';
import { CheckCircle2, Circle, Loader2, XCircle, type LucideIcon } from 'lucide-react';

export type SaveStatus = 'idle' | 'dirty' | 'saving' | 'saved' | 'error';

const DISPLAY: Record<SaveStatus, { icon: LucideIcon; text: string; color: string }> = {
  idle: { icon: CheckCircle2, text: 'À jour', color: 'text-slate-400 dark:text-gray-500' },
  dirty: { icon: Circle, text: 'Modifications en attente', color: 'text-amber-600 dark:text-amber-400' },
  saving: { icon: Loader2, text: 'Enregistrement…', color: 'text-slate-500 dark:text-gray-400' },
  saved: { icon: CheckCircle2, text: 'Enregistré', color: 'text-emerald-600 dark:text-emerald-400' },
  error: { icon: XCircle, text: "Échec de l'enregistrement", color: 'text-red-600 dark:text-red-400' },
};

const SaveIndicator: React.FC<{ status: SaveStatus; error?: string | null }> = ({ status, error }) => {
  const { icon: Icon, text, color } = DISPLAY[status];
  return (
    <span role="status" title={error ?? undefined} className={`flex min-w-0 items-center gap-1.5 text-xs font-medium ${color}`}>
      <Icon className={`h-3.5 w-3.5 flex-shrink-0 ${status === 'saving' ? 'animate-spin' : ''}`} />
      <span className="truncate">{(status === 'error' && error) || text}</span>
    </span>
  );
};

export default SaveIndicator;
