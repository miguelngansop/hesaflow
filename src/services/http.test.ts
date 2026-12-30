import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { APIError, apiRequest, extractErrorMessage, toQuery } from './http';

const getAccessToken = vi.hoisted(() => vi.fn());
vi.mock('./supabaseClient', () => ({ getAccessToken }));

const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const sentHeaders = () => fetchMock.mock.calls[0][1]?.headers as Headers;

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  vi.useFakeTimers();
  getAccessToken.mockResolvedValue(null);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe('extractErrorMessage', () => {
  it('reads the formats used by the API', () => {
    expect(extractErrorMessage({ detail: 'Introuvable' }, '?')).toBe('Introuvable');
    expect(extractErrorMessage({ detail: [{ msg: 'Nom requis' }, { msg: 'Type requis' }] }, '?')).toBe(
      'Nom requis ; Type requis',
    );
    expect(extractErrorMessage({ error: { message: 'Refusé' } }, '?')).toBe('Refusé');
  });

  it('falls back when there is nothing to read', () => {
    expect(extractErrorMessage(null, 'Erreur HTTP 500')).toBe('Erreur HTTP 500');
    expect(extractErrorMessage({ detail: [] }, 'Erreur HTTP 422')).toBe('Erreur HTTP 422');
  });
});

describe('apiRequest', () => {
  it('sends the token of the session, and none without a session', async () => {
    fetchMock.mockImplementation(async () => json({}));
    await apiRequest('/api/instances');
    expect(sentHeaders().has('Authorization')).toBe(false);

    fetchMock.mockClear();
    getAccessToken.mockResolvedValue('abc');
    await apiRequest('/api/instances');
    expect(sentHeaders().get('Authorization')).toBe('Bearer abc');
  });

  it('returns nothing for a 204', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    await expect(apiRequest('/api/instances/1', { method: 'DELETE' })).resolves.toBeUndefined();
  });

  it('keeps the status and the message of a refusal, without a retry', async () => {
    fetchMock.mockResolvedValue(json({ detail: 'Modèle en lecture seule' }, 403));
    const error = await apiRequest('/api/templates/1').catch((reason: unknown) => reason);
    expect(error).toBeInstanceOf(APIError);
    expect(error).toMatchObject({ status: 403, message: 'Modèle en lecture seule' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('tries a read again after a server error', async () => {
    fetchMock.mockResolvedValueOnce(json({}, 503)).mockResolvedValueOnce(json({ ok: true }));
    const request = apiRequest('/api/instances');
    await vi.runAllTimersAsync();
    await expect(request).resolves.toEqual({ ok: true });
  });

  it('never sends a write twice', async () => {
    fetchMock.mockRejectedValue(new TypeError('network'));
    const error = await apiRequest('/api/instances', { method: 'POST', body: '{}' }).catch((reason: unknown) => reason);
    expect(error).toMatchObject({ status: 0, message: 'Impossible de joindre le serveur.' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('toQuery', () => {
  it('leaves out what is not set', () => {
    expect(toQuery({ page: 2, search: '', status: undefined, active: false })).toBe('?page=2&active=false');
    expect(toQuery()).toBe('');
  });
});
