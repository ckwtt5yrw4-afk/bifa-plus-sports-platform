// Home – built only from real platform data. Brand: official BIFA lockup, monochrome, star emblem.
import { get, html, subscribe } from '../core.js';
import { t, loc, fmtDate, getLang, L } from '../i18n.js';
import { matchCard, extMatchRow, sportIcon, liveScore, flagImg } from './components.js';
import { newsCard, headlinesBlock } from './news.js';
import { calCard, eventCard } from './alliance.js';
import { milestoneCard, needBlock } from './master.js';

const pad = (n) => String(Math.max(0, n)).padStart(2, '0');
function countdownParts(iso) {
  const ms = Date.parse(iso + 'T00:00:00+04:00') - Date.now();
  if (ms <= 0) return null;
  const s = Math.floor(ms / 1000);
  return [Math.floor(s / 86400), Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60];
}

function campaign(alliance) {
  const C = alliance.campaign;
  const lang = getLang();
  const ar = lang === 'ar';
  return html`<section class="campaign"><img class="poster" src="${C.posters[lang] || C.posters.en}" alt="${L(C.headline_en, C.headline_ar)} – ${L(C.sub_en, C.sub_ar)}" loading="lazy">
    <div class="campaign-text"><span class="prog-tag" style="color:var(--gold)">${L(C.line_en, C.line_ar)}</span><h2>${L(C.headline_en, C.headline_ar)}</h2><p class="campaign-sub">${L(C.sub_en, C.sub_ar)}</p>
      <ul class="values">${C.values.map(([en, a]) => html`<li>${L(en, a)}</li>`)}</ul>
      <div class="row small">${Object.entries(C.posters).map(([k, u]) => html`<a class="btn sm ghost-light" href="${u}" target="_blank" rel="noopener">${{ en: 'English', zh: '中文', ar: 'العربية' }[k]} ↗</a>`)}</div>
      <p class="campaign-play">${t('slogan')}</p></div></section>`;
}

export async function render(main, _p, ctx) {
  const [alliance, sports, live, tours, news, streams, stats, global] = await Promise.all([
    get('/public/alliance'), get('/public/sports'), get('/public/live'), get('/public/tournaments?limit=6'), get('/public/news?limit=6'), get('/public/streams'), get('/public/stats'),
    get('/public/global/matches?sport=football').catch(() => ({ items: [] })),
  ]);
  let heads = await get('/public/headlines?limit=8').catch(() => null);
  const sName = (s) => (L(s.name_en, s.name_ar));
  const A = ctx.config.assets;
  const H = alliance.master.home;
  const feedBadge = () => (global.setup_required ? html`<span class="feed-badge off">${L('Football feed not connected', 'مصدر كرة القدم غير متصل')}</span>` : global.provider_error ? html`<span class="feed-badge warn">${L('Feed temporarily unavailable', 'المصدر غير متاح مؤقتًا')}</span>` : html`<span class="feed-badge on">${L('Football feed connected', 'مصدر كرة القدم متصل')}</span>`);

  const spotlight = () => {
    const featured = live.find((m) => ['live', 'paused'].includes(m.status));
    if (featured) {
      return html`<a class="spot" href="/match/${featured.id}" data-link style="text-decoration:none"><span class="label">● ${t('live_now')} · ${featured.tournament}</span>
        <div class="spot-score"><strong>${featured.a?.name || t('tbd')}</strong><span class="big">${liveScore(featured).a}–${liveScore(featured).b}</span><strong>${featured.b?.name || t('tbd')}</strong></div>
        <span class="meta">${featured.division}${featured.area ? ` · ${featured.area}` : ''}</span></a>`;
    }
    const n = stats.next;
    if (!n) return html`<div class="spot"><span class="label">${t('next_event')}</span><h3>${t('nav_uae')}</h3><p class="meta">${t('home_no_tournaments')}</p></div>`;
    const cd = countdownParts(n.starts_on);
    return html`<a class="spot" href="/tournaments/${n.id}" data-link style="text-decoration:none"><span class="label">${cd ? t('next_event') : `● ${t('underway')}`}</span>
      <h3>${loc(n, 'name')}</h3><div class="meta">${sportIcon(n.sport)} ${fmtDate(n.starts_on)} – ${fmtDate(n.ends_on)}${n.city ? ` · ${n.city}` : ''}${n.venue ? ` · ${n.venue}` : ''}</div>
      ${cd ? html`<div class="countdown" data-cd="${n.starts_on}">${[t('days'), t('hours'), t('min'), t('sec')].map((l, i) => html`<div><span class="cd-num">${pad(cd[i])}</span><span class="cd-lbl">${l}</span></div>`)}</div>` : ''}
      <div class="meta">${n.participants} ${t('participants')} · ${n.divisions} ${t('divisions')}</div></a>`;
  };

  const draw = () => {
    const liveNow = live.filter((m) => ['live', 'paused'].includes(m.status));
    const upcoming = live.filter((m) => !['live', 'paused', 'verified', 'walkover', 'cancelled'].includes(m.status)).slice(0, 6);
    const fb = global.items || [];
    const fbShow = [...fb.filter((m) => m.status === 'live'), ...fb.filter((m) => m.status !== 'live')].slice(0, 8);
    const statItems = [[stats.live, 'stat_live', 'live'], [alliance.venues, 'stat_venues'], [stats.tournaments, 'stat_tournaments'], [stats.athletes, 'stat_athletes'], [stats.organizations, 'stat_orgs']].filter(([v, k]) => v > 0 || k === 'stat_venues');
    return html`
    <section class="hero">
      <div>
        <div class="hero-kicker"><img src="${A.mark_on_dark}" alt="">${t('hero_kicker')}</div>
        <p class="hero-slogan">${t('slogan')} <span class="hero-date">· ${fmtDate(new Date().toISOString(), { dateStyle: 'full' })}</span></p>
        <h1 class="hero-title hero-headline">${L(H.headline_en, H.headline_ar)}</h1>
        <p class="hero-sub">${L(H.sub_en, H.sub_ar)}</p>
        <div class="row hero-cta" style="margin-top:20px">
          ${H.buttons.map(([href, en, a], i) => html`<a class="btn hero-btn ${i ? 'ghost' : ''}" href="${href}" data-link>${L(en, a)}</a>`)}
        </div>
      </div>
      ${spotlight()}
    </section>

    <div class="entry-cards">
      <a class="entry dark" href="/global" data-link><span class="entry-tag">◎ ${L('Global scores', 'النتائج العالمية')}</span><h2>${L('Every league. Every moment.', 'كل دوري. كل لحظة.')}</h2><p>${L('Fixtures, results and standings from around the world.', 'المباريات والنتائج وجداول الترتيب من حول العالم.')}</p><span class="entry-cta">${L('Explore scores', 'استكشف النتائج')} ↗</span></a>
      <a class="entry light" href="/tournaments" data-link><span class="entry-tag">🏆 ${t('nav_uae')}</span><h2>${L('Your talent. Your next stage.', 'موهبتك. منصتك القادمة.')}</h2><p>${L('Official UAE competitions – compete, connect and go further.', 'بطولات الإمارات الرسمية – نافس وتواصل وانطلق أبعد.')}</p><span class="entry-cta">${L('Discover tournaments', 'اكتشف البطولات')} ↗</span><span class="entry-podium" aria-hidden="true"><i>2</i><i>1</i><i>3</i></span></a>
    </div>
    <section class="numbers"><span class="prog-tag">${t('by_numbers')}</span><div class="numbers-row">${alliance.about.figures.slice(0, 4).map((f) => html`<div><span class="v">${L(String(f.v))}</span><span class="l">${L(f.en, f.ar)}</span></div>`)}</div><a href="/about" data-link class="small">${t('read_more')} →</a></section>
    <div class="featured">${H.featured.map((f) => html`<a class="feat lift" href="${f.href}" data-link><span class="feat-icon">${f.icon}</span><strong>${L(f.en, f.ar)}</strong><span class="small">${L(f.d_en, f.d_ar)}</span></a>`)}</div>
    <div class="flags home-flags">${alliance.nations.map((n) => html`<a href="/nations/${n.code}" data-link class="flag" style="--c:${n.color}" title="${loc(n, 'name')}">${flagImg(n.code, 'lg')}<small>${loc(n, 'name')}</small></a>`)}</div>
    <div class="stats">${statItems.map(([v, k, cls]) => html`<div class="stat ${cls || ''}"><span class="v">${v}</span><span class="l">${t(k)}</span></div>`)}</div>

    ${liveNow.length ? html`<div class="section-head"><h2><span class="dot-live"></span>${t('live_now')}</h2><a href="/tournaments" data-link class="small">${t('see_all')} →</a></div><div class="grid cols-3">${liveNow.slice(0, 6).map(matchCard)}</div>` : ''}

    <div class="duo">
      <section class="card panel"><div class="panel-head"><h2>${L('Match centre', 'مركز المباريات')}</h2><a href="/global" data-link class="small">${t('see_all')} ↗</a></div>
        <div class="panel-sub"><span class="tab-on">${t('today')}</span><span class="muted">${L('Global fixtures', 'المباريات العالمية')}</span>${feedBadge()}</div>
        ${fbShow.length ? html`<div class="list">${fbShow.slice(0, 6).map(extMatchRow)}</div>` : html`<div class="panel-empty"><span class="empty-icon">⚽</span><p>${global.setup_required ? L('Connect a football data key in Admin → Integrations to show fixtures here.', 'اربط مفتاح بيانات كرة القدم من الإدارة ← التكاملات لعرض المباريات هنا.') : L('No fixtures in the main competitions today.', 'لا توجد مباريات في المسابقات الرئيسية اليوم.')}</p></div>`}
        <div class="panel-foot"><span>✓ ${L('Verified data. Clear sources.', 'بيانات موثّقة ومصادر واضحة.')}</span>${!global.setup_required ? html`<span>${L('Football data provided by', 'بيانات كرة القدم من')} <a href="https://www.football-data.org/" target="_blank" rel="noopener">football-data.org ↗</a> · ${L('free plan, scores may be delayed', 'الخطة المجانية، قد تتأخر النتائج')}</span>` : ''}</div></section>
      <section class="card panel"><div class="panel-head"><h2>${L('On the UAE calendar', 'في تقويم الإمارات')}</h2><a href="/tournaments" data-link class="small">${t('see_all')} ↗</a></div>
        ${tours.length ? html`<div class="cal-list">${tours.slice(0, 5).map((x) => html`<a class="cal-row" href="/tournaments/${x.id}" data-link><span class="cal-date"><b>${fmtDate(x.starts_on, { day: 'numeric' })}</b>${fmtDate(x.starts_on, { month: 'short' })}</span><span><strong>${loc(x, 'name')}</strong><span class="small muted">${sportIcon(x.sport)} ${x.city || ''} · ${x.participants} ${t('participants')}</span></span></a>`)}</div>`
          : html`<div class="panel-empty"><span class="empty-icon">🏆</span><h3>${L('The next competition starts here.', 'المنافسة القادمة تبدأ هنا.')}</h3><p>${t('home_no_tournaments')} ${L('Clubs and academies can register now.', 'يمكن للأندية والأكاديميات التسجيل الآن.')}</p><a class="btn" href="${ctx.user ? '/org' : '/register?next=/org'}" data-link>${t('org_apply')} →</a></div>`}</section>
    </div>

    ${upcoming.length ? html`<div class="section-head"><h2>${t('upcoming')}</h2><a href="/tournaments" data-link class="small">${t('see_all')} →</a></div><div class="grid cols-3">${upcoming.map(matchCard)}</div>` : ''}

    <div class="section-head"><h2>${t('explore_sports')}</h2></div>
    <div class="sport-tiles">${sports.map((s) => html`<a class="sport-tile" href="/tournaments?sport=${s.code}" data-link><span>${sportIcon(s.code)}</span>${sName(s)}</a>`)}</div>


    ${streams.filter((s) => s.status === 'live').length ? html`<div class="section-head"><h2>${t('nav_live')}</h2><a href="/live" data-link class="small">${t('see_all')} →</a></div><div class="grid cols-3">${streams.filter((s) => s.status === 'live').slice(0, 3).map((s) => html`<a class="card stream-card lift" href="/live/${s.id}" data-link><div class="thumb">${sportIcon(s.sport)}<span class="badge live thumb-badge">${t('live')}</span><span class="play">▶</span></div><h3>${loc(s, 'title')}</h3><p class="small muted">${s.tournament || ''}${s.area ? ` · ${s.area}` : ''}</p></a>`)}</div>` : ''}

    ${news.length ? html`<div class="section-head"><h2>${t('nav_news')}</h2><a href="/news" data-link class="small">${t('see_all')} →</a></div><div class="grid cols-3">${news.map(newsCard)}</div>` : ''}
    ${headlinesBlock(heads, { limit: 8, more: true })}

    <div class="section-head" id="milestones"><h2>${L('News & milestones', 'الأخبار والمحطات')}</h2><a href="/founder#milestones" data-link class="small">${t('see_all')} →</a></div>
    <div class="grid cols-2">${[...alliance.master.milestones].filter((m) => m.event_date).sort((a, b) => b.event_date.localeCompare(a.event_date)).slice(0, 4).map((m) => milestoneCard(m, alliance.master, alliance))}</div>

    ${docsBlock(alliance.master)}
    ${alliance.master.global_need ? needBlock(alliance.master, true) : ''}

    <div class="section-head"><h2>${t('m_programs')}</h2><a href="/programs" data-link class="small">${t('see_all')} →</a></div>
    <div class="prog-strip">${alliance.master.portfolio.map((p) => html`<a class="card prog-mini lift" href="/programs#p-${p.code}" data-link><strong>${p.icon} ${L(p.en, p.ar)}</strong><span class="small muted">${L(p.d_en, p.d_ar)}</span></a>`)}</div>

    <div class="section-head"><h2>${t('world_calendar')}</h2><a href="/calendar" data-link class="small">${t('see_all')} →</a></div>
    <div class="grid cols-3">${alliance.calendar.filter((c) => c.status !== 'Recurring').concat(alliance.calendar.filter((c) => c.status === 'Recurring')).slice(0, 6).map(calCard)}</div>

    ${campaign(alliance)}

    ${(() => { const today = new Date().toISOString().slice(0, 10); const up = alliance.events.filter((e) => (e.end || e.date) >= today).sort((a, b) => a.date.localeCompare(b.date)); return up.length ? html`<div class="section-head"><h2>${t('upcoming_events')}</h2><a href="/calendar" data-link class="small">${t('see_all')} →</a></div><div class="grid cols-2">${up.slice(0, 2).map(eventCard)}</div>` : ''; })()}

    <section class="founder"><div class="founder-quote">“${L(alliance.about.founder.quote_en, alliance.about.founder.quote_ar)}”</div><div class="founder-side"><img class="founder-photo" src="/img/people/salem-al-mazini.jpg" alt="${L(alliance.about.founder.name_en, alliance.about.founder.name_ar)}" width="132" height="132"><div><span class="prog-tag" style="color:var(--gold)">${L(alliance.about.founder.title_en, alliance.about.founder.title_ar)}</span><h2>${L(alliance.about.founder.name_en, alliance.about.founder.name_ar)}</h2><a class="btn hero-btn ghost" href="/about" data-link>${t('read_more')} →</a></div></div></section>

    <div class="section-head"><h2>${t('get_involved')}</h2></div>
    <div class="grid cols-3">${[['/join', t('m_join'), t('join_cta')], ['/partners', t('m_partners'), t('partner_cta')], ctx.config.features?.donations_page ? ['/donate', t('m_donate'), t('donate_cta')] : ['/cooperation', t('m_cooperation'), L('Cities, universities, clubs and companies – our five-step partnership process.', 'المدن والجامعات والأندية والشركات – آلية الشراكة في خمس خطوات.')]].map(([h, k, d]) => html`<a class="card involve lift" href="${h}" data-link><img src="${A.mark_on_light}" alt=""><h3>${k}</h3><p class="small muted">${d}</p><span class="small">→</span></a>`)}</div>

    <section class="cta-band"><div><h2>${t('register_club')}</h2><p>${t('home_uae')} · ${t('athletes')} · ${t('teams')} · ${t('registrations')}</p></div><a class="btn hero-btn" href="${ctx.user ? '/org' : '/register?next=/org'}" data-link>${t('org_apply')} →</a></section>`;
  };

  main.innerHTML = String(draw());
  const tick = setInterval(() => {
    const el = main.querySelector('[data-cd]');
    if (!el) return;
    const cd = countdownParts(el.dataset.cd);
    if (cd) el.querySelectorAll('.cd-num').forEach((n, i) => { n.textContent = pad(cd[i]); });
  }, 1000);
  let pending;
  const refresh = () => {
    clearTimeout(pending);
    pending = setTimeout(async () => {
      const [l, n, hd] = await Promise.all([get('/public/live'), get('/public/news?limit=6'), get('/public/headlines?limit=8').catch(() => heads)]);
      heads = hd;
      live.splice(0, live.length, ...l);
      news.splice(0, news.length, ...n);
      main.innerHTML = String(draw());
    }, 500);
  };
  const u1 = subscribe('live', refresh);
  const u2 = subscribe('news', refresh);
  const iv = setInterval(async () => { const g = await get('/public/global/matches?sport=football').catch(() => null); if (g) { for (const k of Object.keys(global)) delete global[k]; Object.assign(global, g); main.innerHTML = String(draw()); } }, 60000);
  return () => { u1(); u2(); clearInterval(iv); clearInterval(tick); };
}

const HOME_DOCS = [
  ['S26', '2026 BRICS Sports Ministers’ Joint Statement', 'البيان المشترك لوزراء الرياضة في بريكس 2026', '2026-08-23'],
  ['S12', '2026 New Delhi Declaration – paragraph 130', 'إعلان نيودلهي 2026 – الفقرة 130', '2026-09-12'],
  ['S27', 'Traditional and Indigenous Demonstration Games – completion report', 'ألعاب الرياضات التقليدية والأصلية الاستعراضية – تقرير الانعقاد', '2026-10-12'],
  ['S20', 'BRICS sports cooperation memorandum (2025)', 'مذكرة التفاهم للتعاون الرياضي في بريكس (2025)', '2025-06-04'],
];
function docsBlock(M) {
  const rows = HOME_DOCS.filter(([id]) => M.sources[id]);
  if (!rows.length) return '';
  return html`<div class="section-head"><h2>${L('Decisions & documents', 'القرارات والوثائق')}</h2><a href="/knowledge#policy" data-link class="small">${L('Knowledge Hub', 'مركز المعرفة')} →</a></div>
    <p class="small muted">${L('Government and intergovernmental references – not BIFA agreements.', 'مراجع حكومية ودولية – وليست اتفاقيات مع بيفا.')}</p>
    <ul class="doc-list">${rows.map(([id, en, ar, d]) => html`<li><span class="doc-ico" aria-hidden="true">📄</span><div><strong>${L(en, ar)}</strong><span class="small muted">${fmtDate(d)}</span></div><a href="${M.sources[id].url}" target="_blank" rel="noopener">${L('View original', 'عرض الأصل')} ↗</a></li>`)}</ul>`;
}
