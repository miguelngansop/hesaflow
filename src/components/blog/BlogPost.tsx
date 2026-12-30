import React from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowRight, Linkedin } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SITE_NAME } from '../../config/site';
import { blogPosts, getBlogPost, type Author } from '../../data/blogPosts';
import { pick } from '../../data/localized';
import { blogPostLd, breadcrumbLd } from '../../lib/structuredData';
import BackLink from '../public/BackLink';
import PublicFooter from '../public/PublicFooter';
import PublicHeader from '../public/PublicHeader';
import Seo from '../public/Seo';
import BlockView from './BlockView';
import PostMeta from './PostMeta';

const RELATED_POSTS = 2;

const AuthorLine: React.FC<{ author: Author; language: string }> = ({ author, language }) => (
  <div className="flex items-center gap-3">
    <img src={author.avatar} alt="" className="h-10 w-10 flex-shrink-0 rounded-full object-cover" />
    <div>
      <a
        href={author.linkedin}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-1.5 text-sm font-medium text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400"
      >
        {author.name}
        <Linkedin className="h-3.5 w-3.5 text-slate-400" aria-label="LinkedIn" />
      </a>
      <div className="text-xs text-slate-500 dark:text-slate-400">{pick(author.role, language)}</div>
    </div>
  </div>
);

const BlogPost: React.FC = () => {
  const { t, i18n } = useTranslation();
  const language = i18n.language;
  const { slug = '' } = useParams<{ slug: string }>();
  const post = getBlogPost(slug);

  if (!post) return <Navigate to="/blog" replace />;

  const title = pick(post.title, language);
  const path = `/blog/${post.slug}`;
  const related = blogPosts.filter(other => other !== post).slice(0, RELATED_POSTS);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 antialiased dark:bg-slate-950 dark:text-slate-100">
      <Seo
        title={title}
        description={pick(post.excerpt, language)}
        path={path}
        type="article"
        lang={language}
        image={post.image}
        publishedTime={post.dateISO}
        author={post.author.name}
        jsonLd={[
          blogPostLd(post, language),
          breadcrumbLd([
            { name: SITE_NAME, path: '/' },
            { name: t('navigation.blog'), path: '/blog' },
            { name: title, path },
          ]),
        ]}
      />
      <PublicHeader />
      <main className="mx-auto max-w-3xl px-5 pb-24 pt-10 sm:px-8 sm:pt-14">
        <BackLink to="/blog" label={t('blog.all')} />

        <article className="mt-8">
          <p className="mb-3 text-sm font-semibold text-blue-600 dark:text-blue-400">{pick(post.category, language)}</p>
          <h1 className="mb-6 text-3xl font-bold leading-[1.1] tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            {title}
          </h1>
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-8 dark:border-slate-800">
            <AuthorLine author={post.author} language={language} />
            <PostMeta post={post} />
          </div>
          <img
            src={post.image}
            alt=""
            className="mb-10 aspect-video w-full rounded-2xl border border-slate-200 object-cover dark:border-slate-800"
          />
          {post.body.map((block, i) => (
            <BlockView key={i} block={block} language={language} />
          ))}
        </article>

        <aside className="mt-14 rounded-2xl border border-slate-800 bg-slate-900 px-6 py-10 text-center sm:px-10">
          <h2 className="mb-3 text-2xl font-bold text-white">{t('landing.cta.title')}</h2>
          <p className="mx-auto mb-6 max-w-md text-slate-300">{t('landing.cta.subtitle')}</p>
          <Link
            to="/demo"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition-colors hover:bg-blue-700"
          >
            {t('landing.nav.bookDemo')}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </aside>

        <section className="mt-16">
          <h2 className="mb-5 text-lg font-semibold text-slate-900 dark:text-white">{t('blog.related')}</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            {related.map(other => (
              <Link
                key={other.slug}
                to={`/blog/${other.slug}`}
                className="rounded-2xl border border-slate-200 bg-white p-6 transition-colors hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-800/70"
              >
                <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                  {pick(other.category, language)}
                </span>
                <h3 className="mt-2 font-semibold text-slate-900 dark:text-white">{pick(other.title, language)}</h3>
              </Link>
            ))}
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
};

export default BlogPost;
