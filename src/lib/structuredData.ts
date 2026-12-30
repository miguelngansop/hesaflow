/** Descriptions of the pages for search engines (schema.org, JSON-LD). */
import { SITE_NAME, SITE_URL, toAbsoluteUrl } from '../config/site';
import type { BlogPost } from '../data/blogPosts';
import { pick } from '../data/localized';

const CONTEXT = 'https://schema.org';
const LOGO = toAbsoluteUrl('/og-image.jpg');

export const organizationLd = () => ({
  '@context': CONTEXT,
  '@type': 'Organization',
  name: SITE_NAME,
  url: SITE_URL,
  logo: LOGO,
});

export const websiteLd = () => ({ '@context': CONTEXT, '@type': 'WebSite', name: SITE_NAME, url: SITE_URL });

export const breadcrumbLd = (items: Array<{ name: string; path: string }>) => ({
  '@context': CONTEXT,
  '@type': 'BreadcrumbList',
  itemListElement: items.map(({ name, path }, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name,
    item: toAbsoluteUrl(path),
  })),
});

export const blogPostLd = (post: BlogPost, language: string) => ({
  '@context': CONTEXT,
  '@type': 'BlogPosting',
  headline: pick(post.title, language),
  description: pick(post.excerpt, language),
  mainEntityOfPage: toAbsoluteUrl(`/blog/${post.slug}`),
  image: toAbsoluteUrl(post.image),
  datePublished: post.dateISO,
  author: {
    '@type': 'Person',
    name: post.author.name,
    url: post.author.linkedin,
    image: toAbsoluteUrl(post.author.avatar),
  },
  publisher: { '@type': 'Organization', name: SITE_NAME, logo: LOGO },
});
