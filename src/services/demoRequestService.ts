import { DEMO_ENDPOINT } from '../config/site';
import { APIError, extractErrorMessage } from './http';

export interface DemoRequest {
  name: string;
  company: string;
  email: string;
  phone: string;
  volume: string;
  doc_types: string[];
  channel: string;
  system: string;
  team: string;
  notes: string;
  language: 'fr' | 'en';
}

/** Resolves to `true` when the visitor was sent an acknowledgement. No session is needed. */
export async function sendDemoRequest(request: DemoRequest): Promise<boolean> {
  const response = await fetch(DEMO_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });
  const body = (await response.json().catch(() => null)) as { ack_sent?: boolean } | null;
  if (!response.ok) {
    throw new APIError(extractErrorMessage(body, `Erreur HTTP ${response.status}`), response.status, body);
  }
  return body?.ack_sent === true;
}
