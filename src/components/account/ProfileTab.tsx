import React, { useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { User as UserIcon } from 'lucide-react';
import { useSnackbar } from '../../contexts/SnackbarContext';
import { formatDate } from '../../lib/dates';
import { errorMessage } from '../../lib/errors';
import { supabase } from '../../services/supabaseClient';
import Button from '../ui/Button';
import Section from '../ui/Section';
import { inputClass, labelClass } from '../ui/styles';

const readText = (value: unknown): string => (typeof value === 'string' ? value : '');

const ProfileTab: React.FC<{ user: User }> = ({ user }) => {
  const { showSuccess, showError } = useSnackbar();
  const savedName = readText(user.user_metadata.full_name);
  const savedCompany = readText(user.user_metadata.company);
  const [fullName, setFullName] = useState(savedName);
  const [company, setCompany] = useState(savedCompany);
  const [isSaving, setIsSaving] = useState(false);

  const hasChanges = fullName.trim() !== savedName || company.trim() !== savedCompany;

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!supabase) return;
    setIsSaving(true);
    try {
      const { error } = await supabase.auth.updateUser({
        data: { full_name: fullName.trim(), company: company.trim() },
      });
      if (error) throw error;
      showSuccess('Profil enregistré.');
    } catch (reason) {
      showError(errorMessage(reason));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Section icon={UserIcon} title="Profil" subtitle={`Membre depuis le ${formatDate(user.created_at)}`}>
      <form onSubmit={save} className="max-w-xl space-y-4">
        <label className="block">
          <span className={labelClass}>Nom complet</span>
          <input
            autoComplete="name"
            value={fullName}
            onChange={event => setFullName(event.target.value)}
            disabled={!supabase}
            className={inputClass}
          />
        </label>
        <label className="block">
          <span className={labelClass}>Entreprise</span>
          <input
            autoComplete="organization"
            value={company}
            onChange={event => setCompany(event.target.value)}
            disabled={!supabase}
            className={inputClass}
          />
        </label>
        <label className="block">
          <span className={labelClass}>Adresse courriel</span>
          <input value={user.email ?? ''} disabled className={inputClass} />
        </label>
        {supabase ? (
          <Button type="submit" variant="accent" busy={isSaving} disabled={!hasChanges}>
            Enregistrer
          </Button>
        ) : (
          <p className="text-sm text-slate-500 dark:text-gray-400">Le profil de démonstration ne peut pas être modifié.</p>
        )}
      </form>
    </Section>
  );
};

export default ProfileTab;
