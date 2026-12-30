import React from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { SITE_NAME } from '../../config/site';
import { blogPosts } from '../../data/blogPosts';
import { breadcrumbLd } from '../../lib/structuredData';
import { stagger } from '../public/motion';
import PublicFooter from '../public/PublicFooter';
import PublicHeader from '../public/PublicHeader';
import SectionTitle from '../public/SectionTitle';
import Seo from '../public/Seo';
import PostCard from './PostCard';

const BlogIndex: React.FC = () => {
  const { t, i18n } = useTranslation();

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 antialiased dark:bg-slate-950 dark:text-slate-100">
      <Seo
        title={t('blog.title')}
        description={t('landing.blog.subtitle')}
        path="/blog"
        lang={i18n.language}
        jsonLd={[
          breadcrumbLd([
            { name: SITE_NAME, path: '/' },
            { name: t('navigation.blog'), path: '/blog' },
          ]),
        ]}
      />
      <PublicHeader />
      <main className="mx-auto max-w-6xl px-5 pb-24 pt-12 sm:px-8 sm:pt-16">
        <SectionTitle
          as="h1"
          badge={t('landing.blog.badge')}
          title={t('blog.title')}
          subtitle={t('landing.blog.subtitle')}
          className="mb-14"
        />
        <motion.div variants={stagger} initial="hidden" animate="show" className="grid gap-5 md:grid-cols-3">
          {blogPosts.map(post => (
            <PostCard key={post.slug} post={post} />
          ))}
        </motion.div>
      </main>
      <PublicFooter />
    </div>
  );
};

export default BlogIndex;
