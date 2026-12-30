import React from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowRight, Calendar, FileText, Trash2 } from 'lucide-react';
import { formatDate } from '../../lib/dates';
import type { InstanceModel, InstanceStatus } from '../../types/instance';

const STATUS: Record<InstanceStatus, { label: string; badge: string }> = {
  active: { label: 'Active', badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400' },
  draft: { label: 'Brouillon', badge: 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400' },
  inactive: { label: 'Inactive', badge: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200' },
};

const Metric: React.FC<{ value: number; label: string }> = ({ value, label }) => (
  <div className="rounded-lg border border-slate-100 bg-slate-50 py-2 text-center dark:border-slate-700 dark:bg-slate-800">
    <div className="text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">{value}</div>
    <div className="text-[11px] text-slate-500 dark:text-slate-400">{label}</div>
  </div>
);

interface InstanceCardProps {
  instance: InstanceModel;
  onDelete: () => void;
}

const InstanceCard: React.FC<InstanceCardProps> = ({ instance, onDelete }) => {
  const status = STATUS[instance.status];

  return (
    <article className="group flex flex-col rounded-xl border border-slate-200 bg-white p-5 transition-shadow hover:shadow-lg dark:border-slate-700 dark:bg-slate-900">
      <div className="mb-4 flex items-start gap-3">
        <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-slate-800 to-slate-600">
          <FileText className="h-5 w-5 text-white" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-semibold text-slate-900 dark:text-slate-100" title={instance.name}>
            {instance.name}
          </h3>
          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
            {instance.original_template_name ? `Modèle : ${instance.original_template_name}` : 'Sans modèle'}
          </p>
        </div>
        <button
          onClick={onDelete}
          aria-label={`Supprimer ${instance.name}`}
          title="Supprimer"
          className="rounded-md p-1.5 text-slate-400 opacity-0 transition hover:bg-red-50 hover:text-red-600 focus:opacity-100 group-hover:opacity-100 dark:hover:bg-red-950/40"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-medium">
        <span className={`rounded-full px-2 py-0.5 ${status.badge}`}>{status.label}</span>
        {instance.category && (
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            {instance.category}
          </span>
        )}
      </div>

      <p className="mb-4 line-clamp-2 min-h-[2.5rem] text-sm text-slate-500 dark:text-slate-400">
        {instance.description || 'Aucune description.'}
      </p>

      <div className="mb-4 grid grid-cols-3 gap-2">
        <Metric value={instance.fields?.length ?? 0} label="Champs" />
        <Metric value={instance.table_fields?.length ?? 0} label="Colonnes" />
        <Metric value={instance.extraction_count} label="Extractions" />
      </div>

      <div className="mb-4 mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
        <span className="flex items-center gap-1.5">
          <Calendar className="h-3 w-3" />
          Créée le {formatDate(instance.created_at)}
        </span>
        {instance.last_extraction_date && (
          <span className="flex items-center gap-1.5">
            <Activity className="h-3 w-3" />
            Dernière extraction le {formatDate(instance.last_extraction_date)}
          </span>
        )}
      </div>

      <Link
        to={`/instances/${instance.id}`}
        className="flex items-center justify-center gap-2 rounded-lg bg-slate-900 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700"
      >
        Ouvrir l'instance
        <ArrowRight className="h-4 w-4" />
      </Link>
    </article>
  );
};

export default InstanceCard;
