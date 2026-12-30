import React from 'react';

/** Shown instead of the app when the build has neither Supabase nor demo mode. */
const ConfigurationError: React.FC = () => (
  <main className="min-h-screen flex items-center justify-center bg-slate-100 dark:bg-slate-950 px-5">
    <div className="max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8">
      <h1 className="text-lg font-semibold text-slate-900 dark:text-gray-100">Configuration incomplète</h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-gray-300">
        Définissez <code>VITE_SUPABASE_URL</code> et <code>VITE_SUPABASE_ANON_KEY</code> pour activer la connexion,
        ou <code>VITE_DEMO_MODE=true</code> pour essayer l'application avec des données d'exemple.
      </p>
      <p className="mt-2 text-sm text-slate-500 dark:text-gray-400">
        Relancez ensuite la compilation ou le serveur de développement.
      </p>
    </div>
  </main>
);

export default ConfigurationError;
