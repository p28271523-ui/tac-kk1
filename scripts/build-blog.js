/* =====================================================================
   Build the Insights (blog) section from data/posts.json
   - Listing pages:  insights.html , en/insights.html , zh/insights.html
   - Article pages:  insights/<id>.html , en/insights/<id>.html , zh/insights/<id>.html
     each with BlogPosting JSON-LD, hreflang, canonical, OG.
   - RSS feeds:  rss.xml , en/rss.xml , zh/rss.xml
   - Adds the Insights pages to sitemap.xml.
   Run:  node scripts/build-blog.js   (no dependencies)
   ===================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const BASE = 'https://www.tacjob.com/';
const OG = BASE + 'assets/og.png';
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'posts.json'), 'utf8'));
const cats = data.categories;
const posts = data.posts
  .filter((p) => p.status === 'published')
  .sort((a, b) => (a.date < b.date ? 1 : -1));

const LANGS = ['ja', 'en', 'zh'];
const HTMLLANG = { ja: 'ja', en: 'en', zh: 'zh-Hans' };
const OGLOCALE = { ja: 'ja_JP', en: 'en_US', zh: 'zh_CN' };
const RSSLINK = { ja: 'rss.xml', en: 'en/rss.xml', zh: 'zh/rss.xml' };

const T = {
  ja: {
    nav: ['トップ', 'サービス', '会社概要', '求人情報', 'インサイト', 'お問い合わせ'], cta: 'ご相談はこちら', contact: 'お問い合わせ',
    heroEyebrow: 'INSIGHTS', heroTitle: 'インサイト',
    heroLead: '日本のIT転職・採用市場、技術トレンド、キャリアのヒントをお届けします。',
    all: 'すべて', read: '分で読めます', backToList: 'インサイト一覧へ戻る', crumb: 'インサイト', hours: '受付 9:00–18:00', menu: 'メニューを開閉',
    ctaTitle: 'あなたのキャリアの次の一歩へ', ctaLead: '最新の求人をチェックするか、お気軽にご相談ください。', ctaJobs: '求人を見る', ctaContact: 'お問い合わせ',
    fabout: 'IT・エンジニア領域に特化した、アジアの人材紹介・人材派遣会社。つながる才能、未来に力を。Tech Alliance株式会社（TAC TOKYO）が運営しています。',
    fserv: 'サービス', fserv1: '人材紹介・ヘッドハンティング', fserv2: 'エグゼクティブサーチ', fserv3: '人材派遣（労働者派遣）', fserv4: '求人情報',
    fcompany: '会社案内', fc1: '会社概要', fc2: 'メンバー紹介', fc3: 'お問い合わせ', fc4: '個人情報保護方針', fc5: '個人情報のお取扱いについて',
    fcontactH: 'お問い合わせ', faddr: '〒121-0064<br>東京都足立区保木間 1-4-17', ftel: 'TEL', fhours: '受付時間 9:00–18:00', femail: 'Email',
    lic1: '労働者派遣事業許可番号', lic2: '有料職業紹介事業許可番号',
    rights: 'Tech Alliance株式会社（TAC TOKYO）. All rights reserved.', fp1: '個人情報保護方針', fp2: '個人情報のお取扱い', fp3: 'お問い合わせ'
  },
  en: {
    nav: ['Home', 'Services', 'About', 'Careers', 'Insights', 'Contact'], cta: 'Get in touch', contact: 'Contact',
    heroEyebrow: 'INSIGHTS', heroTitle: 'Insights',
    heroLead: "Insights on Japan's IT job market, technology trends and career tips.",
    all: 'All', read: 'min read', backToList: 'Back to Insights', crumb: 'Insights', hours: 'Mon–Fri 9:00–18:00', menu: 'Toggle menu',
    ctaTitle: 'Ready for your next career move?', ctaLead: 'Browse the latest roles, or simply get in touch.', ctaJobs: 'View jobs', ctaContact: 'Contact us',
    fabout: 'A specialist IT & engineering recruitment and staffing firm across Asia. Connect talent, empowering futures. Operated by Tech Alliance Co., Ltd. (TAC TOKYO).',
    fserv: 'Services', fserv1: 'Permanent Hiring & Head Hunting', fserv2: 'Executive Research', fserv3: 'Contract Staffing (Dispatch)', fserv4: 'Careers',
    fcompany: 'Company', fc1: 'About Us', fc2: 'Our Team', fc3: 'Contact', fc4: 'Privacy Policy', fc5: 'Handling of Personal Information',
    fcontactH: 'Contact', faddr: '1-4-17 Hokima, Adachi-ku,<br>Tokyo 121-0064, Japan', ftel: 'TEL', fhours: 'Mon–Fri 9:00–18:00', femail: 'Email',
    lic1: 'Worker Dispatch License', lic2: 'Employment Placement License',
    rights: 'Tech Alliance Co., Ltd. (TAC TOKYO). All rights reserved.', fp1: 'Privacy Policy', fp2: 'Personal Information', fp3: 'Contact'
  },
  zh: {
    nav: ['首页', '服务', '关于我们', '招聘信息', '行业洞察', '联系我们'], cta: '立即咨询', contact: '联系我们',
    heroEyebrow: 'INSIGHTS', heroTitle: '行业洞察',
    heroLead: '分享日本 IT 转职・招聘市场、技术趋势与职业建议。',
    all: '全部', read: '分钟阅读', backToList: '返回行业洞察', crumb: '行业洞察', hours: '工作日 9:00–18:00', menu: '展开菜单',
    ctaTitle: '迈出职业的下一步', ctaLead: '查看最新职位，或随时与我们联系。', ctaJobs: '查看职位', ctaContact: '联系我们',
    fabout: '专注 IT 与工程技术领域的亚洲人才推荐与劳务派遣公司。连接人才，赋能未来。由 Tech Alliance 株式会社（TAC TOKYO）运营。',
    fserv: '服务', fserv1: '人才推荐・猎头', fserv2: '高管猎聘', fserv3: '劳务派遣', fserv4: '招聘信息',
    fcompany: '公司', fc1: '关于我们', fc2: '团队介绍', fc3: '联系我们', fc4: '隐私政策', fc5: '个人信息处理说明',
    fcontactH: '联系我们', faddr: '〒121-0064<br>日本东京都足立区保木间 1-4-17', ftel: '电话', fhours: '工作日 9:00–18:00', femail: '邮箱',
    lic1: '日本劳务派遣事业许可号', lic2: '收费职业介绍事业许可号',
    rights: 'Tech Alliance 株式会社（TAC TOKYO）. 保留所有权利。', fp1: '隐私政策', fp2: '个人信息处理', fp3: '联系我们'
  }
};

const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const attr = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
function fmtDate(iso, lang) {
  const [y, m, d] = iso.split('-').map(Number);
  if (lang === 'en') return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  return `${y}年${m}月${d}日`;
}
function readMins(post, lang) {
  const txt = post[lang].body.map((b) => b.p || b.quote || b.h2 || (b.ul ? b.ul.join('') : '')).join('') + post[lang].title + post[lang].excerpt;
  const n = lang === 'en' ? txt.split(/\s+/).length / 220 : txt.length / 450;
  return Math.max(1, Math.round(n));
}
function renderBody(blocks) {
  return blocks.map((b) => {
    if (b.h2) return `<h2>${esc(b.h2)}</h2>`;
    if (b.p) return `<p>${esc(b.p)}</p>`;
    if (b.ul) return `<ul>${b.ul.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;
    if (b.quote) return `<blockquote>${esc(b.quote)}</blockquote>`;
    return '';
  }).join('\n        ');
}

const COVER = {
  market: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 3v18h18" stroke-linecap="round"/><path d="M7 14l4-4 3 3 5-6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="19" cy="7" r="1.4"/></svg>',
  career: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" stroke-linecap="round"/></svg>',
  tech: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 9h6v6H9z" stroke-linejoin="round"/><path d="M9 2v2M15 2v2M9 20v2M15 20v2M2 9h2M2 15h2M20 9h2M20 15h2" stroke-linecap="round"/></svg>'
};
const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

/* listing card (href relative to insights.html: insights/<id>.html) */
function postCard(post, lang) {
  const p = post[lang];
  return `<a class="post-card reveal" href="insights/${post.id}.html">
        <div class="post-card__cover post-cover--${post.category}">${COVER[post.category] || ''}</div>
        <div class="post-card__body">
          <div class="post-card__meta"><span class="post-cat">${esc(cats[post.category][lang])}</span><span>${esc(fmtDate(post.date, lang))} · ${readMins(post, lang)} ${esc(T[lang].read)}</span></div>
          <h3 class="post-card__title">${esc(p.title)}</h3>
          <p class="post-card__excerpt">${esc(p.excerpt)}</p>
          <span class="post-card__more">${lang === 'en' ? 'Read more' : lang === 'zh' ? '阅读全文' : '続きを読む'} ${ARROW}</span>
        </div>
      </a>`;
}

function header(lang, assetBase, navBase, ls) {
  const t = T[lang]; const [home, serv, comp, jobsN, insightsN, cont] = t.nav;
  return `<header class="site-header">
  <div class="header-inner">
    <a href="${navBase}index.html" class="brand" aria-label="Tech Alliance Consultancy">
      <span class="brand__mark">TAC</span>
      <span class="brand__text"><span class="brand__name">Tech Alliance</span><span class="brand__tag">Consultancy · TAC TOKYO</span></span>
    </a>
    <nav class="nav" id="nav" aria-label="menu">
      <a href="${navBase}index.html">${home}</a>
      <a href="${navBase}services.html">${serv}</a>
      <a href="${navBase}company.html">${comp}</a>
      <a href="${navBase}jobs.html">${jobsN}</a>
      <a href="${navBase}insights.html" class="active">${insightsN}</a>
      <a href="${navBase}contact.html">${cont}</a>
      <a href="${navBase}contact.html" class="btn btn-primary nav-cta">${t.cta}</a>
    </nav>
    <div class="header-cta">
      <a href="tel:0367728514" class="header-tel"><span class="header-tel__num">03-6772-8514</span><span class="header-tel__hours">${t.fhours}</span></a>
      <a href="${navBase}contact.html" class="btn btn-primary">${t.contact}</a>
      <div class="lang-switch" aria-label="Language">
        <a href="${ls.ja}" ${lang === 'ja' ? 'class="active" ' : ''}hreflang="ja" lang="ja">JA</a>
        <a href="${ls.en}" ${lang === 'en' ? 'class="active" ' : ''}hreflang="en" lang="en">EN</a>
        <a href="${ls.zh}" ${lang === 'zh' ? 'class="active" ' : ''}hreflang="zh-Hans" lang="zh-Hans">中文</a>
      </div>
      <button class="nav-toggle" aria-label="${attr(t.menu)}" aria-expanded="false" aria-controls="nav"><span></span><span></span><span></span></button>
    </div>
  </div>
</header>`;
}
function footer(lang, navBase) {
  const t = T[lang];
  return `<footer class="site-footer">
  <div class="container">
    <div class="footer-top">
      <div class="footer-brand">
        <a href="${navBase}index.html" class="brand" aria-label="Tech Alliance Consultancy"><span class="brand__mark">TAC</span><span class="brand__text"><span class="brand__name">Tech Alliance</span><span class="brand__tag">Consultancy · TAC TOKYO</span></span></a>
        <p class="footer-about">${t.fabout}</p>
        <div class="footer-social"><a href="https://www.linkedin.com/company/techalliancesg" target="_blank" rel="noopener" aria-label="LinkedIn"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M4.98 3.5A2.5 2.5 0 1 0 5 8.5a2.5 2.5 0 0 0-.02-5zM3 9h4v12H3zM9 9h3.8v1.7h.05c.53-1 1.83-2.05 3.77-2.05C20.5 8.65 22 10.6 22 14v7h-4v-6.2c0-1.48-.03-3.38-2.06-3.38-2.06 0-2.38 1.6-2.38 3.27V21H9z"/></svg></a></div>
      </div>
      <div class="footer-col"><h4>${t.fserv}</h4><ul>
        <li><a href="${navBase}services.html#perm">${t.fserv1}</a></li>
        <li><a href="${navBase}services.html#exec">${t.fserv2}</a></li>
        <li><a href="${navBase}services.html#dispatch">${t.fserv3}</a></li>
        <li><a href="${navBase}jobs.html">${t.fserv4}</a></li></ul></div>
      <div class="footer-col"><h4>${t.fcompany}</h4><ul>
        <li><a href="${navBase}company.html">${t.fc1}</a></li>
        <li><a href="${navBase}company.html#team">${t.fc2}</a></li>
        <li><a href="${navBase}contact.html">${t.fc3}</a></li>
        <li><a href="${navBase}privacy-policy.html">${t.fc4}</a></li>
        <li><a href="${navBase}privacy-handling.html">${t.fc5}</a></li></ul></div>
      <div class="footer-col footer-contact"><h4>${t.fcontactH}</h4>
        <p>${t.faddr}</p>
        <p>${t.ftel}：<span class="em">03-6772-8514</span><br>${t.fhours}</p>
        <p>${t.femail}：<a href="mailto:info@tacjob.com" class="em">info@tacjob.com</a></p></div>
    </div>
    <div class="footer-licenses">
      <span class="footer-lic">${t.lic1}：<strong>派13-318670</strong></span>
      <span class="footer-lic">${t.lic2}：<strong>13-ユ-317654</strong></span>
    </div>
    <div class="footer-bottom">
      <p>© <span data-year>2026</span> ${t.rights}</p>
      <div class="links"><a href="${navBase}privacy-policy.html">${t.fp1}</a><a href="${navBase}privacy-handling.html">${t.fp2}</a><a href="${navBase}contact.html">${t.fp3}</a></div>
    </div>
  </div>
</footer>`;
}

function pageShell({ lang, assetBase, canonical, title, desc, ls, bodyMain, jsonld, rssHref }) {
  return `<!DOCTYPE html>
<html lang="${HTMLLANG[lang]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${attr(desc)}">
<link rel="icon" href="${assetBase}assets/favicon.svg" type="image/svg+xml">
<link rel="canonical" href="${canonical}">
<link rel="alternate" hreflang="ja" href="${ls.abs.ja}">
<link rel="alternate" hreflang="en" href="${ls.abs.en}">
<link rel="alternate" hreflang="zh-Hans" href="${ls.abs.zh}">
<link rel="alternate" hreflang="x-default" href="${ls.abs.ja}">
${rssHref ? `<link rel="alternate" type="application/rss+xml" title="TAC Insights" href="${rssHref}">\n` : ''}<meta property="og:type" content="${jsonld && jsonld.includes('BlogPosting') ? 'article' : 'website'}">
<meta property="og:site_name" content="Tech Alliance Consultancy">
<meta property="og:locale" content="${OGLOCALE[lang]}">
<meta property="og:title" content="${attr(title)}">
<meta property="og:description" content="${attr(desc)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${OG}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${attr(title)}">
<meta name="twitter:image" content="${OG}">
<link rel="stylesheet" href="${assetBase}css/style.css">
${jsonld ? `<script type="application/ld+json">\n${jsonld}\n</script>\n` : ''}</head>
<body>

${header(lang, assetBase, ls.nav, ls.sw)}

<main>
${bodyMain}
</main>

${footer(lang, ls.nav)}

<script src="${assetBase}js/main.js"></script>
</body>
</html>
`;
}

/* ---- listing page (insights.html / en/ / zh/) ---- */
function listingPage(lang) {
  const t = T[lang];
  const assetBase = lang === 'ja' ? '' : '../';
  const navBase = '';
  const b = 'insights.html';
  const ls = {
    nav: navBase, abs: { ja: BASE + 'insights.html', en: BASE + 'en/insights.html', zh: BASE + 'zh/insights.html' },
    sw: lang === 'ja'
      ? { ja: b, en: 'en/insights.html', zh: 'zh/insights.html' }
      : lang === 'en'
        ? { ja: '../insights.html', en: b, zh: '../zh/insights.html' }
        : { ja: '../insights.html', en: '../en/insights.html', zh: b }
  };
  const canonical = lang === 'ja' ? BASE + 'insights.html' : BASE + lang + '/insights.html';
  const cards = posts.map((p) => postCard(p, lang)).join('\n      ');
  const main = `<section class="page-hero">
  <div class="container page-hero__inner">
    <span class="page-hero__en">${t.heroEyebrow}</span>
    <h1 class="page-hero__title">${esc(t.heroTitle)}</h1>
    <p class="page-hero__lead">${esc(t.heroLead)}</p>
    <nav class="breadcrumb" aria-label="breadcrumb"><a href="index.html">${t.nav[0]}</a><span>/</span>${esc(t.crumb)}</nav>
  </div>
</section>
<section class="section">
  <div class="container">
    <div class="post-grid">
      ${cards}
    </div>
  </div>
</section>`;
  return pageShell({ lang, assetBase, canonical, title: `${t.heroTitle}｜Tech Alliance Consultancy`, desc: t.heroLead, ls, bodyMain: main, jsonld: '', rssHref: (lang === 'ja' ? '' : '../') + 'rss.xml' });
}

/* ---- article page ---- */
function articlePage(post, lang) {
  const t = T[lang]; const p = post[lang];
  const assetBase = lang === 'ja' ? '../' : '../../';
  const navBase = '../';
  const canonical = BASE + (lang === 'ja' ? '' : lang + '/') + 'insights/' + post.id + '.html';
  const ls = {
    nav: navBase, abs: { ja: BASE + 'insights/' + post.id + '.html', en: BASE + 'en/insights/' + post.id + '.html', zh: BASE + 'zh/insights/' + post.id + '.html' },
    sw: lang === 'ja'
      ? { ja: `${post.id}.html`, en: `../en/insights/${post.id}.html`, zh: `../zh/insights/${post.id}.html` }
      : lang === 'en'
        ? { ja: `../../insights/${post.id}.html`, en: `${post.id}.html`, zh: `../../zh/insights/${post.id}.html` }
        : { ja: `../../insights/${post.id}.html`, en: `../../en/insights/${post.id}.html`, zh: `${post.id}.html` }
  };
  const jsonld = JSON.stringify({
    '@context': 'https://schema.org', '@type': 'BlogPosting',
    headline: p.title, description: p.excerpt, datePublished: post.date, dateModified: post.date,
    inLanguage: HTMLLANG[lang], articleSection: cats[post.category][lang],
    image: OG, mainEntityOfPage: canonical,
    author: { '@type': 'Organization', name: 'Tech Alliance Consultancy' },
    publisher: { '@type': 'Organization', name: 'Tech Alliance Consultancy', logo: { '@type': 'ImageObject', url: OG } }
  }, null, 2);
  const main = `<section class="page-hero">
  <div class="container page-hero__inner">
    <span class="page-hero__en">${esc(cats[post.category][lang])}</span>
    <h1 class="page-hero__title">${esc(p.title)}</h1>
    <nav class="breadcrumb" aria-label="breadcrumb"><a href="${navBase}index.html">${t.nav[0]}</a><span>/</span><a href="${navBase}insights.html">${t.crumb}</a><span>/</span>${esc(p.title)}</nav>
  </div>
</section>
<section class="section">
  <div class="container">
    <article class="article reveal">
      <div class="article__meta"><span class="post-cat">${esc(cats[post.category][lang])}</span><span>${esc(post.author)}</span><span>·</span><span>${esc(fmtDate(post.date, lang))}</span><span>·</span><span>${readMins(post, lang)} ${esc(t.read)}</span></div>
      <div class="article__body">
        ${renderBody(p.body)}
      </div>
      <div class="cta reveal" style="margin-top:44px">
        <div class="cta__inner">
          <h2 class="cta__title">${esc(t.ctaTitle)}</h2>
          <p class="cta__lead">${esc(t.ctaLead)}</p>
          <div class="cta__actions">
            <a href="${navBase}jobs.html" class="btn btn-light btn-lg">${esc(t.ctaJobs)}</a>
            <a href="${navBase}contact.html" class="btn btn-ghost-light btn-lg">${esc(t.ctaContact)}</a>
          </div>
        </div>
      </div>
      <div class="article__foot"><a href="${navBase}insights.html" class="arrow-link">← ${esc(t.backToList)}</a></div>
    </article>
  </div>
</section>`;
  return pageShell({ lang, assetBase, canonical, title: `${p.title}｜${t.crumb}｜Tech Alliance Consultancy`, desc: p.excerpt, ls, bodyMain: main, jsonld });
}

/* ---- RSS per language ---- */
function rss(lang) {
  const t = T[lang];
  const self = BASE + (lang === 'ja' ? '' : lang + '/') + 'rss.xml';
  const items = posts.map((post) => {
    const p = post[lang];
    const url = BASE + (lang === 'ja' ? '' : lang + '/') + 'insights/' + post.id + '.html';
    const pub = new Date(post.date + 'T09:00:00+09:00').toUTCString();
    return `  <item>
    <title>${esc(p.title)}</title>
    <link>${url}</link>
    <guid isPermaLink="true">${url}</guid>
    <category>${esc(cats[post.category][lang])}</category>
    <pubDate>${pub}</pubDate>
    <description>${esc(p.excerpt)}</description>
  </item>`;
  }).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>Tech Alliance Consultancy — ${esc(t.heroTitle)}</title>
  <link>${BASE + (lang === 'ja' ? '' : lang + '/') + 'insights.html'}</link>
  <atom:link href="${self}" rel="self" type="application/rss+xml"/>
  <description>${esc(t.heroLead)}</description>
  <language>${lang === 'ja' ? 'ja' : lang === 'en' ? 'en' : 'zh-cn'}</language>
${items}
</channel>
</rss>
`;
}

/* ---- write files ---- */
for (const lang of LANGS) {
  const listDir = lang === 'ja' ? '' : lang;
  fs.writeFileSync(path.join(ROOT, listDir, 'insights.html'), listingPage(lang));
  const artDir = path.join(ROOT, lang === 'ja' ? 'insights' : `${lang}/insights`);
  fs.mkdirSync(artDir, { recursive: true });
  for (const post of posts) fs.writeFileSync(path.join(artDir, post.id + '.html'), articlePage(post, lang));
  fs.writeFileSync(path.join(ROOT, listDir, 'rss.xml'), rss(lang));
}

/* ---- sitemap: refresh insights entries ---- */
const smPath = path.join(ROOT, 'sitemap.xml');
if (fs.existsSync(smPath)) {
  let sm = fs.readFileSync(smPath, 'utf8');
  sm = sm.replace(/\s*<url>(?:(?!<\/url>)[\s\S])*?<loc>[^<]*\/insights[\s\S]*?<\/url>/g, '');
  const rows = [];
  const push = (jaPath) => {
    const locs = { ja: `${BASE}${jaPath}`, en: `${BASE}en/${jaPath}`, zh: `${BASE}zh/${jaPath}` };
    for (const lang of ['ja', 'en', 'zh']) {
      rows.push('  <url>');
      rows.push(`    <loc>${locs[lang]}</loc>`);
      rows.push(`    <xhtml:link rel="alternate" hreflang="ja" href="${locs.ja}"/>`);
      rows.push(`    <xhtml:link rel="alternate" hreflang="en" href="${locs.en}"/>`);
      rows.push(`    <xhtml:link rel="alternate" hreflang="zh-Hans" href="${locs.zh}"/>`);
      rows.push(`    <xhtml:link rel="alternate" hreflang="x-default" href="${locs.ja}"/>`);
      rows.push('    <changefreq>weekly</changefreq>');
      rows.push('  </url>');
    }
  };
  push('insights.html');
  for (const post of posts) push('insights/' + post.id + '.html');
  sm = sm.replace('</urlset>', rows.join('\n') + '\n</urlset>');
  fs.writeFileSync(smPath, sm);
}

console.log(`Insights build complete: ${posts.length} post(s), ${posts.length * 3} article pages + 3 listings + 3 RSS feeds.`);
