/// <reference types="vite/client" />

/** Settings of the web app, documented in `.env.example`. */
interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly VITE_DEMO_MODE?: string;
  readonly VITE_CONTACT_EMAIL?: string;
  readonly VITE_SITE_URL?: string;
  readonly VITE_LANDING_ONLY?: string;
  readonly VITE_DEMO_ENDPOINT?: string;
}
