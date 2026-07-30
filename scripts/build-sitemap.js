/* =====================================================================
   Generate sitemap.xml for the whole site, all four languages.

   This script OWNS the sitemap end to end. It replaced the previous approach
   where build-jobs.js and build-blog.js each deleted their own <url> blocks
   with a regex and re-appended them, while the static top-level pages were
   maintained by hand — that split meant adding a 4th language silently left
   the static /zh-hant/ pages out of the sitemap entirely.

   Everything is derived from what actually exists on disk, so a page can
   never be missing from the sitemap while existing on the server.

   Run:  node scripts/build-sitemap.js     (or: node scripts/build-all.js)
   ===================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const BASE = 'https://www.tacjob.com/';

const LANGS = ['ja', 'en', 'zh', 'hant'];
const DIR = { ja: '', en: 'en/', zh: 'zh/', hant: 'zh-hant/' };
const HREFLANG = { ja: 'ja', en: 'en', zh: 'zh-Hans', hant: 'zh-Hant' };

/* Static top-level pages change rarely; jobs and articles change often. */
const STATIC_PAGES = [
  'index.html', 'services.html', 'company.html', 'jobs.html',
  'insights.html', 'contact.html', 'privacy-policy.html', 'privacy-handling.html'
];

/* A "unit" is one logical page that exists in every language, identified by
   its path relative to that language's directory. */
function units() {
  const list = [];
  for (const p of STATIC_PAGES) {
    list.push({ rel: p, freq: p === 'jobs.html' || p === 'insights.html' ? 'weekly' : 'monthly' });
  }
  for (const sub of ['jobs', 'insights']) {
    const dir = path.join(ROOT, sub);
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.html')).sort()) {
      list.push({ rel: `${sub}/${f}`, freq: 'weekly' });
    }
  }
  return list;
}

const rows = ['<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">'];

let n = 0;
let skipped = 0;
for (const u of units()) {
  /* Only emit a language if that file really exists, so a half-built tree
     never produces a sitemap entry that 404s. */
  const present = LANGS.filter((L) => fs.existsSync(path.join(ROOT, DIR[L] + u.rel)));
  if (!present.length) continue;
  if (present.length !== LANGS.length) {
    console.warn(`  warn: ${u.rel} missing in ${LANGS.filter((L) => !present.includes(L)).join(',')}`);
    skipped++;
  }
  for (const L of present) {
    rows.push('  <url>');
    rows.push(`    <loc>${BASE}${DIR[L]}${u.rel}</loc>`);
    for (const A of present) {
      rows.push(`    <xhtml:link rel="alternate" hreflang="${HREFLANG[A]}" href="${BASE}${DIR[A]}${u.rel}"/>`);
    }
    rows.push(`    <xhtml:link rel="alternate" hreflang="x-default" href="${BASE}${u.rel}"/>`);
    rows.push(`    <changefreq>${u.freq}</changefreq>`);
    rows.push('  </url>');
    n++;
  }
}
rows.push('</urlset>');

fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), rows.join('\n') + '\n');
console.log(`Sitemap build complete: ${n} URL(s) across ${LANGS.length} languages` +
  (skipped ? ` (${skipped} page(s) not present in every language — see warnings above)` : ''));
