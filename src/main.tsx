import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import ConfigurationError from './components/auth/ConfigurationError';
import ErrorBoundary from './components/ErrorBoundary';
import { SUPABASE_CONFIG_MISSING } from './services/supabaseClient';
import './i18n';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>{SUPABASE_CONFIG_MISSING ? <ConfigurationError /> : <App />}</ErrorBoundary>
  </StrictMode>,
);
