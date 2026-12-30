import {
  CheckCircle2,
  FolderPlus,
  Pencil,
  Settings,
  Trash2,
  Upload,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import type { ActivityType } from '../types/instance';

export const ACTIVITY_ICONS: Record<ActivityType, { icon: LucideIcon; color: string }> = {
  instance_created: { icon: FolderPlus, color: 'text-slate-500 dark:text-gray-400' },
  instance_updated: { icon: Settings, color: 'text-slate-500 dark:text-gray-400' },
  document_uploaded: { icon: Upload, color: 'text-blue-600 dark:text-blue-400' },
  extraction_completed: { icon: CheckCircle2, color: 'text-emerald-600 dark:text-emerald-400' },
  extraction_failed: { icon: XCircle, color: 'text-red-600 dark:text-red-400' },
  extraction_updated: { icon: Pencil, color: 'text-amber-600 dark:text-amber-400' },
  extraction_deleted: { icon: Trash2, color: 'text-red-600 dark:text-red-400' },
};
