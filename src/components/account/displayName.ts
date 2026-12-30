import type { User } from '@supabase/supabase-js';

/** Name typed in the profile, or the start of the address. */
export function displayName({ user_metadata, email }: User): string {
  const fullName: unknown = user_metadata.full_name;
  if (typeof fullName === 'string' && fullName.trim()) return fullName;
  return email?.split('@')[0] || 'Mon compte';
}
