import React from 'react';
import { Calendar, Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { BlogPost } from '../../data/blogPosts';
import { pick } from '../../data/localized';

/** Date and reading time. */
const PostMeta: React.FC<{ post: BlogPost }> = ({ post }) => {
  const { t, i18n } = useTranslation();
  return (
    <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
      <span className="inline-flex items-center gap-1.5">
        <Calendar className="h-3.5 w-3.5" />
        {pick(post.date, i18n.language)}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <Clock className="h-3.5 w-3.5" />
        {t('blog.readTime', { minutes: post.readMinutes })}
      </span>
    </div>
  );
};

export default PostMeta;
