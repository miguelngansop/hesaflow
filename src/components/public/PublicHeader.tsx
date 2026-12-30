import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LANDING_ONLY } from '../../config/site';
import { useTheme } from '../../contexts/ThemeContext';
import LanguageSwitcher from '../LanguageSwitcher';
import BrandLogo from './BrandLogo';
import { riseItem, stagger } from './motion';

const NAV_LINKS = [
  { to: '/#features', key: 'navigation.features' },
  { to: '/#use-cases', key: 'navigation.useCases' },
  { to: '/blog', key: 'navigation.blog' },
];

const mobileLinkClass =
  'block px-3 py-2.5 rounded-lg text-slate-700 dark:text-slate-200 font-medium hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors';

/** Links of the wide layout, with a line that slides under the hovered one. */
const DesktopNav: React.FC = () => {
  const { t } = useTranslation();
  const [hovered, setHovered] = useState<string | null>(null);
  return (
    <nav className="hidden md:flex items-center gap-6 text-sm font-medium" onMouseLeave={() => setHovered(null)}>
      {NAV_LINKS.map(({ to, key }) => (
        <Link
          key={to}
          to={to}
          onMouseEnter={() => setHovered(to)}
          className="relative py-1 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          {t(key)}
          {hovered === to && (
            <motion.span
              layoutId="nav-underline"
              className="absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full bg-blue-600 dark:bg-blue-400"
              transition={{ type: 'spring', stiffness: 500, damping: 34 }}
            />
          )}
        </Link>
      ))}
    </nav>
  );
};

/** Floating navigation bar, shared by all public pages. */
const PublicHeader: React.FC = () => {
  const { t } = useTranslation();
  const { resolvedTheme, toggleTheme } = useTheme();
  const { pathname, hash } = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const isDark = resolvedTheme === 'dark';
  const ThemeIcon = isDark ? Sun : Moon;

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!isMenuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [isMenuOpen]);

  useEffect(() => setIsMenuOpen(false), [pathname, hash]);

  return (
    <motion.header
      initial={{ y: -24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="sticky top-0 z-50 px-3 sm:px-5 pt-3 sm:pt-4"
    >
      <div
        className={`max-w-6xl mx-auto h-14 sm:h-16 flex items-center justify-between gap-4 rounded-full pl-5 pr-3 sm:pr-4 border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 transition-all duration-300 ${
          isScrolled
            ? 'shadow-xl shadow-slate-900/[0.10] dark:shadow-black/30'
            : 'shadow-lg shadow-slate-900/[0.06] dark:shadow-black/20'
        }`}
      >
        <BrandLogo />
        <DesktopNav />

        <div className="hidden md:flex items-center gap-2">
          <button
            onClick={toggleTheme}
            aria-label={t(isDark ? 'common.lightMode' : 'common.darkMode')}
            className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          >
            <ThemeIcon className="h-4 w-4" />
          </button>
          <LanguageSwitcher />
          {!LANDING_ONLY && (
            <Link
              to="/login"
              className="px-3.5 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              {t('auth.login')}
            </Link>
          )}
          <Link
            to="/demo"
            className="px-4 py-2 text-sm font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all hover:shadow-md hover:shadow-blue-600/30 shadow-sm shadow-blue-600/25 active:scale-95"
          >
            {t('landing.nav.bookDemo')}
          </Link>
        </div>

        <button
          onClick={() => setIsMenuOpen(open => !open)}
          aria-label="Menu"
          aria-expanded={isMenuOpen}
          className="md:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
        >
          {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="md:hidden max-w-6xl mx-auto mt-2 overflow-hidden rounded-3xl border border-slate-200/80 dark:border-slate-700/70 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md shadow-lg shadow-slate-900/[0.06]"
          >
            <motion.div variants={stagger} initial="hidden" animate="show" className="px-4 py-5 space-y-1">
              {NAV_LINKS.map(({ to, key }) => (
                <motion.div key={to} variants={riseItem}>
                  <Link to={to} className={mobileLinkClass}>
                    {t(key)}
                  </Link>
                </motion.div>
              ))}
              <motion.div
                variants={riseItem}
                className="pt-4 mt-2 border-t border-slate-200 dark:border-slate-800 space-y-3"
              >
                <div className="flex items-center justify-between px-3">
                  <span className="text-sm text-slate-500 dark:text-slate-400">{t('common.theme')}</span>
                  <button
                    onClick={toggleTheme}
                    className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200"
                  >
                    <ThemeIcon className="h-4 w-4" />
                    {t(isDark ? 'common.lightMode' : 'common.darkMode')}
                  </button>
                </div>
                <div className="flex items-center justify-between px-3">
                  <span className="text-sm text-slate-500 dark:text-slate-400">{t('common.language')}</span>
                  <LanguageSwitcher />
                </div>
                {!LANDING_ONLY && (
                  <Link to="/login" className={mobileLinkClass}>
                    {t('auth.login')}
                  </Link>
                )}
                <Link
                  to="/demo"
                  className="block w-full text-center px-4 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
                >
                  {t('landing.nav.bookDemo')}
                </Link>
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
};

export default PublicHeader;
