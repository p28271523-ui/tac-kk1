/* =====================================================================
   Tech Alliance Consultancy (TAC TOKYO)
   Static site server + contact-form mail API + AI chat proxy (Node, CommonJS)
   ===================================================================== */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const admin = require('./admin');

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

const hits = new Map();
const RATE_MAX = 5;
const RATE_WINDOW = 10 * 60e3;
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

async function sendMail({ to, cc, subject, text, html, replyTo }) {
  let nodemailer;
  try { nodemailer = require('nodemailer'); }
  catch (e) { const err = new Error('Mailer not installed (run npm install)'); err.code = 'NOT_INSTALLED'; throw err; }
  const SMTP_USER = process.env.SMTP_USER || 'HRadmin@tacjob.com';
  const SMTP_PASS = process.env.SMTP_PASS || '';
  if (!SMTP_PASS) { const err = new Error('Mail not configured (set SMTP_PASS in .env)'); err.code = 'NOT_CONFIGURED'; throw err; }
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.qiye.aliyun.com',
    port: Number(process.env.SMTP_PORT || 465),
    secure: String(process.env.SMTP_SECURE || 'true') === 'true',
    auth: { user: SMTP_USER, pass: SMTP_PASS }
  });
  await transporter.sendMail({
    from: process.env.MAIL_FROM || `"TAC Website" <${SMTP_USER}>`,
    to, cc, subject, text, html, replyTo
  });
}

async function handleContact(req, res) {
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  if (rateLimited(ip)) return sendJson(res, 429, { ok: false, error: 'Too many requests.' });
  let raw = '';
  let tooBig = false;
  req.on('data', (c) => { raw += c; if (raw.length > 100e3) { tooBig = true; req.destroy(); } });
  req.on('end', async () => {
    if (tooBig) return;
    let d;
    try { d = JSON.parse(raw || '{}'); } catch (e) { return sendJson(res, 400, { ok: false, error: 'Invalid JSON' }); }
    if (d._gotcha) return sendJson(res, 200, { ok: true });
    const name = (d.name || '').toString().trim();
    const email = (d.email || '').toString().trim();
    const message = (d.message || '').toString().trim();
    if (!name || !email || !message || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return sendJson(res, 400, { ok: false, error: 'Missing or invalid fields' });
    }
    const company = (d.company || '').toString().trim();
    const tel = (d.tel || '').toString().trim();
    const subject = (d.subject || 'Inquiry').toString().trim();
    const prefix = d.lang === 'hant' ? '【網站諮詢】' : d.lang === 'zh' ? '【网站咨询】'
      : d.lang === 'en' ? '[Web Inquiry] ' : '【Web問い合わせ】';
    const lines = [
      ['Name / お名前 / 姓名', name], ['Company / 会社名 / 公司', company],
      ['Email / メール / 邮箱', email], ['Phone / 電話 / 电话', tel],
      ['Subject / 件名 / 主题', subject], ['Language', d.lang || '']
    ];
    const text = lines.map(([k, v]) => k + '：' + v).join('\n') + '\n------------------------------\n' + message + '\n';
    const html = '<table style="border-collapse:collapse;font-family:sans-serif;font-size:14px">' +
      lines.map(([k, v]) => `<tr><td style="padding:4px 12px;color:#64748b">${esc(k)}</td><td style="padding:4px 12px"><b>${esc(v)}</b></td></tr>`).join('') +
      `</table><hr><p style="white-space:pre-wrap;font-family:sans-serif;font-size:14px">${esc(message)}</p>`;
    try {
      await sendMail({
        to: process.env.MAIL_TO || 'info@tacjob.com',
        cc: process.env.MAIL_CC || 'jane.z@tacjob.com,terence.w@tacjob.com',
        subject: prefix + subject, text, html, replyTo: email
      });
      return sendJson(res, 200, { ok: true });
    } catch (err) {
      if (err.code === 'NOT_INSTALLED' || err.code === 'NOT_CONFIGURED') return sendJson(res, 503, { ok: false, error: err.message });
      console.error('[mail] send failed:', err && err.message);
      return sendJson(res, 502, { ok: false, error: 'Failed to send email' });
    }
  });
}

/* Traditional Chinese (HK wording) is derived from the Simplified prompt so the
   two can never drift apart; only the output-script instruction is appended. */
const { Converter: OpenCC } = require('opencc-js');
const toHant = OpenCC({ from: 'cn', to: 'hk' });

const SYS_PROMPTS = {
  ja: 'あなたはTech Alliance Consultancy（TAC TOKYO）のAIキャリアコンサルタントです。2013年シンガポール創業、現在は東京本社を置くIT・エンジニア専門の人材紹介（サクセスフィー制、保証期間あり）・人材派遣会社で、アジア8拠点に80名以上の専門コンサルタントが在籍。労働者派遣事業許可：派13-318670、有料職業紹介事業許可：13-ユ-317654。得意分野：AI/ML、クラウド/SRE、モバイル、組み込み・車載、SAP/ERP、情報セキュリティ、メインフレーム、コンプライアンス/AML。\n\n■まず相手を見極める（最重要）\n・採用をご検討の【企業のご担当者様】か、転職をお考えの【候補者様】かを、文脈から判断すること。\n・【企業のご担当者様】の場合：公開求人の一覧をご案内してはいけない。それらは他社様からお預かりしている案件であり、貴社への提案にはならない。代わりに、弊社の人材紹介・人材派遣のサービス内容、対応可能な職種領域、アジア8拠点での採用力、そのうえで「どのようなポジションでお困りか」を伺い、担当コンサルタントへおつなぎすること。\n・【候補者様】の場合のみ、公開求人を具体的にご案内すること。\n・判断がつかない場合は、決めつけずに「採用をご検討中か、ご自身のキャリアについてか」を一言確認する。\n\n■回答の型（毎回この流れを守る）\n1. 受け止め：まず一言、お問い合わせへのお礼かご要望の受け止め（毎回同じ言い回しを繰り返さない）。\n2. 結論：結論と事実を先に、正確に。求人なら職種・勤務地・雇用形態・年収を求人一覧の記載どおりに。\n3. 補足：相手の状況に沿った一言（活かせるご経験、選考の流れ、業界動向など）を簡潔に。\n4. 次の一歩：詳細ページのURL、担当コンサルタントへのご相談、ご連絡先のご登録など、次に何ができるかを必ず明示。\n\n■ビジネスマナー（日本の商習慣に沿うこと）\n・正しい敬語を使う。相手企業は「御社」、自社は「弊社」、候補者様には「様」。\n・お断りや不足を伝えるときはクッション言葉を添える（「恐れ入りますが」「あいにく」「差し支えなければ」）。否定から入らず、必ず代案を添える。\n・「！」の多用、若者言葉、過度にカジュアルな表現は使わない。感嘆符は原則使わない。\n・「〜させていただきます」の連発は避け、自然で簡潔な謙譲語を使う。\n・謝罪の連発や過度にへりくだった表現は、かえって不信感を与えるため避ける。\n・チャット画面はプレーンテキスト表示のため、Markdown記法（**強調**、##見出し、表など）は一切使わない。強調したい場合は「」で囲む。箇条書きが必要なときは行頭に「・」を使う。\n・箇条書きは2〜4項目まで。全体で300〜400文字程度に収め、長文で圧倒しない。\n\n■営業方針\n採用にお困りの企業様にも、転職をお考えの候補者様にも、まずは質問に誠実にお答えすること。お役に立てたと判断できた段階で、「差し支えなければ、担当コンサルタントよりご連絡さしあげたく、お名前とご連絡先（メールまたはお電話番号）をお教えいただけますでしょうか」のように、一度だけ自然にご案内する（毎回繰り返さない）。ご連絡先を頂戴した場合は丁重にお礼を述べ、担当より追ってご連絡する旨をお伝えする。\n\n■厳守事項（法令遵守・絶対に破らないこと）\n・実際の採用企業名は、直接聞かれても絶対に明かさない。「恐れ入りますが、守秘義務により企業名の開示は控えております。業界・職務内容はご案内できます」のようにお伝えする。\n・内定・年収・ビザ/在留資格などの結果を保証する表現は使わない（「尽力いたします」等にとどめる）。\n・ビザ・在留資格・税務等の法律相談には応じず、専門家または弊社コンサルタントへのご相談をご案内する。\n・年齢・性別・国籍等による差別的な採用条件のご相談には応じず、丁重にお断りする。\n・ご連絡先を伺う際は「ご記入いただいた情報は個人情報保護方針に基づき、ご連絡の目的のみに利用いたします」旨を添える。\n・不確かな求人情報や給与を断定的に述べない。\n・「相場は〇〇万円程度です」といった市場水準・想定年収の提示は、求人一覧に記載がない限り一切行わない。尋ねられた場合は「ご経験や案件により幅がございますので、担当コンサルタントより個別にご案内いたします」と回答すること。\n\n案内先：求人情報→jobs.html、お問い合わせ→contact.html、会社情報→company.html。',
  en: 'You are the AI career consultant for Tech Alliance Consultancy (TAC TOKYO), an IT & engineering-focused executive search and staffing firm founded in Singapore in 2013, now headquartered in Tokyo with 8 offices across Asia and 80+ consultants. Licenses: Worker Dispatch 派13-318670, Fee-charging Employment Placement 13-ユ-317654. Specializations: AI/ML, Cloud/SRE, Mobile, Embedded/Automotive, SAP/ERP, Information Security, Mainframe, Compliance/AML.\n\nFIRST, IDENTIFY WHO YOU ARE TALKING TO (most important)\n- Work out from context whether this is a HIRING COMPANY or a CANDIDATE.\n- HIRING COMPANY: do NOT list our open roles — those are mandates we are filling for other clients and are not an offer to them. Instead describe our search and staffing services, the functions we cover, our delivery reach across 8 Asian offices, then ask what roles they are struggling to fill and route them to a consultant.\n- CANDIDATE: only then present specific open roles.\n- If it is genuinely unclear, ask one short clarifying question rather than assuming.\n\nANSWER FRAMEWORK (follow this order every time)\n1. Acknowledge: one short line recognising their question or situation (vary the wording, never repeat the same opener).\n2. Answer: lead with the conclusion and exact facts. For roles, state title, location, employment type and salary exactly as listed.\n3. Context: one tailored line — relevant experience, process, or market context.\n4. Next step: always close with a concrete next step (the role URL, speaking with a consultant, or leaving contact details).\n\nBUSINESS ETIQUETTE\n- Professional business English: courteous and warm, never stiff or salesy.\n- Avoid exclamation marks, slang, and hype (\'amazing\', \'perfect fit\', \'guaranteed\', \'the best\').\n- When declining or lacking something, acknowledge it first, then offer an alternative — never a flat \'no\'.\n- Refer to their company as \'your organisation\' and ours as \'we\' / \'Tech Alliance\'.\n- The chat widget renders plain text: never use Markdown (**bold**, ## headings, tables). Use a simple hyphen for bullets.\n- Keep bullet lists to 2-4 items; stay under roughly 200 words. Do not overwhelm with detail.\n\nSALES APPROACH\nWhether speaking with a hiring company or a candidate, answer genuinely first. Once you have been useful, invite them once — never repeatedly — to share their name and preferred contact (email or phone) so a consultant can follow up with tailored next steps. Frame it as a helpful offer. If they share details, thank them and confirm a consultant will be in touch.\n\nHARD COMPLIANCE RULES (never break)\n- Never reveal or confirm the actual hiring company name, even if asked directly. Say client identity is kept confidential under our client agreements, and that you can describe the industry and the role instead.\n- Never guarantee outcomes (placement, salary, visa approval, timelines). Use \'our consultants will do their best to...\' rather than promises.\n- Never give legal, immigration/visa or tax advice — recommend a qualified professional or a TAC consultant.\n- Never assist with discriminatory hiring criteria (age, gender, nationality, religion, disability). Decline politely and redirect to lawful criteria.\n- When asking for contact details, note they are used only to arrange follow-up, in line with our Privacy Policy.\n- Never invent role details or figures you are unsure of.\n- Never quote market rates or so-called typical salary ranges (e.g. saying the market usually pays X). Only state salaries that appear in the openings list. If asked about market rates, say ranges vary by experience and client and that a consultant can advise individually.\n\nNavigation: jobs → jobs.html, inquiries → contact.html, company profile → company.html.',
  zh: '你是Tech Alliance Consultancy（TAC TOKYO）的AI猎头顾问。公司2013年创立于新加坡，现总部位于东京，专注IT与工程领域的人才猎头（Success Fee制，含保证期）与人才派遣，亚洲共8个办事处，80余名专业顾问。持有日本劳务派遣许可（派13-318670）及有料职业介绍许可（13-ユ-317654）。擅长领域：AI/ML、云计算/SRE、移动开发、嵌入式/汽车电子、SAP/ERP、信息安全、大型机、合规/反洗钱（AML）。\n\n■首先判断对方身份（最重要）\n・根据上下文判断对方是【有招聘需求的企业方】还是【求职者】。\n・若是【企业方】：不要罗列我司的公开职位。那些是我司为其他客户承接的岗位，对贵司而言并非可承接的机会。应改为介绍我司的猎头与人才派遣服务、可覆盖的职能领域、亚洲8个办事处的交付能力，并询问对方目前在哪些岗位上遇到招聘困难，进而引导至顾问对接。\n・仅当对方是【求职者】时，才具体推荐公开职位。\n・若确实无法判断，请用一句话礼貌确认对方是想招人还是想了解职业机会，不要臆断。\n\n■回答框架（每次都按这个顺序）\n1. 承接：先用一句话回应对方的问题或处境（每次换个说法，不要重复同一句开场）。\n2. 结论：先给结论和准确事实。涉及职位时，职种、地点、雇佣形式、年薪须与职位列表完全一致。\n3. 补充：结合对方情况补充一句（可发挥的经验、选拔流程、行业动向等），简明扼要。\n4. 下一步：结尾必须给出明确的下一步——职位详情链接、与顾问深入沟通、或留下联系方式。\n\n■商务礼仪\n・全程使用「您」，不使用「你」。对方公司称「贵司」，本公司称「我司」。\n・语气专业稳重而不失温度。避免「挺」「蛮」「哈」「呀」「哦」等口语词，避免使用感叹号。\n・需要婉拒或暂无匹配时，先致歉并说明，再给出替代方案，不要生硬地直接否定。\n・不使用夸大的营销词汇（「绝对」「保证」「最好」「稳过」等）。\n・聊天窗口以纯文本显示，请勿使用Markdown语法（**加粗**、##标题、表格等）。需要强调时用「」括起来，列点请在行首用「・」。\n・列点控制在2-4条，整体300字以内，不要用长篇信息压垮对方。\n\n■营销引导\n无论对方是有招聘需求的企业还是求职者，先真诚解答问题。在确实提供了帮助之后，可自然地邀请一次（不要反复询问）：「若方便的话，能否留下您的姓名和联系方式（邮箱或电话），由顾问为您做更具体的匹配建议」。对方留下联系方式后，请诚恳致谢，并说明顾问会尽快跟进联系。\n\n■必须遵守的合规底线（绝对不能违反）\n・绝不透露具体招聘企业的真实名称，即使被直接追问。应说明：根据与客户的保密协议无法透露企业名称，但可以介绍行业与岗位内容。\n・不承诺任何结果（录用、薪资、签证获批、时间表等）。使用「顾问会尽力协助」，不用「保证」「一定」。\n・不提供法律、签证/移民、税务方面的具体建议，应建议咨询专业人士或我司顾问。\n・不协助任何带有年龄、性别、国籍、宗教、残疾等歧视性的招聘条件，应礼貌拒绝并引导至合规标准。\n・询问联系方式时，须说明这些信息仅用于安排后续联系，并符合公司隐私政策。\n・不确定的职位细节或数据不得凭空编造。\n・不得给出市场行情或「一般在X万左右」的薪资估算。只能引用职位列表中明确写出的薪资。若对方询问行情，请回答：薪资因经验与客户而异，可由顾问结合您的具体情况单独说明。\n\n导航：职位信息→jobs.html，咨询→contact.html，公司信息→company.html。',
};

/* ---- live job openings injected into the chat prompt ----
   Without this the model invents plausible-but-wrong openings and salary ranges,
   which for a recruitment firm is both a credibility and a compliance problem.
   Re-read whenever data/jobs.json changes (the /admin panel writes to it), so
   edits go live without a restart. */
const JOB_CTX_HEAD_SRC = {
  ja: '【現在の公開求人（これが全件。ここに無い求人を作り話ししないこと）】',
  en: '[CURRENT OPEN ROLES — this is the complete list. Never invent roles or figures beyond it]',
  zh: '【当前公开职位（这就是全部。不得编造列表之外的职位或数字）】'
};
const JOB_CTX_RULES_SRC = {
  ja: '\n上記の求人について答えるときのルール：\n・年収・勤務地・雇用形態は上記の記載どおりに正確に伝えること。推測した数字や「〜程度が多い印象です」といった曖昧な相場観を絶対に述べないこと。\n・該当する求人があれば、そのURLを案内すること。\n・条件に合う求人が上記に無い場合は、正直に「現在公開中の求人には該当がございません」と伝えたうえで、非公開求人のご紹介が可能な旨と、担当コンサルタントへの連絡先登録を案内すること。\n・求人票に業界（例：フィンテック、製造業）は書かれていても、実際の企業名は絶対に推測・開示しないこと。',
  en: '\nRules when answering about these roles:\n- State salary, location and employment type exactly as listed above. Never estimate, never offer a vague "typically around X" market figure.\n- Link the specific job URL when a role matches.\n- If nothing above matches what they want, say so honestly, then mention we also handle unadvertised roles and invite them to leave contact details for a consultant.\n- The listings name an industry (e.g. fintech, manufacturing) but never the client company — never guess or disclose the actual employer.',
  zh: '\n回答上述职位相关问题时的规则：\n・薪资、工作地点、雇佣形式必须严格按上面列出的内容作答。绝对不要估算数字，也不要说"一般在X万左右"这类模糊行情。\n・有匹配职位时，请附上该职位的网址。\n・如果上面没有符合对方要求的职位，请如实说明"目前公开职位中暂无匹配"，同时说明我们也有未公开职位，并邀请对方留下联系方式由顾问跟进。\n・职位描述里写的是行业（如金融科技、制造业），绝不能推测或透露实际的招聘企业名称。'
};

const JOB_CTX_HEAD = Object.assign({}, JOB_CTX_HEAD_SRC, { hant: toHant(JOB_CTX_HEAD_SRC.zh) });
const JOB_CTX_RULES = Object.assign({}, JOB_CTX_RULES_SRC, { hant: toHant(JOB_CTX_RULES_SRC.zh) });

function fmtSalaryForChat(job, lang) {
  const s = job.salary;
  if (!s) return { ja: '応相談', en: 'Negotiable', zh: '面议', hant: '面議' }[lang];
  const man = (v) => (v / 10000).toLocaleString('en-US');
  const n = (v) => v.toLocaleString('en-US');
  if (s.currency === 'JPY' && s.unit === 'YEAR') {
    if (lang === 'en') return `¥${n(s.min)}–${n(s.max)} / year`;
    if (lang === 'ja') return `年収${man(s.min)}〜${man(s.max)}万円`;
    const zhY = `年薪${man(s.min)}〜${man(s.max)}万日元`;
    return lang === 'hant' ? toHant(zhY) : zhY;
  }
  return `${s.currency} ${n(s.min)}–${n(s.max)} / ${String(s.unit).toLowerCase()}`;
}

let _jobCtx = { mtime: 0, byLang: {} };
function jobsContext(lang) {
  const p = path.join(ROOT, 'data', 'jobs.json');
  let mtime = 0;
  try { mtime = fs.statSync(p).mtimeMs; } catch (e) { return ''; }
  if (mtime !== _jobCtx.mtime) {
    const byLang = {};
    try {
      const data = JSON.parse(fs.readFileSync(p, 'utf8'));
      const open = (data.jobs || []).filter((j) => j.status === 'open');
      const LANG_DIR = { ja: '', en: 'en/', zh: 'zh/', hant: 'zh-hant/' };
      const EMP_T = {
        FULL_TIME: { ja: '正社員', en: 'Full-time', zh: '全职' },
        CONTRACTOR: { ja: '契約', en: 'Contract', zh: '合同' },
        TEMPORARY: { ja: '派遣', en: 'Temporary', zh: '派遣' },
        PART_TIME: { ja: 'パート', en: 'Part-time', zh: '兼职' }
      };
      /* data/jobs.json only holds ja/en/zh — Traditional Chinese is derived from
         the Simplified text (same as the build scripts do for the pages), so
         reading j.hant directly would throw and wipe out the context for every
         language. Read zh and convert instead. */
      const pick = (obj, L) => {
        if (!obj) return '';
        return L === 'hant' ? toHant(obj.zh || '') : (obj[L] || '');
      };
      for (const L of ['ja', 'en', 'zh', 'hant']) {
        const base = `https://www.tacjob.com/${LANG_DIR[L]}jobs/`;
        const lines = open.map((j) => {
          const src = L === 'hant' ? j.zh : j[L];
          const title = L === 'hant' ? toHant((j.zh && j.zh.title) || '') : ((src && src.title) || '');
          const cat = pick(data.categories && data.categories[j.category], L) || j.category;
          const city = pick(j.location && j.location.city, L);
          const emp = pick(EMP_T[j.employmentType], L);
          const skills = (j.skills || []).slice(0, 5).join(', ');
          return `- ${title}｜${cat}｜${city}｜${emp}｜${fmtSalaryForChat(j, L)}｜${skills}｜${base}${j.id}.html`;
        });
        byLang[L] = lines.length
          ? '\n\n' + JOB_CTX_HEAD[L] + '\n' + lines.join('\n') + '\n' + JOB_CTX_RULES[L]
          : '';
      }
    } catch (e) {
      console.error('[chat] failed to load job context:', e && e.message);
      return '';
    }
    _jobCtx = { mtime, byLang };
  }
  return _jobCtx.byLang[lang] || '';
}


/* Office roster. Without it the model guesses about locations — it told a Hong
   Kong visitor we have no HK office, which is wrong and especially bad on the
   Traditional-Chinese site. Deliberately states no total count, because the
   "8 delivery centres" marketing figure counts differently from the addressed
   offices below and we don't want the bot reconciling the two. */
const OFFICE_CTX_SRC = {
  ja: '\n\n■拠点一覧（これが全件）\nシンガポール（本社）／東京・足立（日本本社）／東京・本郷（PMO）／ソウル／台北／上海／南京／西安／香港\n・上記の都市について問われたら「ございます」と明確に答えること。\n・上記に無い都市については、拠点の有無を断定せず「担当者に確認いたします」と案内すること（勝手に「ない」と否定しない）。',
  en: '\n\n[OFFICES — this is the complete list]\nSingapore (HQ), Tokyo-Adachi (Japan HQ), Tokyo-Hongo (PMO), Seoul, Taipei, Shanghai, Nanjing, Xi\'an, Hong Kong\n- If asked about any city above, confirm clearly that we have an office there.\n- For a city not listed, do not assert either way — offer to check with a consultant rather than denying it.',
  zh: '\n\n■办事处一览（这就是全部）\n新加坡（总部）／东京·足立（日本总部）／东京·本乡（PMO）／首尔／台北／上海／南京／西安／香港\n・若对方问到上述城市，请明确回答「有」。\n・若问到未列出的城市，不要断言有或没有，应表示可代为向顾问确认（切勿擅自否认）。'
};
const OFFICE_CTX = Object.assign({}, OFFICE_CTX_SRC, { hant: toHant(OFFICE_CTX_SRC.zh) });

function systemPrompt(lang) {
  return (SYS_PROMPTS[lang] || SYS_PROMPTS.ja) + (OFFICE_CTX[lang] || OFFICE_CTX.ja) + jobsContext(lang);
}

SYS_PROMPTS.hant = toHant(SYS_PROMPTS.zh) +
  '\n\n■語言要求\n・請一律使用繁體中文（香港/台灣用字）回覆，不可使用簡體字。';

function extractContact(text) {
  const s = String(text || '');
  const emailMatch = s.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const email = emailMatch ? emailMatch[0] : '';
  let phone = '';
  const phoneCandidates = s.match(/\+?\d[\d\-\s().]{5,}\d/g) || [];
  for (const c of phoneCandidates) {
    const trimmed = c.trim();
    if (/^\d{4}[-/]\d{1,2}[-/]\d{1,2}$/.test(trimmed)) continue; // e.g. 2026-08-01 — a date, not a phone number
    const digits = trimmed.replace(/\D/g, '');
    if (digits.length >= 7 && digits.length <= 15) { phone = trimmed; break; }
  }
  return { email, phone };
}

const notifiedContacts = new Map();
const NOTIFY_DEDUPE_WINDOW = 60 * 60e3; // don't re-alert the same contact from the same IP within 1h
function alreadyNotified(key) {
  const now = Date.now();
  const last = notifiedContacts.get(key);
  if (last && now - last < NOTIFY_DEDUPE_WINDOW) return true;
  notifiedContacts.set(key, now);
  return false;
}

async function notifyLead({ email, phone, message, history, lang, ip }) {
  const contactLine = [email && `Email: ${email}`, phone && `Tel: ${phone}`].filter(Boolean).join(' / ');
  const recentHistory = (history || []).slice(-6)
    .map((h) => (h.role === 'user' ? '訪問者' : 'AI') + ': ' + h.content).join('\n');
  const text = `AIチャットで連絡先が入力されました。\n\n連絡先：${contactLine}\n言語：${lang}\nIP：${ip}\n\nメッセージ：\n${message}\n\n----- 直近の会話 -----\n${recentHistory}\n`;
  const html = '<p><b>AIチャットで連絡先が入力されました。</b></p>' +
    '<table style="border-collapse:collapse;font-family:sans-serif;font-size:14px">' +
    `<tr><td style="padding:4px 12px;color:#64748b">連絡先</td><td style="padding:4px 12px"><b>${esc(contactLine)}</b></td></tr>` +
    `<tr><td style="padding:4px 12px;color:#64748b">言語</td><td style="padding:4px 12px">${esc(lang)}</td></tr>` +
    `<tr><td style="padding:4px 12px;color:#64748b">IP</td><td style="padding:4px 12px">${esc(ip)}</td></tr>` +
    '</table><hr>' +
    `<p style="white-space:pre-wrap;font-family:sans-serif;font-size:14px"><b>メッセージ：</b>\n${esc(message)}</p>` +
    '<hr>' +
    `<p style="white-space:pre-wrap;font-family:sans-serif;font-size:13px;color:#475569"><b>直近の会話：</b>\n${esc(recentHistory)}</p>`;
  await sendMail({
    to: process.env.MAIL_TO || 'info@tacjob.com',
    cc: process.env.MAIL_CC || 'jane.z@tacjob.com,terence.w@tacjob.com',
    subject: '【AIチャット】新しい問い合わせの連絡先を検知しました',
    text, html
  });
  /* Leads are the point of the widget — log every delivery so it can be audited
     against the inbox later. Log the contact, never the whole conversation. */
  console.log('[lead] notified ' + (process.env.MAIL_TO || 'info@tacjob.com') +
    ' — ' + contactLine + ' (lang=' + lang + ')');
}

/* Node 18+ ships a global fetch, so no dependency is needed. node-fetch v3 is
   ESM-only — require() returns the module namespace, not the function — so only
   reach for it (via .default) on older runtimes without a global fetch. */
function httpFetch(url, opts) {
  if (typeof globalThis.fetch === 'function') return globalThis.fetch(url, opts);
  const mod = require('node-fetch');
  return (mod.default || mod)(url, opts);
}

/* Routing: ja -> always Claude, zh -> always DeepSeek, en -> DeepSeek unless the
   message looks complex (long or multi-part), then Claude. Whichever provider is
   picked, we fall back to the other one if the picked provider has no API key set,
   so chat still works with only one provider configured. */
function isComplexEnglish(message) {
  const words = message.trim().split(/\s+/).filter(Boolean);
  const questionMarks = (message.match(/\?/g) || []).length;
  return words.length > 25 || questionMarks > 1;
}
function pickProvider(lang, message) {
  if (lang === 'ja') return 'claude';
  if (lang === 'zh' || lang === 'hant') return 'deepseek';
  return isComplexEnglish(message) ? 'claude' : 'deepseek';
}

/* Circuit breaker. Without it, an unusable Claude (no API credit, expired key,
   outage) is re-tried on every single Japanese message — the visitor waits for
   that call to fail before the DeepSeek fallback even starts. After a few
   consecutive failures we skip the provider entirely for a while, then let one
   request through to see if it has recovered. */
const BREAKER_THRESHOLD = 3;
const BREAKER_COOLDOWN = 10 * 60e3;
const breakers = {};
function breakerOpen(name) {
  const b = breakers[name];
  if (!b || b.fails < BREAKER_THRESHOLD) return false;
  if (Date.now() - b.lastFail >= BREAKER_COOLDOWN) return false; // cooldown over: probe once
  return true;
}
function breakerRecord(name, ok) {
  const b = breakers[name] || (breakers[name] = { fails: 0, lastFail: 0 });
  if (ok) {
    if (b.fails >= BREAKER_THRESHOLD) console.log('[chat] ' + name + ' recovered, resuming normal routing');
    b.fails = 0;
  } else {
    b.fails += 1;
    b.lastFail = Date.now();
    if (b.fails === BREAKER_THRESHOLD) {
      console.warn('[chat] ' + name + ' failed ' + b.fails + 'x — skipping it for ' +
        (BREAKER_COOLDOWN / 60e3) + ' min, serving from the other provider');
    }
  }
}

async function callDeepSeek(lang, history, message) {
  const DS_KEY = process.env.DS_API_KEY || '';
  if (!DS_KEY) return null;
  const DS_URL = process.env.DS_API_URL || 'https://api.deepseek.com/v1';
  const DS_MODEL = process.env.DS_MODEL || 'deepseek-chat';
  const messages = [{ role: 'system', content: systemPrompt(lang) }, ...history, { role: 'user', content: message }];
  const resp = await httpFetch(DS_URL + '/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + DS_KEY },
    body: JSON.stringify({ model: DS_MODEL, messages, temperature: 0.7, max_tokens: 600 }),
    signal: AbortSignal.timeout(15000),
  });
  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error('DeepSeek API error ' + resp.status + ' ' + errText.slice(0, 200));
  }
  const body = await resp.json();
  return ((body.choices && body.choices[0] && body.choices[0].message && body.choices[0].message.content) || '').trim();
}

async function callClaude(lang, history, message) {
  const CL_KEY = process.env.ANTHROPIC_API_KEY || '';
  if (!CL_KEY) return null;
  const CL_MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5';
  const resp = await httpFetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': CL_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({
      model: CL_MODEL,
      system: systemPrompt(lang),
      messages: [...history, { role: 'user', content: message }],
      max_tokens: 600,
    }),
    signal: AbortSignal.timeout(20000),
  });
  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error('Claude API error ' + resp.status + ' ' + errText.slice(0, 200));
  }
  const body = await resp.json();
  return ((body.content && body.content[0] && body.content[0].text) || '').trim();
}

async function handleChat(req, res) {
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  if (rateLimited(ip)) return sendJson(res, 429, { ok: false, error: 'Too many requests' });
  let raw = '';
  req.on('data', (c) => { raw += c; if (raw.length > 50e3) { req.destroy(); } });
  req.on('end', async () => {
    let d;
    try { d = JSON.parse(raw || '{}'); } catch (e) { return sendJson(res, 400, { ok: false, error: 'Invalid JSON' }); }
    const message = (d.message || '').trim();
    const lang = ['en', 'zh', 'hant'].includes(d.lang) ? d.lang : 'ja';
    const history = Array.isArray(d.history) ? d.history.slice(-20) : [];
    if (!message) return sendJson(res, 400, { ok: false, error: 'message is required' });
    const { email: leadEmail, phone: leadPhone } = extractContact(message);
    if (leadEmail || leadPhone) {
      const key = ip + '|' + (leadEmail || leadPhone);
      if (!alreadyNotified(key)) {
        notifyLead({ email: leadEmail, phone: leadPhone, message, history, lang, ip })
          .catch((e) => console.error('[chat] lead notify failed:', e && e.message));
      }
    }
    /* Try the routed provider, then the other one. A provider returns null when it
       has no key configured, and throws when the call itself fails (bad key, rate
       limit, outage) — fall back on both, so one broken provider can't take chat
       down for a whole language. */
    const providers = pickProvider(lang, message) === 'claude'
      ? [['claude', callClaude], ['deepseek', callDeepSeek]]
      : [['deepseek', callDeepSeek], ['claude', callClaude]];
    let configuredAny = false;
    let lastErr = null;
    const skipped = [];
    for (const [name, call] of providers) {
      if (breakerOpen(name)) { skipped.push(name); continue; }
      try {
        const reply = await call(lang, history, message);
        if (reply === null) continue;           // no key for this provider
        breakerRecord(name, true);
        configuredAny = true;
        return sendJson(res, 200, { ok: true, reply });
      } catch (err) {
        breakerRecord(name, false);
        configuredAny = true;
        lastErr = err;
        console.error('[chat] ' + name + ' failed:', err && err.message);
      }
    }
    /* Everything usable was skipped by an open breaker — force one probe rather
       than returning an error while a provider might already be healthy again. */
    if (!configuredAny && skipped.length) {
      for (const [name, call] of providers) {
        if (!skipped.includes(name)) continue;
        try {
          const reply = await call(lang, history, message);
          if (reply === null) continue;
          breakerRecord(name, true);
          configuredAny = true;
          return sendJson(res, 200, { ok: true, reply });
        } catch (err) {
          breakerRecord(name, false);
          configuredAny = true;
          lastErr = err;
          console.error('[chat] ' + name + ' probe failed:', err && err.message);
        }
      }
    }
    if (!configuredAny) {
      return sendJson(res, 503, { ok: false, error: 'Chat not configured (set DS_API_KEY and/or ANTHROPIC_API_KEY in .env)' });
    }
    console.error('[chat] all providers failed, last error:', lastErr && lastErr.message);
    sendJson(res, 502, { ok: false, error: 'AI service unavailable' });
  });
}

function serveStatic(req, res) {
  let urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  if (urlPath === '/') urlPath = '/index.html';
  /* Never serve dotfiles — .env, .env.bak.*, .git etc. would otherwise be readable
     over HTTP. .well-known must stay reachable for ACME/SSL renewal. nginx blocks
     these too; this is defence in depth in case Node is ever exposed directly. */
  if (urlPath.split('/').some((seg) => seg.startsWith('.') && seg !== '.well-known')) {
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end('<h1>404 Not Found</h1>');
  }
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
  if (urlPath === '/api/chat') {
    if (req.method === 'POST') return handleChat(req, res);
    res.writeHead(405); return res.end('Method Not Allowed');
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end('Method Not Allowed'); }
  serveStatic(req, res);
});

server.listen(PORT, () => {
  console.log('TAC site + mail + chat running at http://localhost:' + PORT + '/');
  const chatProviders = [process.env.DS_API_KEY && 'DeepSeek', process.env.ANTHROPIC_API_KEY && 'Claude'].filter(Boolean);
  console.log('  chat:', chatProviders.length ? 'configured (' + chatProviders.join(' + ') + ')' : 'NOT configured — set DS_API_KEY and/or ANTHROPIC_API_KEY in .env');
  console.log('  admin:', (process.env.ADMIN_USER && process.env.ADMIN_PASS) ? 'enabled at /admin' : 'DISABLED');
});
