import { AlertTriangle, Ban, CheckCircle2, Loader2, XCircle, type LucideIcon } from 'lucide-react';
import type { ExtractionStatus } from '../types/instance';

interface StatusDisplay {
  label: string;
  icon: LucideIcon;
  /** Colours of a badge. */
  badge: string;
  /** Colour of the icon alone. */
  text: string;
}

/** One wording and one colour per extraction status, for the whole app. */
export const EXTRACTION_STATUS: Record<ExtractionStatus, StatusDisplay> = {
  processing: {
    label: 'En cours',
    icon: Loader2,
    badge: 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400',
    text: 'text-blue-500',
  },
  completed: {
    label: 'Terminée',
    icon: CheckCircle2,
    badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400',
    text: 'text-emerald-500',
  },
  invalid: {
    label: 'À vérifier',
    icon: AlertTriangle,
    badge: 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400',
    text: 'text-amber-500',
  },
  error: {
    label: 'Erreur',
    icon: XCircle,
    badge: 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400',
    text: 'text-red-500',
  },
  cancelled: {
    label: 'Annulée',
    icon: Ban,
    badge: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-gray-300',
    text: 'text-slate-400',
  },
};

/** Extractions with data that can be opened in the validation screen. */
export const canBeReviewed = (status: ExtractionStatus): boolean => status === 'completed' || status === 'invalid';
