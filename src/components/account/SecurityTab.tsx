import React, { useState } from 'react';
import { LogOut, Shield } from 'lucide-react';
import { useSnackbar } from '../../contexts/SnackbarContext';
import { errorMessage } from '../../lib/errors';
import { supabase } from '../../services/supabaseClient';
import Button from '../ui/Button';
import Section from '../ui/Section';
import { inputClass, labelClass } from '../ui/styles';

const MIN_PASSWORD_LENGTH = 8;

/** Also the page opened by the link of a "forgotten password" message. */
const SecurityTab: React.FC<{ onSignOut: () => void }> = ({ onSignOut }) => {
  const { showSuccess, showError } = useSnackbar();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const isMismatch = confirmation !== '' && confirmation !== password;

  const changePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!supabase || password !== confirmation) return;
    setIsSaving(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setPassword('');
      setConfirmation('');
      showSuccess('Mot de passe modifié.');
    } catch (reason) {
      showError(errorMessage(reason));
    } finally {
      setIsSaving(false);
    }
  };

  if (!supabase) {
    return (
      <Section icon={Shield} title="Sécurité">
        <p className="text-sm text-slate-500 dark:text-gray-400">
          La démonstration n'a pas de connexion : il n'y a ni mot de passe ni session à gérer.
        </p>
      </Section>
    );
  }

  return (
    <div className="space-y-6">
      <Section icon={Shield} title="Mot de passe">
        <form onSubmit={changePassword} className="max-w-xl space-y-4">
          <label className="block">
            <span className={labelClass}>Nouveau mot de passe</span>
            <input
              type="password"
              autoComplete="new-password"
              required
              minLength={MIN_PASSWORD_LENGTH}
              value={password}
              onChange={event => setPassword(event.target.value)}
              className={inputClass}
            />
          </label>
          <label className="block">
            <span className={labelClass}>Confirmation</span>
            <input
              type="password"
              autoComplete="new-password"
              required
              value={confirmation}
              onChange={event => setConfirmation(event.target.value)}
              className={inputClass}
            />
          </label>
          {isMismatch && (
            <p className="text-sm text-red-600 dark:text-red-400">Les deux mots de passe sont différents.</p>
          )}
          <Button type="submit" variant="accent" busy={isSaving} disabled={!password || password !== confirmation}>
            Modifier le mot de passe
          </Button>
        </form>
      </Section>
      <Section icon={LogOut} title="Session">
        <Button variant="secondary" icon={LogOut} onClick={onSignOut}>
          Se déconnecter
        </Button>
      </Section>
    </div>
  );
};

export default SecurityTab;
