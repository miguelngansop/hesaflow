import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LANDING_ONLY } from '../../config/site';
import BrandLogo from './BrandLogo';

const FooterColumn: React.FC<{ title: string; links: Array<{ label: string; to: string }> }> = ({ title, links }) => (
  <div>
    <div className="text-sm font-semibold text-slate-900 dark:text-white mb-3">{title}</div>
    <ul className="space-y-2">
      {links.map(({ label, to }) => (
        <li key={to}>
          <Link
            to={to}
            className="text-sm text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
          >
            {label}
          </Link>
        </li>
      ))}
    </ul>
  </div>
);

const PublicFooter: React.FC = () => {
  const { t } = useTranslation();
  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2 lg:col-span-1">
            <BrandLogo />
            <p className="mt-4 text-sm text-slate-500 dark:text-slate-400 max-w-xs leading-relaxed">
              {t('footer.tagline')}
            </p>
          </div>
          <FooterColumn
            title={t('footer.product')}
            links={[
              { label: t('navigation.features'), to: '/#features' },
              { label: t('navigation.useCases'), to: '/#use-cases' },
            ]}
          />
          <FooterColumn title={t('footer.resources')} links={[{ label: t('navigation.blog'), to: '/blog' }]} />
          <FooterColumn
            title={t('footer.account')}
            links={[
              ...(LANDING_ONLY ? [] : [{ label: t('auth.login'), to: '/login' }]),
              { label: t('landing.nav.bookDemo'), to: '/demo' },
            ]}
          />
        </div>
        <div className="mt-10 pt-6 border-t border-slate-200 dark:border-slate-800 text-sm text-slate-500 dark:text-slate-400">
          {t('landing.footer.copyright', { year: new Date().getFullYear() })}
        </div>
      </div>
    </footer>
  );
};

export default PublicFooter;
