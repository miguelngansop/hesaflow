import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, FileText, LayoutTemplate, Plus } from 'lucide-react';
import { useSnackbar } from '../contexts/SnackbarContext';
import { useTemplates } from '../hooks/useTemplates';
import { errorMessage } from '../lib/errors';
import { matchesSearch } from '../lib/text';
import type { DocumentTemplate } from '../types/template';
import CreateTemplateModal from './templates/CreateTemplateModal';
import TemplateCard from './templates/TemplateCard';
import CardGridSkeleton from './ui/CardGridSkeleton';
import ConfirmModal from './ui/ConfirmModal';
import EmptyState from './ui/EmptyState';
import PageHeader from './ui/PageHeader';
import SearchInput from './ui/SearchInput';

const TemplateManagementScreen: React.FC = () => {
  const navigate = useNavigate();
  const { templates, loading, error, removeTemplate } = useTemplates();
  const { showSuccess, showError } = useSnackbar();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [toDelete, setToDelete] = useState<DocumentTemplate | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const categories = [...new Set(templates.map(t => t.category))].sort();
  const visible = templates.filter(
    t => matchesSearch(search, t.name, t.description) && (!category || t.category === category),
  );

  const confirmDelete = async () => {
    if (!toDelete) return;
    setIsDeleting(true);
    try {
      await removeTemplate(toDelete.id);
      showSuccess(`Modèle « ${toDelete.name} » supprimé.`);
      setToDelete(null);
    } catch (reason) {
      showError(errorMessage(reason, 'Impossible de supprimer le modèle.'));
    } finally {
      setIsDeleting(false);
    }
  };

  const createButton = (
    <button
      onClick={() => setIsCreating(true)}
      className="inline-flex flex-shrink-0 items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm text-white transition-colors hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700"
    >
      <Plus className="h-4 w-4" />
      Nouveau modèle
    </button>
  );

  const renderContent = () => {
    if (loading) return <CardGridSkeleton />;
    if (error) return <EmptyState icon={AlertTriangle} title="Chargement impossible" message={error} />;
    if (visible.length === 0) {
      return search || category ? (
        <EmptyState icon={FileText} title="Aucun résultat" message="Modifiez votre recherche ou votre filtre." />
      ) : (
        <EmptyState
          icon={FileText}
          title="Aucun modèle"
          message="Un modèle décrit les champs à lire dans un type de document. Créez le premier."
          action={createButton}
        />
      );
    }
    return (
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map(template => (
          <TemplateCard key={template.id} template={template} onDelete={() => setToDelete(template)} />
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <PageHeader
        icon={LayoutTemplate}
        title="Modèles"
        subtitle="Les champs à lire, par type de document"
        action={createButton}
      />

      <div className="mx-auto max-w-7xl px-4 py-6 lg:px-8 lg:py-8">
        <div className="mb-6 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900 sm:flex-row">
          <SearchInput value={search} onChange={setSearch} placeholder="Rechercher par nom ou description" />
          <select
            aria-label="Catégorie"
            value={category}
            onChange={event => setCategory(event.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 dark:border-slate-700 dark:bg-slate-800 dark:text-gray-100"
          >
            <option value="">Toutes les catégories</option>
            {categories.map(name => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </div>

        {renderContent()}
      </div>

      {isCreating && (
        <CreateTemplateModal
          onClose={() => setIsCreating(false)}
          onCreated={template => navigate(`/templates/${template.id}/edit`)}
        />
      )}
      {toDelete && (
        <ConfirmModal
          title="Supprimer le modèle ?"
          busy={isDeleting}
          onConfirm={confirmDelete}
          onCancel={() => setToDelete(null)}
        >
          « {toDelete.name} » sera supprimé. Les instances déjà créées gardent leurs champs.
        </ConfirmModal>
      )}
    </div>
  );
};

export default TemplateManagementScreen;
