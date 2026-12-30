import type { User } from '@supabase/supabase-js';

/** Name of the workspace created at the first sign-in. The user can change it later. */
export const workspaceNameFor = (user: Pick<User, 'email' | 'user_metadata'>): string =>
  user.user_metadata?.company || user.user_metadata?.full_name || user.email?.split('@')[0] || 'Mon entreprise';
