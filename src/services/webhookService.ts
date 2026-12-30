import { APIError, apiRequest } from './http';

/** The secret is never sent back, only the fact that there is one. */
export interface WebhookConfig {
  url: string;
  enabled: boolean;
  has_secret: boolean;
}

export interface SaveWebhookPayload {
  url: string;
  enabled: boolean;
  /** Leave out to keep the current secret. */
  secret?: string;
}

export interface WebhookTestResult {
  delivered: boolean;
  status_code: number | null;
  error: string | null;
}

const path = (instanceId: number) => `/api/instances/${instanceId}/webhook`;

export const webhookService = {
  /** Webhook of an instance, or `null` when none is configured. */
  async get(instanceId: number): Promise<WebhookConfig | null> {
    try {
      return await apiRequest<WebhookConfig>(path(instanceId));
    } catch (error) {
      if (error instanceof APIError && error.status === 404) return null;
      throw error;
    }
  },

  save(instanceId: number, payload: SaveWebhookPayload): Promise<WebhookConfig> {
    return apiRequest(path(instanceId), { method: 'PUT', body: JSON.stringify(payload) });
  },

  async remove(instanceId: number): Promise<void> {
    await apiRequest(path(instanceId), { method: 'DELETE' });
  },

  /** Sends a sample event to the saved address. */
  sendTest(instanceId: number): Promise<WebhookTestResult> {
    return apiRequest(`${path(instanceId)}/test`, { method: 'POST' });
  },
};
