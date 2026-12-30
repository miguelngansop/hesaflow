#!/usr/bin/env node
/**
 * Writes public/sitemap.xml from the posts of src/data/blogPosts.ts.
 * Usage: npm run sitemap (SITE_URL overrides the default address).
 */
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const SITE_URL = (process.env.SITE_URL || 'https://hesaflow.softlydesign.com').replace(/\/$/, '');

const source = fs.readFileSync(path.join(ROOT, 'src/data/blogPosts.ts'), 'utf8');
const posts = [...source.matchAll(/slug: '([a-z0-9-]+)'[\s\S]*?dateISO: '([0-9-]+)'/g)].map(([, slug, date]) => ({
  loc: `/blog/${slug}`,
  lastmod: date,
}));

const pages = [{ loc: '/' }, { loc: '/demo' }, { loc: '/blog' }, ...posts];
const urls = pages.map(({ loc, lastmod }) =>
  [
    '  <url>',
    `    <loc>${SITE_URL}${loc}</loc>`,
    lastmod && `    <lastmod>${lastmod}</lastmod>`,
    '  </url>',
  ]
    .filter(Boolean)
    .join('\n'),
);

const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...urls,
  '</urlset>',
  '',
].join('\n');

fs.writeFileSync(path.join(ROOT, 'public/sitemap.xml'), xml);
console.log(`public/sitemap.xml: ${pages.length} addresses on ${SITE_URL}`);
