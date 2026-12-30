import React, { useEffect, useState } from 'react';
import { Key, Pause, Play, Plus, Trash2 } from 'lucide-react';
import { useSnackbar } from '../../contexts/SnackbarContext';
import { formatDate, formatDateTime } from '../../lib/dates';
import { errorMessage } from '../../lib/errors';
import { plural } from '../../lib/text';
import { apiKeyService, getAPIKeyStatus, type APIKeyStatus, type InstanceAPIKey } from '../../services/apiKeyService';
import Button from '../ui/Button';
import ConfirmModal from '../ui/ConfirmModal';
import IconButton from '../ui/IconButton';
import IndeterminateBar from '../ui/IndeterminateBar';
import Section from '../ui/Section';
import { API_KEY_SCOPES } from './apiKeyScopes';
import CreateAPIKeyModal from './CreateAPIKeyModal';

const STATUS: Record<APIKeyStatus, { label: string; badge: string }> = {
  active: { label: 'Active', badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400' },
  inactive: { label: 'Désactivée', badge: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-gray-300' },
  expired: { label: 'Expirée', badge: 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400' },
};

const describeScopes = ({ scopes }: InstanceAPIKey): string =>
  API_KEY_SCOPES.filter(({ id }) => scopes.includes(id))
    .map(({ label }) => label.toLowerCase())
    .join(', ');

const APIKeysManager: React.FC<{ instanceId: number }> = ({ instanceId }) => {
  const { showSuccess, showError } = useSnackbar();
  const [keys, setKeys] = useState<InstanceAPIKey[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [toDelete, setToDelete] = useState<InstanceAPIKey | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    let stale = false;
    apiKeyService
      .list(instanceId)
      .then(loaded => !stale && setKeys(loaded))
      .catch((reason: unknown) => !stale && setError(errorMessage(reason)));
    return () => {
      stale = true;
    };
  }, [instanceId]);

  const toggle = async (key: InstanceAPIKey) => {
    try {
      const updated = await apiKeyService.update(instanceId, key.id, { is_active: !key.is_active });
      setKeys(previous => previous?.map(k => (k.id === updated.id ? updated : k)) ?? null);
    } catch (reason) {
      showError(errorMessage(reason));
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setIsDeleting(true);
    try {
      await apiKeyService.remove(instanceId, toDelete.id);
      setKeys(previous => previous?.filter(k => k.id !== toDelete.id) ?? null);
      showSuccess(`Clé « ${toDelete.key_name} » supprimée.`);
      setToDelete(null);
    } catch (reason) {
      showError(errorMessage(reason));
    } finally {
      setIsDeleting(false);
    }
  };

  const renderKeys = () => {
    if (error) return <p role="alert" className="p-6 text-sm text-red-600 dark:text-red-400">{error}</p>;
    if (!keys) {
      return (
        <div className="p-6">
          <IndeterminateBar label="Chargement…" />
        </div>
      );
    }
    if (keys.length === 0) {
      return (
        <p className="px-6 py-8 text-center text-sm text-slate-500 dark:text-gray-400">
          Aucune clé. Créez-en une pour utiliser cette instance depuis un autre programme.
        </p>
      );
    }
    return (
      <ul className="divide-y divide-slate-100 dark:divide-slate-800">
        {keys.map(key => {
          const status = getAPIKeyStatus(key);
          return (
            <li key={key.id} className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-medium text-slate-900 dark:text-gray-100">{key.key_name}</span>
                  <code className="text-xs text-slate-500 dark:text-gray-400">{key.key_prefix}…</code>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS[status].badge}`}>
                    {STATUS[status].label}
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-gray-400">
                  {[
                    `Droits : ${describeScopes(key)}`,
                    plural(key.usage_count, 'requête'),
                    key.last_used_at ? `utilisée le ${formatDateTime(key.last_used_at)}` : 'jamais utilisée',
                    key.expires_at && `expire le ${formatDate(key.expires_at)}`,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
              <div className="flex flex-shrink-0">
                <IconButton
                  icon={key.is_active ? Pause : Play}
                  label={key.is_active ? 'Désactiver' : 'Activer'}
                  onClick={() => toggle(key)}
                />
                <IconButton icon={Trash2} label="Supprimer" color="danger" onClick={() => setToDelete(key)} />
              </div>
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <Section
      flush
      icon={Key}
      title="Clés API"
      subtitle="Chaque clé ne donne accès qu'à cette instance"
      action={
        <Button icon={Plus} onClick={() => setIsCreating(true)}>
          Nouvelle clé
        </Button>
      }
    >
      {renderKeys()}
      {isCreating && (
        <CreateAPIKeyModal
          instanceId={instanceId}
          onClose={() => setIsCreating(false)}
          onCreated={({ key_secret: _secret, ...key }) => setKeys(previous => [key, ...(previous ?? [])])}
        />
      )}
      {toDelete && (
        <ConfirmModal
          title="Supprimer la clé ?"
          busy={isDeleting}
          onConfirm={confirmDelete}
          onCancel={() => setToDelete(null)}
        >
          Les programmes qui utilisent « {toDelete.key_name} » n'auront plus accès à l'instance.
        </ConfirmModal>
      )}
    </Section>
  );
};

export default APIKeysManager;
