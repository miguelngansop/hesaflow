import React from 'react';
import { Link } from 'react-router-dom';
import { FileText, Lock, Trash2 } from 'lucide-react';
import { plural } from '../../lib/text';
import type { DocumentTemplate } from '../../types/template';

const COVERS = [
  'from-slate-900 to-blue-900',
  'from-slate-900 to-slate-600',
  'from-slate-800 to-cyan-900',
  'from-slate-900 to-indigo-900',
];

interface TemplateCardProps {
  template: DocumentTemplate;
  onDelete: () => void;
}

const TemplateCard: React.FC<TemplateCardProps> = ({ template, onDelete }) => (
  <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-shadow hover:shadow-lg dark:border-slate-700 dark:bg-slate-900">
    <div className={`h-16 bg-gradient-to-br ${COVERS[template.id % COVERS.length]}`} />
    <span className="absolute left-5 top-9 flex h-14 w-14 items-center justify-center rounded-2xl border-4 border-white bg-slate-900 dark:border-slate-900 dark:bg-slate-700">
      <FileText className="h-6 w-6 text-white" />
    </span>

    <div className="flex flex-1 flex-col px-5 pb-5 pt-10">
      <h3 className="truncate text-base font-semibold text-slate-900 dark:text-gray-100" title={template.name}>
        {/* The link covers the whole card. */}
        <Link to={`/templates/${template.id}/edit`} className="after:absolute after:inset-0">
          {template.name}
        </Link>
      </h3>
      <p className="mb-4 mt-1 line-clamp-2 min-h-[2.5rem] text-sm text-slate-500 dark:text-slate-400">
        {template.description || 'Aucune description.'}
      </p>
      <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
        <span className="truncate rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
          {template.category}
        </span>
        <span className="flex-shrink-0 text-slate-500 dark:text-slate-400">
          {plural(template.fields.length, 'champ')}
          {template.table_fields.length > 0 && `, ${plural(template.table_fields.length, 'colonne')}`}
        </span>
      </div>
    </div>

    {template.is_system ? (
      <span
        title="Fourni par Hesaflow, en lecture seule"
        className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-medium text-white"
      >
        <Lock className="h-3 w-3" />
        Fourni
      </span>
    ) : (
      <button
        onClick={onDelete}
        aria-label={`Supprimer ${template.name}`}
        title="Supprimer"
        className="absolute right-3 top-3 z-10 rounded-lg bg-white/15 p-2 text-white opacity-0 transition hover:bg-red-600 focus:opacity-100 group-hover:opacity-100"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    )}
  </article>
);

export default TemplateCard;
