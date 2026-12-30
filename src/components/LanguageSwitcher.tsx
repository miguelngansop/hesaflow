import React, { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';

interface LanguageSwitcherProps {
  className?: string;
}

const LANGUAGES = [
  { code: 'fr', label: 'FR', name: 'Français' },
  { code: 'en', label: 'EN', name: 'English' },
];

/** French or English, on the public pages. */
const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({ className = '' }) => {
  const { i18n } = useTranslation();
  // Two switchers on the same page must not share the same sliding pill.
  const pillId = useId();
  const current = (i18n.resolvedLanguage || i18n.language || 'fr').split('-')[0];

  const change = (code: string) => {
    if (code !== current) i18n.changeLanguage(code);
  };

  return (
    <div
      role="group"
      aria-label="Sélecteur de langue"
      className={`inline-flex items-center gap-0.5 p-0.5 rounded-full border border-slate-200 bg-slate-100/80 dark:border-slate-700 dark:bg-slate-800/70 ${className}`}
    >
      {LANGUAGES.map((lang) => {
        const active = current === lang.code;
        return (
          <button
            key={lang.code}
            type="button"
            onClick={() => change(lang.code)}
            aria-pressed={active}
            className="relative px-2.5 py-1 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
          >
            {active && (
              <motion.span
                layoutId={`lang-pill-${pillId}`}
                className="absolute inset-0 rounded-full bg-white shadow-sm ring-1 ring-slate-900/5 dark:bg-slate-700 dark:ring-white/10"
                transition={{ type: 'spring', stiffness: 500, damping: 34 }}
              />
            )}
            <span
              className={`relative z-10 text-xs font-semibold tracking-wide transition-colors duration-200 ${
                active
                  ? 'text-slate-900 dark:text-white'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {lang.label}
            </span>
          </button>
        );
      })}
    </div>
  );
};

export default LanguageSwitcher;
