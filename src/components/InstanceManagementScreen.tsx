import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, AlertTriangle, PauseCircle, PencilLine, Plus, Workflow } from 'lucide-react';
import { useSnackbar } from '../contexts/SnackbarContext';
import { useInstances } from '../hooks/useInstances';
import { errorMessage } from '../lib/errors';
import { matchesSearch, plural } from '../lib/text';
import type { InstanceModel, InstanceStatus } from '../types/instance';
import InstanceCard from './instances/InstanceCard';
import CardGridSkeleton from './ui/CardGridSkeleton';
import ConfirmModal from './ui/ConfirmModal';
import EmptyState from './ui/EmptyState';
import PageHeader from './ui/PageHeader';
import SearchInput from './ui/SearchInput';
import StatCard from './ui/StatCard';

const selectClass =
  'rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 dark:border-slate-700 dark:bg-slate-800 dark:text-gray-100';

const newInstanceLink = (
  <Link
    to="/instances/new"
    className="inline-flex flex-shrink-0 items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm text-white transition-colors hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700"
  >
    <Plus className="h-4 w-4" />
    Nouvelle instance
  </Link>
);

const InstanceManagementScreen: React.FC = () => {
  const { instances, loading, error, removeInstance } = useInstances();
  const { showSuccess, showError } = useSnackbar();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState<InstanceStatus | ''>('');
  const [toDelete, setToDelete] = useState<InstanceModel | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const countByStatus = (wanted: InstanceStatus) => instances.filter(i => i.status === wanted).length;
  const categories = [...new Set(instances.flatMap(i => i.category ?? []))].sort();
  const isFiltered = Boolean(search || category || status);
  const visible = instances.filter(
    i =>
      matchesSearch(search, i.name, i.description) &&
      (!category || i.category === category) &&
      (!status || i.status === status),
  );

  const confirmDelete = async () => {
    if (!toDelete) return;
    setIsDeleting(true);
    try {
      await removeInstance(toDelete.id);
      showSuccess(`Instance « ${toDelete.name} » supprimée.`);
      setToDelete(null);
    } catch (reason) {
      showError(errorMessage(reason, "Impossible de supprimer l'instance."));
    } finally {
      setIsDeleting(false);
    }
  };

  const renderContent = () => {
    if (loading) return <CardGridSkeleton />;
    if (error) return <EmptyState icon={AlertTriangle} title="Chargement impossible" message={error} />;
    if (visible.length === 0) {
      return isFiltered ? (
        <EmptyState icon={Workflow} title="Aucun résultat" message="Modifiez votre recherche ou vos filtres." />
      ) : (
        <EmptyState
          icon={Workflow}
          title="Aucune instance d'extraction"
          message="Créez votre première instance à partir d'un modèle pour commencer à traiter vos documents."
          action={newInstanceLink}
        />
      );
    }
    return (
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map(instance => (
          <InstanceCard key={instance.id} instance={instance} onDelete={() => setToDelete(instance)} />
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <PageHeader
        icon={Workflow}
        title="Instances d'extraction"
        subtitle="Vos espaces de travail : un type de document, ses champs et ses extractions"
        action={newInstanceLink}
      />

      <div className="mx-auto max-w-7xl px-4 py-6 lg:px-8 lg:py-8">
        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Total" value={instances.length} hint="Toutes les instances" icon={Workflow} color="bg-slate-600" />
          <StatCard label="Actives" value={countByStatus('active')} hint="Reçoivent des documents" icon={Activity} color="bg-emerald-600" />
          <StatCard label="Brouillons" value={countByStatus('draft')} hint="En préparation" icon={PencilLine} color="bg-amber-500" />
          <StatCard label="Inactives" value={countByStatus('inactive')} hint="Suspendues" icon={PauseCircle} color="bg-slate-400" />
        </div>

        <div className="mb-6 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900 sm:flex-row">
          <SearchInput value={search} onChange={setSearch} placeholder="Rechercher par nom ou description" />
          <select aria-label="Catégorie" value={category} onChange={e => setCategory(e.target.value)} className={selectClass}>
            <option value="">Toutes les catégories</option>
            {categories.map(name => (
              <option key={name}>{name}</option>
            ))}
          </select>
          <select
            aria-label="Statut"
            value={status}
            onChange={e => setStatus(e.target.value as InstanceStatus | '')}
            className={selectClass}
          >
            <option value="">Tous les statuts</option>
            <option value="active">Actives</option>
            <option value="draft">Brouillons</option>
            <option value="inactive">Inactives</option>
          </select>
        </div>

        {renderContent()}
      </div>

      {toDelete && (
        <ConfirmModal
          title="Supprimer l'instance ?"
          busy={isDeleting}
          onConfirm={confirmDelete}
          onCancel={() => setToDelete(null)}
        >
          « {toDelete.name} », {plural(toDelete.extraction_count, 'extraction')} et le journal d'activité seront supprimés.
        </ConfirmModal>
      )}
    </div>
  );
};

export default InstanceManagementScreen;
