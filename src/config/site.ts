export const SITE_NAME = 'Hesaflow';
export const SITE_URL = (import.meta.env.VITE_SITE_URL || 'https://hesaflow.softlydesign.com').replace(/\/$/, '');

/** `VITE_LANDING_ONLY=true`: public pages only, for a site without the API nor Supabase. */
export const LANDING_ONLY = import.meta.env.VITE_LANDING_ONLY === 'true';

/** Where demo requests are sent: the API, unless the public site has its own form handler. */
export const DEMO_ENDPOINT = import.meta.env.VITE_DEMO_ENDPOINT || `${import.meta.env.VITE_API_URL || ''}/api/demo-requests`;

/** Address shown to visitors, and used when their request cannot be sent. Empty: not shown. */
export const CONTACT_EMAIL = import.meta.env.VITE_CONTACT_EMAIL || '';

export const toAbsoluteUrl = (path: string): string => (path.startsWith('http') ? path : `${SITE_URL}${path}`);
