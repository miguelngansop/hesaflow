import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Bell, Check, ScanLine, ShieldCheck, Upload, UserCheck, Webhook, Zap } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { blogPosts } from '../../data/blogPosts';
import { pick } from '../../data/localized';
import { useCases } from '../../data/useCases';
import { organizationLd, websiteLd } from '../../lib/structuredData';
import PostCard from '../blog/PostCard';
import { reveal, stagger } from '../public/motion';
import PublicFooter from '../public/PublicFooter';
import PublicHeader from '../public/PublicHeader';
import SectionTitle from '../public/SectionTitle';
import Seo from '../public/Seo';
import Hero from './Hero';
import { InlineProductVideo } from './ProductVideo';
import StackedCards, { type StackedCard } from './StackedCards';
import ActivityVisual from './visuals/ActivityVisual';
import BatchVisual from './visuals/BatchVisual';
import DeliveryVisual from './visuals/DeliveryVisual';
import FieldCheckVisual from './visuals/FieldCheckVisual';
import InvoiceLinesVisual from './visuals/InvoiceLinesVisual';
import ReviewVisual from './visuals/ReviewVisual';
import UploadVisual from './visuals/UploadVisual';

const LATEST_POSTS = 3;

/** Programs that can use the exported data. */
const TOOLS = [
  { name: 'Microsoft Excel', logo: '/logos/excel.svg', heightClass: 'h-8' },
  { name: 'QuickBooks', logo: '/logos/quickbooks.svg', heightClass: 'h-7' },
  { name: 'Sage', logo: '/logos/sage.svg', heightClass: 'h-7' },
  { name: 'Acomba', logo: '/logos/acomba.svg', heightClass: 'h-5' },
  { name: 'Odoo', logo: '/logos/odoo.svg', heightClass: 'h-6' },
];

type CardSource = Pick<StackedCard, 'icon' | 'Visual'> & { key: string };

const REASONS: CardSource[] = [
  { key: 'reading', icon: ScanLine, Visual: InvoiceLinesVisual },
  { key: 'checks', icon: ShieldCheck, Visual: FieldCheckVisual },
  { key: 'volume', icon: Zap, Visual: BatchVisual },
];

const PLATFORM: CardSource[] = [
  { key: 'intake', icon: Upload, Visual: UploadVisual },
  { key: 'tracking', icon: Bell, Visual: ActivityVisual },
  { key: 'review', icon: UserCheck, Visual: ReviewVisual },
  { key: 'delivery', icon: Webhook, Visual: DeliveryVisual },
];

const containerClass = 'mx-auto max-w-6xl px-5 sm:px-8';
const sectionClass = 'scroll-mt-10 py-20 sm:py-28';
const tintedClass = 'border-y border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-900/40';
const appearOnScroll = {
  variants: stagger,
  initial: 'hidden',
  whileInView: 'show',
  viewport: { once: true, margin: '-80px' },
};

const Landing: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { hash, key: visit } = useLocation();
  const language = i18n.language;

  // Links such as /#features, also when they come from another page.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' });
  }, [hash, visit]);

  const toCards = (section: string, sources: CardSource[]): StackedCard[] =>
    sources.map(({ key, icon, Visual }) => ({
      icon,
      Visual,
      title: t(`landing.${section}.${key}.title`),
      description: t(`landing.${section}.${key}.description`),
    }));

  const sectionTitle = (section: string) => ({
    badge: t(`landing.${section}.badge`),
    title: t(`landing.${section}.title`),
    subtitle: t(`landing.${section}.subtitle`),
  });

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 antialiased dark:bg-slate-950 dark:text-slate-100">
      <Seo
        title={t('landing.hero.title')}
        description={t('landing.hero.subtitle')}
        path="/"
        lang={language}
        jsonLd={[organizationLd(), websiteLd()]}
      />
      <PublicHeader />
      <Hero />

      <section className="bg-slate-950 pb-20 sm:pb-28">
        <div className="mx-auto -mt-8 max-w-4xl px-5 sm:-mt-12 sm:px-8">
          <InlineProductVideo />
        </div>
      </section>

      <section className="py-10 sm:py-14">
        <div className={containerClass}>
          <p className="mb-7 text-center text-sm font-medium text-slate-500 dark:text-slate-400">
            {t('landing.tools')}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-6 sm:gap-x-14">
            {TOOLS.map(({ name, logo, heightClass }) => (
              <img
                key={name}
                src={logo}
                alt={name}
                loading="lazy"
                className={`${heightClass} w-auto opacity-90 dark:opacity-70 dark:brightness-0 dark:invert`}
              />
            ))}
          </div>
        </div>
      </section>

      <section id="features" className={sectionClass}>
        <div className={containerClass}>
          <SectionTitle {...sectionTitle('reasons')} className="mx-auto mb-14 text-center" />
          <StackedCards cards={toCards('reasons', REASONS)} />
        </div>
      </section>

      <section className={`${sectionClass} ${tintedClass}`}>
        <div className={containerClass}>
          <SectionTitle {...sectionTitle('platform')} className="mx-auto mb-14 text-center" />
          <StackedCards cards={toCards('platform', PLATFORM)} />
        </div>
      </section>

      <section id="use-cases" className={sectionClass}>
        <div className={containerClass}>
          <SectionTitle {...sectionTitle('useCases')} className="mx-auto mb-14 text-center" />
          <motion.div {...appearOnScroll} className="grid gap-5 md:grid-cols-3">
            {useCases.map(({ slug, image, sector, documents, description, outcomes }) => (
              <motion.article
                key={slug}
                variants={reveal}
                className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
              >
                <img
                  src={image}
                  alt=""
                  loading="lazy"
                  className="aspect-[3/2] w-full border-b border-slate-200 object-cover dark:border-slate-800"
                />
                <div className="flex flex-grow flex-col p-7">
                  <h3 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">{pick(sector, language)}</h3>
                  <div className="mb-5 flex flex-wrap gap-1.5">
                    {pick(documents, language).map(name => (
                      <span
                        key={name}
                        className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                      >
                        {name}
                      </span>
                    ))}
                  </div>
                  <p className="mb-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {pick(description, language)}
                  </p>
                  <ul className="mt-auto space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
                    {pick(outcomes, language).map(outcome => (
                      <li key={outcome} className="flex items-start gap-2.5">
                        <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-blue-600 dark:text-blue-400" />
                        {outcome}
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.article>
            ))}
          </motion.div>
        </div>
      </section>

      <section className={`${sectionClass} ${tintedClass}`}>
        <div className={containerClass}>
          <SectionTitle {...sectionTitle('blog')} className="mb-12" />
          <motion.div {...appearOnScroll} className="grid gap-5 md:grid-cols-3">
            {blogPosts.slice(0, LATEST_POSTS).map(post => (
              <PostCard key={post.slug} post={post} />
            ))}
          </motion.div>
          <Link
            to="/blog"
            className="mt-8 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 transition-all hover:gap-2.5 dark:text-blue-400"
          >
            {t('landing.blog.all')}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <section className="py-20 sm:py-24">
        <div className="mx-auto max-w-5xl px-5 sm:px-8">
          <div className="rounded-3xl border border-slate-800 bg-slate-900 bg-[radial-gradient(60%_80%_at_50%_0%,rgba(37,99,235,0.3),transparent)] px-6 py-14 text-center sm:px-12 sm:py-16">
            <h2 className="mb-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">{t('landing.cta.title')}</h2>
            <p className="mx-auto mb-8 max-w-2xl text-lg text-slate-300">{t('landing.cta.subtitle')}</p>
            <Link
              to="/demo"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition-colors hover:bg-blue-700"
            >
              {t('landing.nav.bookDemo')}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
};

export default Landing;
