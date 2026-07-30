/* =====================================================================
   Build the Traditional-Chinese site under /zh-hant/ from the finished
   Simplified-Chinese pages in /zh/.

   Why derive instead of hand-maintaining a 4th copy: /zh/ is the single
   source for Chinese content (the /admin panel only ever edits zh), so the
   Traditional pages must be regenerated whenever zh changes. Text is
   converted with opencc-js using HK wording (cn -> hk), matching the sister
   site tans-consulting.com.

   /zh/ and /zh-hant/ sit at the same depth, so css/js/assets paths need no
   rewriting — unlike a root-to-subdir conversion.

   Only the 8 static top-level pages are handled here. The job and insight
   DETAIL pages are generated natively as a first-class language by
   build-jobs.js / build-blog.js (LANGS includes 'hant').

   Run:  node scripts/build-zh-hant.js     (or: node scripts/build-all.js)
   ===================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const { Converter } = require('opencc-js');
const toHant = Converter({ from: 'cn', to: 'hk' });

const ROOT = path.resolve(__dirname, '..');
const BASE = 'https://www.tacjob.com/';
const SRC = 'zh';
const OUT = 'zh-hant';

const PAGES = [
  'index.html', 'services.html', 'company.html', 'jobs.html',
  'insights.html', 'contact.html', 'privacy-policy.html', 'privacy-handling.html'
];

/* The switcher is rebuilt from scratch after conversion, because opencc would
   otherwise turn the "简体" label into "簡體" and the active state belongs on
   the Traditional entry. Labels intentionally keep their own script so each
   option is recognisable to its own readers. */
function switcher(page) {
  return '<div class="lang-switch" aria-label="Language">\n' +
    `        <a href="../${page}" hreflang="ja" lang="ja">JA</a>\n` +
    `        <a href="../en/${page}" hreflang="en" lang="en">EN</a>\n` +
    `        <a href="../zh/${page}" hreflang="zh-Hans" lang="zh-Hans">简体</a>\n` +
    `        <a href="${page}" class="active" hreflang="zh-Hant" lang="zh-Hant">繁體</a>\n` +
    '      </div>';
}

let n = 0;
fs.mkdirSync(path.join(ROOT, OUT), { recursive: true });

for (const page of PAGES) {
  const srcPath = path.join(ROOT, SRC, page);
  if (!fs.existsSync(srcPath)) { console.warn('  skip (missing source):', SRC + '/' + page); continue; }

  let html = toHant(fs.readFileSync(srcPath, 'utf8'));

  // Document language + OG locale
  html = html.replace('<html lang="zh-Hans">', '<html lang="zh-Hant">');
  html = html.replace('<meta property="og:locale" content="zh_CN">',
                      '<meta property="og:locale" content="zh_HK">');

  // Self-referencing URLs must point at the /zh-hant/ copy
  html = html.replace(`<link rel="canonical" href="${BASE}${SRC}/${page}">`,
                      `<link rel="canonical" href="${BASE}${OUT}/${page}">`);
  html = html.replace(`<meta property="og:url" content="${BASE}${SRC}/${page}">`,
                      `<meta property="og:url" content="${BASE}${OUT}/${page}">`);

  // Language switcher: correct hrefs, labels and active state
  html = html.replace(/<div class="lang-switch"[\s\S]*?<\/div>/, switcher(page));

  // Contact form must tell main.js which string set to use
  html = html.replace('data-lang="zh"', 'data-lang="hant"');

  fs.writeFileSync(path.join(ROOT, OUT, page), html);
  n++;
}

console.log(`zh-Hant build complete: ${n} page(s) generated under /${OUT}/ (opencc cn->hk).`);
