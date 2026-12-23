// Static-preview layer. Loaded only in the static build (scripts/build-static.mjs), before the app.
// It answers the app's API reads from a saved snapshot (window.BP_STATIC), keeps paths inside the
// site's sub-folder (window.BP_BASE), and tells visitors that forms need the full site.
(function () {
  const B = window.BP_BASE || '';
  const D = window.BP_STATIC || {};
  const fix = (u) => (typeof u === 'string' && B && u.startsWith('/') && !u.startsWith('//') && u !== B && !u.startsWith(B + '/') ? B + u : u);
  const json = (v, status = 200) => new Response(JSON.stringify(v), { status, headers: { 'content-type': 'application/json' } });

  const NOTE = {
    en: 'This is a preview of the BIFA+ website, so forms and sign-in are not active here. Please email info@bifa.ai.',
    ar: 'هذه نسخة معاينة من موقع بيفا بلس، لذا لا تعمل النماذج وتسجيل الدخول هنا. يرجى مراسلتنا على info@bifa.ai.',
    zh: '这是 BIFA+ 网站的预览版，表单和登录在此不可用。请发送电子邮件至 info@bifa.ai。',
    pt: 'Esta é uma prévia do site da BIFA+, por isso formulários e login não funcionam aqui. Escreva para info@bifa.ai.',
    ru: 'Это предварительная версия сайта BIFA+, поэтому формы и вход здесь не работают. Напишите нам на info@bifa.ai.',
    hi: 'यह BIFA+ वेबसाइट का पूर्वावलोकन है, इसलिए फ़ॉर्म और साइन-इन यहाँ काम नहीं करते। कृपया info@bifa.ai पर ईमेल करें।',
  };
  const lang = () => { try { return localStorage.getItem('bp_lang') || 'en'; } catch { return 'en'; } };
  function notice() {
    const box = document.getElementById('toast');
    if (!box) return;
    box.querySelectorAll('.t.preview').forEach((x) => x.remove());
    const el = document.createElement('div');
    el.className = 't preview';
    el.textContent = NOTE[lang()] || NOTE.en;
    box.append(el);
    setTimeout(() => el.remove(), 7000);
  }
  window.BP_NOTICE = notice;

  // Site search over the saved news, nations and tournaments.
  function search(q) {
    q = q.toLowerCase();
    const has = (...v) => v.some((x) => typeof x === 'string' && x.toLowerCase().includes(q));
    const arts = new Map();
    for (const [k, v] of Object.entries(D)) {
      if (!k.startsWith('/public/news')) continue;
      for (const a of (Array.isArray(v) ? v : v?.items || v?.articles || (v?.slug ? [v] : []))) if (a?.slug && has(a.title_en, a.title_ar)) arts.set(a.slug, a);
    }
    return { athletes: [], tournaments: [], articles: [...arts.values()].slice(0, 10) };
  }

  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, opts = {}) => {
    const url = typeof input === 'string' ? input : input.url;
    if (url.startsWith('/api/')) {
      const key = url.slice(4);
      if ((opts.method || 'GET').toUpperCase() !== 'GET') { notice(); return json({ error: 'preview_only' }, 503); }
      if (key.startsWith('/public/search')) return json(search(new URLSearchParams(key.split('?')[1] || '').get('q') || ''));
      let v = D[key];
      if (v === undefined) v = D[key.split('?')[0]];
      return v === undefined ? json({ error: 'not_found' }, 404) : json(v);
    }
    return realFetch(fix(url), opts);
  };

  // No live connection in the preview: a socket that stays quiet instead of retrying forever.
  window.WebSocket = class { constructor() { this.readyState = 0; } send() {} close() {} };
  try { if (navigator.serviceWorker) navigator.serviceWorker.register = () => Promise.resolve(); } catch {}

  for (const k of ['pushState', 'replaceState']) {
    const orig = history[k].bind(history);
    history[k] = (s, t, u) => orig(s, t, u == null ? u : fix(String(u)));
  }

  // Keep links and images inside the sub-folder.
  const desc = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
  const re = /(\s(?:href|src|poster)=["'])\/(?!\/)/g;
  if (B) Object.defineProperty(Element.prototype, 'innerHTML', { ...desc, set(v) { desc.set.call(this, typeof v === 'string' ? v.replace(re, `$1${B}/`) : v); } });
  const fixEl = (el) => { for (const a of ['href', 'src']) { const v = el.getAttribute?.(a); if (v && fix(v) !== v) el.setAttribute(a, fix(v)); } };
  if (B) new MutationObserver((ms) => { for (const m of ms) { if (m.type === 'attributes') fixEl(m.target); else m.addedNodes.forEach((n) => { if (n.nodeType === 1) { fixEl(n); n.querySelectorAll?.('[href],[src]').forEach(fixEl); } }); } })
    .observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['href', 'src'] });

  // Forms need the full site: explain instead of failing. Dialog forms (search) still work.
  document.addEventListener('submit', (e) => {
    if (e.target.getAttribute('method') === 'dialog') return;
    e.preventDefault(); e.stopImmediatePropagation(); notice();
  }, true);

  // A deep link reloaded on GitHub Pages arrives through 404.html with the right address: nothing else to do.
  document.documentElement.classList.add('static-preview');
})();
