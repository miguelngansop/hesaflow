import React, { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { foldText } from '../../lib/text';
import { FIELD_TYPES, type FieldDraft, type FieldType } from '../../types/template';

const EMPTY_DRAFT: FieldDraft = { name: '', type: 'text', required: false, description: '' };

const inputClass =
  'rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm placeholder-slate-400 transition-colors focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-600 dark:bg-slate-800 dark:text-gray-100 dark:placeholder-gray-500';

interface FieldFormProps {
  initial: FieldDraft;
  /** Names already used: values are stored by name, so two fields cannot share one. */
  takenNames: string[];
  submitLabel: string;
  onSubmit: (draft: FieldDraft) => void;
  onCancel: () => void;
}

const FieldForm: React.FC<FieldFormProps> = ({ initial, takenNames, submitLabel, onSubmit, onCancel }) => {
  const [draft, setDraft] = useState(initial);
  const change = (patch: Partial<FieldDraft>) => setDraft(previous => ({ ...previous, ...patch }));

  const name = draft.name.trim();
  const isTaken = takenNames.some(taken => foldText(taken) === foldText(name));

  return (
    <form
      onSubmit={event => {
        event.preventDefault();
        if (name && !isTaken) onSubmit({ ...draft, name, description: draft.description?.trim() });
      }}
      onKeyDown={event => event.key === 'Escape' && onCancel()}
      className="space-y-2 bg-slate-50 px-3.5 py-3 dark:bg-slate-800"
    >
      <div className="flex gap-2">
        <input
          autoFocus
          aria-label="Nom"
          placeholder="Nom"
          maxLength={255}
          value={draft.name}
          onChange={event => change({ name: event.target.value })}
          className={`${inputClass} min-w-0 flex-1`}
        />
        <select
          aria-label="Type"
          value={draft.type}
          onChange={event => change({ type: event.target.value as FieldType })}
          className={`${inputClass} w-32 flex-shrink-0`}
        >
          {Object.entries(FIELD_TYPES).map(([type, label]) => (
            <option key={type} value={type}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <input
        aria-label="Description"
        placeholder="Description, pour guider la lecture (facultatif)"
        value={draft.description ?? ''}
        onChange={event => change({ description: event.target.value })}
        className={`${inputClass} w-full`}
      />
      {isTaken && <p className="text-xs text-red-600 dark:text-red-400">Ce nom est déjà utilisé.</p>}
      <div className="flex items-center gap-1.5 pt-0.5">
        <label className="mr-auto flex items-center gap-2 text-xs text-slate-600 dark:text-gray-300">
          <input
            type="checkbox"
            checked={draft.required}
            onChange={event => change({ required: event.target.checked })}
          />
          Obligatoire
        </label>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-700 dark:text-gray-400 dark:hover:text-gray-200"
        >
          Annuler
        </button>
        <button
          type="submit"
          disabled={!name || isTaken}
          className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-blue-600 dark:hover:bg-blue-700"
        >
          {submitLabel}
        </button>
      </div>
    </form>
  );
};

interface FieldListProps<T extends FieldDraft & { id: number }> {
  items: T[];
  emptyMessage: string;
  addLabel: string;
  readOnly: boolean;
  /** Builds a new item; the server gives it its real id when it is saved. */
  create: (draft: FieldDraft) => T;
  onChange: (items: T[]) => void;
}

/** Fields, or table columns, of a template. */
function FieldList<T extends FieldDraft & { id: number }>({
  items,
  emptyMessage,
  addLabel,
  readOnly,
  create,
  onChange,
}: FieldListProps<T>) {
  const [openForm, setOpenForm] = useState<number | 'new' | null>(null);
  const closeForm = () => setOpenForm(null);

  return (
    <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
      {items.length === 0 && openForm !== 'new' && (
        <p className="px-4 py-8 text-center text-xs text-slate-400 dark:text-gray-500">{emptyMessage}</p>
      )}

      {items.map(item =>
        openForm === item.id ? (
          <FieldForm
            key={item.id}
            initial={item}
            takenNames={items.filter(other => other.id !== item.id).map(other => other.name)}
            submitLabel="Appliquer"
            onCancel={closeForm}
            onSubmit={draft => {
              onChange(items.map(other => (other.id === item.id ? { ...other, ...draft } : other)));
              closeForm();
            }}
          />
        ) : (
          <div
            key={item.id}
            className="group flex items-center justify-between gap-3 px-3.5 py-2.5 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <span className="truncate text-sm font-medium text-slate-800 dark:text-gray-100">{item.name}</span>
                <span className="flex-shrink-0 text-[11px] text-slate-400 dark:text-gray-500">
                  {FIELD_TYPES[item.type]}
                </span>
                {item.required && (
                  <span className="flex-shrink-0 text-[11px] font-medium text-blue-600 dark:text-blue-400">obligatoire</span>
                )}
              </div>
              {item.description && (
                <p className="mt-0.5 truncate text-xs text-slate-400 dark:text-gray-500" title={item.description}>
                  {item.description}
                </p>
              )}
            </div>
            {!readOnly && (
              <div className="flex flex-shrink-0 items-center opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
                <button
                  onClick={() => setOpenForm(item.id)}
                  title="Modifier"
                  aria-label={`Modifier ${item.name}`}
                  className="rounded-md p-1.5 text-slate-400 transition-colors hover:text-slate-700 dark:text-gray-500 dark:hover:text-gray-200"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => onChange(items.filter(other => other.id !== item.id))}
                  title="Supprimer"
                  aria-label={`Supprimer ${item.name}`}
                  className="rounded-md p-1.5 text-slate-400 transition-colors hover:text-red-600 dark:text-gray-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        ),
      )}

      {openForm === 'new' && (
        <FieldForm
          initial={EMPTY_DRAFT}
          takenNames={items.map(item => item.name)}
          submitLabel="Ajouter"
          onCancel={closeForm}
          onSubmit={draft => {
            onChange([...items, create(draft)]);
            closeForm();
          }}
        />
      )}
      {openForm !== 'new' && !readOnly && (
        <button
          onClick={() => setOpenForm('new')}
          className="flex w-full items-center gap-1.5 px-3.5 py-2.5 text-sm text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-800 dark:text-gray-400 dark:hover:bg-slate-800 dark:hover:text-gray-100"
        >
          <Plus className="h-4 w-4" />
          {addLabel}
        </button>
      )}
    </div>
  );
}

export default FieldList;
