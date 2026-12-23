// BIFA+ pages from the Website Content & Evidence Master (V1.0): Founder, Cooperation, Knowledge Hub, Contact.
// Every claim carries its source IDs; proposals are labelled as proposals.
import { get, html } from '../core.js';
import { t, loc, getLang, locale, L } from '../i18n.js';
import { flagImg } from './components.js';
import { statusPill } from './alliance.js';
const fmt = (d) => {
  if (!d) return '';
  if (d.length === 4) return d;
  const opts = d.length === 7 ? { month: 'long', year: 'numeric' } : { dateStyle: 'long' };
  return new Intl.DateTimeFormat(locale(), { timeZone: 'UTC', ...opts }).format(new Date(d.length === 7 ? `${d}-01T00:00:00Z` : `${d}T00:00:00Z`));
};
const range = (a, b) => (b ? `${fmt(a)} – ${fmt(b)}` : fmt(a));

export const srcLinks = (ids, M) => !(ids || []).some((id) => M.sources[id]) ? '' : html`<span class="src-links"><span class="src-lbl">${L('Sources', 'المصادر')}:</span>${ids.map((id) => {
  const s = M.sources[id];
  return s ? html`<a class="src-chip src-${s.cls}" href="${s.url}" target="_blank" rel="noopener" title="${s.title}">${id} ↗</a>` : '';
})}</span>`;

export function milestoneCard(m, M, A) {
  const n = A.nations.find((x) => x.code === m.cc);
  return html`<article class="card mstone lift" id="${m.id}"><div class="spread small"><span class="mstone-id">${m.id} · ${L(m.cat_en, m.cat_ar)}</span>${statusPill(m.status)}</div>
    <h3>${L(m.title_en, m.title_ar)}</h3>
    <p class="small row muted">${m.cc ? flagImg(m.cc) : ''} ${L(m.place_en, m.place_ar)}${m.event_date ? html` · <strong>${L('Event', 'الحدث')}:</strong> ${range(m.event_date, m.event_end)}` : ''}${m.coverage_date ? html` · <strong>${L('Coverage', 'التغطية')}:</strong> ${fmt(m.coverage_date)}` : ''}</p>
    <p class="small">${L(m.body_en, m.body_ar)}</p>${m.note_en ? html`<p class="small muted">${L(m.note_en, m.note_ar)}</p>` : ''}
    <div class="spread small">${srcLinks(m.sources, M)}${n ? html`<a href="/nations/${n.code}" data-link>${loc(n, 'name')} →</a>` : ''}</div></article>`;
}

function policyCard(p, M) {
  return html`<article class="policy" id="pol-${p.id}"><div class="policy-date"><span>${range(p.date, p.end)}</span><small>${L(p.place_en, p.place_ar)}</small></div>
    <div class="card policy-body"><div class="spread small"><span class="ref-tag">${p.un ? L('United Nations reference', 'مرجع أممي') : L('Government reference – not a BIFA agreement', 'مرجع حكومي – ليس اتفاقًا مع بيفا')}</span></div>
      <h3>${L(p.title_en, p.title_ar)}</h3><p>${L(p.summary_en, p.summary_ar)}</p>
      ${p.table ? html`<div class="tbl-wrap"><table class="policy-table"><thead><tr><th>${L('Initiative reported by India', 'مبادرة أعلنتها الهند')}</th><th>${L('BIFA+ opportunity (proposal)', 'فرصة لبيفا بلس (مقترح)')}</th></tr></thead>
        <tbody>${p.table.map((r) => html`<tr><td>${L(r.i_en, r.i_ar)}</td><td>${L(r.o_en, r.o_ar)}</td></tr>`)}</tbody></table></div><p class="small muted">${L(p.table_note_en, p.table_note_ar)}</p>` : ''}
      ${p.showcase ? html`<ul class="heritage">${p.showcase.map(([cc, en, a]) => html`<li>${flagImg(cc)}<span>${L(en, a)}</span></li>`)}</ul>` : ''}
      ${p.clauses ? html`<details class="clauses"><summary>${L('Clause-by-clause map', 'خريطة البنود بندًا بندًا')}</summary><div class="tbl-wrap"><table class="policy-table"><thead><tr><th>${L(p.clauses_head[0], p.clauses_head[1])}</th><th>${L(p.clauses_head[2], p.clauses_head[3])}</th></tr></thead>
        <tbody>${p.clauses.map(([c, ca, o, oa]) => html`<tr><td><strong>${L(c, ca)}</strong></td><td>${L(o, oa)}</td></tr>`)}</tbody></table></div><p class="small muted">${L(p.clauses_note_en, p.clauses_note_ar)}</p></details>` : ''}
      ${p.apply_en ? html`<div class="apply"><span class="status st-proposed">${L('BIFA+ application · proposal', 'تطبيق بيفا بلس · مقترح')}</span><p class="small">${L(p.apply_en, p.apply_ar)}</p></div>` : ''}
      ${srcLinks(p.sources, M)}</div></article>`;
}

export function needBlock(M, compact = false) {
  const G = M.global_need;
  return html`<section class="need" id="need"><div><span class="prog-tag" style="color:var(--gold)">${L('Why it matters', 'لماذا يهم ذلك')}</span><h2>${L('Physical inactivity worldwide', 'قلة النشاط البدني في العالم')}</h2>
      <p class="lead">${L(G.headline_en, G.headline_ar)}</p>${compact ? '' : html`<p class="small">${L(G.body_en, G.body_ar)}</p>`}</div>
    <div class="need-bars">${G.bars.map(([en, a, v]) => html`<div class="need-row"><span>${L(en, a)}</span><div class="need-track" role="img" aria-label="${v}%"><i style="width:${v}%"></i></div><strong>${v}%</strong></div>`)}
      <p class="small muted">${L(G.note_en, G.note_ar)}</p>${srcLinks(compact ? G.sources.slice(0, 2) : G.sources, M)}</div></section>`;
}

export function identityBlock(M) {
  const I = M.identity;
  return html`<section class="identity" id="independence"><span class="prog-tag">${L('Independence & institutional framework', 'الاستقلالية والإطار المؤسسي')}</span>
    <p class="lead">${L(I.statement_en, I.statement_ar)}</p>
    <div class="id-flow">${I.layers.map((l) => html`<div class="id-layer ${l.dark ? 'dark' : ''}"><strong>${L(l.en, l.ar)}</strong><span>${L(l.d_en, l.d_ar)}</span></div><span class="id-arrow" aria-hidden="true">▼</span>`)}
      <div class="id-delivery">${I.delivery.map(([en, a, d, da]) => html`<div><strong>${L(en, a)}</strong><span>${L(d, da)}</span></div>`)}</div></div>
    <p class="small muted">${L(I.diagram_note_en, I.diagram_note_ar)}</p>
    <div class="id-brands">${I.brands.map(([n, na, d, da]) => html`<div><strong>${L(n, na)}</strong><span class="small muted">${L(d, da)}</span></div>`)}</div>
    ${srcLinks(['S16', 'S36'], M)}</section>`;
}

export async function render(main, { page }, ctx) {
  const A = await get('/public/alliance');
  const M = A.master;
  const ab = A.about;
  const ar = getLang() === 'ar';
  const head = (kicker, title, sub) => html`<header class="page-head master-head"><div class="hero-kicker light">${kicker}</div><h1>${title}</h1>${sub ? html`<p class="muted lead">${sub}</p>` : ''}</header>`;
  const legal = html`<aside class="legal-note"><strong>${L('Independent initiative', 'مبادرة مستقلة')}</strong><p>${L(ab.legal_en, ab.legal_ar)}</p></aside>`;

  if (page === 'founder') {
    const F = M.founder;
    const person = A.people.find((p) => p.id === 'salem-al-mazini');
    const ms = [...M.milestones].sort((a, b) => (b.event_date || '0').localeCompare(a.event_date || '0'));
    main.innerHTML = String(html`<section class="hero founder-hero"><img class="founder-portrait" src="/img/people/salem-al-mazini.jpg" alt="${L(ab.founder.name_en, ab.founder.name_ar)}" width="200" height="200">
        <div><div class="hero-kicker"><img src="${ctx.config.assets.mark_on_dark}" alt="">${L('Founder & President', 'المؤسس والرئيس')}</div><h1 class="hero-title">${L(ab.founder.name_en, ab.founder.name_ar)}</h1>
        <p class="hero-sub">${L(F.bio_en, F.bio_ar)}</p></div></section>
      <div class="grid cols-2 founder-grid">
        <section class="card"><span class="prog-tag">${L('Roles', 'الأدوار')}</span><ul class="role-list">${F.roles.map((r) => html`<li><span>${L(r.en, r.ar)}</span>${r.src ? srcLinks([r.src], M) : ''}</li>`)}</ul></section>
        <section class="card">${person?.quotes?.length ? html`<span class="prog-tag">${L('In his words', 'بكلماته')}</span>${person.quotes.map((q) => html`<blockquote class="pquote">“${L(q.en, q.ar)}”<cite>${q.source}${L('', ' · ترجمة')}</cite></blockquote>`)}` : ''}
          <p class="small muted variants">${L('Also written in sources as', 'ورد الاسم في المصادر أيضًا بصيغة')}: ${F.variants.join(' · ')}</p></section>
      </div>
      <div class="section-head" id="milestones"><h2>${L('News & milestones', 'الأخبار والمحطات')}</h2></div>
      <p class="small muted">${L('Each item is attributed to its source. Event dates are kept separate from coverage dates.', 'يُنسب كل خبر إلى مصدره، ويُفصل تاريخ الحدث عن تاريخ التغطية.')}</p>
      <div class="grid cols-2">${ms.map((m) => milestoneCard(m, M, A))}</div>
      <h2>${L('Earlier milestones', 'محطات سابقة')}</h2>
      <ol class="timeline">${ab.milestones.map((x) => html`<li><span class="tl-date">${fmt(x.date)}</span><span>${L(x.en, x.ar)} ${statusPill(x.status)}</span></li>`)}</ol>
      ${legal}`);
    return;
  }

  if (page === 'cooperation') {
    const C = M.cooperation;
    main.innerHTML = String(html`${head(L('Global cooperation', 'التعاون الدولي'), L('Building cooperation, step by step', 'نبني التعاون خطوة بخطوة'), L(C.intro_en, C.intro_ar))}
      <p>${srcLinks(C.intro_sources, M)}</p>
      <h2>${L('How a partnership works', 'كيف تتم الشراكة')}</h2>
      <ol class="pp-steps">${C.process.map((s, i) => html`<li class="pp-step"><span class="step-n">${i + 1}</span><h3>${L(s.en, s.ar)}</h3><p class="small muted">${L(s.d_en, s.d_ar)}</p></li>`)}</ol>
      <p class="small muted">${L('We never import another organisation’s partner list into ours. A partner appears on this site only after step 5.', 'لا ننقل قائمة شركاء أي جهة أخرى إلى قائمتنا، ولا يظهر أي شريك على هذا الموقع إلا بعد الخطوة الخامسة.')}</p>

      <h2>${L('Country and city network', 'شبكة الدول والمدن')}</h2>
      <div class="net-list">${C.countries.map((c) => { const n = c.cc && A.nations.find((x) => x.code === c.cc); return html`<article class="card net-row">
        <div class="net-cc">${n ? html`${flagImg(n.code, 'lg')}<a href="/nations/${n.code}" data-link>${loc(n, 'name')}</a>` : html`<span class="net-globe">🌐</span><span>${L('Other countries', 'دول أخرى')}</span>`}</div>
        <p class="small">${L(c.en, c.ar)}</p><div class="net-meta">${statusPill(c.status)}${c.sources ? srcLinks(c.sources, M) : ''}</div></article>`; })}</div>

      <h2>${L('Three-stage roadmap', 'خارطة طريق من ثلاث مراحل')} ${statusPill('proposed')}</h2>
      <div class="stages">${C.stages.map((s, i) => html`<article class="stage"><span class="stage-n">${L('Stage', 'المرحلة')} ${i + 1}</span><h3>${L(s.en, s.ar)}</h3><p class="small">${L(s.d_en, s.d_ar)}</p></article>`)}</div>

      <h2>${L('Impact dashboard', 'لوحة الأثر')}</h2><p class="muted">${L(C.impact_note_en, C.impact_note_ar)}</p>
      <div class="impact">${C.impact.map(([en, a]) => html`<div class="impact-tile"><span class="v">—</span><span class="l">${L(en, a)}</span><span class="impact-st">${L('Awaiting validated data', 'بانتظار بيانات موثّقة')}</span></div>`)}</div>
      ${legal}
      <section class="cta-band"><div><h2>${L('Cooperate with BIFA+', 'تعاون مع بيفا بلس')}</h2><p>${L('Cities, universities, clubs, community groups and companies.', 'المدن والجامعات والأندية والمجموعات المجتمعية والشركات.')}</p></div><div class="row"><a class="btn hero-btn" href="/contact" data-link>${L('Partnership enquiry', 'طلب شراكة')}</a><a class="btn hero-btn ghost" href="/partners" data-link>${t('m_partners')}</a></div></section>`);
    return;
  }

  if (page === 'knowledge') {
    const pol = [...M.policy].sort((a, b) => a.date.localeCompare(b.date));
    const byCls = Object.entries(M.sources);
    const nextWfd = (() => { const now = new Date(); const y = now.getUTCMonth() > 4 || (now.getUTCMonth() === 4 && now.getUTCDate() > 25) ? now.getUTCFullYear() + 1 : now.getUTCFullYear(); return `${y}-05-25`; })();
    main.innerHTML = String(html`${head(L('Knowledge Hub', 'مركز المعرفة'), L('Policy references & sources', 'المراجع السياساتية والمصادر'), L('Official policy documents, ministerial outcomes and the sources behind every claim on this site.', 'الوثائق السياساتية الرسمية ونتائج الاجتماعات الوزارية والمصادر التي تستند إليها كل معلومة على هذا الموقع.'))}
      <nav class="kh-nav">${[['#need', L('Why it matters', 'لماذا يهم ذلك')], ['#policy', L('Policy library', 'مكتبة السياسات')], ['#sector', L('External sector news', 'أخبار القطاع الخارجية')], ['#sources', L('Source register', 'سجل المصادر')]].map(([h, l]) => html`<a class="chip" href="/knowledge${h}" data-link>${l}</a>`)}</nav>
      <aside class="wording"><strong>${L('How we relate to these documents', 'علاقتنا بهذه الوثائق')}</strong><p>${L(M.policy_wording.en, M.policy_wording.ar)}</p></aside>
      ${M.global_need ? needBlock(M) : ''}
      <div class="section-head" id="policy"><h2>${L('Policy library 2024–2026', 'مكتبة السياسات 2024–2026')}</h2></div>
      <div class="policies">${pol.map((p) => policyCard(p, M))}</div>
      <p class="small muted">${L('Next World Football Day', 'اليوم العالمي لكرة القدم القادم')}: <strong>${fmt(nextWfd)}</strong></p>

      <div class="section-head" id="sector"><h2>${L('External sector news', 'أخبار القطاع الخارجية')}</h2></div>
      <p class="small muted">${L('Reference models and reports from other organisations. These are not BIFA activities unless participation and rights are documented.', 'نماذج مرجعية وتقارير من جهات أخرى، وليست أنشطة لبيفا ما لم تُوثَّق المشاركة والحقوق.')}</p>
      <div class="grid cols-3">${M.sector_news.map((n) => html`<article class="card sector"><span class="ref-tag">${L('External', 'خارجي')}</span><h3>${L(n.title_en, n.title_ar)}</h3><p class="small">${L(n.body_en, n.body_ar)}</p>${srcLinks(n.sources, M)}</article>`)}</div>

      <div class="section-head" id="sources"><h2>${L('Source register', 'سجل المصادر')}</h2></div>
      <div class="tbl-wrap"><table class="src-table"><thead><tr><th>ID</th><th>${L('Source', 'المصدر')}</th><th>${L('Type', 'النوع')}</th></tr></thead>
        <tbody>${byCls.map(([id, s]) => html`<tr><td><strong>${id}</strong></td><td><a href="${s.url}" target="_blank" rel="noopener">${s.title} ↗</a></td><td><span class="src-chip src-${s.cls}">${L(...M.source_classes[s.cls])}</span></td></tr>`)}</tbody></table></div>
      <ul class="ticks small">${M.source_notes.map((n) => html`<li>${L(n.en, n.ar)}</li>`)}</ul>
      <p class="small muted">${L('Policy summaries are paraphrases of public records; no full legal text is reproduced. Sources checked 14 December 2026.', 'ملخصات السياسات صياغات موجزة لسجلات عامة ولا تتضمن نصوصًا قانونية كاملة. رُوجعت المصادر في 14 ديسمبر 2026.')}</p>`);
    return;
  }

  if (page === 'contact') {
    const C = A.contact;
    main.innerHTML = String(html`${head(t('contact_us'), L('Get in touch', 'تواصل معنا'), L('Official contact for general, media and partnership enquiries.', 'جهة الاتصال الرسمية للاستفسارات العامة والإعلامية واستفسارات الشراكة.'))}
      <section class="contact-hero"><div><span class="prog-tag" style="color:var(--gold)">${L('Email', 'البريد الإلكتروني')}</span><a class="contact-mail" href="mailto:${C.email}">${C.email}</a>
        <p>${L('International coordination base', 'مركز التنسيق الدولي')}: ${L(C.city_en, C.city_ar)}</p><p class="small" style="color:#9a9a92">${L('Play with spirit', 'العب بروح')} · ${L(ab.slogan2_en, ab.slogan2_ar)}</p></div>
        <img src="${ctx.config.assets.on_dark}" alt="BIFA Plus" class="contact-logo"></section>
      <div class="grid cols-3">${C.enquiries.map((e) => html`<a class="card involve lift" href="mailto:${C.email}?subject=${encodeURIComponent(e.subject)}"><h3>${L(e.en, e.ar)}</h3><p class="small muted">${L(e.d_en, e.d_ar)}</p><span class="small">✉ ${C.email}</span></a>`)}</div>
      <div class="grid cols-2" style="margin-top:16px"><a class="card involve lift" href="/join" data-link><h3>${t('m_join')} →</h3><p class="small muted">${t('join_cta')}</p></a><a class="card involve lift" href="/cooperation" data-link><h3>${L('How partnerships work', 'كيف تعمل الشراكات')} →</h3><p class="small muted">${L('Our five-step partnership process.', 'آلية الشراكة في خمس خطوات.')}</p></a></div>
      ${legal}`);
    return;
  }
  main.innerHTML = '<div class="empty">404</div>';
}
