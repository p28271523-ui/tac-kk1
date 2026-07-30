/* =====================================================================
   TAC Admin — simple password-protected panel for jobs.json / posts.json
   maintenance (open/close jobs, add new jobs, publish/draft insights,
   add new insight posts) without editing code or using git.

   Mounted at /admin by server/index.js. Protected by HTTP Basic Auth
   using ADMIN_USER / ADMIN_PASS from .env (never hard-coded).
   IMPORTANT: Basic Auth sends credentials on every request, unencrypted
   at the HTTP layer — this MUST run behind HTTPS in production (a
   reverse proxy such as Nginx/Caddy terminating TLS in front of Node).
   ===================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const querystring = require('querystring');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const JOBS_PATH = path.join(ROOT, 'data', 'jobs.json');
const POSTS_PATH = path.join(ROOT, 'data', 'posts.json');

function esc(s) {
  return String(s == null ? '' : s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
}
function readJSON(p) { return JSON.parse(fs.readFileSync(p, 'utf8')); }
function writeJSON(p, data) { fs.writeFileSync(p, JSON.stringify(data, null, 2) + '\n', 'utf8'); }

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a)), bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function checkAuth(req) {
  const user = process.env.ADMIN_USER, pass = process.env.ADMIN_PASS;
  if (!user || !pass) return false;
  const header = req.headers['authorization'] || '';
  if (!header.startsWith('Basic ')) return false;
  let decoded;
  try { decoded = Buffer.from(header.slice(6), 'base64').toString('utf8'); } catch (e) { return false; }
  const idx = decoded.indexOf(':');
  if (idx < 0) return false;
  return safeEqual(decoded.slice(0, idx), user) && safeEqual(decoded.slice(idx + 1), pass);
}

function requireAuth(req, res) {
  if (checkAuth(req)) return true;
  res.writeHead(401, { 'WWW-Authenticate': 'Basic realm="TAC Admin"', 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Authentication required.');
  return false;
}

function readBody(req, cb) {
  let raw = '';
  let tooBig = false;
  req.on('data', (c) => { raw += c; if (raw.length > 2e6) { tooBig = true; req.destroy(); } });
  req.on('end', () => { if (!tooBig) cb(querystring.parse(raw)); });
}

/* Always run the full pipeline, whatever the caller asks for: Traditional
   Chinese under /zh-hant/ is derived from the Simplified pages, so running only
   build-jobs.js or build-blog.js would leave zh-Hant stale after an edit.
   The `script` argument is kept for call-site readability. */
function runBuild(script) {
  try {
    execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'build-all.js')], { cwd: ROOT, stdio: 'pipe' });
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e.stderr && e.stderr.toString()) || e.message };
  }
}

/* ---- simple pseudo-markdown <-> Insights body blocks ----
   "## heading" -> {h2}, "> quote" -> {quote}, "- item" (consecutive) -> {ul:[...]},
   blank line separates blocks, everything else -> {p} */
function parseBodyText(text) {
  const lines = String(text || '').replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let para = [];
  let ul = null;
  const flushPara = () => { if (para.length) { blocks.push({ p: para.join(' ').trim() }); para = []; } };
  const flushUl = () => { if (ul && ul.length) blocks.push({ ul }); ul = null; };
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) { flushPara(); flushUl(); continue; }
    if (line.startsWith('## ')) { flushPara(); flushUl(); blocks.push({ h2: line.slice(3).trim() }); continue; }
    if (line.startsWith('> ')) { flushPara(); flushUl(); blocks.push({ quote: line.slice(2).trim() }); continue; }
    if (line.startsWith('- ')) { flushPara(); if (!ul) ul = []; ul.push(line.slice(2).trim()); continue; }
    flushUl(); para.push(line);
  }
  flushPara(); flushUl();
  return blocks;
}
function bodyToText(body) {
  return (body || []).map((b) => {
    if (b.h2) return '## ' + b.h2;
    if (b.quote) return '> ' + b.quote;
    if (b.ul) return b.ul.map((x) => '- ' + x).join('\n');
    if (b.p) return b.p;
    return '';
  }).join('\n\n');
}
function linesToArray(text) {
  return String(text || '').replace(/\r\n/g, '\n').split('\n').map((s) => s.trim()).filter(Boolean);
}
function slugify(s) {
  return String(s || '').toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

/* ---------- HTML shell ---------- */
function page(title, body, flash) {
  return `<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>${esc(title)} — TAC Admin</title>
<style>
  body{font-family:-apple-system,BlinkMacSystemFont,"Hiragino Sans","Yu Gothic",sans-serif;background:#f4f6fb;color:#0b2545;margin:0;padding:24px 16px 60px}
  .wrap{max-width:960px;margin:0 auto}
  h1{font-size:1.4rem;margin-bottom:4px} h2{font-size:1.05rem;margin-top:2.4rem;border-bottom:2px solid #1d6fe0;padding-bottom:6px}
  table{width:100%;border-collapse:collapse;background:#fff;border-radius:8px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.08);margin-top:10px}
  th,td{padding:10px 12px;text-align:left;border-bottom:1px solid #e5e9f2;font-size:.9rem;vertical-align:middle}
  th{background:#eaf2ff;color:#0b2545} tr:last-child td{border-bottom:none}
  .tag{display:inline-block;padding:2px 9px;border-radius:5px;font-size:.72rem;font-weight:700}
  .tag--open,.tag--published{background:#d1fadf;color:#0a7a3d} .tag--closed,.tag--draft{background:#eee;color:#888}
  form.inline{display:inline-block;margin-right:6px}
  button{cursor:pointer;border:none;border-radius:6px;padding:6px 12px;font-size:.82rem;background:#1d6fe0;color:#fff}
  button.danger{background:#e05252}
  a.btn{display:inline-block;margin:14px 0;background:#1d6fe0;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:600;font-size:.9rem}
  .formgrid{background:#fff;padding:20px;border-radius:8px;box-shadow:0 1px 3px rgba(0,0,0,.08)}
  label{display:block;margin-top:14px;font-weight:600;font-size:.85rem}
  input[type=text],input[type=number],input[type=date],select,textarea{width:100%;box-sizing:border-box;padding:8px;margin-top:4px;border:1px solid #ccd6e6;border-radius:6px;font-size:.9rem;font-family:inherit}
  textarea{min-height:70px;font-family:ui-monospace,SFMono-Regular,monospace;font-size:.82rem}
  .lang-block{border:1px solid #e5e9f2;border-radius:8px;padding:14px;margin-top:16px;background:#fafcff}
  .lang-block h3{margin:0;font-size:.9rem;color:#1d6fe0}
  .hint{color:#7a8aa3;font-size:.78rem;margin-top:3px}
  .warn{color:#b5510a;font-size:.78rem;margin-top:3px;font-weight:600}
  .row3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px}
  .row2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .save{margin-top:22px}
  .flash{background:#fff8e0;border:1px solid #f0d98a;padding:10px 14px;border-radius:6px;margin-bottom:16px;font-size:.9rem}
  .error{background:#ffe4e4;border:1px solid #f0a8a8;padding:10px 14px;border-radius:6px;margin-bottom:16px;font-size:.9rem}
</style></head><body><div class="wrap">
<p><a href="/admin">&larr; 管理トップ / Admin Home</a></p>
${flash ? `<div class="${flash.type === 'error' ? 'error' : 'flash'}">${esc(flash.text)}</div>` : ''}
${body}
</div></body></html>`;
}

function jobRow(job) {
  const t = (job.ja && job.ja.title) || job.id;
  const cat = job.category || '';
  return `<tr>
    <td>${esc(t)}<div class="hint">${esc(job.id)}</div></td>
    <td>${esc(cat)}</td>
    <td>${esc((job.location && job.location.city && job.location.city.ja) || '')}</td>
    <td><span class="tag tag--${job.status === 'open' ? 'open' : 'closed'}">${job.status === 'open' ? '公開中' : '非公開'}</span></td>
    <td>
      <form class="inline" method="POST" action="/admin/jobs/toggle"><input type="hidden" name="id" value="${esc(job.id)}"><button>${job.status === 'open' ? '下架' : '再公開'}</button></form>
      <form class="inline" method="POST" action="/admin/jobs/delete" onsubmit="return confirm('本当に完全削除しますか？（元に戻せません） ${esc(job.id)}')"><input type="hidden" name="id" value="${esc(job.id)}"><button class="danger">削除</button></form>
    </td>
  </tr>`;
}

function postRow(post) {
  const t = (post.ja && post.ja.title) || post.id;
  return `<tr>
    <td>${esc(t)}<div class="hint">${esc(post.id)}</div></td>
    <td>${esc(post.category || '')}</td>
    <td>${esc(post.date || '')}</td>
    <td><span class="tag tag--${post.status === 'published' ? 'published' : 'draft'}">${post.status === 'published' ? '公開中' : '下書き'}</span></td>
    <td>
      <form class="inline" method="POST" action="/admin/posts/toggle"><input type="hidden" name="id" value="${esc(post.id)}"><button>${post.status === 'published' ? '下書きに戻す' : '公開する'}</button></form>
      <form class="inline" method="POST" action="/admin/posts/delete" onsubmit="return confirm('本当に完全削除しますか？（元に戻せません） ${esc(post.id)}')"><input type="hidden" name="id" value="${esc(post.id)}"><button class="danger">削除</button></form>
    </td>
  </tr>`;
}

function renderHome(flash) {
  const jobsData = readJSON(JOBS_PATH);
  const postsData = readJSON(POSTS_PATH);
  const jobs = jobsData.jobs.slice().reverse();
  const posts = postsData.posts.slice().reverse();
  const body = `
    <h1>TAC 管理パネル</h1>
    <p class="hint">求人情報・インサイト記事の公開／非公開の切り替え、新規追加ができます。保存すると自動的にサイトのHTMLが再生成されます。コードやGitの操作は不要です。</p>

    <h2>求人情報（${jobs.length}件）</h2>
    <a class="btn" href="/admin/jobs/new">＋ 新しい求人を追加</a>
    <table><tr><th>タイトル</th><th>分野</th><th>勤務地</th><th>状態</th><th>操作</th></tr>
      ${jobs.map(jobRow).join('') || '<tr><td colspan="5">求人がありません</td></tr>'}
    </table>

    <h2>インサイト記事（${posts.length}件）</h2>
    <a class="btn" href="/admin/posts/new">＋ 新しい記事を追加</a>
    <table><tr><th>タイトル</th><th>カテゴリ</th><th>日付</th><th>状態</th><th>操作</th></tr>
      ${posts.map(postRow).join('') || '<tr><td colspan="5">記事がありません</td></tr>'}
    </table>
  `;
  return page('管理トップ', body, flash);
}

function renderJobForm(categories) {
  const catOptions = Object.keys(categories).map((k) => `<option value="${esc(k)}">${esc(categories[k].ja)} (${esc(k)})</option>`).join('');
  const body = `
    <h1>新しい求人を追加</h1>
    <form method="POST" action="/admin/jobs/new">
      <div class="formgrid">
        <label>求人ID（半角英数とハイフンのみ。<b>会社名・クライアント名は絶対に含めないでください</b>。例: fintech-backend-engineer-tokyo）</label>
        <input type="text" name="id" required pattern="[a-z0-9\\-]+">
        <div class="warn">⚠ 原則：どんな理由があっても、実際の採用企業名・クライアント名を求人ID・タイトル・本文に書かないこと。業界名（フィンテック／製造業／ゲーム業界 等）で表現してください。</div>

        <div class="row3">
          <div><label>分野</label><select name="category">${catOptions}</select></div>
          <div><label>雇用形態</label><select name="employmentType">
            <option value="FULL_TIME">正社員 (FULL_TIME)</option>
            <option value="CONTRACTOR">契約 (CONTRACTOR)</option>
            <option value="TEMPORARY">派遣 (TEMPORARY)</option>
            <option value="PART_TIME">パート (PART_TIME)</option>
          </select></div>
          <div><label>リモート</label><select name="remote">
            <option value="no">出社 (no)</option>
            <option value="hybrid">ハイブリッド (hybrid)</option>
            <option value="full">フルリモート (full)</option>
          </select></div>
        </div>

        <div class="row3">
          <div><label>勤務地（日本語）</label><input type="text" name="city_ja" placeholder="東京"></div>
          <div><label>City (English)</label><input type="text" name="city_en" placeholder="Tokyo"></div>
          <div><label>工作地点（中文）</label><input type="text" name="city_zh" placeholder="东京"></div>
        </div>
        <div class="row3">
          <div><label>地域 region</label><input type="text" name="region" placeholder="Tokyo"></div>
          <div><label>国 country</label><input type="text" name="country" value="JP"></div>
          <div><label>優先バッジ（任意）</label><select name="flag">
            <option value="">なし</option><option value="top">top</option><option value="urgent">urgent</option><option value="new">new</option><option value="hot">hot</option>
          </select></div>
        </div>
        <div class="row2">
          <div><label>年収 下限（円・任意）</label><input type="number" name="salary_min" placeholder="8000000"></div>
          <div><label>年収 上限（円・任意）</label><input type="number" name="salary_max" placeholder="12000000"></div>
        </div>
        <label>スキル（カンマ区切り）</label>
        <input type="text" name="skills" placeholder="Python, AWS, Kubernetes">

        ${['ja', 'en', 'zh'].map((lang) => {
          const labels = { ja: '日本語', en: 'English', zh: '中文' };
          return `<div class="lang-block"><h3>${labels[lang]}</h3>
            <label>タイトル（会社名を含めないこと）</label><input type="text" name="title_${lang}" required>
            <label>概要 (summary)</label><textarea name="summary_${lang}" required></textarea>
            <label>業務内容 (responsibilities) — 1行に1項目</label><textarea name="resp_${lang}" required></textarea>
            <label>応募要件 (requirements) — 1行に1項目</label><textarea name="req_${lang}" required></textarea>
          </div>`;
        }).join('')}

        <div class="save"><button type="submit">保存して公開</button></div>
      </div>
    </form>
  `;
  return page('新しい求人', body);
}

function renderPostForm(categories) {
  const catOptions = Object.keys(categories).map((k) => `<option value="${esc(k)}">${esc(categories[k].ja)} (${esc(k)})</option>`).join('');
  const today = new Date().toISOString().slice(0, 10);
  const body = `
    <h1>新しいインサイト記事を追加</h1>
    <form method="POST" action="/admin/posts/new">
      <div class="formgrid">
        <label>記事ID（半角英数とハイフンのみ）</label>
        <input type="text" name="id" required pattern="[a-z0-9\\-]+">
        <div class="row3">
          <div><label>カテゴリ</label><select name="category">${catOptions}</select></div>
          <div><label>公開日</label><input type="date" name="date" value="${today}"></div>
          <div><label>著者</label><input type="text" name="author" value="TAC 編集部"></div>
        </div>

        ${['ja', 'en', 'zh'].map((lang) => {
          const labels = { ja: '日本語', en: 'English', zh: '中文' };
          return `<div class="lang-block"><h3>${labels[lang]}</h3>
            <label>タイトル</label><input type="text" name="title_${lang}" required>
            <label>要約 (excerpt)</label><textarea name="excerpt_${lang}" required></textarea>
            <label>本文 (body)</label>
            <div class="hint">書き方：見出しは行頭に「## 」、箇条書きは行頭に「- 」、引用は「&gt; 」、それ以外の段落は空行で区切ってください。</div>
            <textarea name="body_${lang}" style="min-height:180px" required></textarea>
          </div>`;
        }).join('')}

        <div class="save"><button type="submit">保存して公開</button></div>
      </div>
    </form>
  `;
  return page('新しい記事', body);
}

/* ---------- route handler ---------- */
function handle(req, res) {
  /* No credentials configured = panel is off. Answer 404 rather than a Basic-Auth
     challenge, so a disabled panel doesn't advertise that /admin exists at all. */
  if (!process.env.ADMIN_USER || !process.env.ADMIN_PASS) {
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end('<h1>404 Not Found</h1>');
  }
  if (!requireAuth(req, res)) return;

  const url = (req.url || '/').split('?')[0];
  const method = req.method;

  if (url === '/admin' && method === 'GET') {
    return res.end(wrapOk(res, renderHome()));
  }

  if (url === '/admin/jobs/new' && method === 'GET') {
    const data = readJSON(JOBS_PATH);
    return res.end(wrapOk(res, renderJobForm(data.categories)));
  }

  if (url === '/admin/jobs/new' && method === 'POST') {
    return readBody(req, (f) => {
      try {
        const data = readJSON(JOBS_PATH);
        const id = slugify(f.id);
        if (!id) throw new Error('求人IDを入力してください');
        if (data.jobs.some((j) => j.id === id)) throw new Error('このIDは既に使われています: ' + id);
        const job = {
          id,
          status: 'open',
          category: f.category || Object.keys(data.categories)[0],
          employmentType: f.employmentType || 'FULL_TIME',
          location: {
            city: { ja: f.city_ja || '', en: f.city_en || '', zh: f.city_zh || '' },
            region: f.region || '',
            country: f.country || 'JP'
          },
          remote: f.remote || 'no',
          datePosted: new Date().toISOString().slice(0, 10),
          validThrough: new Date(Date.now() + 180 * 86400e3).toISOString().slice(0, 10),
          skills: String(f.skills || '').split(',').map((s) => s.trim()).filter(Boolean)
        };
        if (f.flag) job.flag = f.flag;
        const min = Number(f.salary_min), max = Number(f.salary_max);
        if (min && max) job.salary = { min, max, currency: 'JPY', unit: 'YEAR' };
        for (const lang of ['ja', 'en', 'zh']) {
          job[lang] = {
            title: f['title_' + lang] || '',
            summary: f['summary_' + lang] || '',
            responsibilities: linesToArray(f['resp_' + lang]),
            requirements: linesToArray(f['req_' + lang])
          };
        }
        data.jobs.push(job);
        writeJSON(JOBS_PATH, data);
        const build = runBuild('build-jobs.js');
        if (!build.ok) return res.end(wrapOk(res, renderHome({ type: 'error', text: '求人は保存されましたが、ページ生成でエラーが発生しました: ' + build.error })));
        return res.end(wrapOk(res, renderHome({ type: 'ok', text: '求人「' + job.ja.title + '」を追加し、サイトを更新しました。' })));
      } catch (e) {
        return res.end(wrapOk(res, renderHome({ type: 'error', text: e.message })));
      }
    });
  }

  if (url === '/admin/jobs/toggle' && method === 'POST') {
    return readBody(req, (f) => {
      const data = readJSON(JOBS_PATH);
      const job = data.jobs.find((j) => j.id === f.id);
      if (job) { job.status = job.status === 'open' ? 'closed' : 'open'; writeJSON(JOBS_PATH, data); runBuild('build-jobs.js'); }
      return res.end(wrapOk(res, renderHome()));
    });
  }

  if (url === '/admin/jobs/delete' && method === 'POST') {
    return readBody(req, (f) => {
      const data = readJSON(JOBS_PATH);
      data.jobs = data.jobs.filter((j) => j.id !== f.id);
      writeJSON(JOBS_PATH, data);
      runBuild('build-jobs.js');
      for (const dir of ['jobs', 'en/jobs', 'zh/jobs']) {
        const fp = path.join(ROOT, dir, f.id + '.html');
        if (fs.existsSync(fp)) fs.unlinkSync(fp);
      }
      return res.end(wrapOk(res, renderHome({ type: 'ok', text: '削除しました: ' + f.id })));
    });
  }

  if (url === '/admin/posts/new' && method === 'GET') {
    const data = readJSON(POSTS_PATH);
    return res.end(wrapOk(res, renderPostForm(data.categories)));
  }

  if (url === '/admin/posts/new' && method === 'POST') {
    return readBody(req, (f) => {
      try {
        const data = readJSON(POSTS_PATH);
        const id = slugify(f.id);
        if (!id) throw new Error('記事IDを入力してください');
        if (data.posts.some((p) => p.id === id)) throw new Error('このIDは既に使われています: ' + id);
        const post = {
          id,
          status: 'published',
          category: f.category || Object.keys(data.categories)[0],
          date: f.date || new Date().toISOString().slice(0, 10),
          author: f.author || 'TAC 編集部'
        };
        for (const lang of ['ja', 'en', 'zh']) {
          post[lang] = {
            title: f['title_' + lang] || '',
            excerpt: f['excerpt_' + lang] || '',
            body: parseBodyText(f['body_' + lang])
          };
        }
        data.posts.push(post);
        writeJSON(POSTS_PATH, data);
        const build = runBuild('build-blog.js');
        if (!build.ok) return res.end(wrapOk(res, renderHome({ type: 'error', text: '記事は保存されましたが、ページ生成でエラーが発生しました: ' + build.error })));
        return res.end(wrapOk(res, renderHome({ type: 'ok', text: '記事「' + post.ja.title + '」を追加し、サイトを更新しました。' })));
      } catch (e) {
        return res.end(wrapOk(res, renderHome({ type: 'error', text: e.message })));
      }
    });
  }

  if (url === '/admin/posts/toggle' && method === 'POST') {
    return readBody(req, (f) => {
      const data = readJSON(POSTS_PATH);
      const post = data.posts.find((p) => p.id === f.id);
      if (post) { post.status = post.status === 'published' ? 'draft' : 'published'; writeJSON(POSTS_PATH, data); runBuild('build-blog.js'); }
      return res.end(wrapOk(res, renderHome()));
    });
  }

  if (url === '/admin/posts/delete' && method === 'POST') {
    return readBody(req, (f) => {
      const data = readJSON(POSTS_PATH);
      data.posts = data.posts.filter((p) => p.id !== f.id);
      writeJSON(POSTS_PATH, data);
      runBuild('build-blog.js');
      for (const dir of ['insights', 'en/insights', 'zh/insights']) {
        const fp = path.join(ROOT, dir, f.id + '.html');
        if (fs.existsSync(fp)) fs.unlinkSync(fp);
      }
      return res.end(wrapOk(res, renderHome({ type: 'ok', text: '削除しました: ' + f.id })));
    });
  }

  res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end('<h1>404 Not Found</h1><p><a href="/admin">Admin Home</a></p>');
}

function wrapOk(res, html) {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  return html;
}

module.exports = { handle };
