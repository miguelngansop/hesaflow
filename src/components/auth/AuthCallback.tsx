import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, XCircle } from 'lucide-react';
import { errorMessage } from '../../lib/errors';
import { accountService } from '../../services/accountService';
import { supabase } from '../../services/supabaseClient';
import { workspaceNameFor } from './workspaceName';

/** The Supabase client reads the tokens from the address by itself; then the workspace is prepared. */
async function openSession(): Promise<void> {
  const { data } = supabase ? await supabase.auth.getSession() : { data: { session: null } };
  if (!data.session) throw new Error("Ce lien de connexion n'est pas valide ou a expiré.");
  await accountService.ensureWorkspace(workspaceNameFor(data.session.user));
}

/** Landing point of the links sent by Supabase (invitation, confirmation). */
const AuthCallback: React.FC = () => {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    openSession()
      .then(() => navigate('/instances', { replace: true }))
      .catch((reason: unknown) => setError(errorMessage(reason)));
  }, [navigate]);

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-2xl shadow-xl p-8 text-center">
        {error ? (
          <>
            <XCircle className="w-12 h-12 text-red-600 dark:text-red-400 mx-auto mb-4" />
            <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-2">Connexion impossible</h1>
            <p className="text-gray-600 dark:text-gray-300 mb-4">{error}</p>
            <Link to="/login" className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline">
              Retour à la page de connexion
            </Link>
          </>
        ) : (
          <>
            <Loader2 className="w-12 h-12 text-blue-600 mx-auto mb-4 animate-spin" />
            <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-2">Connexion en cours…</h1>
            <p className="text-gray-600 dark:text-gray-300">Nous préparons votre espace de travail.</p>
          </>
        )}
      </div>
    </div>
  );
};

export default AuthCallback;
