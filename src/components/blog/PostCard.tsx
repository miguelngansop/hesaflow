import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import type { BlogPost } from '../../data/blogPosts';
import { pick } from '../../data/localized';
import { reveal } from '../public/motion';
import PostMeta from './PostMeta';

/** Post in a list. The parent sets when it appears (`stagger`). */
const PostCard: React.FC<{ post: BlogPost }> = ({ post }) => {
  const { i18n } = useTranslation();
  const language = i18n.language;

  return (
    <motion.article variants={reveal}>
      <Link
        to={`/blog/${post.slug}`}
        className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-colors hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-800/70"
      >
        <img src={post.image} alt="" loading="lazy" className="h-40 w-full object-cover" />
        <div className="flex flex-grow flex-col p-6">
          <span className="mb-2 text-xs font-semibold text-blue-600 dark:text-blue-400">
            {pick(post.category, language)}
          </span>
          <h3 className="mb-3 font-semibold leading-snug text-slate-900 transition-colors group-hover:text-blue-600 dark:text-white dark:group-hover:text-blue-400">
            {pick(post.title, language)}
          </h3>
          <p className="mb-5 flex-grow text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {pick(post.excerpt, language)}
          </p>
          <PostMeta post={post} />
        </div>
      </Link>
    </motion.article>
  );
};

export default PostCard;
