import React, { useEffect, useState } from 'react';
import { errorMessage } from '../../lib/errors';
import { templateService } from '../../services/templateService';
import type { DocumentTemplate, TemplateCategory } from '../../types/template';
import Modal from '../ui/Modal';

const DEFAULT_CATEGORY = 'Général';

const labelClass = 'mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200';
const inputClass =
  'w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-800 dark:text-gray-100 dark:placeholder-gray-500';

interface CreateTemplateModalProps {
  onClose: () => void;
  onCreated: (template: DocumentTemplate) => void;
}

const CreateTemplateModal: React.FC<CreateTemplateModalProps> = ({ onClose, onCreated }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [categories, setCategories] = useState<TemplateCategory[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Only suggestions: without them, the category can still be typed.
    templateService.listCategories().then(setCategories, () => setCategories([]));
  }, []);

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsCreating(true);
    setError(null);
    try {
      onCreated(
        await templateService.create({
          name: name.trim(),
          description: description.trim(),
          category: category.trim() || DEFAULT_CATEGORY,
          fields: [],
          table_fields: [],
        }),
      );
    } catch (reason) {
      setError(errorMessage(reason, "Le modèle n'a pas pu être créé."));
      setIsCreating(false);
    }
  };

  return (
    <Modal onClose={onClose} labelledBy="create-template-title">
      <form onSubmit={create} className="space-y-4">
        <div>
          <h2 id="create-template-title" className="text-lg font-semibold text-slate-900 dark:text-gray-100">
            Nouveau modèle
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Vous choisirez les champs à lire à l'étape suivante.</p>
        </div>
        <label className="block">
          <span className={labelClass}>Nom</span>
          <input
            autoFocus
            required
            maxLength={255}
            value={name}
            onChange={event => setName(event.target.value)}
            placeholder="Factures fournisseurs"
            className={inputClass}
          />
        </label>
        <label className="block">
          <span className={labelClass}>Description (facultatif)</span>
          <textarea
            rows={3}
            maxLength={2000}
            value={description}
            onChange={event => setDescription(event.target.value)}
            className={`${inputClass} resize-none`}
          />
        </label>
        <label className="block">
          <span className={labelClass}>Catégorie</span>
          <input
            list="template-categories"
            maxLength={100}
            value={category}
            onChange={event => setCategory(event.target.value)}
            placeholder={DEFAULT_CATEGORY}
            className={inputClass}
          />
          <datalist id="template-categories">
            {categories.map(({ id, name: option }) => (
              <option key={id} value={option} />
            ))}
          </datalist>
          <span className="mt-1.5 block text-xs text-slate-500 dark:text-slate-400">
            Choisissez une catégorie ou écrivez la vôtre.
          </span>
        </label>
        {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-600 dark:text-gray-200 dark:hover:bg-slate-800"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={!name.trim() || isCreating}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-700"
          >
            {isCreating ? 'Création…' : 'Créer'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default CreateTemplateModal;
