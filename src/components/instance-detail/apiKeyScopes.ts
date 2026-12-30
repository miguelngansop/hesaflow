import type { APIKeyScope } from '../../services/apiKeyService';

export const API_KEY_SCOPES: Array<{ id: APIKeyScope; label: string; description: string }> = [
  { id: 'read', label: 'Lire', description: "Voir l'instance et les données lues." },
  { id: 'write', label: 'Envoyer', description: 'Envoyer des documents à lire.' },
  { id: 'delete', label: 'Supprimer', description: 'Supprimer des extractions.' },
];
