import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, Check, FileText, Loader2, Workflow } from 'lucide-react';
import { useSnackbar } from '../contexts/SnackbarContext';
import { useTemplates } from '../hooks/useTemplates';
import { errorMessage } from '../lib/errors';
import { matchesSearch, plural } from '../lib/text';
import { instanceService } from '../services/instanceService';
import type { DocumentTemplate } from '../types/template';
import EmptyState from './ui/EmptyState';
import PageHeader from './ui/PageHeader';
import SearchInput from './ui/SearchInput';

const panelClass = 'rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900';
const inputClass =
  'w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-800 dark:text-gray-100 dark:placeholder-gray-500 dark:focus:bg-slate-800';

/** Creates an instance: a copy of a template that receives documents. */
const InstanceCreationScreen: React.FC = () => {
  const navigate = useNavigate();
  const { showError } = useSnackbar();
  const { templates, loading, error } = useTemplates();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [selected, setSelected] = useState<DocumentTemplate | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const categories = [...new Set(templates.map(t => t.category))].sort();
  const visible = templates.filter(
    t => matchesSearch(search, t.name, t.description) && (!category || t.category === category),
  );

  const selectTemplate = (template: DocumentTemplate) => {
    // The suggested name follows the template until the user writes their own.
    if (!name || name === selected?.name) setName(template.name);
    setSelected(template);
  };

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selected) return;
    setIsCreating(true);
    try {
      const instance = await instanceService.create(selected.id, {
        name: name.trim(),
        description: description.trim(),
        category: selected.category,
      });
      navigate(`/instances/${instance.id}`);
    } catch (reason) {
      showError(errorMessage(reason, "L'instance n'a pas pu être créée."));
      setIsCreating(false);
    }
  };

  const renderTemplates = () => {
    if (loading) {
      return (
        <div role="status" aria-label="Chargement" className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
        </div>
      );
    }
    if (error) return <EmptyState icon={AlertTriangle} title="Chargement impossible" message={error} />;
    if (visible.length === 0) {
      return (
        <EmptyState
          icon={FileText}
          title="Aucun modèle"
          message={templates.length ? 'Modifiez votre recherche.' : "Créez d'abord un modèle : il décrit les champs à lire."}
          action={
            templates.length === 0 && (
              <Link to="/templates" className="text-sm font-medium text-blue-600 hover:underline dark:text-blue-400">
                Aller aux modèles
              </Link>
            )
          }
        />
      );
    }
    return (
      <div role="radiogroup" aria-label="Modèle" className="space-y-2">
        {visible.map(template => {
          const isSelected = selected?.id === template.id;
          return (
            <button
              key={template.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => selectTemplate(template)}
              className={`flex w-full items-center gap-3 rounded-lg border p-4 text-left transition-colors ${
                isSelected
                  ? 'border-blue-600 bg-blue-50/60 dark:border-blue-500 dark:bg-blue-950/30'
                  : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'
              }`}
            >
              <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-slate-900 dark:bg-slate-700">
                <FileText className="h-4 w-4 text-white" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-slate-900 dark:text-gray-100">{template.name}</span>
                <span className="block truncate text-xs text-slate-600 dark:text-gray-300">
                  {template.description || 'Aucune description.'}
                </span>
                <span className="mt-1 block text-xs text-slate-500 dark:text-gray-400">
                  {template.category}, {plural(template.fields.length, 'champ')},{' '}
                  {plural(template.table_fields.length, 'colonne')}
                </span>
              </span>
              {isSelected && <Check className="h-5 w-5 flex-shrink-0 text-blue-600 dark:text-blue-400" />}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <PageHeader
        icon={Workflow}
        title="Nouvelle instance"
        subtitle="Choisissez un modèle : ses champs sont copiés dans l'instance"
      />
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-3 lg:px-8 lg:py-8">
        <section className={`${panelClass} lg:col-span-2`}>
          <h2 className="mb-4 text-lg font-medium text-slate-900 dark:text-gray-100">1. Le modèle</h2>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row">
            <SearchInput value={search} onChange={setSearch} placeholder="Rechercher un modèle" />
            <select
              aria-label="Catégorie"
              value={category}
              onChange={event => setCategory(event.target.value)}
              className={`${inputClass} sm:w-56`}
            >
              <option value="">Toutes les catégories</option>
              {categories.map(option => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </div>
          {renderTemplates()}
        </section>

        <form onSubmit={create} className={`${panelClass} space-y-4 self-start lg:sticky lg:top-24`}>
          <h2 className="text-lg font-medium text-slate-900 dark:text-gray-100">2. L'instance</h2>
          <p className="text-sm text-slate-600 dark:text-gray-300">
            {selected ? (
              <>
                Modèle : <strong className="font-medium">{selected.name}</strong>
              </>
            ) : (
              "Choisissez d'abord un modèle."
            )}
          </p>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-gray-200">Nom</span>
            <input
              required
              maxLength={255}
              value={name}
              onChange={event => setName(event.target.value)}
              placeholder="Factures 2026"
              className={inputClass}
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-gray-200">
              Description (facultatif)
            </span>
            <textarea
              rows={3}
              maxLength={2000}
              value={description}
              onChange={event => setDescription(event.target.value)}
              className={`${inputClass} resize-none`}
            />
          </label>
          <button
            type="submit"
            disabled={!selected || !name.trim() || isCreating}
            className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-700"
          >
            {isCreating ? 'Création…' : "Créer l'instance"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default InstanceCreationScreen;
