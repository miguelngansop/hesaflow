import type { User } from '@supabase/supabase-js';

/**
 * Demo mode (`VITE_DEMO_MODE=true`): the app runs on sample data, without
 * Supabase and without a sign-in step. The back end must run with its own
 * `DEMO_MODE` enabled, so that it accepts requests that carry no token.
 */
export const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';

/** The only user in demo mode. Same id as the one seeded by the back end. */
export const DEMO_USER: User = {
  id: '00000000-0000-4000-8000-000000000001',
  email: 'demo@hesaflow.example',
  user_metadata: { full_name: 'Alex Martin', company: 'Atelier Boréal' },
  app_metadata: {},
  aud: 'authenticated',
  created_at: '2026-01-15T09:00:00Z',
};
