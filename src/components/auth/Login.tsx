import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react';
import { accountService } from '../../services/accountService';
import { supabase } from '../../services/supabaseClient';
import DarkHeroBand from '../public/DarkHeroBand';
import { reveal, stagger } from '../public/motion';
import PublicFooter from '../public/PublicFooter';
import PublicHeader from '../public/PublicHeader';
import Seo from '../public/Seo';
import { errorMessage } from '../../lib/errors';
import { workspaceNameFor } from './workspaceName';

const inputClass =
  'w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-400 dark:focus:border-blue-600 transition-colors';

/** Sign-in page. Accounts are opened on invitation: there is no public sign-up. */
const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      await accountService.ensureWorkspace(workspaceNameFor(data.user));
      navigate('/instances');
    } catch (reason) {
      setError(errorMessage(reason, 'Une erreur est survenue lors de la connexion.'));
    } finally {
      setLoading(false);
    }
  };

  const handleForgottenPassword = async () => {
    if (!supabase) return;
    setError(null);
    setInfo(null);
    if (!email) {
      setError("Indiquez d'abord votre adresse courriel.");
      return;
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/account?tab=security`,
    });
    if (error) setError(error.message);
    else setInfo('Si un compte existe pour cette adresse, un lien de réinitialisation vient de lui être envoyé.');
  };

  return (
    <div className="relative min-h-screen bg-slate-100 text-slate-900 dark:bg-slate-950 dark:text-slate-100 antialiased flex flex-col">
      <Seo title="Connexion" description="Connectez-vous à votre compte Hesaflow." path="/login" noindex />
      <DarkHeroBand heightClass="h-[30rem]" />
      <PublicHeader />

      <main className="relative flex-1 flex flex-col items-center py-12 sm:py-16 px-5 sm:px-8">
        <motion.div variants={stagger} initial="hidden" animate="show" className="text-center mb-10">
          <motion.h1
            variants={reveal}
            className="text-3xl sm:text-4xl font-bold tracking-tight text-white mb-3 [text-shadow:0_2px_24px_rgba(0,0,0,0.35)]"
          >
            Bon retour
          </motion.h1>
          <motion.p variants={reveal} className="text-lg text-slate-300">
            Connectez-vous à votre compte
          </motion.p>
        </motion.div>

        <motion.div
          variants={reveal}
          initial="hidden"
          animate="show"
          className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-2xl shadow-slate-950/25 dark:shadow-black/50"
        >
          {/* Formulaire */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="sr-only">
                Adresse courriel
              </label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
                placeholder="Adresse courriel"
                required
              />
            </div>

            <div className="relative">
              <label htmlFor="login-password" className="sr-only">
                Mot de passe
              </label>
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`${inputClass} pr-12`}
                placeholder="Mot de passe"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
            
            {info && (
              <div className="bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/50 rounded-xl p-3 flex items-start gap-2">
                <CheckCircle2 className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
                <p className="text-blue-700 dark:text-blue-400 text-sm">{info}</p>
              </div>
            )}
            
            {error && (
              <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/50 rounded-xl p-3 flex items-start gap-2">
                <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-red-700 dark:text-red-400 text-sm">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white py-3 px-4 rounded-xl font-semibold text-sm hover:bg-blue-700 transition-all shadow-sm shadow-blue-600/25 hover:shadow-md hover:shadow-blue-600/30 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Connexion…</span>
                </>
              ) : (
                <span>Se connecter</span>
              )}
            </button>
          </form>

          <div className="text-center mt-5">
            <button
              type="button"
              onClick={handleForgottenPassword}
              className="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
            >
              Mot de passe oublié ?
            </button>
          </div>
        </motion.div>

        {/* Accounts are opened on invitation. */}
        <motion.p
          variants={reveal}
          initial="hidden"
          animate="show"
          className="text-sm text-slate-500 dark:text-slate-400 text-center mt-8 max-w-md"
        >
          Pas encore de compte ? L'accès se fait sur invitation.{' '}
          <Link
            to="/demo"
            className="text-blue-600 dark:text-blue-400 hover:text-blue-700 font-medium transition-colors"
          >
            Réserver une démo
          </Link>
        </motion.p>
      </main>

      <div className="relative">
        <PublicFooter />
      </div>
    </div>
  );
};

export default Login;
