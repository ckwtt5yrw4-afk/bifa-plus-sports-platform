// BIFA+ alliance pages: member nations, venues, world calendar, programmes, join, partners, donate.
import { get, post, html, form, toast, table } from '../core.js';
import { t, loc, getLang, fmtAED, locale, L } from '../i18n.js';
import { sportIcon, flagImg } from './components.js';
import { identityBlock } from './master.js';
const nf = (n) => new Intl.NumberFormat(locale()).format(n);
const flagRow = (nations) => html`<div class="flags">${nations.map((n) => html`<a href="/nations/${n.code}" data-link class="flag" style="--c:${n.color}" title="${loc(n, 'name')}">${flagImg(n.code, 'lg')}<small>${loc(n, 'name')}</small></a>`)}</div>`;
const fmtMilestone = (d) => {
  const ar = getLang() === 'ar';
  if (d.length === 4) return d;
  const opts = d.length === 7 ? { month: 'long', year: 'numeric' } : { dateStyle: 'long' };
  return new Intl.DateTimeFormat(locale(), { timeZone: 'UTC', ...opts }).format(new Date(d.length === 7 ? `${d}-01T00:00:00Z` : `${d}T00:00:00Z`));
};
const STATUS_TXT = { documented: ['Documented', 'موثّق'], announced: ['Announced', 'مُعلن'], development: ['In development', 'قيد التطوير'], intended: ['Intended network market', 'سوق مقصودة في الشبكة'], proposed: ['Proposed', 'مقترح'] };
export const statusPill = (s) => (s ? html`<span class="status st-${s}">${L(...STATUS_TXT[s])}</span>` : '');
const dateRange = (e) => (e.end ? `${fmtMilestone(e.date)} – ${fmtMilestone(e.end)}` : e.date ? fmtMilestone(e.date) : L('Date to be confirmed', 'الموعد قيد التأكيد'));
export function eventCard(e) {
  const ar = getLang() === 'ar';
  return html`<article class="card event lift st-border-${e.status}"><div class="spread small"><span class="muted">${sportIcon(e.sport)} ${dateRange(e)}</span>${statusPill(e.status)}</div>
    <h3>${L(e.title_en, e.title_ar)}</h3><p class="small row">${flagImg(e.cc)} ${L(e.city_en, e.city_ar)}</p><p class="small">${L(e.body_en, e.body_ar)}</p>
    ${e.clubs ? html`<div class="clubs">${e.clubs.map(([en, a, cc]) => html`<span class="badge flag-badge">${flagImg(cc)} ${L(en, a)}</span>`)}</div>` : ''}
    ${e.countries ? html`<div class="clubs">${e.countries.map((cc) => flagImg(cc, 'lg'))}</div>` : ''}
    ${e.source ? html`<p class="small muted">${L('Source', 'المصدر')}: ${L(e.source)}</p>` : ''}</article>`;
}
export function personCard(p, A) {
  const ar = getLang() === 'ar';
  const extra = (A.leadership || []).find((l) => l.name_en === p.name_en);
  return html`<article class="card person-card"><div class="person-head"><img class="portrait" src="${p.photo}" alt="${L(p.name_en, p.name_ar)}" loading="lazy" width="96" height="96">
      <div><h3>${L(p.name_en, p.name_ar)}</h3><p class="small person-role">${flagImg(p.cc)} ${L(p.role_en, p.role_ar)}</p></div></div>
    ${extra ? html`<p class="small muted">${L(extra.note_en, extra.note_ar)}</p>` : ''}
    ${p.quotes.length ? p.quotes.map((q) => html`<blockquote class="pquote"><p>“${L(q.en, q.ar)}”</p><cite class="small muted">${L('', 'ترجمة – ')}${L('Source', 'المصدر')}: ${q.source}</cite></blockquote>`)
      : html`<p class="small muted no-quote">${L('No public statement in the materials received so far.', 'لا يوجد تصريح علني في المواد المتوفرة حتى الآن.')}</p>`}
    <p class="photo-credit">${L('Photo', 'الصورة')}: ${L(p.photo_source)}</p></article>`;
}
const list = (items) => html`<ul class="ticks">${items.map((x) => html`<li>${L(x)}</li>`)}</ul>`;

export async function render(main, { page, cc, query }, ctx) {
  const A = await get('/public/alliance');
  const nationOpts = A.nations.map((n) => [n.code, loc(n, 'name')]);
  const head = (kicker, title, sub) => html`<header class="page-head"><div class="hero-kicker light">${kicker}</div><h1>${title}</h1>${sub ? html`<p class="muted lead">${sub}</p>` : ''}</header>`;

  if (page === 'about') {
    const ab = A.about;
    const ar = getLang() === 'ar';
    main.innerHTML = String(html`<section class="hero about-hero"><div><div class="hero-kicker"><img src="${ctx.config.assets.mark_on_dark}" alt="">${L('About BIFA+', 'عن بيفا بلس')}</div>
        <h1 class="hero-title">${L(ab.full_name_en, ab.full_name_ar)}</h1><p class="hero-quote">“${L(ab.slogan_en, ab.slogan_ar)}”</p><p class="hero-slogan2">${L(ab.slogan2_en, ab.slogan2_ar)}</p><p class="hero-sub">${L(ab.intro_en, ab.intro_ar)}</p><p class="hero-sub">${L(ab.intro2_en, ab.intro2_ar)}</p><p class="small" style="color:#9a9a92">${L(ab.hq_en, ab.hq_ar)}</p></div>
        <img class="about-logo" src="${ctx.config.assets.on_dark}" alt="BIFA Plus"></section>
      <div class="stats">${ab.figures.map((f) => html`<div class="stat"><span class="v">${L(String(f.v))}</span><span class="l">${L(f.en, f.ar)}</span></div>`)}</div>
      ${flagRow(A.nations)}
      <div class="grid cols-2" style="margin-top:12px"><section class="card mv"><span class="prog-tag">${L('Our mission', 'رسالتنا')}</span><p class="lead">${L(ab.mission_en, ab.mission_ar)}</p></section><section class="card mv"><span class="prog-tag">${L('Our vision', 'رؤيتنا')}</span><p class="lead">${L(ab.vision_en, ab.vision_ar)}</p></section></div>
      <section class="values-band"><span class="prog-tag">${L('Our values', 'قيمنا')}</span><ul class="value-chips">${ab.values.map(([en, a]) => html`<li>${L(en, a)}</li>`)}</ul></section>
      <p class="philosophy">${L(ab.philosophy_en, ab.philosophy_ar)}</p>
      <div class="grid cols-3 explore-links">${[['/founder', L('The founder', 'المؤسس'), L('Biography, roles and dated milestones with sources.', 'السيرة والأدوار والمحطات المؤرخة مع مصادرها.')], ['/cooperation', L('Cooperation', 'التعاون'), L('How partnerships work, our country network and roadmap.', 'كيف تعمل الشراكات، وشبكة الدول، وخارطة الطريق.')], ['/knowledge', L('Knowledge Hub', 'مركز المعرفة'), L('Policy references 2024–2026 and our source register.', 'المراجع السياساتية 2024–2026 وسجل المصادر.')]].map(([h, ti, d]) => html`<a class="card involve lift" href="${h}" data-link><h3>${ti} →</h3><p class="small muted">${d}</p></a>`)}</div>
      <aside class="legal-note"><strong>${L('Independent initiative', 'مبادرة مستقلة')}</strong><p>${L(ab.legal_en, ab.legal_ar)}</p></aside>
      ${A.master?.identity ? identityBlock(A.master) : ''}
      <div class="grid cols-2" style="margin-top:12px"><section class="card mv"><span class="prog-tag">${L('Our role', 'دورنا')}</span><p>${L(ab.role_en, ab.role_ar)}</p></section><section class="card mv"><span class="prog-tag">${L('How BIFA began', 'كيف بدأت بيفا')}</span><p>${L(ab.origin_en, ab.origin_ar)}</p></section></div>
      <h2>${L('Five dimensions of cooperation', 'أبعاد التعاون الخمسة')}</h2><div class="dims">${ab.dimensions.map((x, i) => html`<article class="dim"><span class="dim-n">0${i + 1}</span><span class="pillar-icon">${x.icon}</span><h3>${L(x.en, x.ar)}</h3><p class="small muted">${L(x.d_en, x.d_ar)}</p></article>`)}</div>
      <h2>${L('What we do', 'ما نقوم به')}</h2><div class="grid cols-3">${ab.pillars.map((p) => html`<article class="card pillar"><span class="pillar-icon">${p.icon}</span><h3>${L(p.en, p.ar)}</h3><p class="small muted">${L(p.d_en, p.d_ar)}</p></article>`)}</div>
      <h2>${L('Key initiatives', 'المبادرات الرئيسية')}</h2><p class="small muted">${L('The programme portfolio describes intended activity – not every programme is running yet.', 'تصف محفظة البرامج النشاط المقصود، ولا تعمل جميع البرامج حاليًا.')}</p><div class="grid cols-4">${ab.initiatives.map((p) => html`<article class="card pillar"><span class="pillar-icon">${p.icon}</span><h3>${L(p.en, p.ar)}</h3><p class="small muted">${L(p.d_en, p.d_ar)}</p></article>`)}</div>
      <section class="founder"><div class="founder-quote">“${L(ab.founder.quote_en, ab.founder.quote_ar)}”</div><div class="founder-side"><img class="founder-photo" src="/img/people/salem-al-mazini.jpg" alt="${L(ab.founder.name_en, ab.founder.name_ar)}" width="132" height="132"><div><span class="prog-tag" style="color:var(--gold)">${L(ab.founder.title_en, ab.founder.title_ar)}</span><h2>${L(ab.founder.name_en, ab.founder.name_ar)}</h2><p>${L(ab.founder.bio_en, ab.founder.bio_ar)}</p><p class="founder-q2">“${L(ab.founder.quote2_en, ab.founder.quote2_ar)}”</p></div></div></section>
      <h2>${L('People across the network', 'شخصيات من مختلف دول الشبكة')}</h2><p class="small muted">${L('Quotes are reproduced word for word from the cited source. Government officials and political statements are not included.', 'تُنقل الاقتباسات حرفيًا من المصدر المذكور، ولا يشمل ذلك المسؤولين الحكوميين أو التصريحات السياسية.')}</p>
      ${['AE', 'CN', 'RU', 'ZA'].map((cc) => { const n = A.nations.find((x) => x.code === cc); const ps = A.people.filter((p) => p.cc === cc); return ps.length ? html`<h3 class="people-country">${flagImg(cc, 'lg')} <a href="/nations/${cc}" data-link>${loc(n, 'name')}</a></h3><div class="grid cols-2">${ps.map((p) => personCard(p, A))}</div>` : ''; })}
      <h2>${L('Milestones', 'محطات')}</h2><p class="small muted">${L('Status labels follow BIFA\'s publication rules: documented, announced or in development.', 'تتبع تسميات الحالة قواعد النشر لدى بيفا: موثّق أو مُعلن أو قيد التطوير.')}</p><ol class="timeline">${ab.milestones.map((m) => html`<li><span class="tl-date">${fmtMilestone(m.date)}</span><span>${L(m.en, m.ar)} ${statusPill(m.status)}</span></li>`)}</ol>
      <h2 id="affiliations">${L('Partners & affiliations', 'الشركاء والجهات المرتبطة')}</h2><div class="grid cols-2">${A.affiliations.map(affCard)}</div>
      ${iabricsBlock(A)}
${bricsSportSection(A)}
${mfiiSection(A)}
      <div class="cta-band"><div><h2>${L('Be part of BIFA+', 'كن جزءًا من بيفا بلس')}</h2><p>${t('join_cta')}</p></div><div class="row"><a class="btn hero-btn" href="/join" data-link>${t('m_join')}</a><a class="btn hero-btn ghost" href="/partners" data-link>${t('m_partners')}</a></div></div>
      <p class="small muted" style="margin-top:12px">${L('Source', 'المصدر')}: <a href="${ab.source}" target="_blank" rel="noopener">bifa.ai</a></p>`);
    return;
  }

  if (page === 'nations' && cc) {
    const n = A.nations.find((x) => x.code === cc.toUpperCase());
    if (!n) { main.innerHTML = '<div class="empty">404</div>'; return; }
    const venues = await get(`/public/venues?country=${n.code}`);
    const cal = A.calendar.filter((c) => c.country === n.code);
    main.innerHTML = String(html`<section class="nation-hero" style="--c:${n.color}">${flagImg(n.code, 'xl')}<div><div class="hero-kicker">${L(...A.regions[n.region])}</div><h1>${loc(n, 'name')}</h1>
      <p>${nf(n.venues)} ${L('venues', 'ملعبًا')} · ${nf(n.seats)} ${L('seats', 'مقعدًا')}</p><p>${statusPill(A.network_status[n.code] === 'documented' ? 'documented' : 'intended')}</p></div></section>
      ${engagementSection(A, n)}
      ${(() => { const ps = A.people.filter((p) => p.cc === n.code); return ps.length ? html`<h2>${L('People', 'الشخصيات')}</h2><div class="grid cols-2">${ps.map((p) => personCard(p, A))}</div>` : ''; })()}
      ${(() => { const ev = A.events.filter((e) => e.all_countries.includes(n.code)); return ev.length ? html`<h2>${L('Events & competitions', 'الفعاليات والبطولات')}</h2><div class="grid cols-2">${ev.map(eventCard)}</div>` : ''; })()}
      ${A.profiles[n.code] ? profile(A.profiles[n.code]) : ''}
      ${cal.length ? html`<h2>${t('world_calendar')}</h2><div class="grid cols-3">${cal.map(calCard)}</div>` : ''}
      <h2>${L('Venues', 'الملاعب')}</h2><div class="grid cols-3">${venues.map(venueCard)}</div>
      <h2>${L('Rest of the network', 'بقية الشبكة')}</h2>${flagRow(A.nations.filter((x) => x.code !== n.code))}`);
    return;
  }

  if (page === 'nations') {
    const byRegion = Object.entries(A.regions).map(([k, [en, ar]]) => ({ k, name: L(en, ar), nations: A.nations.filter((n) => n.region === k) }));
    main.innerHTML = String(html`${head(L('One alliance', 'تحالف واحد'), L('Global network', 'الشبكة العالمية'), L(`${A.nations.length} markets across five regions and ${nf(A.venues)} venues. Six have documented BIFA activity; the others are intended network markets.`, `${A.nations.length} سوقًا في خمس مناطق و${nf(A.venues)} ملعبًا. لست منها نشاط موثّق لبيفا، والبقية أسواق مقصودة في الشبكة.`))}
      ${byRegion.map((r) => html`<h2>${r.name}</h2><div class="grid cols-3">${r.nations.map((n) => html`<a class="card nation-card lift" href="/nations/${n.code}" data-link style="--c:${n.color}">${flagImg(n.code, 'lg')}<div><h3>${loc(n, 'name')}</h3><p class="small muted">${nf(n.venues)} ${L('venues', 'ملعبًا')} · ${nf(n.seats)} ${L('seats', 'مقعدًا')}</p>${statusPill(A.network_status[n.code])}</div></a>`)}</div>`)}`);
    return;
  }

  if (page === 'venues') {
    const sel = (query.country || '').toUpperCase();
    const venues = await get(`/public/venues?${new URLSearchParams({ ...(sel ? { country: sel } : {}), ...(query.sport ? { sport: query.sport } : {}) })}`);
    const link = (p) => `/venues?${new URLSearchParams({ country: sel, sport: query.sport || '', ...p })}`;
    main.innerHTML = String(html`${head(L('Explore', 'استكشف'), L('Venues', 'الملاعب'), L(`${venues.length} of ${A.venues} venues`, `${venues.length} من ${A.venues} ملعبًا`))}
      <div class="pills"><a class="pill" href="${link({ country: '' })}" data-link aria-pressed="${!sel}">${t('news_all')}</a>${A.nations.map((n) => html`<a class="pill" href="${link({ country: n.code })}" data-link aria-pressed="${sel === n.code}">${flagImg(n.code)} ${loc(n, 'name')}</a>`)}</div>
      <div class="pills" style="margin:8px 0 16px">${[['', t('news_all')], ['football', L('Football', 'كرة القدم')], ['efootball', 'eFootball']].map(([k, l]) => html`<a class="pill" href="${link({ sport: k })}" data-link aria-pressed="${(query.sport || '') === k}">${k ? sportIcon(k) : ''} ${l}</a>`)}</div>
      <div class="grid cols-3">${venues.map(venueCard)}</div>`);
    return;
  }

  if (page === 'calendar') {
    const evs = [...A.events].sort((a, b) => String(b.date).localeCompare(String(a.date)));
    main.innerHTML = String(html`${head(L('Calendar', 'التقويم'), t('world_calendar'), L('BIFA and partner events, plus major football events across the network.', 'فعاليات بيفا وشركائها، إضافة إلى أبرز فعاليات كرة القدم في الشبكة.'))}
      <h2>${L('BIFA & partner events', 'فعاليات بيفا وشركائها')}</h2><div class="grid cols-2">${evs.map(eventCard)}</div>
      <h2>${L('Major football events & leagues', 'أبرز فعاليات ودوريات كرة القدم')}</h2><div class="grid cols-3">${A.calendar.map(calCard)}</div>`);
    return;
  }

  if (page === 'programs') {
    const M = A.master;
    main.innerHTML = String(html`${head(L('Programmes', 'البرامج'), L('BIFA+ programme portfolio', 'محفظة برامج بيفا بلس'), L('Fourteen programme tracks – from grassroots football to sports innovation. Football is the starting point; sport and culture are the wider platform.', 'أربعة عشر مسارًا برامجيًا، من كرة القدم المجتمعية إلى الابتكار الرياضي. كرة القدم نقطة الانطلاق، والرياضة والثقافة هما المنصة الأوسع.'))}
      <p class="proposed-note">${statusPill('proposed')} ${L(M.portfolio_note.en, M.portfolio_note.ar)}</p>
      <div class="portfolio">${M.portfolio.map((p, i) => html`<article class="card pf lift" id="p-${p.code}"><div class="spread"><span class="pf-icon">${p.icon}</span><span class="pf-n">${String(i + 1).padStart(2, '0')}</span></div><h3>${L(p.en, p.ar)}</h3><p class="small muted">${L(p.d_en, p.d_ar)}</p>${statusPill(p.status)}</article>`)}</div>
      <div class="section-head" style="margin-top:28px"><h2>${L('Register your interest', 'سجّل اهتمامك')}</h2></div><p class="muted">${L('Applications are reviewed by the BIFA+ team.', 'يراجع فريق بيفا بلس الطلبات.')}</p>
      <div class="grid cols-2">${A.programs.map((p) => html`<article class="card prog lift"><span class="prog-tag">${L('Programme', 'برنامج')}</span><h2>${loc(p, 'name')}</h2><p>${loc(p, 'summary')}</p>
        <h4>${L('Who it is for', 'لمن')}</h4><p class="small">${loc(p, 'audience')}</p><h4>${L('What you get', 'ما ستحصل عليه')}</h4>${list(L(p.benefits_en, p.benefits_ar))}
        <a class="btn primary" href="/join?program=${p.code}#apply" data-link>${L('Apply to join', 'قدّم طلب الانضمام')}</a></article>`)}</div>`);
    return;
  }

  if (page === 'join') {
    const pre = query.program ? { kind: 'program', ref: query.program } : { kind: 'role', ref: query.role || 'volunteer' };
    main.innerHTML = String(html`${head(L('Join', 'انضم'), L('Be part of BIFA+', 'كن جزءًا من بيفا بلس'), L('Students, coaches and fans can apply as a volunteer, representative or ambassador.', 'يمكن للطلاب والمدربين والجماهير التقدم كمتطوعين أو ممثلين أو سفراء.'))}
      <div class="grid cols-3">${A.roles.map((r) => html`<article class="card prog"><span class="prog-tag">${L('Role', 'دور')}</span><h2>${loc(r, 'name')}</h2><p>${loc(r, 'summary')}</p><h4>${L('Who it is for', 'لمن')}</h4><p class="small">${loc(r, 'audience')}</p>
        <h4>${L('What you do', 'ما ستقوم به')}</h4>${list(L(r.duties_en, r.duties_ar))}<h4>${L('Time', 'الوقت')}</h4><p class="small">${loc(r, 'time')}</p><h4>${L('What you get', 'ما ستحصل عليه')}</h4><p class="small">${loc(r, 'gets')}</p>
        <a class="btn" href="/join?role=${r.code}#apply" data-link>${L('Apply', 'قدّم')}</a></article>`)}</div>
      <h2>${L('How it works', 'كيف تعمل')}</h2><ol class="steps">${[[L('Apply', 'قدّم'), L('Send the short form below.', 'أرسل النموذج القصير أدناه.')], [L('Review', 'المراجعة'), L('The country team reads it and may ask a question or two.', 'يقرأ الفريق الوطني الطلب وقد يطرح سؤالًا أو اثنين.')], [L('Welcome call', 'مكالمة ترحيب'), L('A 20-minute call to agree what you will do.', 'مكالمة مدتها 20 دقيقة للاتفاق على مهامك.')], [L('Start', 'البدء'), L('You get your accreditation and first assignment.', 'تحصل على اعتمادك وأول مهمة.')]].map(([a, b]) => html`<li><strong>${a}</strong><span class="small muted">${b}</span></li>`)}</ol>
      <section class="card" id="apply"><h2 style="margin-top:0">${L('Apply', 'قدّم طلبك')}</h2><div id="f"></div></section>`);
    const opts = [...A.roles.map((r) => [`role:${r.code}`, `${L('Role', 'دور')}${colon()}${loc(r, 'name')}`]), ...A.programs.map((p) => [`program:${p.code}`, `${L('Programme', 'برنامج')}${colon()}${loc(p, 'name')}`])];
    main.querySelector('#f').append(form({
      fields: [{ name: 'what', label: L('I am applying for', 'أتقدّم إلى'), type: 'select', required: true, options: opts, value: `${pre.kind}:${pre.ref}` },
        { name: 'full_name', label: L('Full name', 'الاسم الكامل'), required: true, value: ctx.user?.display_name }, { name: 'email', label: t('email'), type: 'email', required: true, dir: 'ltr', value: ctx.user?.email },
        { name: 'phone', label: L('Phone', 'الهاتف'), type: 'tel', dir: 'ltr' }, { name: 'country', label: L('Member nation', 'الدولة العضو'), type: 'select', required: true, options: nationOpts, value: 'AE' }, { name: 'city', label: L('City', 'المدينة') },
        { name: 'applicant_type', label: L('I am a', 'أنا'), type: 'select', options: [['student', L('Student', 'طالب')], ['coach', L('Coach', 'مدرب')], ['fan', L('Fan', 'مشجع')], ['staff', L('Club or university staff', 'موظف نادٍ أو جامعة')], ['other', L('Other', 'أخرى')]] },
        { name: 'message', label: L('Why you want to join', 'لماذا تريد الانضمام'), type: 'textarea' }],
      submit: L('Send application', 'إرسال الطلب'),
      onSubmit: async (v, f) => { const [kind, ref] = v.what.split(':'); delete v.what; await post('/public/applications', { ...v, kind, ref }); f.reset(); toast(L('Application received – the BIFA+ team will be in touch.', 'تم استلام طلبك – سيتواصل معك فريق بيفا بلس.')); },
    }));
    if (location.hash === '#apply') setTimeout(() => main.querySelector('#apply')?.scrollIntoView({ behavior: 'smooth' }), 50);
    return;
  }

  if (page === 'partners') {
    main.innerHTML = String(html`${head(L('Partnership programme', 'برنامج الشراكة'), L('Partner with BIFA+', 'شارك بيفا بلس'), L('Six partner categories. Official partners will be announced by BIFA+.', 'ست فئات للشراكة، وستعلن بيفا بلس عن شركائها الرسميين.'))}
      <div class="grid cols-3">${A.partner_tiers.map((p) => html`<article class="card prog tier-${p.code}"><span class="prog-tag">${L('Partner category', 'فئة الشراكة')}</span><h2>${loc(p, 'name')}</h2><p class="small muted">${loc(p, 'summary')}</p>${list(L(p.benefits_en, p.benefits_ar))}
        <a class="btn" href="/partners?tier=${p.code}#apply" data-link>${L('Enquire', 'استفسر')}</a></article>`)}</div>
      <h2>${L('What happens next', 'الخطوات التالية')}</h2><ol class="steps">${[[L('Partnerships team replies', 'رد فريق الشراكات'), L('2 working days', 'يومان عمل')], [L('Discovery call', 'مكالمة تعارف'), L('30 min', '30 دقيقة')], [L('Proposal and agreement', 'العرض والاتفاق'), L('Tailored', 'مصمم حسب الحاجة')]].map(([a, b]) => html`<li><strong>${a}</strong><span class="small muted">${b}</span></li>`)}</ol>
      <section class="card" id="apply"><h2 style="margin-top:0">${L('Partnership enquiry', 'استفسار شراكة')}</h2><div id="f"></div></section>`);
    main.querySelector('#f').append(form({
      fields: [{ name: 'organisation', label: L('Organisation', 'الجهة'), required: true }, { name: 'full_name', label: L('Contact name', 'اسم المسؤول'), required: true }, { name: 'email', label: t('email'), type: 'email', required: true, dir: 'ltr' }, { name: 'phone', label: L('Phone', 'الهاتف'), type: 'tel', dir: 'ltr' },
        { name: 'country', label: L('Based in', 'المقر'), type: 'select', required: true, options: nationOpts, value: 'AE' }, { name: 'ref', label: L('Category', 'الفئة'), type: 'select', required: true, options: A.partner_tiers.map((p) => [p.code, loc(p, 'name')]), value: query.tier || 'platinum' },
        { name: 'message', label: L('What you have in mind', 'ما الذي تفكر فيه'), type: 'textarea' }],
      submit: L('Send enquiry', 'إرسال الاستفسار'),
      onSubmit: async (v, f) => { await post('/public/applications', { ...v, kind: 'partner' }); f.reset(); toast(L('Enquiry received – the partnerships team replies within 2 working days.', 'تم استلام استفسارك – يرد فريق الشراكات خلال يومي عمل.')); },
    }));
    if (location.hash === '#apply') setTimeout(() => main.querySelector('#apply')?.scrollIntoView({ behavior: 'smooth' }), 50);
    return;
  }

  // donate – hidden until an admin enables it (V3 §29: no fundraising CTA before the collecting entity and approvals are verified)
  if (!A.donations_page) {
    main.innerHTML = String(html`${head(L('Support BIFA+', 'ادعم بيفا بلس'), L('Not open yet', 'غير متاح حاليًا'), L('Online giving is not available at this time.', 'التبرع الإلكتروني غير متاح في الوقت الحالي.'))}
      <section class="card"><p>${L('BIFA+ does not accept donations until the authorized collecting entity, regulator permissions and payment channels are confirmed.', 'لا تقبل بيفا بلس التبرعات إلى أن يتم تأكيد الجهة المخولة بالتحصيل والتصاريح التنظيمية وقنوات الدفع.')}</p>
        <p>${L('You can still take part or work with us:', 'ما زال بإمكانك المشاركة أو التعاون معنا:')}</p>
        <div class="row"><a class="btn primary" href="/join" data-link>${t('m_join')}</a><a class="btn" href="/partners" data-link>${t('m_partners')}</a><a class="btn" href="/contact" data-link>${t('contact_us')}</a></div></section>`);
    return;
  }
  let cause = A.causes[0].code, amount = 100, freq = 'one_off';
  const draw = () => {
    main.innerHTML = String(html`${head(L('Donate', 'تبرّع'), L('Back the next generation', 'ادعم الجيل القادم'), L('Choose what your gift supports.', 'اختر ما يدعمه تبرعك.'))}
      ${query.status === 'thanks' ? html`<div class="setup" style="border-color:var(--ok)"><strong style="color:var(--ok)">${L('Thank you!', 'شكرًا لك!')}</strong> ${L('Your gift is being confirmed by the payment provider.', 'يتم تأكيد تبرعك من مزود الدفع.')}</div>` : ''}
      ${!A.donations_available ? html`<div class="setup small"><strong>${L('Online donations open soon.', 'التبرعات الإلكترونية متاحة قريبًا.')}</strong> ${L('Payments are switched on by the BIFA+ administrator once the payment provider is connected.', 'يفعّل مسؤول بيفا بلس الدفع بعد ربط مزوّد الدفع.')}</div>` : ''}
      <h2>1 · ${L('Choose a cause', 'اختر القضية')}</h2><div class="grid cols-2">${A.causes.map((c) => html`<button class="card cause ${c.code === cause ? 'on' : ''}" data-cause="${c.code}"><strong>${loc(c, 'name')}</strong><span class="small muted">${loc(c, 'summary')}</span></button>`)}</div>
      <h2>2 · ${L('Choose an amount', 'اختر المبلغ')}</h2><div class="pills">${A.amounts_aed.map((a) => html`<button class="pill" data-amt="${a}" aria-pressed="${a === amount}">${fmtAED(a * 100)}</button>`)}</div>
      <div class="pills" style="margin-top:8px">${[['one_off', L('One-off', 'مرة واحدة')], ['monthly', L('Monthly', 'شهريًا')]].map(([k, l]) => html`<button class="pill" data-freq="${k}" aria-pressed="${k === freq}">${l}</button>`)}</div>
      <section class="card" style="margin-top:16px"><div class="spread"><div><div class="small muted">${L('Your gift', 'تبرعك')}</div><div class="cd-num" style="font-family:var(--display)">${fmtAED(amount * 100)}${freq === 'monthly' ? L(' / month', ' / شهريًا') : ''}</div><div class="small muted">${loc(A.causes.find((c) => c.code === cause), 'name')}</div></div>
        <div class="row"><input id="dn-name" placeholder="${L('Name on the thank-you note (optional)', 'الاسم على رسالة الشكر (اختياري)')}"><input id="dn-email" type="email" placeholder="${t('email')}" value="${ctx.user?.email || ''}" dir="ltr"><button class="btn primary" id="give" ${A.donations_available ? '' : 'disabled'}>${L('Donate', 'تبرّع')} ${fmtAED(amount * 100)}</button></div></div></section>`);
  };
  draw();
  main.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.cause) { cause = b.dataset.cause; draw(); }
    else if (b.dataset.amt) { amount = Number(b.dataset.amt); draw(); }
    else if (b.dataset.freq) { freq = b.dataset.freq; draw(); }
    else if (b.id === 'give') {
      try {
        const r = await post('/public/donations', { cause, amount_aed: amount, frequency: freq, name: main.querySelector('#dn-name').value || undefined, email: main.querySelector('#dn-email').value || undefined });
        location.href = r.url;
      } catch (err) { toast(err.code ? err.code.replace(/_/g, ' ') : t('err_generic'), true); }
    }
  });
}

function profile(p) {
  const ar = getLang() === 'ar';
  return html`<p class="lead" style="margin-top:16px"><strong>${L(p.tagline_en, p.tagline_ar)}</strong></p>
    <div class="stats">${p.facts.map(([v, en, a]) => html`<div class="stat"><span class="v">${v}</span><span class="l">${L(en, a)}</span></div>`)}</div>
    <div class="grid cols-2"><section class="card mv"><span class="prog-tag">${L('Role in BIFA', 'الدور في بيفا')}</span><p>${L(p.role_en, p.role_ar)}</p><p class="small muted">${L(p.league_en, p.league_ar)}</p></section>
      <section class="card mv"><span class="prog-tag">${L('National team honours', 'إنجازات المنتخب')}</span><ul class="ticks">${p.honours.map(([h, y]) => html`<li><strong>${L(h)}</strong> · ${L(String(y))}</li>`)}</ul></section></div>
    <p class="small muted">${L('Source: BIFA+ member countries', 'المصدر: صفحة الدول الأعضاء في بيفا بلس')} (bifa.ai)</p>`;
}

function bricsSportSection(A) {
  const ar = getLang() === 'ar';
  const B = A.brics_sport;
  const n = B.news;
  const range = `${fmtMilestone(n.date).replace(/\s*\d{4}$/, '')} – ${fmtMilestone(n.date_end)}`;
  return html`<section class="card bsport" id="brics-sport">
    <div class="bsport-head"><span class="prog-tag" style="color:var(--gold)">${L('Partner', 'شريك')} · WSA</span><h2>${L(B.name_en, B.name_ar)}</h2><p class="lead">${L(B.tagline_en, B.tagline_ar)}</p>${B.motto ? html`<p class="bs-motto"><em>${B.motto}</em> · ${L(B.motto_en, B.motto_ar)}</p>` : ''}</div>
    <p>${L(B.intro_en, B.intro_ar)}</p>
    <div class="grid cols-2">
      <div class="bsport-block"><h3>🏅 ${L('The BRICS Games', 'ألعاب بريكس')}</h3><p class="small">${L(B.games_en, B.games_ar)}</p></div>
      <div class="bsport-block"><h3>🥋 ${L(n.title_en, n.title_ar)}</h3><p class="small muted">${range}</p><p class="small">${L(n.body_en, n.body_ar)}</p>
        <div class="row small"><span class="badge">~400 ${L('athletes', 'رياضي')}</span><span class="badge">20 ${L('countries', 'دولة')}</span><span class="badge">4 ${L('days', 'أيام')}</span></div></div>
    </div>
    ${B.gallery ? html`<div class="bs-gallery">${B.gallery.map((g) => html`<figure><img src="${g.src}" alt="${L(g.en, g.ar)}" loading="lazy"><figcaption>${L(g.en, g.ar)}</figcaption></figure>`)}</div>` : ''}
    ${B.games_more ? bsGamesMore(B.games_more, ar) : ''}
    <h3>${L('Who takes part', 'الدول المشاركة')}</h3>
    <div class="row">${[...B.countries, ...(B.more_countries || [])].map(([cc, en, a]) => html`<span class="badge flag-badge">${flagImg(cc)} ${L(en, a)}</span>`)}<span class="small muted">${L('and many more', 'وغيرها كثير')}</span></div>
    ${B.departments ? html`<h3>${L('Sports departments', 'الأقسام الرياضية')}</h3>
      <div class="bs-depts">${B.departments.map(([i, en, a]) => html`<div class="bs-dept"><span aria-hidden="true">${i}</span><strong>${L(en, a)}</strong></div>`)}</div>
      <p class="small">${L(B.track_en, B.track_ar)}</p>` : ''}
    <h3>${L('Clubs, leagues & federations', 'الأندية والدوريات والاتحادات')}</h3><p class="small">${L(B.partners_en, B.partners_ar)}</p>
    ${B.agreements ? html`<h3>${L('New partnership agreements', 'اتفاقيات شراكة جديدة')}</h3>
      <div class="grid cols-2">${B.agreements.map((g) => html`<article class="bsport-block bs-agree"><div class="row small"><span class="badge">${fmtMilestone(g.date)}</span>${statusPill(g.status)}</div>
        ${g.logo ? html`<img class="bs-logo" src="${g.logo}" alt="${L(g.name_en, g.name_ar)}" loading="lazy">` : ''}<h4>🥋 ${L(g.name_en, g.name_ar)}</h4><p class="small">${L(g.en, g.ar)}</p>
        ${g.quote_en ? html`<blockquote class="pquote small">“${L(g.quote_en, g.quote_ar)}”<cite>— ${g.quote_by}</cite></blockquote>` : ''}
        <a class="small" href="${g.url}" target="_blank" rel="noopener">${g.url.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '')} ↗</a></article>`)}</div>` : ''}
    ${B.ambassadors ? html`<h3>${L('Ambassadors & honorary members', 'السفراء والأعضاء الفخريون')}</h3>
      <ul class="bs-amb">${B.ambassadors.map((m) => html`<li>${m.photo ? html`<span class="bs-av"><img src="${m.photo}" alt="${L(m.name_en, m.name_ar)}" width="64" height="64" loading="lazy">${flagImg(m.cc)}</span>` : flagImg(m.cc)}<div><strong>${L(m.name_en, m.name_ar)}</strong><span class="small muted">${L(m.en, m.ar)}</span></div></li>`)}</ul>` : ''}
    ${B.past ? html`<h3>${L('Recent events', 'فعاليات سابقة')}</h3>
      <ul class="ticks small">${B.past.map((e) => html`<li>${e.date ? html`<strong>${fmtMilestone(e.date)}</strong> · ` : ''}${L(e.en, e.ar)}</li>`)}</ul>` : ''}
    <div class="bsport-cta"><p>${L(B.cta_en, B.cta_ar)}</p><div class="row"><a class="btn primary" href="mailto:${B.email}">✉ ${B.email}</a><a class="btn" href="${B.url}" target="_blank" rel="noopener">${L('Website', 'الموقع')} ↗</a></div></div>
  </section>`;
}

const colon = () => (getLang() === 'zh' ? '：' : ': ');

function bsGamesMore(G, ar) {
  const fmt = L(G.format_en, G.format_ar);
  return html`<div class="bs-games">
    <p class="small">${L(G.selection_en, G.selection_ar)} ${L(G.culture_en, G.culture_ar)}</p>
    <div class="bs-format">${fmt.map(([h, d], i) => html`<div class="bs-fmt"><span class="n">${i + 1}</span><strong>${L(h)}</strong><span class="small muted">${L(d)}</span></div>`)}</div>
    <p class="small"><strong>${L('Awards', 'الجوائز')}:</strong> ${G.awards.map(([en, a]) => L(en, a)).join(' · ')}</p>
    <p class="small">${L(G.national_en, G.national_ar)}</p>
  </div>`;
}

function mfiiSection(A) {
  const ar = getLang() === 'ar';
  const M = A.mfii;
  const nat = (cc) => A.nations.find((n) => n.code === cc);
  return html`<section class="mfii"><div class="mfii-head"><span class="prog-tag" style="color:var(--gold)">${L('Partner federation', 'اتحاد شريك')}</span><h2>${L('International Federation of BRICS Intellectual Games', 'الاتحاد الدولي للألعاب الذهنية لدول بريكس')}</h2><p>${L(M.mission_en, M.mission_ar)}</p><p class="small">${L(M.founded_en, M.founded_ar)}</p></div>
        <div class="games">${M.games.map(([en, a, cc]) => html`<div class="game">${flagImg(cc, 'lg')}<strong>${L(en, a)}</strong></div>`)}</div>
        <div class="grid cols-2"><p class="small">🏆 ${L(M.award_en, M.award_ar)}</p><p class="small">🌍 ${L(M.championships_en, M.championships_ar)}</p></div></section>

      <h2>${L('“Fatum” world premiere', 'العرض العالمي الأول للعبة "فاتوم"')}</h2>
      <section class="card premiere"><div><span class="badge">${fmtMilestone(M.premiere.date)}</span> <span class="small muted">${M.premiere.place}</span><p>${L(M.premiere.en, M.premiere.ar)}</p><p class="small muted">${L(M.premiere.guests_en, M.premiere.guests_ar)}</p></div>
        <ol class="podium">${M.premiere.podium.map(([n, medal], i) => html`<li class="${medal}"><span class="pos">${i + 1}</span><span>${n}</span><span class="small muted">${{ gold: 'Golden Fatum', silver: 'Silver Fatum', bronze: 'Bronze Fatum' }[medal]}</span></li>`)}</ol></section>
      <p class="small muted">${L('Links', 'روابط')}: ${M.links.map((u, i) => html`${i ? ' · ' : ''}<a href="${u}" target="_blank" rel="noopener">${u.replace('https://', '')}</a>`)}</p>`;
}

function engagementSection(A, n) {
  const ar = getLang() === 'ar';
  const e = A.engagement[n.code];
  if (!e) return html`<section class="card engage"><span class="prog-tag">${L('BIFA in this country', 'بيفا في هذا البلد')}</span><p>${L(A.intended_note.en, A.intended_note.ar)}</p></section>`;
  return html`<section class="card engage"><span class="prog-tag">${L(`BIFA in ${n.name_en}`, `بيفا في ${n.name_ar}`)}</span><p class="lead">${L(e.summary_en, e.summary_ar)}</p>
    ${e.items.length ? html`<ol class="timeline">${e.items.map((i) => html`<li><span class="tl-date">${i.date ? fmtMilestone(i.date) : L('Date to be confirmed', 'الموعد قيد التأكيد')} ${statusPill(i.status)}</span><span>${L(i.en, i.ar)}</span></li>`)}</ol>` : ''}</section>`;
}

function iabricsBlock(A) {
  const ar = getLang() === 'ar';
  const I = A.iabrics_leaders;
  return html`<section class="card iab"><span class="prog-tag">${L('International Alliance of BRICS Strategic Projects – leadership', 'التحالف الدولي لمشاريع بريكس الاستراتيجية – القيادة')}</span>
    <p class="small muted">${L(`${I.count} officials are listed on the alliance's leadership page. Selected roles connected to BIFA and sport:`, `تضم صفحة قيادة التحالف ${I.count} مسؤولًا. أبرز المناصب المرتبطة ببيفا والرياضة:`)}</p>
    <ul class="people">${I.people.map(([en, a, ren, rar]) => html`<li><strong>${L(en, a)}</strong><span class="small muted">${L(ren, rar)}</span></li>`)}</ul>
    <a class="small" href="${I.url}" target="_blank" rel="noopener">iabrics.org ↗</a></section>`;
}

function affCard(a) {
  const ar = getLang() === 'ar';
  return html`<article class="card aff">${a.logo ? html`<img class="aff-logo" src="${a.logo}" alt="${a.logo_label || a.name_en}">` : html`<span class="aff-mark">${a.code.toUpperCase()}</span>`}<div><h3>${a.cc ? flagImg(a.cc) : ''} ${L(a.name_en, a.name_ar)}</h3>${statusPill(a.status)}<p class="small muted">${L(a.d_en, a.d_ar)}</p>${a.url ? html`<a class="small" href="${a.url}" target="_blank" rel="noopener">${a.url.replace('https://', '')} ↗</a>` : ''}</div></article>`;
}

export function venueCard(v) {
  return html`<article class="card venue lift" style="--c:${v.color || '#000'}"><div class="small muted row">${flagImg(v.country)} ${L(v.city)} · ${L(v.country_en, v.country_ar)}</div>
    <h3>${v.name}</h3><div class="row small">${(v.sports || []).map((s) => html`<span class="badge">${sportIcon(s)} ${s === 'efootball' ? 'eFootball' : L('Football', 'كرة القدم')}</span>`)}<span class="muted">${L(v.kind || '')}${v.capacity ? ` · ${nf(v.capacity)} ${L('seats', 'مقعد')}` : ''}</span></div>
    ${v.tournaments ? html`<p class="small">${v.tournaments} ${t('tournaments')}</p>` : ''}</article>`;
}
export function calCard(c) {
  const cls = /confirm/i.test(c.status) && !/to confirm/i.test(c.status) ? 'ok' : /recurring/i.test(c.status) ? '' : 'warn';
  return html`<article class="card cal lift"><div class="spread small"><span class="muted">${sportIcon(c.sport)} ${c.sport === 'football' ? L('Football', 'كرة القدم') : c.sport}</span><span class="badge ${cls}">${L(c.status)}</span></div>
    <h3>${loc(c, 'title')}</h3><p class="small muted">${L(c.venue || '')}</p><p class="small"><strong>${L(c.dates)}</strong></p></article>`;
}
export { table };
