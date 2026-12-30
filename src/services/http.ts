/**
 * HTTP layer shared by every service: base URL, authentication, timeout,
 * retries and a single error type.
 */
import { getAccessToken } from './supabaseClient';

const API_BASE_URL = import.meta.env.VITE_API_URL || '';

const DEFAULT_TIMEOUT_MS = 30_000;
const RETRY_DELAY_MS = 1_000;

/** Methods that can be sent twice without side effects. */
const RETRYABLE_METHODS = new Set(['GET', 'HEAD']);

export class APIError extends Error {
  constructor(
    message: string,
    /** HTTP status, or 0 when no response was received. */
    public readonly status: number,
    public readonly body?: unknown,
  ) {
    super(message);
    this.name = 'APIError';
  }

  isNetworkError(): boolean {
    return this.status === 0;
  }

  isAuthError(): boolean {
    return this.status === 401 || this.status === 403;
  }

  isValidationError(): boolean {
    return this.status === 400 || this.status === 422;
  }
}

/** Readable message from an error body (FastAPI `detail`, `message`, `error`…). */
export function extractErrorMessage(body: unknown, fallback: string): string {
  if (typeof body === 'string' && body) return body;
  if (typeof body !== 'object' || body === null) return fallback;

  const { detail, message, error } = body as Record<string, unknown>;
  // FastAPI validation errors: detail = [{ loc, msg, type }, …]
  if (Array.isArray(detail)) {
    const messages = detail
      .map(item => (item as { msg?: unknown } | null)?.msg)
      .filter((msg): msg is string => typeof msg === 'string');
    if (messages.length > 0) return messages.join(' ; ');
  }
  for (const candidate of [detail, message, error]) {
    if (typeof candidate === 'string' && candidate) return candidate;
    if (typeof candidate === 'object' && candidate !== null && !Array.isArray(candidate)) {
      const nested = (candidate as Record<string, unknown>).message;
      if (typeof nested === 'string' && nested) return nested;
    }
  }
  return fallback;
}

export interface ApiRequestOptions extends Omit<RequestInit, 'signal'> {
  timeout?: number;
  /** Extra attempts after a network error, a 429 or a 5xx. GET only by default. */
  retries?: number;
}

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const isTransient = (error: APIError) =>
  error.status === 0 || error.status === 429 || error.status >= 500;

async function send(endpoint: string, options: RequestInit, timeout: number): Promise<Response> {
  const headers = new Headers(options.headers);
  const token = await getAccessToken();
  if (token && !headers.has('Authorization')) headers.set('Authorization', `Bearer ${token}`);
  // The browser sets the multipart boundary itself for FormData bodies.
  if (typeof options.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
      signal: controller.signal,
    });
  } catch {
    throw new APIError(
      controller.signal.aborted
        ? 'Le serveur met trop de temps à répondre.'
        : 'Impossible de joindre le serveur.',
      0,
    );
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    throw new APIError(extractErrorMessage(body, `Erreur HTTP ${response.status}`), response.status, body);
  }
  return response;
}

/** Sends an authenticated request and returns the raw response (files, blobs). */
export async function apiFetch(endpoint: string, options: ApiRequestOptions = {}): Promise<Response> {
  const { timeout = DEFAULT_TIMEOUT_MS, retries, ...init } = options;
  const method = (init.method ?? 'GET').toUpperCase();
  const extraAttempts = retries ?? (RETRYABLE_METHODS.has(method) ? 2 : 0);

  for (let attempt = 0; ; attempt++) {
    try {
      return await send(endpoint, init, timeout);
    } catch (error) {
      const canRetry = error instanceof APIError && isTransient(error) && attempt < extraAttempts;
      if (!canRetry) throw error;
      await wait(RETRY_DELAY_MS * (attempt + 1));
    }
  }
}

/** Sends an authenticated request and parses the JSON response. */
export async function apiRequest<T>(endpoint: string, options?: ApiRequestOptions): Promise<T> {
  const response = await apiFetch(endpoint, options);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

/** `?a=1&b=2` from an object, without the undefined values. */
export function toQuery(params: Record<string, string | number | boolean | undefined> = {}): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : '';
}
