/** Classes shared by form controls and buttons, so every screen looks the same. */

/** Without a width, for the controls of a toolbar. */
export const controlClass =
  'rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm placeholder-slate-400 transition-colors focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-gray-100 dark:placeholder-gray-500';

export const inputClass = `w-full ${controlClass}`;

export const labelClass = 'mb-1.5 block text-sm font-medium text-slate-700 dark:text-gray-200';

export const linkClass = 'text-sm font-medium text-blue-600 hover:underline dark:text-blue-400';

const BUTTON_VARIANTS = {
  primary: 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700',
  accent: 'bg-blue-600 text-white hover:bg-blue-700',
  secondary:
    'border border-slate-300 text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-gray-200 dark:hover:bg-slate-800',
  danger: 'bg-red-600 text-white hover:bg-red-700',
};

export type ButtonVariant = keyof typeof BUTTON_VARIANTS;

/** For links that look like buttons; buttons use `<Button>`. */
export const buttonClass = (variant: ButtonVariant): string =>
  `inline-flex flex-shrink-0 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${BUTTON_VARIANTS[variant]}`;
