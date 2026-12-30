import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { DEMO_MODE } from '../config/demo';
import { LANDING_ONLY } from '../config/site';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

/** True when this build needs Supabase but its settings are missing. */
export const SUPABASE_CONFIG_MISSING = !DEMO_MODE && !LANDING_ONLY && !(url && anonKey);

/**
 * The single Supabase client of the app (sign-in only).
 * `null` in demo mode, on the public showcase build, or when not configured.
 */
export const supabase: SupabaseClient | null =
  !DEMO_MODE && url && anonKey ? createClient(url, anonKey) : null;

/** Access token of the current session, or `null` when nobody is signed in. */
export async function getAccessToken(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}
