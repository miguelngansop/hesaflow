import React, { useEffect, useState } from 'react';
import { Send, Trash2, Webhook } from 'lucide-react';
import { useSnackbar } from '../../contexts/SnackbarContext';
import { errorMessage } from '../../lib/errors';
import { webhookService, type WebhookConfig, type WebhookTestResult } from '../../services/webhookService';
import Button from '../ui/Button';
import CodeBlock from '../ui/CodeBlock';
import ConfirmModal from '../ui/ConfirmModal';
import CopyButton from '../ui/CopyButton';
import IndeterminateBar from '../ui/IndeterminateBar';
import Section from '../ui/Section';
import { inputClass, labelClass } from '../ui/styles';

const SECRET_BYTES = 32;
const MIN_SECRET_LENGTH = 16;
const MAX_SECRET_LENGTH = 200;

const EXAMPLE = `POST /votre-adresse
Content-Type: application/json
User-Agent: Hesaflow-Webhook/1.0
X-Hesaflow-Signature: sha256=<HMAC-SHA256 du corps brut, en hexadécimal>

{
  "event": "extraction.completed",
  "sent_at": "2026-01-15T14:32:07Z",
  "instance_id": 12,
  "extraction": {
    "id": 345,
    "file_id": "7c1e….pdf",
    "filename": "facture.pdf",
    "status": "completed",
    "extracted_data": { "numero_facture": "F-2026-001" },
    "confidence_scores": { "numero_facture": 0.97 },
    "error": null
  }
}`;

function generateSecret(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(SECRET_BYTES));
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

const describeTest = ({ delivered, status_code, error }: WebhookTestResult): string => {
  if (delivered) return `Reçu par votre serveur (réponse ${status_code}).`;
  if (status_code) return `Votre serveur a répondu ${status_code}.`;
  return error ?? "Votre serveur n'a pas répondu.";
};

/** Address called by the server when an extraction ends. */
const WebhookManager: React.FC<{ instanceId: number }> = ({ instanceId }) => {
  const { showSuccess, showError } = useSnackbar();
  const [saved, setSaved] = useState<WebhookConfig | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [url, setUrl] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [secret, setSecret] = useState('');
  const [running, setRunning] = useState<'save' | 'test' | 'delete' | null>(null);
  const [test, setTest] = useState<WebhookTestResult | null>(null);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);

  const show = (config: WebhookConfig | null) => {
    setSaved(config);
    setUrl(config?.url ?? '');
    setEnabled(config?.enabled ?? true);
    setSecret('');
    setTest(null);
  };

  useEffect(() => {
    let stale = false;
    webhookService
      .get(instanceId)
      .then(config => !stale && show(config))
      .catch((reason: unknown) => !stale && showError(errorMessage(reason)))
      .finally(() => !stale && setIsLoading(false));
    return () => {
      stale = true;
    };
  }, [instanceId, showError]);

  const run = async (action: NonNullable<typeof running>, work: () => Promise<void>) => {
    setRunning(action);
    try {
      await work();
    } catch (reason) {
      showError(errorMessage(reason));
    } finally {
      setRunning(null);
    }
  };

  const save = (event: React.FormEvent) => {
    event.preventDefault();
    void run('save', async () => {
      show(await webhookService.save(instanceId, { url: url.trim(), enabled, secret: secret || undefined }));
      showSuccess('Webhook enregistré.');
    });
  };

  const sendTest = () => run('test', async () => setTest(await webhookService.sendTest(instanceId)));

  const remove = () =>
    run('delete', async () => {
      await webhookService.remove(instanceId);
      show(null);
      setIsConfirmingDelete(false);
      showSuccess('Webhook supprimé.');
    });

  const hasChanges = url.trim() !== (saved?.url ?? '') || enabled !== (saved?.enabled ?? true) || secret !== '';

  return (
    <Section icon={Webhook} title="Webhook" subtitle="Recevez les données dès qu'un document est lu">
      {isLoading ? (
        <IndeterminateBar label="Chargement…" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={save} className="space-y-4">
            <label className="block">
              <span className={labelClass}>Adresse</span>
              <input
                type="url"
                required
                value={url}
                onChange={event => setUrl(event.target.value)}
                placeholder="https://votre-app.example/webhooks/hesaflow"
                className={inputClass}
              />
            </label>
            <div>
              <label className="block">
                <span className={labelClass}>Secret de signature</span>
                <input
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  minLength={MIN_SECRET_LENGTH}
                  maxLength={MAX_SECRET_LENGTH}
                  value={secret}
                  onChange={event => setSecret(event.target.value)}
                  placeholder={saved?.has_secret ? 'Laisser vide pour garder le secret actuel' : 'Facultatif'}
                  className={`${inputClass} font-mono`}
                />
              </label>
              <div className="mt-1 flex items-center justify-between text-xs text-slate-500 dark:text-gray-400">
                {secret ? (
                  <>
                    Copiez-le maintenant : il ne sera plus affiché.
                    <CopyButton text={secret} />
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSecret(generateSecret())}
                    className="font-medium text-blue-600 hover:underline dark:text-blue-400"
                  >
                    Générer un secret
                  </button>
                )}
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-gray-200">
              <input type="checkbox" checked={enabled} onChange={event => setEnabled(event.target.checked)} />
              Activé
            </label>

            <div className="flex flex-wrap gap-3">
              <Button type="submit" variant="accent" busy={running === 'save'} disabled={!hasChanges || running !== null}>
                Enregistrer
              </Button>
              {saved && (
                <>
                  <Button
                    variant="secondary"
                    icon={Send}
                    busy={running === 'test'}
                    disabled={hasChanges || running !== null}
                    title={hasChanges ? "Enregistrez d'abord vos modifications" : undefined}
                    onClick={sendTest}
                  >
                    Tester
                  </Button>
                  <Button
                    variant="secondary"
                    icon={Trash2}
                    disabled={running !== null}
                    onClick={() => setIsConfirmingDelete(true)}
                  >
                    Supprimer
                  </Button>
                </>
              )}
            </div>
            {test && (
              <p
                role="status"
                className={`text-sm ${
                  test.delivered ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                }`}
              >
                {describeTest(test)}
              </p>
            )}
          </form>

          <div className="space-y-3">
            <CodeBlock title="Exemple de requête reçue" code={EXAMPLE} />
            <p className="text-xs text-slate-500 dark:text-gray-400">
              Évènements envoyés : <code>extraction.completed</code>, <code>extraction.invalid</code> (un champ
              obligatoire manque) et <code>extraction.failed</code>.
            </p>
          </div>
        </div>
      )}

      {isConfirmingDelete && (
        <ConfirmModal
          title="Supprimer le webhook ?"
          busy={running === 'delete'}
          onConfirm={remove}
          onCancel={() => setIsConfirmingDelete(false)}
        >
          {saved?.url} ne recevra plus les données lues.
        </ConfirmModal>
      )}
    </Section>
  );
};

export default WebhookManager;
