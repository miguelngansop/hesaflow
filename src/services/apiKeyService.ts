import { apiRequest } from './http';

export type APIKeyScope = 'read' | 'write' | 'delete';

export interface InstanceAPIKey {
  id: number;
  instance_id: number;
  key_name: string;
  /** Start of the key, enough to recognise it. The rest is not stored. */
  key_prefix: string;
  scopes: APIKeyScope[];
  is_active: boolean;
  rate_limit_per_hour: number;
  usage_count: number;
  last_used_at: string | null;
  expires_at: string | null;
  created_at: string;
  updated_at: string | null;
}

/** Only returned at creation: the server keeps a hash and cannot show the key again. */
export interface CreatedAPIKey extends InstanceAPIKey {
  key_secret: string;
}

export interface CreateAPIKeyPayload {
  key_name: string;
  scopes: APIKeyScope[];
  rate_limit_per_hour?: number;
  expires_at?: string;
}

export type UpdateAPIKeyPayload = Partial<CreateAPIKeyPayload> & { is_active?: boolean };

export type APIKeyStatus = 'active' | 'inactive' | 'expired';

export function getAPIKeyStatus(key: Pick<InstanceAPIKey, 'is_active' | 'expires_at'>, now = new Date()): APIKeyStatus {
  if (!key.is_active) return 'inactive';
  if (key.expires_at && new Date(key.expires_at) <= now) return 'expired';
  return 'active';
}

export const apiKeyService = {
  async list(instanceId: number): Promise<InstanceAPIKey[]> {
    const { api_keys } = await apiRequest<{ api_keys: InstanceAPIKey[] }>(`/api/instances/${instanceId}/api-keys`);
    return api_keys;
  },

  create(instanceId: number, payload: CreateAPIKeyPayload): Promise<CreatedAPIKey> {
    return apiRequest(`/api/instances/${instanceId}/api-keys`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update(instanceId: number, keyId: number, payload: UpdateAPIKeyPayload): Promise<InstanceAPIKey> {
    return apiRequest(`/api/instances/${instanceId}/api-keys/${keyId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async remove(instanceId: number, keyId: number): Promise<void> {
    await apiRequest(`/api/instances/${instanceId}/api-keys/${keyId}`, { method: 'DELETE' });
  },
};
