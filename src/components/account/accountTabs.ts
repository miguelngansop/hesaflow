import { BarChart3, CreditCard, Shield, User, type LucideIcon } from 'lucide-react';

export type AccountTab = 'overview' | 'profile' | 'billing' | 'security';

/** Tabs of the account screen, also listed in the side menu. */
export const ACCOUNT_TABS: Array<{ id: AccountTab; label: string; icon: LucideIcon }> = [
  { id: 'overview', label: "Vue d'ensemble", icon: BarChart3 },
  { id: 'profile', label: 'Profil', icon: User },
  { id: 'billing', label: 'Facturation', icon: CreditCard },
  { id: 'security', label: 'Sécurité', icon: Shield },
];

/** Tab named in the address, or the first one. */
export const toAccountTab = (name: string | null): AccountTab =>
  ACCOUNT_TABS.find(tab => tab.id === name)?.id ?? 'overview';
