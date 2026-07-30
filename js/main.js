/* =====================================================================
   Tech Alliance Consultancy (TAC TOKYO) — site interactions
   ===================================================================== */
(function () {
  'use strict';

  /* ---- Sticky header shadow on scroll ---- */
  const header = document.querySelector('.site-header');
  const onScroll = () => {
    if (!header) return;
    header.classList.toggle('scrolled', window.scrollY > 12);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---- Mobile navigation toggle ---- */
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.querySelector('.nav');
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
    });
    nav.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      });
    });
    window.addEventListener('resize', () => {
      /* Must match the hamburger breakpoint in css/style.css (max-width:1280px),
         otherwise resizing inside hamburger range force-closes an open menu. */
      if (window.innerWidth > 1280 && nav.classList.contains('open')) {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      }
    });
  }

  /* ---- Scroll reveal ---- */
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && reveals.length) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('is-visible');
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-visible'));
  }

  /* ---- Count-up for stats ---- */
  const countUp = (el) => {
    const target = parseFloat(el.dataset.count);
    if (isNaN(target)) return;
    const dur = 1400;
    const start = performance.now();
    const step = (now) => {
      const p = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased).toString();
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = target.toString();
    };
    requestAnimationFrame(step);
  };
  const nums = document.querySelectorAll('[data-count]');
  if ('IntersectionObserver' in window && nums.length) {
    const io2 = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            countUp(e.target);
            io2.unobserve(e.target);
          }
        });
      },
      { threshold: 0.5 }
    );
    nums.forEach((el) => io2.observe(el));
  }

  /* ---- Current year in footer ---- */
  document.querySelectorAll('[data-year]').forEach((el) => {
    el.textContent = new Date().getFullYear();
  });

  /* ---- Job listing category filter ---- */
  const jobFilter = document.querySelector('.job-filter');
  if (jobFilter) {
    jobFilter.addEventListener('click', (e) => {
      const btn = e.target.closest('.job-chip');
      if (!btn) return;
      jobFilter.querySelectorAll('.job-chip').forEach((c) => c.classList.toggle('active', c === btn));
      const f = btn.dataset.filter;
      document.querySelectorAll('.job-card').forEach((c) => {
        c.classList.toggle('job-hidden', f !== 'all' && c.dataset.category !== f);
      });
    });
  }

  /* ---- Contact form ----
     Posts the message as JSON to the backend endpoint (data-endpoint, default
     /api/contact — see server/index.js). The backend sends the email to
     info@tacjob.com, Cc jane.z@tacjob.com and terence.w@tacjob.com. If the
     backend is not reachable (e.g. static-only hosting) or the endpoint is a
     placeholder, it gracefully falls back to opening the visitor's mail app (mailto:). */
  const form = document.querySelector('#contact-form');
  if (form) {
    const msg = form.querySelector('.form__msg');
    const submitBtn = form.querySelector('[type="submit"]');
    const lang = form.dataset.lang || 'ja';

    const STR = {
      ja: {
        sending: '送信中…',
        ok: '送信が完了しました。お問い合わせありがとうございます。追ってご連絡いたします。',
        mailtoOpen: 'メールソフトを起動しました。起動しない場合は info@tacjob.com まで直接ご連絡ください。',
        labels: { name: 'お名前', company: '会社名', email: 'メール', tel: '電話番号', subject: '件名' },
        subjectPrefix: '【Web問い合わせ】', fallbackSubject: 'お問い合わせ'
      },
      en: {
        sending: 'Sending…',
        ok: 'Thank you. Your message has been sent — we will get back to you shortly.',
        mailtoOpen: 'Your email app has opened. If it did not, please contact info@tacjob.com directly.',
        labels: { name: 'Name', company: 'Company', email: 'Email', tel: 'Phone', subject: 'Subject' },
        subjectPrefix: '[Web Inquiry] ', fallbackSubject: 'Inquiry'
      },
      zh: {
        sending: '提交中…',
        ok: '提交成功，感谢您的咨询。我们会尽快与您联系。',
        mailtoOpen: '已打开您的邮件客户端。若未打开，请直接联系 info@tacjob.com。',
        labels: { name: '姓名', company: '公司', email: '邮箱', tel: '电话', subject: '主题' },
        subjectPrefix: '【网站咨询】', fallbackSubject: '咨询'
      },
      hant: {
        sending: '提交中…',
        ok: '提交成功，感謝您的諮詢。我們會盡快與您聯絡。',
        mailtoOpen: '已開啟您的郵件用戶端。若未開啟，請直接聯絡 info@tacjob.com。',
        labels: { name: '姓名', company: '公司', email: '電郵', tel: '電話', subject: '主題' },
        subjectPrefix: '【網站諮詢】', fallbackSubject: '諮詢'
      }
    };
    const t = STR[lang] || STR.ja;

    const showMsg = (text, kind) => {
      if (!msg) return;
      msg.textContent = text;
      msg.classList.remove('ok', 'err');
      msg.classList.add('show', kind);
    };
    const val = (n) => (form.querySelector('[name="' + n + '"]') || {}).value || '';
    const data = () => ({
      name: val('name').trim(),
      company: val('company').trim(),
      email: val('email').trim(),
      tel: val('tel').trim(),
      subject: val('subject').trim() || t.fallbackSubject,
      message: val('message').trim(),
      _gotcha: val('_gotcha'),
      lang: lang
    });

    const openMailto = (d) => {
      const body =
        t.labels.name + '：' + d.name + '\n' +
        t.labels.company + '：' + d.company + '\n' +
        t.labels.email + '：' + d.email + '\n' +
        t.labels.tel + '：' + d.tel + '\n' +
        t.labels.subject + '：' + d.subject + '\n' +
        '------------------------------\n' + d.message + '\n';
      window.location.href =
        'mailto:info@tacjob.com?cc=jane.z@tacjob.com,terence.w@tacjob.com' +
        '&subject=' + encodeURIComponent(t.subjectPrefix + d.subject) +
        '&body=' + encodeURIComponent(body);
    };

    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      if (!form.reportValidity()) return;

      const d = data();
      const endpoint = form.dataset.endpoint || '';
      const configured = endpoint && !/YOUR_FORM_ID/.test(endpoint);

      if (!configured) {
        openMailto(d);
        showMsg(t.mailtoOpen, 'ok');
        return;
      }

      const original = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = t.sending; }
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(d)
        });
        if (res.ok) {
          form.reset();
          showMsg(t.ok, 'ok');
        } else {
          // Backend reachable but rejected → fall back to mail app
          openMailto(d);
          showMsg(t.mailtoOpen, 'ok');
        }
      } catch (e) {
        // Backend unreachable (e.g. static hosting) → fall back to mail app
        openMailto(d);
        showMsg(t.mailtoOpen, 'ok');
      } finally {
        if (submitBtn) { submitBtn.disabled = false; submitBtn.innerHTML = original; }
      }
    });
  }
})();
