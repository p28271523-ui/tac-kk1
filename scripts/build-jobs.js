/* =====================================================================
   Build job listings + detail pages from data/jobs.json
   - Injects the openings list (filter + cards) into jobs.html / en/ / zh/
     between <!-- JOBS:START --> and <!-- JOBS:END -->
   - Generates detail pages:  jobs/<id>.html , en/jobs/<id>.html , zh/jobs/<id>.html
     each with JobPosting JSON-LD, hreflang, canonical and OG.
   - Refreshes the job entries in sitemap.xml.
   Run:  node scripts/build-jobs.js   (no dependencies)
   ===================================================================== */
'use strict';
const ASSET_VER = process.env.ASSET_VER || '20260730d';  // cache-buster: Cloudflare caches js/css 30d immutable
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const BASE = 'https://www.tacjob.com/';
const OG = BASE + 'assets/og.png';
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'jobs.json'), 'utf8'));
const cats = data.categories;
const jobs = data.jobs.filter((j) => j.status === 'open');

const LANGS = ['ja', 'en', 'zh', 'hant'];
/* Directory each language lives in, relative to the site root. */
const DIR = { ja: '', en: 'en/', zh: 'zh/', hant: 'zh-hant/' };
const HTMLLANG = { ja: 'ja', en: 'en', zh: 'zh-Hans', hant: 'zh-Hant' };
const OGLOCALE = { ja: 'ja_JP', en: 'en_US', zh: 'zh_CN', hant: 'zh_HK' };

/* Traditional Chinese is DERIVED from the Simplified copy at build time (opencc,
   HK wording), so data/jobs.json and the UI dictionary stay single-source — the
   /admin panel only ever needs zh input. */
const { Converter } = require('opencc-js');
const toHant = Converter({ from: 'cn', to: 'hk' });
function hantOf(v) {
  if (typeof v === 'string') return toHant(v);
  if (Array.isArray(v)) return v.map(hantOf);
  if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) o[k] = hantOf(v[k]); return o; }
  return v;
}
/* {key:{ja,en,zh,…}} -> fill in .hant from .zh, leaving other fields alone */
function addHant(dict) {
  for (const k of Object.keys(dict)) {
    const e = dict[k];
    if (e && typeof e === 'object' && typeof e.zh === 'string' && e.hant === undefined) e.hant = toHant(e.zh);
  }
  return dict;
}

const EMP = {
  FULL_TIME: { ja: '正社員', en: 'Full-time', zh: '全职' },
  CONTRACTOR: { ja: '契約・派遣', en: 'Contract', zh: '合同／派遣' },
  TEMPORARY: { ja: '派遣', en: 'Temporary', zh: '派遣' },
  PART_TIME: { ja: 'パート', en: 'Part-time', zh: '兼职' }
};
const REMOTE = {
  no: { ja: '出社', en: 'On-site', zh: '现场办公' },
  hybrid: { ja: 'ハイブリッド', en: 'Hybrid', zh: '混合办公' },
  full: { ja: 'フルリモート', en: 'Remote', zh: '全远程' }
};
const NEG = { ja: '応相談', en: 'Negotiable', zh: '面议' };
NEG.hant = toHant(NEG.zh);
const FLAG = {
  top:    { ja: '最優先', en: 'Top Priority', zh: '最高优先', cls: 'top' },
  urgent: { ja: '緊急',   en: 'Urgent',       zh: '紧急',     cls: 'urgent' },
  new:    { ja: '新着',   en: 'New',          zh: '新增',     cls: 'new' },
  hot:    { ja: '注目',   en: 'Featured',     zh: '热招',     cls: 'hot' }
};

// UI strings
const T = {
  ja: {
    nav: ['トップ', 'サービス', '会社概要', '求人情報', 'インサイト', 'お問い合わせ'], cta: 'ご相談はこちら', contact: 'お問い合わせ',
    all: 'すべて', backToList: '求人一覧へ戻る', crumbJobs: '求人情報',
    facts: { loc: '勤務地', type: '雇用形態', remote: '勤務形態', salary: '給与', posted: '掲載日', cat: '職種' },
    overview: '概要', resp: '業務内容', detail: '仕事内容', req: '応募要件', skills: 'スキル',
    applyH: 'この求人に応募', applyP: 'メールが起動します。履歴書・職務経歴書を添付してお送りください。', applyBtn: 'メールで応募する', formBtn: 'お問い合わせフォーム',
    licNote: '当社は有料職業紹介・労働者派遣の許可のもと、法令を遵守してサービスを提供しています。',
    mailSubj: '【応募】', menu: 'メニューを開閉',
    fabout: 'IT・エンジニア領域に特化した、アジアの人材紹介・人材派遣会社。つながる才能、未来に力を。Tech Alliance株式会社（TAC TOKYO）が運営しています。',
    fserv: 'サービス', fserv1: '人材紹介・ヘッドハンティング', fserv2: 'エグゼクティブサーチ', fserv3: '人材派遣（労働者派遣）', fserv4: '求人情報',
    fcompany: '会社案内', fc1: '会社概要', fc2: 'メンバー紹介', fc3: 'お問い合わせ', fc4: '個人情報保護方針', fc5: '個人情報のお取扱いについて',
    fcontactH: 'お問い合わせ', faddr: '〒121-0064<br>東京都足立区保木間 1-4-17', ftel: 'TEL', fhours: '受付時間 9:00–18:00', femail: 'Email',
    lic1: '労働者派遣事業許可番号', lic2: '有料職業紹介事業許可番号',
    rights: 'Tech Alliance株式会社（TAC TOKYO）. All rights reserved.', fp1: '個人情報保護方針', fp2: '個人情報のお取扱い', fp3: 'お問い合わせ'
  },
  en: {
    nav: ['Home', 'Services', 'About', 'Careers', 'Insights', 'Contact'], cta: 'Get in touch', contact: 'Contact',
    all: 'All', backToList: 'Back to all jobs', crumbJobs: 'Careers',
    facts: { loc: 'Location', type: 'Employment', remote: 'Work style', salary: 'Salary', posted: 'Posted', cat: 'Category' },
    overview: 'Overview', resp: 'Responsibilities', detail: 'Role', req: 'Requirements', skills: 'Skills',
    applyH: 'Apply for this role', applyP: 'Your email app will open. Please attach your CV / resume.', applyBtn: 'Apply by email', formBtn: 'Contact form',
    licNote: 'We operate under paid employment-placement and worker-dispatch licenses, in full compliance with the law.',
    mailSubj: '[Application] ', menu: 'Toggle menu',
    fabout: 'A specialist IT & engineering recruitment and staffing firm across Asia. Connect talent, empowering futures. Operated by Tech Alliance Co., Ltd. (TAC TOKYO).',
    fserv: 'Services', fserv1: 'Permanent Hiring & Head Hunting', fserv2: 'Executive Research', fserv3: 'Contract Staffing (Dispatch)', fserv4: 'Careers',
    fcompany: 'Company', fc1: 'About Us', fc2: 'Our Team', fc3: 'Contact', fc4: 'Privacy Policy', fc5: 'Handling of Personal Information',
    fcontactH: 'Contact', faddr: '1-4-17 Hokima, Adachi-ku,<br>Tokyo 121-0064, Japan', ftel: 'TEL', fhours: 'Mon–Fri 9:00–18:00', femail: 'Email',
    lic1: 'Worker Dispatch License', lic2: 'Employment Placement License',
    rights: 'Tech Alliance Co., Ltd. (TAC TOKYO). All rights reserved.', fp1: 'Privacy Policy', fp2: 'Personal Information', fp3: 'Contact'
  },
  zh: {
    nav: ['首页', '服务', '关于我们', '招聘信息', '行业洞察', '联系我们'], cta: '立即咨询', contact: '联系我们',
    all: '全部', backToList: '返回职位列表', crumbJobs: '招聘信息',
    facts: { loc: '工作地点', type: '雇佣形式', remote: '办公方式', salary: '薪资', posted: '发布日期', cat: '职类' },
    overview: '概要', resp: '岗位职责', detail: '工作内容', req: '应聘要求', skills: '技能',
    applyH: '应聘该职位', applyP: '将打开您的邮件客户端，请附上简历后发送。', applyBtn: '邮件应聘', formBtn: '咨询表单',
    licNote: '本公司在收费职业介绍与劳务派遣许可下，依法合规提供服务。',
    mailSubj: '【应聘】', menu: '展开菜单',
    fabout: '专注 IT 与工程技术领域的亚洲人才推荐与劳务派遣公司。连接人才，赋能未来。由 Tech Alliance 株式会社（TAC TOKYO）运营。',
    fserv: '服务', fserv1: '人才推荐・猎头', fserv2: '高管猎聘', fserv3: '劳务派遣', fserv4: '招聘信息',
    fcompany: '公司', fc1: '关于我们', fc2: '团队介绍', fc3: '联系我们', fc4: '隐私政策', fc5: '个人信息处理说明',
    fcontactH: '联系我们', faddr: '〒121-0064<br>日本东京都足立区保木间 1-4-17', ftel: '电话', fhours: '工作日 9:00–18:00', femail: '邮箱',
    lic1: '日本劳务派遣事业许可号', lic2: '收费职业介绍事业许可号',
    rights: 'Tech Alliance 株式会社（TAC TOKYO）. 保留所有权利。', fp1: '隐私政策', fp2: '个人信息处理', fp3: '联系我们'
  }
};

addHant(cats); addHant(EMP); addHant(REMOTE); addHant(FLAG);
T.hant = hantOf(T.zh);
for (const j of jobs) { j.hant = hantOf(j.zh); j.location.city.hant = toHant(j.location.city.zh); }

const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const attr = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;');

function fmtSalary(job, lang) {
  if (!job.salary) return null;
  const s = job.salary;
  const n = (v) => v.toLocaleString('en-US');
  if (s.currency === 'JPY' && s.unit === 'YEAR') {
    if (lang === 'en') return `¥${n(s.min)}–${n(s.max)} / year`;
    const man = (v) => (v / 10000).toLocaleString('en-US');
    if (lang === 'ja') return `年収 ${man(s.min)}〜${man(s.max)}万円`;
    const zhY = `年薪 ${man(s.min)}〜${man(s.max)} 万日元`;
    return lang === 'hant' ? toHant(zhY) : zhY;
  }
  if (s.currency === 'JPY' && s.unit === 'HOUR') {
    if (lang === 'en') return `¥${n(s.min)}–${n(s.max)} / hour`;
    if (lang === 'ja') return `時給 ${n(s.min)}〜${n(s.max)}円`;
    const zhH = `时薪 ${n(s.min)}〜${n(s.max)} 日元`;
    return lang === 'hant' ? toHant(zhH) : zhH;
  }
  return `${s.currency} ${n(s.min)}–${n(s.max)} / ${s.unit.toLowerCase()}`;
}
function fmtDate(iso, lang) {
  const [y, m, d] = iso.split('-').map(Number);
  if (lang === 'en') return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  return `${y}年${m}月${d}日`;
}
function salaryText(job, lang) { return fmtSalary(job, lang) || NEG[lang]; }
function flagBadge(job, lang) {
  if (!job.flag || !FLAG[job.flag]) return '';
  const f = FLAG[job.flag];
  return `<span class="job-flag job-flag--${f.cls}">${esc(f[lang])}</span>`;
}

const SVG_PIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M21 10c0 6-9 12-9 12s-9-6-9-12a9 9 0 0 1 18 0z" stroke-linejoin="round"/><circle cx="12" cy="10" r="3"/></svg>';
const SVG_YEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 3l4 6M12 3l-4 6M12 9v12M8 12h8M8 15h8" stroke-linecap="round"/></svg>';
const SVG_ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

/* ---- listing card (href relative to jobs.html: jobs/<id>.html) ---- */
function card(job, lang) {
  const j = job[lang];
  const isDispatch = job.employmentType === 'CONTRACTOR' || job.employmentType === 'TEMPORARY';
  return `<a class="job-card reveal" href="jobs/${job.id}.html" data-category="${attr(job.category)}">
        <div class="job-card__head">
          <span class="job-card__cat">${esc(cats[job.category][lang])}</span>
          <span class="job-card__type${isDispatch ? ' new' : ''}">${esc(EMP[job.employmentType][lang])}</span>
          ${flagBadge(job, lang)}
        </div>
        <h3 class="job-card__title">${esc(j.title)}</h3>
        <div class="job-card__meta">
          <span>${SVG_PIN}${esc(job.location.city[lang])}・${esc(REMOTE[job.remote][lang])}</span>
          <span>${SVG_YEN}${esc(salaryText(job, lang))}</span>
        </div>
        <p class="job-card__summary">${esc(j.summary)}</p>
        <div class="job-card__skills">${job.skills.map((s) => `<span class="skill-chip">${esc(s)}</span>`).join('')}</div>
        <span class="job-card__more">${lang === 'en' ? 'View details' : lang === 'ja' ? '詳細を見る' : lang === 'hant' ? '查看詳情' : '查看详情'} ${SVG_ARROW}</span>
      </a>`;
}

/* ---- filter + list block injected between markers ---- */
function listingBlock(lang) {
  if (!jobs.length) {
    const empty = { ja: '現在募集中の求人はありません。<a href="contact.html">お問い合わせ</a>いただければ、非公開求人をご案内します。',
      en: 'No open positions right now. <a href="contact.html">Contact us</a> and we\'ll share confidential openings.',
      zh: '目前暂无公开在招职位。<a href="contact.html">联系我们</a>，我们将为您推荐未公开职位。' };
    empty.hant = toHant(empty.zh);
    return `\n    <div class="job-empty">${empty[lang]}</div>\n    `;
  }
  const used = [...new Set(jobs.map((j) => j.category))];
  const chips = [`<button class="job-chip active" data-filter="all">${esc(T[lang].all)}<span class="n">${jobs.length}</span></button>`]
    .concat(used.map((c) => `<button class="job-chip" data-filter="${attr(c)}">${esc(cats[c][lang])}<span class="n">${jobs.filter((j) => j.category === c).length}</span></button>`));
  return `\n    <div class="job-filter reveal">${chips.join('')}</div>\n    <div class="job-list">\n      ${jobs.map((j) => card(j, lang)).join('\n      ')}\n    </div>\n    `;
}

/* ---- JobPosting JSON-LD ---- */
function jsonLd(job, lang) {
  const j = job[lang];
  const d = {
    '@context': 'https://schema.org/', '@type': 'JobPosting',
    title: j.title,
    description: `<p>${esc(j.summary)}</p><ul>${j.responsibilities.map((r) => `<li>${esc(r)}</li>`).join('')}</ul><ul>${j.requirements.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>`,
    datePosted: job.datePosted, validThrough: job.validThrough, employmentType: job.employmentType,
    identifier: { '@type': 'PropertyValue', name: 'Tech Alliance Consultancy', value: job.id },
    hiringOrganization: { '@type': 'Organization', name: 'Tech Alliance Consultancy', sameAs: BASE, logo: OG },
    jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: job.location.city.en, addressRegion: job.location.region, addressCountry: job.location.country } },
    directApply: false
  };
  if (job.salary) d.baseSalary = { '@type': 'MonetaryAmount', currency: job.salary.currency, value: { '@type': 'QuantitativeValue', minValue: job.salary.min, maxValue: job.salary.max, unitText: job.salary.unit } };
  if (job.remote === 'full') { d.jobLocationType = 'TELECOMMUTE'; d.applicantLocationRequirements = { '@type': 'Country', name: job.location.country }; }
  return JSON.stringify(d, null, 2);
}

/* ---- shared header/footer for a detail page ---- */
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
      <a href="${navBase}jobs.html" class="active">${jobsN}</a>
      <a href="${navBase}insights.html">${insightsN}</a>
      <a href="${navBase}contact.html">${cont}</a>
      <a href="${navBase}contact.html" class="btn btn-primary nav-cta">${t.cta}</a>
    </nav>
    <div class="header-cta">
      <a href="tel:0367728514" class="header-tel"><span class="header-tel__num">03-6772-8514</span><span class="header-tel__hours">${t.fhours}</span></a>
      <a href="${navBase}contact.html" class="btn btn-primary">${t.contact}</a>
      <div class="lang-switch" aria-label="Language">
        <a href="${ls.ja}" ${lang === 'ja' ? 'class="active" ' : ''}hreflang="ja" lang="ja">JA</a>
        <a href="${ls.en}" ${lang === 'en' ? 'class="active" ' : ''}hreflang="en" lang="en">EN</a>
        <a href="${ls.zh}" ${lang === 'zh' ? 'class="active" ' : ''}hreflang="zh-Hans" lang="zh-Hans">简体</a>
        <a href="${ls.hant}" ${lang === 'hant' ? 'class="active" ' : ''}hreflang="zh-Hant" lang="zh-Hant">繁體</a>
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

/* ---- full detail page ---- */
function detailPage(job, lang) {
  const t = T[lang]; const j = job[lang];
  const dir = DIR[lang] + 'jobs';
  const assetBase = lang === 'ja' ? '../' : '../../';
  const navBase = '../';
  const canon = BASE + dir + '/' + job.id + '.html';
  const up = lang === 'ja' ? '../' : '../../';
  const ls = {}; const alts = {};
  for (const L of LANGS) {
    ls[L] = (L === lang) ? `${job.id}.html` : `${up}${DIR[L]}jobs/${job.id}.html`;
    alts[L] = `${BASE}${DIR[L]}jobs/${job.id}.html`;
  }
  const sal = salaryText(job, lang);
  const desc = j.summary;
  const mailBody = `${j.title} (${job.id})\n${canon}\n`;
  const mailto = `mailto:info@tacjob.com?cc=terence.w@tacjob.com&subject=${encodeURIComponent(t.mailSubj + j.title)}&body=${encodeURIComponent(mailBody)}`;

  const facts = `<table class="job-facts"><tbody>
        <tr><th>${t.facts.cat}</th><td>${esc(cats[job.category][lang])}</td></tr>
        <tr><th>${t.facts.loc}</th><td>${esc(job.location.city[lang])}（${esc(REMOTE[job.remote][lang])}）</td></tr>
        <tr><th>${t.facts.type}</th><td>${esc(EMP[job.employmentType][lang])}</td></tr>
        <tr><th>${t.facts.salary}</th><td>${esc(sal)}</td></tr>
        <tr><th>${t.facts.posted}</th><td>${esc(fmtDate(job.datePosted, lang))}</td></tr>
      </tbody></table>`;

  const main = `<section class="page-hero">
  <div class="container page-hero__inner">
    <span class="page-hero__en">${esc(cats[job.category][lang])} · ${esc(EMP[job.employmentType][lang])}</span>
    <h1 class="page-hero__title">${esc(j.title)}</h1>
    ${job.flag ? `<div style="margin-top:14px">${flagBadge(job, lang)}</div>` : ''}
    <nav class="breadcrumb" aria-label="breadcrumb"><a href="${navBase}index.html">${T[lang].nav[0]}</a><span>/</span><a href="${navBase}jobs.html">${t.crumbJobs}</a><span>/</span>${esc(j.title)}</nav>
  </div>
</section>
<section class="section">
  <div class="container">
    <div class="job-detail">
      <div class="job-body reveal">
        ${facts}
        <h2>${t.overview}</h2><p>${esc(j.summary)}</p>
        <h2>${t.resp}</h2><ul>${j.responsibilities.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
        <h2>${t.req}</h2><ul>${j.requirements.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
        <h2>${t.skills}</h2><div class="job-card__skills">${job.skills.map((s) => `<span class="skill-chip">${esc(s)}</span>`).join('')}</div>
        <p style="margin-top:30px"><a href="${navBase}jobs.html#openings" class="arrow-link">← ${t.backToList}</a></p>
      </div>
      <aside class="reveal d1">
        <div class="apply-card">
          <h3>${t.applyH}</h3>
          <p>${t.applyP}</p>
          <a href="${mailto}" class="btn btn-primary">${t.applyBtn} ${SVG_ARROW}</a>
          <a href="${navBase}contact.html" class="btn btn-outline">${t.formBtn}</a>
          <p class="apply-card__lic">${t.licNote}<br><strong>派13-318670</strong> ／ <strong>13-ユ-317654</strong></p>
        </div>
      </aside>
    </div>
  </div>
</section>`;

  return `<!DOCTYPE html>
<html lang="${HTMLLANG[lang]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(j.title)}｜${T[lang].crumbJobs}｜Tech Alliance Consultancy</title>
<meta name="description" content="${attr(desc)}">
<link rel="icon" href="${assetBase}assets/favicon.svg" type="image/svg+xml">
<link rel="canonical" href="${canon}">
<link rel="alternate" hreflang="ja" href="${alts.ja}">
<link rel="alternate" hreflang="en" href="${alts.en}">
<link rel="alternate" hreflang="zh-Hans" href="${alts.zh}">
<link rel="alternate" hreflang="zh-Hant" href="${alts.hant}">
<link rel="alternate" hreflang="x-default" href="${alts.ja}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Tech Alliance Consultancy">
<meta property="og:locale" content="${OGLOCALE[lang]}">
<meta property="og:title" content="${attr(j.title)}">
<meta property="og:description" content="${attr(desc)}">
<meta property="og:url" content="${canon}">
<meta property="og:image" content="${OG}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${attr(j.title)}">
<meta name="twitter:image" content="${OG}">
<link rel="stylesheet" href="${assetBase}css/style.css?v=${ASSET_VER}">
<script type="application/ld+json">
${jsonLd(job, lang)}
</script>
</head>
<body>

${header(lang, assetBase, navBase, ls)}

<main>
${main}
</main>

${footer(lang, navBase)}

<script src="${assetBase}js/main.js?v=${ASSET_VER}"></script>
<script src="${assetBase}js/chatbot.js?v=${ASSET_VER}" defer></script>
</body>
</html>
`;
}

/* ---- 1) inject listing into jobs.html / en/ / zh/ ---- */
function inject(file, lang) {
  const p = path.join(ROOT, file);
  let s = fs.readFileSync(p, 'utf8');
  const block = listingBlock(lang);
  s = s.replace(/<!-- JOBS:START -->[\s\S]*?<!-- JOBS:END -->/, `<!-- JOBS:START -->${block}<!-- JOBS:END -->`);
  fs.writeFileSync(p, s);
}
inject('jobs.html', 'ja');
inject('en/jobs.html', 'en');
inject('zh/jobs.html', 'zh');
/* zh-hant/jobs.html is created by build-zh-hant.js (run first via build-all.js);
   skip quietly if that step hasn't run yet. */
if (fs.existsSync(path.join(ROOT, 'zh-hant', 'jobs.html'))) inject('zh-hant/jobs.html', 'hant');

/* ---- 2) generate detail pages ---- */
let count = 0;
for (const lang of LANGS) {
  const outDir = path.join(ROOT, DIR[lang] + 'jobs');
  fs.mkdirSync(outDir, { recursive: true });
  for (const job of jobs) {
    fs.writeFileSync(path.join(outDir, job.id + '.html'), detailPage(job, lang));
    count++;
  }
}

/* Sitemap is generated separately by scripts/build-sitemap.js (run via
   build-all.js) so every language is covered from one place. */

console.log(`Jobs build complete: ${jobs.length} open job(s), ${count} detail pages generated (ja/en/zh/zh-hant).`);
