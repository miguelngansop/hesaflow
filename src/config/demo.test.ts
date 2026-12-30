import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

beforeEach(() => vi.resetModules());
afterEach(() => vi.unstubAllEnvs());

const stubEnv = (demo: string, url: string, key: string) => {
  vi.stubEnv('VITE_DEMO_MODE', demo);
  vi.stubEnv('VITE_LANDING_ONLY', '');
  vi.stubEnv('VITE_SUPABASE_URL', url);
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', key);
};

describe('demo mode', () => {
  it('needs no Supabase, even when it is configured', async () => {
    stubEnv('true', 'https://project.supabase.example', 'key');
    const { supabase, SUPABASE_CONFIG_MISSING, getAccessToken } = await import('../services/supabaseClient');
    expect(supabase).toBeNull();
    expect(SUPABASE_CONFIG_MISSING).toBe(false);
    await expect(getAccessToken()).resolves.toBeNull();
  });

  it('is off unless the variable is exactly "true"', async () => {
    stubEnv('false', '', '');
    const { DEMO_MODE } = await import('./demo');
    expect(DEMO_MODE).toBe(false);
  });

  it('reports missing settings outside demo mode instead of failing', async () => {
    stubEnv('', '', '');
    const { supabase, SUPABASE_CONFIG_MISSING } = await import('../services/supabaseClient');
    expect(supabase).toBeNull();
    expect(SUPABASE_CONFIG_MISSING).toBe(true);
  });
});
