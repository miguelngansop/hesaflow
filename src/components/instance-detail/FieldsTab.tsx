import React from 'react';
import { ListChecks, Table as TableIcon } from 'lucide-react';
import { plural } from '../../lib/text';
import type { InstanceField, InstanceModel, InstanceTableField } from '../../types/instance';
import { FIELD_TYPES } from '../../types/template';
import EmptyState from '../ui/EmptyState';
import Section from '../ui/Section';

const FieldRows: React.FC<{ fields: Array<InstanceField | InstanceTableField> }> = ({ fields }) => (
  <ul className="divide-y divide-slate-100 dark:divide-slate-800">
    {fields.map(field => (
      <li key={field.id} className="flex items-start justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-slate-900 dark:text-gray-100">{field.name}</p>
          {field.description && <p className="text-sm text-slate-500 dark:text-gray-400">{field.description}</p>}
          {'options' in field && Array.isArray(field.options) && field.options.length > 0 && (
            <p className="mt-1 text-xs text-slate-500 dark:text-gray-400">Choix : {field.options.join(', ')}</p>
          )}
        </div>
        <div className="flex flex-shrink-0 items-center gap-2 text-xs">
          {field.required && <span className="font-medium text-blue-600 dark:text-blue-400">obligatoire</span>}
          <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-600 dark:bg-slate-800 dark:text-gray-300">
            {FIELD_TYPES[field.type]}
          </span>
        </div>
      </li>
    ))}
  </ul>
);

/** What the instance reads. Copied from the template when the instance was created. */
const FieldsTab: React.FC<{ instance: InstanceModel }> = ({ instance }) => {
  const fields = instance.fields ?? [];
  const columns = instance.table_fields ?? [];

  if (fields.length + columns.length === 0) {
    return (
      <EmptyState
        icon={ListChecks}
        title="Aucun champ"
        message="Le modèle choisi à la création de l'instance n'avait pas de champ."
      />
    );
  }

  return (
    <div className="space-y-6">
      {fields.length > 0 && (
        <Section
          flush
          icon={ListChecks}
          title="Champs"
          subtitle={[
            `${plural(fields.length, 'valeur')} par document`,
            instance.original_template_name && `modèle d'origine : ${instance.original_template_name}`,
          ]
            .filter(Boolean)
            .join(', ')}
        >
          <FieldRows fields={fields} />
        </Section>
      )}
      {columns.length > 0 && (
        <Section flush icon={TableIcon} title="Tableau" subtitle={`${plural(columns.length, 'colonne')} par ligne lue`}>
          <FieldRows fields={columns} />
        </Section>
      )}
    </div>
  );
};

export default FieldsTab;
