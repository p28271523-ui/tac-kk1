/* =====================================================================
   Tech Alliance Consultancy (TAC TOKYO)
   Static site server + contact-form mail API (Node, CommonJS)

   - Serves the static website (JA / EN / ZH).
   - POST /api/contact  → sends the inquiry by email via SMTP (Alibaba /
     阿里企业邮箱 by default) to MAIL_TO, Cc MAIL_CC.

   Credentials come ONLY from environment variables (.env) — never hard-coded.
   Copy .env.example to .env and set SMTP_PASS before running.
   Run:  npm install   then   npm start
   ===================================================================== */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const admin = require('./admin');

/* ---- tiny .env loader (no dependency) ---- */
(function loadEnv() {
  try {
    const envPath = path.resolve(__dirname, '..', '.env');
    if (!fs.existsSync(envPath)) return;
    for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (!m) continue;
      let v = m[2];
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
        v = v.slice(1, -1);
      }
      if (process.env[m[1]] === undefined) process.env[m[1]] = v;
    }
  } catch (e) { /* ignore */ }
})();

const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT || 4173);

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.json': 'application/json; charset=utf-8', '.ico': 'image/x-icon',
  '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8'
};

/* ---- very light rate limit for the mail endpoint (per IP) ---- */
const hits = new Map();
const RATE_MAX = 5;            // max submissions
const RATE_WINDOW = 10 * 60e3; // per 10 minutes
function rateLimited(ip) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < RATE_WINDOW);
  arr.push(now);
  hits.set(ip, arr);
  return arr.length > RATE_MAX;
}

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(body);
}

function esc(s) {
  return String(s || '').replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));
}

/* ---- contact handler ---- */
async function handleContact(req, res) {
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  if (rateLimited(ip)) return sendJson(res, 429, { ok: false, error: 'Too many requests. Please try again later.' });

  let raw = '';
  let tooBig = false;
  req.on('data', (c) => { raw += c; if (raw.length > 100e3) { tooBig = true; req.destroy(); } });
  req.on('end', async () => {
    if (tooBig) return;
    let d;
    try { d = JSON.parse(raw || '{}'); } catch (e) { return sendJson(res, 400, { ok: false, error: 'Invalid JSON' }); }

    // honeypot: real users never fill this
    if (d._gotcha) return sendJson(res, 200, { ok: true });

    const name = (d.name || '').toString().trim();
    const email = (d.email || '').toString().trim();
    const message = (d.message || '').toString().trim();
    if (!name || !email || !message || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return sendJson(res, 400, { ok: false, error: 'Missing or invalid fields' });
    }

    // Lazy-require so the static site still serves before `npm install`.
    let nodemailer;
    try { nodemailer = require('nodemailer'); }
    catch (e) { return sendJson(res, 503, { ok: false, error: 'Mailer not installed (run npm install)' }); }

    const SMTP_USER = process.env.SMTP_USER || 'HRadmin@tacjob.com';
    const SMTP_PASS = process.env.SMTP_PASS || '';
    if (!SMTP_PASS) return sendJson(res, 503, { ok: false, error: 'Mail not configured (set SMTP_PASS in .env)' });

    const company = (d.company || '').toString().trim();
    const tel = (d.tel || '').toString().trim();
    const subject = (d.subject || 'Inquiry').toString().trim();
    const prefix = d.lang === 'zh' ? '【网站咨询】' : d.lang === 'en' ? '[Web Inquiry] ' : '【Web問い合わせ】';

    const lines = [
      ['Name / お名前 / 姓名', name],
      ['Company / 会社名 / 公司', company],
      ['Email / メール / 邮箱', email],
      ['Phone / 電話 / 电话', tel],
      ['Subject / 件名 / 主题', subject],
      ['Language', d.lang || '']
    ];
    const text = lines.map(([k, v]) => k + '：' + v).join('\n') + '\n------------------------------\n' + message + '\n';
    const html = '<table style="border-collapse:collapse;font-family:sans-serif;font-size:14px">' +
      lines.map(([k, v]) => `<tr><td style="padding:4px 12px;color:#64748b">${esc(k)}</td><td style="padding:4px 12px"><b>${esc(v)}</b></td></tr>`).join('') +
      `</table><hr><p style="white-space:pre-wrap;font-family:sans-serif;font-size:14px">${esc(message)}</p>`;

    try {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.mxhichina.com',
        port: Number(process.env.SMTP_PORT || 465),
        secure: String(process.env.SMTP_SECURE || 'true') === 'true',
        auth: { user: SMTP_USER, pass: SMTP_PASS }
      });
      await transporter.sendMail({
        from: process.env.MAIL_FROM || `"TAC Website" <${SMTP_USER}>`,
        to: process.env.MAIL_TO || 'info@tacjob.com',
        cc: process.env.MAIL_CC || 'terence.w@tacjob.com',
        replyTo: email,
        subject: prefix + subject,
        text,
        html
      });
      return sendJson(res, 200, { ok: true });
    } catch (err) {
      console.error('[mail] send failed:', err && err.message);
      return sendJson(res, 502, { ok: false, error: 'Failed to send email' });
    }
  });
}

/* ---- static file handler ---- */
function serveStatic(req, res) {
  let urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  if (urlPath === '/') urlPath = '/index.html';
  let filePath = path.join(ROOT, urlPath);
  if (!filePath.startsWith(ROOT)) { res.writeHead(403); return res.end('Forbidden'); }

  fs.stat(filePath, (err, stat) => {
    if (err || stat.isDirectory()) {
      const alt = filePath.replace(/\/?$/, '') + '.html';
      return fs.readFile(alt, (e2, data) => {
        if (e2) { res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end('<h1>404 Not Found</h1>'); }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(data);
      });
    }
    fs.readFile(filePath, (e, data) => {
      if (e) { res.writeHead(500); return res.end('Server error'); }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream' });
      res.end(data);
    });
  });
}

const server = http.createServer((req, res) => {
  const urlPath = req.url && req.url.split('?')[0];
  if (urlPath === '/admin' || (urlPath && urlPath.startsWith('/admin/'))) {
    return admin.handle(req, res);
  }
  if (urlPath === '/api/contact') {
    if (req.method === 'POST') return handleContact(req, res);
    res.writeHead(405); return res.end('Method Not Allowed');
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end('Method Not Allowed'); }
  serveStatic(req, res);
});

server.listen(PORT, () => {
  console.log('TAC site + mail API running at http://localhost:' + PORT + '/');
  console.log('  root:', ROOT);
  console.log('  mail:', process.env.SMTP_PASS ? 'configured (SMTP ready)' : 'NOT configured — form falls back to mailto (set SMTP_PASS in .env)');
  console.log('  admin:', (process.env.ADMIN_USER && process.env.ADMIN_PASS) ? 'enabled at /admin (Basic Auth)' : 'DISABLED — set ADMIN_USER + ADMIN_PASS in .env to enable /admin');
});
