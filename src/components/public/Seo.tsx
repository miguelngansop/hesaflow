import { useEffect } from 'react';
import { SITE_NAME, toAbsoluteUrl } from '../../config/site';

interface SeoProps {
  title: string;
  description: string;
  /** Canonical path, such as `/blog`. */
  path: string;
  image?: string;
  type?: 'website' | 'article';
  noindex?: boolean;
  publishedTime?: string;
  author?: string;
  lang?: string;
  /** Structured data (schema.org). */
  jsonLd?: object[];
}

/** Finds or creates a tag of the page head. */
function headTag(tag: 'meta' | 'link', key: string, value: string): Element {
  const existing = document.head.querySelector(`${tag}[${key}="${value}"]`);
  if (existing) return existing;
  const created = document.createElement(tag);
  created.setAttribute(key, value);
  return document.head.appendChild(created);
}

const setMeta = (key: 'name' | 'property', value: string, content: string) =>
  headTag('meta', key, value).setAttribute('content', content);

/** Title, description and sharing tags of a public page. */
const Seo: React.FC<SeoProps> = ({
  title,
  description,
  path,
  image = '/og-image.jpg',
  type = 'website',
  noindex = false,
  publishedTime,
  author,
  lang = 'fr',
  jsonLd,
}) => {
  const structuredData = JSON.stringify(jsonLd ?? []);

  useEffect(() => {
    const fullTitle = title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;
    const isEnglish = lang.startsWith('en');

    document.title = fullTitle;
    document.documentElement.lang = isEnglish ? 'en' : 'fr';
    headTag('link', 'rel', 'canonical').setAttribute('href', toAbsoluteUrl(path));

    setMeta('name', 'description', description);
    setMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow');
    setMeta('property', 'og:site_name', SITE_NAME);
    setMeta('property', 'og:title', fullTitle);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:type', type);
    setMeta('property', 'og:url', toAbsoluteUrl(path));
    setMeta('property', 'og:image', toAbsoluteUrl(image));
    setMeta('property', 'og:locale', isEnglish ? 'en_CA' : 'fr_CA');
    setMeta('name', 'twitter:card', 'summary_large_image');
    if (publishedTime) setMeta('property', 'article:published_time', publishedTime);
    if (author) setMeta('property', 'article:author', author);
  }, [title, description, path, image, type, noindex, publishedTime, author, lang]);

  useEffect(() => {
    const scripts = (JSON.parse(structuredData) as object[]).map(data => {
      const script = document.createElement('script');
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(data);
      return document.head.appendChild(script);
    });
    return () => scripts.forEach(script => script.remove());
  }, [structuredData]);

  return null;
};

export default Seo;
