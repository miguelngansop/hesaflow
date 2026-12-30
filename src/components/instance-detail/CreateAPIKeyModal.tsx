import React, { useState } from 'react';
import { errorMessage } from '../../lib/errors';
import { apiKeyService, type APIKeyScope, type CreatedAPIKey } from '../../services/apiKeyService';
import Button from '../ui/Button';
import CopyButton from '../ui/CopyButton';
import Modal from '../ui/Modal';
import { inputClass, labelClass } from '../ui/styles';
import { API_KEY_SCOPES } from './apiKeyScopes';

const DEFAULT_RATE_LIMIT = 1000;
const MAX_RATE_LIMIT = 100_000;

interface CreateAPIKeyModalProps {
  instanceId: number;
  onCreated: (key: CreatedAPIKey) => void;
  onClose: () => void;
}

/** Form, then the key itself: it is shown once, the server only keeps a hash. */
const CreateAPIKeyModal: React.FC<CreateAPIKeyModalProps> = ({ instanceId, onCreated, onClose }) => {
  const [name, setName] = useState('');
  const [scopes, setScopes] = useState<APIKeyScope[]>(['read', 'write']);
  const [rateLimit, setRateLimit] = useState(DEFAULT_RATE_LIMIT);
  const [expiresOn, setExpiresOn] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedAPIKey | null>(null);

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsCreating(true);
    setError(null);
    try {
      const key = await apiKeyService.create(instanceId, {
        key_name: name.trim(),
        scopes,
        rate_limit_per_hour: rateLimit,
        // Valid until the end of the chosen day, where the user is.
        expires_at: expiresOn ? new Date(`${expiresOn}T23:59:59`).toISOString() : undefined,
      });
      setCreated(key);
      onCreated(key);
    } catch (reason) {
      setError(errorMessage(reason, "La clé n'a pas pu être créée."));
    } finally {
      setIsCreating(false);
    }
  };

  if (created) {
    return (
      <Modal onClose={onClose} labelledBy="api-key-title" width="max-w-lg">
        <h2 id="api-key-title" className="text-lg font-semibold text-slate-900 dark:text-gray-100">
          Clé « {created.key_name} » créée
        </h2>
        <p className="mb-4 mt-1 text-sm text-slate-500 dark:text-gray-400">
          Copiez-la maintenant et gardez-la en lieu sûr : elle ne sera plus affichée.
        </p>
        <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800">
          <code className="min-w-0 flex-1 break-all text-sm text-slate-800 dark:text-gray-100">{created.key_secret}</code>
          <CopyButton text={created.key_secret} />
        </div>
        <div className="mt-6 flex justify-end">
          <Button onClick={onClose}>J'ai copié la clé</Button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal onClose={onClose} labelledBy="api-key-title" width="max-w-lg">
      <form onSubmit={create} className="space-y-4">
        <h2 id="api-key-title" className="text-lg font-semibold text-slate-900 dark:text-gray-100">
          Nouvelle clé API
        </h2>
        <label className="block">
          <span className={labelClass}>Nom</span>
          <input
            autoFocus
            required
            maxLength={255}
            value={name}
            onChange={event => setName(event.target.value)}
            placeholder="Serveur de production"
            className={inputClass}
          />
        </label>
        <fieldset>
          <legend className={labelClass}>Droits</legend>
          <div className="space-y-2">
            {API_KEY_SCOPES.map(({ id, label, description }) => (
              <label key={id} className="flex items-start gap-2.5 text-sm">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={scopes.includes(id)}
                  onChange={event =>
                    setScopes(previous => (event.target.checked ? [...previous, id] : previous.filter(s => s !== id)))
                  }
                />
                <span>
                  <span className="font-medium text-slate-800 dark:text-gray-100">{label}</span>
                  <span className="block text-slate-500 dark:text-gray-400">{description}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className={labelClass}>Requêtes par heure</span>
            <input
              type="number"
              required
              min={1}
              max={MAX_RATE_LIMIT}
              value={rateLimit}
              onChange={event => setRateLimit(event.target.valueAsNumber || 0)}
              className={inputClass}
            />
          </label>
          <label className="block">
            <span className={labelClass}>Expire le (facultatif)</span>
            <input
              type="date"
              min={new Date().toLocaleDateString('en-CA')}
              value={expiresOn}
              onChange={event => setExpiresOn(event.target.value)}
              className={inputClass}
            />
          </label>
        </div>
        {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" variant="accent" busy={isCreating} disabled={!name.trim() || scopes.length === 0}>
            Créer la clé
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default CreateAPIKeyModal;
