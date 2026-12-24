// Master administrator dashboard. All authorisation is enforced server-side; this UI only reflects it.
import { get, post, put, api, html, raw, form, table, actions, toast, setupNotice } from '../core.js';
import { t, fmtDate, fmtAED, getLang } from '../i18n.js';

const MODULES = [
  ['overview', 'Overview'], ['organizations', 'Organizations'], ['users', 'Users & roles'], ['athletes', 'Athletes'], ['tournaments', 'Tournaments'],
  ['results', 'Results verification'], ['referees', 'Referees & devices'], ['sports', 'Sports & rankings'], ['news', 'AI news & editorial'],
  ['announcements', 'Announcements'], ['streaming', 'Streaming'], ['payments', 'Payments & revenue'], ['notifications', 'Notifications'],
  ['applications', 'Applications'], ['partners', 'Partners'], ['integrations', 'Integrations'], ['branding', 'Branding'], ['settings', 'System settings'], ['audit', 'Audit log'],
];
const badge = (s) => html`<span class="badge ${['approved', 'active', 'published', 'verified', 'paid', 'processed', 'official', 'confirmed', 'live'].includes(s) ? 'ok' : ['pending', 'review', 'requested', 'submitted', 'draft', 'rumor', 'unverified', 'generated'].includes(s) ? 'warn' : ''}">${String(s ?? '').replace(/_/g, ' ')}</span>`;
const d = (x) => (x ? fmtDate(x.length === 19 ? x.replace(' ', 'T') + 'Z' : x, { dateStyle: 'medium', timeStyle: 'short' }) : '');

export async function render(main, { mod = 'overview', id }, ctx) {
  if (!ctx.user) return ctx.navigate('/login?next=/admin', true);
  const isEditor = ctx.user.role === 'editor';
  if (isEditor && !['news', 'announcements', 'overview'].includes(mod)) mod = 'news';
  const nav = MODULES.filter(([k]) => !isEditor || ['overview', 'news', 'announcements'].includes(k));
  main.innerHTML = String(html`<div class="admin"><nav class="side-nav" aria-label="Admin">${nav.map(([k, l]) => html`<a href="/admin/${k}" data-link ${k === mod ? raw('aria-current="page"') : ''}>${l}</a>`)}</nav><section id="mod" class="stack"></section></div>`);
  const el = main.querySelector('#mod');
  const reload = () => ctx.navigate(location.pathname + location.search, true);
  const fn = MODS[mod];
  if (!fn) { el.innerHTML = '<div class="empty">Unknown module</div>'; return; }
  await fn(el, { id, reload, ctx });
}

const MODS = {
  async overview(el) {
    const o = await get('/admin/overview');
    const kpi = (v, l, href) => html`<a class="card kpi" ${href ? raw(`href="${href}" data-link`) : ''} style="text-decoration:none"><span class="v">${v}</span><span class="l">${l}</span></a>`;
    const cnt = (arr, k) => arr.find((x) => x.status === k)?.n || 0;
    const integ = o.integrations;
    el.innerHTML = String(html`<h1>Overview</h1>
      <div class="grid cols-4">
        ${kpi(o.users, 'Active users')}${kpi(cnt(o.organizations, 'pending'), 'Org approvals pending', '/admin/organizations')}${kpi(o.athletes, 'Active athletes', '/admin/athletes')}
        ${kpi(o.pending_athlete_reviews + o.pending_transfers, 'Athlete reviews / transfers', '/admin/athletes')}${kpi(o.pending_registrations, 'Registrations pending', '/admin/tournaments')}
        ${kpi(o.live_matches, 'Live matches')}${kpi(o.results_awaiting_verification, 'Results to verify', '/admin/results')}${kpi(o.news_review_queue, 'News review queue', '/admin/news')}
        ${kpi(o.live_streams, 'Live streams', '/admin/streaming')}${kpi(fmtAED(o.revenue_30d_fils), 'Revenue (30d)', '/admin/payments')}
      </div>
      <h2>Integrations</h2>
      <div class="card">${table([
        ...integ.sports_data.map((s) => ({ name: `Sports data – ${s.sport}`, ok: s.status === 'connected', note: s.provider ? (s.status === 'connected' ? s.provider : 'Admin → Integrations') : 'no adapter yet' })),
        { name: 'AI news (Claude API)', ok: integ.ai_news.configured, note: integ.ai_news.env },
        ...integ.streaming.map((s) => ({ name: `Streaming – ${s.id}`, ok: s.configured, note: s.id === 'mux' ? 'MUX_TOKEN_ID / MUX_TOKEN_SECRET' : 'manual HLS/RTMP' })),
        { name: 'Payments – Stripe (web)', ok: integ.payments.stripe, note: integ.payments.env },
        { name: 'Payments – Apple IAP', ok: integ.payments.apple_iap, note: 'APPLE_IAP_KEY_ID' }, { name: 'Payments – Google Play', ok: integ.payments.google_play, note: 'GOOGLE_PLAY_SERVICE_ACCOUNT' },
        { name: 'Push notifications', ok: integ.push.configured, note: integ.push.env },
        { name: 'Official BIFA logo', ok: integ.brand_assets.logo_uploaded, note: 'Admin → Branding' }, { name: 'Brand colours', ok: integ.brand_assets.theme_configured, note: 'Admin → Branding' },
      ], [{ label: 'Integration', key: 'name' }, { label: 'Status', render: (r) => html`<span class="badge ${r.ok ? 'ok' : 'warn'}">${r.ok ? 'connected' : 'setup required'}</span>` }, { label: 'Configure', render: (r) => html`<code class="small">${r.note}</code>` }])}</div>
      <h2>Sign-ups (30 days)</h2><div class="card">${o.signups_by_day.length ? o.signups_by_day.map((x) => html`<div class="row small"><span style="width:90px">${x.day}</span><div class="bar" style="width:${Math.min(80, x.n * 4)}%"></div><span>${x.n}</span></div>`) : html`<p class="muted">${t('no_data')}</p>`}</div>`);
  },

  async organizations(el, { reload }) {
    const list = await get('/admin/organizations');
    el.innerHTML = String(html`<h1>Organizations</h1><div class="card">${table(list, [
      { label: 'Name', render: (o) => html`<strong>${o.name}</strong><div class="small muted">${o.name_ar || ''}</div>` }, { label: 'Type', key: 'type' }, { label: 'Emirate', key: 'emirate' },
      { label: 'Licence', key: 'license_no' }, { label: 'Contact', render: (o) => html`${o.contact_email}<div class="small muted">${o.applicant || ''}</div>` }, { label: 'Athletes', key: 'athletes', num: true },
      { label: 'Status', render: (o) => badge(o.status) }, { label: 'Host', render: (o) => (o.can_host_tournaments ? '✓' : '') },
      { label: '', render: (o) => html`<div class="row">${o.status !== 'approved' ? html`<button class="btn sm primary" data-action="dec" data-id="${o.id}" data-s="approved">Approve</button>` : ''}${o.status === 'pending' ? html`<button class="btn sm" data-action="dec" data-id="${o.id}" data-s="rejected">Reject</button>` : ''}${o.status === 'approved' ? html`<button class="btn sm" data-action="dec" data-id="${o.id}" data-s="suspended">Suspend</button><button class="btn sm" data-action="host" data-id="${o.id}" data-v="${o.can_host_tournaments ? '' : '1'}">${o.can_host_tournaments ? 'Revoke hosting' : 'Allow hosting'}</button>` : ''}</div>` },
    ])}</div>`);
    actions(el, {
      dec: async (x) => { const note = x.s === 'approved' ? '' : prompt('Note to the organization (optional)') ?? ''; await post(`/admin/organizations/${x.id}/decision`, { status: x.s, note: note || undefined }); reload(); },
      host: async (x) => { await post(`/admin/organizations/${x.id}/decision`, { status: 'approved', can_host_tournaments: !!x.v }); reload(); },
    });
  },

  async users(el, { reload, ctx }) {
    const q = new URLSearchParams(location.search).get('q') || '';
    const [users, orgs] = await Promise.all([get(`/admin/users?q=${encodeURIComponent(q)}`), get('/admin/organizations?status=approved')]);
    const roles = ['fan', 'referee', 'org_admin', 'editor', ...(ctx.user.role === 'super_admin' ? ['admin'] : [])];
    el.innerHTML = String(html`<h1>Users & roles</h1><form class="row" id="s"><input name="q" value="${q}" placeholder="Search email or name"><button class="btn">${t('search')}</button></form>
      <details class="card"><summary><strong>+ Create staff account (referee, editor, org admin)</strong></summary><div id="new" style="margin-top:12px"></div></details>
      <div class="card">${table(users, [
        { label: 'User', render: (u) => html`<strong>${u.display_name}</strong><div class="small muted">${u.email}</div>` }, { label: 'Role', render: (u) => badge(u.role) }, { label: 'Org', key: 'org' },
        { label: 'MFA', render: (u) => (u.mfa_enabled ? '✓' : '') }, { label: 'Status', render: (u) => badge(u.status) },
        { label: '', render: (u) => (u.role === 'super_admin' ? html`<span class="small muted">Platform owner</span>` : html`<div class="row"><select data-role="${u.id}">${roles.map((r) => html`<option ${r === u.role ? raw('selected') : ''}>${r}</option>`)}</select><select data-org="${u.id}"><option value=""></option>${orgs.map((o) => html`<option value="${o.id}" ${o.id === u.organization_id ? raw('selected') : ''}>${o.name}</option>`)}</select><button class="btn sm" data-action="role" data-id="${u.id}">Set</button><button class="btn sm" data-action="status" data-id="${u.id}" data-s="${u.status === 'active' ? 'suspended' : 'active'}">${u.status === 'active' ? 'Suspend' : 'Reactivate'}</button>${ctx.user.role === 'super_admin' && u.mfa_enabled ? html`<button class="btn sm" data-action="mfa" data-id="${u.id}">Reset MFA</button>` : ''}</div>`) },
      ])}</div>`);
    el.querySelector('#s').addEventListener('submit', (e) => { e.preventDefault(); ctx.navigate(`/admin/users?q=${encodeURIComponent(e.target.q.value)}`); });
    el.querySelector('#new').append(form({
      fields: [{ name: 'email', label: t('email'), type: 'email', required: true }, { name: 'display_name', label: 'Name', required: true }, { name: 'role', label: 'Role', type: 'select', required: true, options: [['referee', 'Referee'], ['editor', 'Editor'], ['org_admin', 'Org admin']] }, { name: 'organization_id', label: 'Organization', type: 'select', options: orgs.map((o) => [o.id, o.name]) }],
      submit: t('create'),
      onSubmit: async (v) => { const r = await post('/admin/users', { ...v, organization_id: v.organization_id ? Number(v.organization_id) : undefined }); prompt('Temporary password – share securely (shown once):', r.temporary_password); reload(); },
    }));
    actions(el, {
      role: async (x) => { const org = el.querySelector(`[data-org="${x.id}"]`).value; await post(`/admin/users/${x.id}/role`, { role: el.querySelector(`[data-role="${x.id}"]`).value, organization_id: org ? Number(org) : undefined }); toast('Role updated – user must sign in again'); reload(); },
      status: async (x) => { await post(`/admin/users/${x.id}/status`, { status: x.s }); reload(); },
      mfa: async (x) => { if (confirm('Reset MFA for this user?')) { await post(`/admin/users/${x.id}/reset-mfa`); reload(); } },
    });
  },

  async athletes(el, { reload, ctx }) {
    const q = new URLSearchParams(location.search).get('q') || '';
    const [list, dups, transfers] = await Promise.all([get(`/admin/athletes?q=${encodeURIComponent(q)}`), get('/admin/duplicate-reviews'), get('/admin/transfers')]);
    el.innerHTML = String(html`<h1>Athletes</h1>
      ${dups.length ? html`<h2>Duplicate review (${dups.length})</h2><div class="card">${table(dups, [
        { label: 'New record', render: (r) => html`${r.a_code} · ${r.a_name}<div class="small muted">${r.a_dob} · ${r.a_org}</div>` }, { label: 'Existing record', render: (r) => html`${r.c_code} · ${r.c_name}<div class="small muted">${r.c_dob} · ${r.c_org}</div>` },
        { label: 'Reason', key: 'reason' }, { label: '', render: (r) => html`<button class="btn sm primary" data-action="dup" data-id="${r.id}" data-d="merge">Merge into existing</button> <button class="btn sm" data-action="dup" data-id="${r.id}" data-d="not_duplicate">Not a duplicate</button>` }])}</div>` : ''}
      <h2>Transfers</h2><div class="card">${table(transfers, [{ label: 'Athlete', render: (x) => `${x.athlete_code} · ${x.athlete}` }, { label: 'From', key: 'from_name' }, { label: 'To', key: 'to_name' }, { label: 'Status', render: (x) => badge(x.status) },
        { label: '', render: (x) => (x.status === 'requested' ? html`<button class="btn sm primary" data-action="tr" data-id="${x.id}" data-d="approved">Approve</button> <button class="btn sm" data-action="tr" data-id="${x.id}" data-d="rejected">Reject</button>` : '') }])}</div>
      <h2>All athletes</h2><form class="row" id="s"><input name="q" value="${q}" placeholder="Name or BP-AE-…"><button class="btn">${t('search')}</button></form>
      <div class="card">${table(list, [{ label: 'ID', key: 'athlete_code' }, { label: 'Name', render: (a) => html`<a href="/athletes/${a.id}" data-link>${a.first_name} ${a.last_name}</a>` }, { label: 'G', key: 'gender' }, { label: 'DOB', key: 'date_of_birth' }, { label: 'Sport', key: 'primary_sport' }, { label: 'Org', key: 'org' }, { label: 'Status', render: (a) => badge(a.status) }, { label: 'Docs', render: (a) => (a.documents ? html`<button class="btn sm" data-action="docs" data-id="${a.id}">${a.documents} 📄</button>` : '') }])}</div><div id="docs"></div>`);
    el.querySelector('#s').addEventListener('submit', (e) => { e.preventDefault(); ctx.navigate(`/admin/athletes?q=${encodeURIComponent(e.target.q.value)}`); });
    actions(el, {
      dup: async (x) => { await post(`/admin/duplicate-reviews/${x.id}`, { decision: x.d }); reload(); },
      tr: async (x) => { await post(`/admin/transfers/${x.id}`, { decision: x.d }); reload(); },
      docs: async (x) => { const docs = await get(`/admin/athletes/${x.id}/documents`); el.querySelector('#docs').innerHTML = String(html`<div class="card"><h3>Private documents (access is audited)</h3>${docs.map((dc) => html`<p><a href="/api/admin/documents/${dc.id}" target="_blank" rel="noopener">${dc.kind}</a> · ${d(dc.created_at)}</p>`)}</div>`); },
    });
  },

  async tournaments(el, { id, reload, ctx }) {
    if (id) return tournamentDetail(el, id, reload, ctx);
    const [list, sports, venues, orgs] = await Promise.all([get('/admin/tournaments'), get('/public/sports'), get('/admin/venues'), get('/admin/organizations?status=approved')]);
    el.innerHTML = String(html`<h1>Tournaments</h1>
      <details class="card"><summary><strong>+ Create tournament</strong></summary><div id="new" style="margin-top:12px"></div></details>
      <details class="card"><summary>Venues (${venues.length})</summary>${table(venues, [{ label: 'Name', key: 'name' }, { label: 'City', key: 'city' }])}<div id="venue"></div></details>
      <div class="card">${table(list, [{ label: 'Name', render: (x) => html`<a href="/admin/tournaments/${x.id}" data-link><strong>${x.name}</strong></a>` }, { label: 'Sport', key: 'sport' }, { label: 'Dates', render: (x) => `${x.starts_on} → ${x.ends_on}` }, { label: 'Status', render: (x) => badge(x.status) }, { label: 'Categories', key: 'divisions', num: true }, { label: 'Pending regs', key: 'pending_registrations', num: true }])}</div>`);
    el.querySelector('#new').append(form({
      fields: [
        { name: 'name', label: 'Name (EN)', required: true }, { name: 'name_ar', label: 'Name (AR)', dir: 'rtl' }, { name: 'sport', label: 'Sport', type: 'select', required: true, options: sports.map((s) => [s.code, s.name_en]) },
        { name: 'country', label: 'Country (ISO)', value: 'AE' }, { name: 'city', label: 'City' }, { name: 'venue_id', label: 'Venue', type: 'select', options: venues.map((v) => [v.id, `${v.name} – ${v.city}`]) },
        { name: 'starts_on', label: 'Starts', type: 'date', required: true }, { name: 'ends_on', label: 'Ends', type: 'date', required: true },
        { name: 'registration_opens', label: 'Registration opens', type: 'date', required: true }, { name: 'registration_closes', label: 'Registration closes', type: 'date', required: true },
        { name: 'daily_start', label: 'Daily start (HH:MM, UTC)', value: '05:00' }, { name: 'daily_end', label: 'Daily end (HH:MM, UTC)', value: '17:00' },
        { name: 'host_org_id', label: 'Host organization (needs hosting permission)', type: 'select', options: orgs.filter((o) => o.can_host_tournaments).map((o) => [o.id, o.name]) },
        { name: 'registration_fee_aed', label: 'Registration fee AED (inactive until paid registration is enabled)', type: 'number', value: 0 },
        { name: 'eligibility', label: 'Eligibility requirements', type: 'textarea' }, { name: 'rules', label: 'Competition rules', type: 'textarea' }, { name: 'is_official', label: 'Official BIFA Plus tournament (counts for rankings)', type: 'checkbox', value: true },
      ],
      submit: t('create'),
      onSubmit: async (v) => { const r = await post('/admin/tournaments', { ...v, venue_id: v.venue_id ? Number(v.venue_id) : undefined, host_org_id: v.host_org_id ? Number(v.host_org_id) : undefined }); ctx.navigate(`/admin/tournaments/${r.id}`); },
    }));
    el.querySelector('#venue').append(form({ fields: [{ name: 'name', label: 'Venue', required: true }, { name: 'name_ar', label: 'Venue (AR)' }, { name: 'city', label: 'City', required: true }, { name: 'address', label: 'Address' }], submit: '+ Add venue', onSubmit: async (v) => { await post('/admin/venues', v); reload(); } }));
  },

  async results(el, { reload }) {
    const list = await get('/admin/results/pending');
    el.innerHTML = String(html`<h1>Results verification</h1><p class="muted small">Only verified results progress brackets, create placements and update official rankings.</p>
      <div class="card">${table(list, [{ label: 'Tournament', render: (m) => html`${m.tournament}<div class="small muted">${m.division}</div>` }, { label: 'Match', render: (m) => `${m.a} v ${m.b}` }, { label: 'Result', key: 'result_summary' }, { label: 'Winner', key: 'winner' }, { label: 'Referee', key: 'submitted_by' },
        { label: '', render: (m) => html`<div class="row"><button class="btn sm primary" data-action="v" data-id="${m.id}">Verify</button><button class="btn sm" data-action="r" data-id="${m.id}">Return to referee</button><button class="btn sm" data-action="log" data-id="${m.id}">Audit</button></div>` }])}</div><div id="log"></div>`);
    actions(el, {
      v: async (x) => { await post(`/admin/matches/${x.id}/verify`, { approve: true }); toast('Verified'); reload(); },
      r: async (x) => { const note = prompt('Reason'); if (note === null) return; await post(`/admin/matches/${x.id}/verify`, { approve: false, note }); reload(); },
      log: async (x) => { const ev = await get(`/admin/matches/${x.id}/events`); el.querySelector('#log').innerHTML = String(html`<div class="card"><h3>Scoring audit – match ${x.id}</h3>${table(ev, [{ label: '#', key: 'seq' }, { label: 'Event', key: 'type' }, { label: 'Payload', render: (e) => JSON.stringify(e.payload) }, { label: 'By', key: 'actor' }, { label: 'Source', key: 'source' }, { label: 'Server time', key: 'created_at' }, { label: 'Device time', key: 'client_ts' }])}</div>`); },
    });
  },

  async referees(el, { reload }) {
    const [refs, devices, sports] = await Promise.all([get('/admin/referees'), get('/admin/devices'), get('/public/sports')]);
    el.innerHTML = String(html`<h1>Referees & scoring devices</h1><p class="small muted">Create referee accounts in Users & roles. Assign them to matches inside each tournament.</p>
      <div class="card">${table(refs, [{ label: 'Referee', render: (r) => html`${r.display_name}<div class="small muted">${r.email}</div>` }, { label: 'Sports', render: (r) => r.sports.join(', ') }, { label: 'Licence', key: 'license_level' }, { label: 'Assigned', key: 'assigned', num: true }, { label: 'Active', render: (r) => (r.active ? '✓' : '✗') },
        { label: '', render: (r) => html`<button class="btn sm" data-action="edit" data-id="${r.user_id}" data-s="${r.sports.join(',')}" data-l="${r.license_level || ''}">Edit</button> <button class="btn sm" data-action="toggle" data-id="${r.user_id}" data-a="${r.active ? '' : '1'}">${r.active ? 'Deactivate' : 'Activate'}</button>` }])}</div>
      <h2>Electronic scoring devices</h2><p class="small muted">Devices post events to <code>POST /api/referee/device/events</code> with header <code>X-Device-Key</code>; each key is bound to one competition area. Manual scoring always remains available as a fallback.</p>
      <div class="card">${table(devices, [{ label: 'Name', key: 'name' }, { label: 'Vendor', key: 'vendor' }, { label: 'Area', key: 'area_id' }, { label: 'Active', render: (x) => (x.active ? '✓' : '✗') }, { label: '', render: (x) => (x.active ? html`<button class="btn sm danger" data-action="revoke" data-id="${x.id}">Revoke</button>` : '') }])}<div id="dev"></div></div>`);
    el.querySelector('#dev').append(form({ fields: [{ name: 'name', label: 'Device name', required: true }, { name: 'vendor', label: 'Vendor / protocol', required: true }, { name: 'area_id', label: 'Competition area ID', type: 'number' }], submit: '+ Register device', onSubmit: async (v) => { const r = await post('/admin/devices', v); prompt('Device API key (shown once):', r.api_key); reload(); } }));
    actions(el, {
      edit: async (x) => { const s = prompt(`Sports (${sports.map((y) => y.code).join(', ')})`, x.s); if (s === null) return; const l = prompt('Licence level', x.l); await put(`/admin/referees/${x.id}`, { sports: s.split(',').map((y) => y.trim()).filter(Boolean), license_level: l || undefined }); reload(); },
      toggle: async (x) => { await put(`/admin/referees/${x.id}`, { active: !!x.a }); reload(); },
      revoke: async (x) => { await post(`/admin/devices/${x.id}/revoke`); reload(); },
    });
  },

  async sports(el, { reload }) {
    const list = await get('/admin/sports');
    el.innerHTML = String(html`<h1>Sports & ranking rules</h1><p class="small muted">Each sport has its own scoring engine, formats and ranking calculation. Edit the JSON configuration to adjust rules; changes apply to new matches and future ranking awards.</p>
      ${list.map((s) => html`<details class="card"><summary><strong>${s.name_en}</strong> · ${s.name_ar} · <code>${s.scoring_engine}</code> ${s.active ? '' : badge('inactive')}</summary><div data-sport="${s.code}" style="margin-top:12px"></div></details>`)}
      <details class="card"><summary><strong>+ Add sport</strong></summary><div id="new" style="margin-top:12px"></div></details>`);
    for (const s of list) {
      el.querySelector(`[data-sport="${s.code}"]`).append(form({
        fields: [{ name: 'name_en', label: 'Name (EN)', value: s.name_en }, { name: 'name_ar', label: 'Name (AR)', value: s.name_ar }, { name: 'active', label: 'Active', type: 'checkbox', value: !!s.active }, { name: 'config', label: 'Rules config (JSON)', type: 'json', value: s.config }, { name: 'ranking_config', label: 'Ranking config (JSON): placements → points, win_bonus, window_months', type: 'json', value: s.ranking_config }],
        onSubmit: async (v) => { await put(`/admin/sports/${s.code}`, v); toast('Saved'); },
      }));
    }
    el.querySelector('#new').append(form({ fields: [{ name: 'code', label: 'Code (a-z_)', required: true }, { name: 'name_en', label: 'Name (EN)', required: true }, { name: 'name_ar', label: 'Name (AR)', required: true }, { name: 'kind', label: 'Kind', type: 'select', required: true, options: [['individual', 'Individual'], ['team', 'Team'], ['both', 'Both']] }, { name: 'scoring_engine', label: 'Scoring engine', type: 'select', required: true, options: ['goals', 'sets', 'points_periods', 'combat_points', 'combat_rounds', 'judo', 'timed', 'runs'].map((x) => [x, x]) }, { name: 'config', label: 'Rules config (JSON)', type: 'json' }, { name: 'ranking_config', label: 'Ranking config (JSON)', type: 'json' }], submit: t('create'), onSubmit: async (v) => { await post('/admin/sports', v); reload(); } }));
  },

  async news(el, { id, reload, ctx }) {
    const isAdmin = ['admin', 'super_admin'].includes(ctx.user.role);
    if (id) return articleEditor(el, id, reload, isAdmin);
    const [arts, sources, settings, log] = await Promise.all([get('/admin/news/articles'), get('/admin/news/sources'), isAdmin ? get('/admin/settings') : Promise.resolve(null), get('/admin/news/log')]);
    const s = settings?.settings;
    el.innerHTML = String(html`<h1>AI news & editorial</h1>
      ${settings && !settings.integrations.ai_news.configured ? setupNotice('AI newsroom not connected', 'Detected items are stored, but no AI summaries are generated until a Claude API key is configured on the server. Editors can still publish manually.', 'ANTHROPIC_API_KEY') : ''}
      ${s ? html`<details class="card"><summary><strong>AI newsroom settings</strong> ${badge(s['news.ai.enabled'] ? 'active' : 'disabled')}</summary><div id="ai" style="margin-top:12px"></div><button class="btn" data-action="run">Run monitor now</button></details>` : ''}
      <details class="card"><summary><strong>Sources (${sources.length})</strong> – licensed / permitted feeds only</summary>${table(sources, [{ label: 'Name', key: 'name' }, { label: 'Trust', render: (x) => badge(x.trust_level) }, { label: 'URL', render: (x) => html`<code class="small">${x.url}</code>` }, { label: 'Licence', key: 'license_note' }, { label: 'Last poll', render: (x) => html`${d(x.last_polled_at)}${x.last_error ? html`<div class="error-text">${x.last_error}</div>` : ''}` }, { label: '', render: (x) => (isAdmin ? html`<button class="btn sm" data-action="src" data-id="${x.id}" data-a="${x.active ? '' : '1'}">${x.active ? 'Pause' : 'Resume'}</button>` : '') }])}<div id="src"></div></details>
      <details class="card"><summary><strong>+ Write article</strong></summary><div id="new" style="margin-top:12px"></div></details>
      <h2>Articles</h2><div class="card">${table(arts, [{ label: 'Title', render: (a) => html`<a href="/admin/news/${a.id}" data-link>${a.title_en}</a><div class="small muted" dir="rtl">${a.title_ar}</div>` }, { label: 'Category', key: 'category' }, { label: 'Verification', render: (a) => badge(a.verification) }, { label: 'Status', render: (a) => badge(a.status) }, { label: 'Origin', key: 'origin' }, { label: '', render: (a) => d(a.updated_at) }])}</div>
      <h2>Editorial activity log</h2><div class="card">${table(log.slice(0, 60), [{ label: 'When', render: (l) => d(l.created_at) }, { label: 'Actor', render: (l) => l.actor || 'AI pipeline' }, { label: 'Action', render: (l) => badge(l.action) }, { label: 'Article', key: 'title_en' }, { label: 'Details', render: (l) => html`<span class="small muted">${(l.details || '').slice(0, 120)}</span>` }])}</div>`);
    if (s) el.querySelector('#ai').append(form({
      fields: [{ name: 'news.ai.enabled', label: 'AI newsroom enabled (24/7 monitoring)', type: 'checkbox', value: s['news.ai.enabled'] }, { name: 'news.ai.auto_publish_official', label: 'Auto-publish stories confirmed by official sources', type: 'checkbox', value: s['news.ai.auto_publish_official'] },
        { name: 'news.ai.rumor_policy', label: 'Rumours & unverified reports', type: 'select', required: true, value: s['news.ai.rumor_policy'], options: [['review_queue', 'Send to review queue'], ['discard', 'Do not publish (discard)']] },
        { name: 'news.ai.min_sources_for_confirmed', label: 'Independent reliable sources required for "confirmed"', type: 'number', value: s['news.ai.min_sources_for_confirmed'] }, { name: 'news.ai.poll_minutes', label: 'Poll interval (minutes)', type: 'number', value: s['news.ai.poll_minutes'] }, { name: 'news.ai.model', label: 'Model', value: s['news.ai.model'] }],
      onSubmit: async (v) => { await put('/admin/settings', v); toast('Saved'); },
    }));
    if (isAdmin) el.querySelector('#src').append(form({ fields: [{ name: 'name', label: 'Source name', required: true }, { name: 'url', label: 'RSS/Atom URL', type: 'url', required: true }, { name: 'trust_level', label: 'Trust level', type: 'select', required: true, options: [['official', 'Official (club/federation/league)'], ['reliable', 'Reliable news organization'], ['aggregator', 'Aggregator'], ['rumor', 'Rumour / gossip']] }, { name: 'sports', label: 'Sports (codes)', type: 'csv' }, { name: 'license_note', label: 'Licence / permission basis', required: true }], submit: '+ Add source', onSubmit: async (v) => { await post('/admin/news/sources', v); reload(); } }));
    el.querySelector('#new').append(articleForm({}, async (v) => { const r = await post('/admin/news/articles', v); ctx.navigate(`/admin/news/${r.id}`); }));
    actions(el, {
      run: async () => { const r = await post('/admin/news/run'); toast(`Polled ${r.polled.sources} sources, ${r.polled.added} new items. ${JSON.stringify(r.processed)}`); reload(); },
      src: async (x) => { await put(`/admin/news/sources/${x.id}`, { active: !!x.a }); reload(); },
    });
  },

  async announcements(el, { reload, ctx }) {
    const [list, tours] = await Promise.all([get('/admin/announcements'), get('/public/tournaments')]);
    const isAdmin = ['admin', 'super_admin'].includes(ctx.user.role);
    el.innerHTML = String(html`<h1>Official announcements</h1><p class="small muted">Official BIFA Plus tournament announcements require administrator approval before publication.</p><div class="card" id="new"></div>
      <div class="card">${table(list, [{ label: 'Title', render: (a) => html`${a.title_en}<div class="small muted" dir="rtl">${a.title_ar}</div>` }, { label: 'Tournament', key: 'tournament_id' }, { label: 'Status', render: (a) => badge(a.status) }, { label: '', render: (a) => (a.status === 'draft' && isAdmin ? html`<button class="btn sm primary" data-action="pub" data-id="${a.id}">Approve & publish</button>` : '') }])}</div>`);
    el.querySelector('#new').append(form({ fields: [{ name: 'tournament_id', label: 'Tournament', type: 'select', options: tours.map((x) => [x.id, x.name]) }, { name: 'title_en', label: 'Title (EN)', required: true }, { name: 'title_ar', label: 'Title (AR)', required: true, dir: 'rtl' }, { name: 'body_en', label: 'Body (EN)', type: 'textarea', required: true }, { name: 'body_ar', label: 'Body (AR)', type: 'textarea', required: true }], submit: 'Save draft', onSubmit: async (v) => { await post('/admin/announcements', { ...v, tournament_id: v.tournament_id ? Number(v.tournament_id) : undefined }); reload(); } }));
    actions(el, { pub: async (x) => { await post(`/admin/announcements/${x.id}/publish`); reload(); } });
  },

  async streaming(el, { reload }) {
    const [streams, tours, products, settings] = await Promise.all([get('/admin/streams'), get('/admin/tournaments'), get('/admin/products'), get('/admin/settings')]);
    const prov = settings.integrations.streaming;
    el.innerHTML = String(html`<h1>Streaming</h1>
      ${!prov.find((p) => p.id === 'mux')?.configured ? setupNotice('Managed streaming provider not connected', 'You can register streams manually: point your encoder (OBS, vMix, hardware or mobile RTMP app) at your own ingest and paste the HLS playback URL. To have BIFA Plus create ingest endpoints automatically, configure a provider.', 'MUX_TOKEN_ID, MUX_TOKEN_SECRET') : ''}
      <details class="card"><summary><strong>+ New broadcast / video</strong></summary><div id="new" style="margin-top:12px"></div></details>
      <div class="card">${table(streams, [{ label: 'Title', render: (s) => html`<a href="/live/${s.id}" data-link>${s.title}</a><div class="small muted">${s.tournament || ''} ${s.area ? `· ${s.area}` : ''}</div>` }, { label: 'Kind', key: 'kind' }, { label: 'Status', render: (s) => badge(s.status) }, { label: 'Access', render: (s) => (s.access === 'paid' ? `Paid${s.price_aed_fils ? ' · ' + fmtAED(s.price_aed_fils) : ''}` : 'Free') },
        { label: 'Ingest (admin only)', render: (s) => (s.ingest_url ? html`<code class="small">${s.ingest_url}</code><br><button class="btn sm" data-action="key" data-k="${s.stream_key || ''}">Show key</button>` : '') },
        { label: '', render: (s) => html`<select data-st="${s.id}">${['scheduled', 'live', 'ended', 'vod', 'cancelled'].map((x) => html`<option ${x === s.status ? raw('selected') : ''}>${x}</option>`)}</select><button class="btn sm" data-action="st" data-id="${s.id}">Set</button> <button class="btn sm" data-action="url" data-id="${s.id}">Playback URL</button>` }])}</div>`);
    el.querySelector('#new').append(form({
      fields: [{ name: 'title', label: 'Title (EN)', required: true }, { name: 'title_ar', label: 'Title (AR)', dir: 'rtl' }, { name: 'kind', label: 'Kind', type: 'select', required: true, options: [['live', 'Live'], ['replay', 'Replay'], ['highlight', 'Highlight'], ['interview', 'Interview'], ['ceremony', 'Ceremony']] },
        { name: 'tournament_id', label: 'Tournament', type: 'select', options: tours.map((x) => [x.id, x.name]) }, { name: 'area_id', label: 'Competition area ID (court/mat/ring)', type: 'number' }, { name: 'match_id', label: 'Match ID (score overlay)', type: 'number' },
        { name: 'provider', label: 'Provider', type: 'select', required: true, options: prov.filter((p) => p.configured).map((p) => [p.id, p.id]) }, { name: 'ingest_url', label: 'Ingest URL (manual)', type: 'url' }, { name: 'stream_key', label: 'Stream key (manual)' }, { name: 'playback_url', label: 'HLS playback URL (.m3u8)', type: 'url' },
        { name: 'scheduled_at', label: 'Scheduled', type: 'datetime' }, { name: 'access', label: 'Access', type: 'select', required: true, options: [['free', 'Free'], ['paid', 'Paid (requires pass)']] }, { name: 'product_id', label: 'Event pass product', type: 'select', options: products.filter((p) => p.kind === 'event_pass').map((p) => [p.id, `${p.name} – ${fmtAED(p.price_aed_fils)}`]) }],
      submit: t('create'),
      onSubmit: async (v) => { await post('/admin/streams', { ...v, tournament_id: v.tournament_id ? Number(v.tournament_id) : undefined, product_id: v.product_id ? Number(v.product_id) : undefined }); reload(); },
    }));
    actions(el, {
      st: async (x) => { await put(`/admin/streams/${x.id}`, { status: el.querySelector(`[data-st="${x.id}"]`).value }); reload(); },
      url: async (x) => { const u = prompt('HLS playback URL (https://…m3u8)'); if (u) { await put(`/admin/streams/${x.id}`, { playback_url: u }); reload(); } },
      key: async (x) => prompt('Stream key (keep secret):', x.k),
    });
  },

  async payments(el, { reload }) {
    const [products, promos, orders, refunds, rev, tours, streams, settings] = await Promise.all([get('/admin/products'), get('/admin/promo-codes'), get('/admin/orders'), get('/admin/refunds'), get('/admin/revenue'), get('/admin/tournaments'), get('/admin/streams'), get('/admin/settings')]);
    const s = settings.settings;
    el.innerHTML = String(html`<h1>Payments & revenue</h1><p class="small muted">Only the platform administrator controls streaming prices and financial data. Prices are in UAE dirhams. Mobile apps sell digital passes through Apple/Google in-app purchase; map store product IDs on each product.</p>
      ${!settings.integrations.payments.stripe ? setupNotice('Payment processor not connected', 'Paid checkout is unavailable until a payment processor is configured. 100% promo codes still work.', 'STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET') : ''}
      <div class="card row"><label class="row"><input type="checkbox" id="pay-en" ${s['payments.enabled'] ? raw('checked') : ''}> Payments enabled</label><label class="row"><input type="checkbox" id="reg-en" ${s['registration.paid_enabled'] ? raw('checked') : ''}> Paid tournament registration (disabled at launch)</label><button class="btn sm" data-action="flags">Save</button></div>
      <div class="grid cols-4"><div class="card kpi"><span class="v">${fmtAED(rev.totals.gross_fils)}</span><span class="l">Gross</span></div><div class="card kpi"><span class="v">${fmtAED(rev.totals.refunded_fils)}</span><span class="l">Refunded</span></div><div class="card kpi"><span class="v">${rev.totals.paid_orders}</span><span class="l">Paid orders</span></div></div>
      <h2>Revenue by product</h2><div class="card">${table(rev.by_product, [{ label: 'Product', key: 'name' }, { label: 'Kind', key: 'kind' }, { label: 'Orders', key: 'orders', num: true }, { label: 'Revenue', render: (r) => fmtAED(r.fils), num: true }])}</div>
      <h2>Products</h2><div class="card">${table(products, [{ label: 'Name', key: 'name' }, { label: 'Kind', key: 'kind' }, { label: 'Tournament', key: 'tournament' }, { label: 'Price', render: (p) => fmtAED(p.price_aed_fils) }, { label: 'Active', render: (p) => (p.active ? '✓' : '✗') }, { label: '', render: (p) => html`<button class="btn sm" data-action="price" data-id="${p.id}">Change price</button> <button class="btn sm" data-action="act" data-id="${p.id}" data-a="${p.active ? '' : '1'}">${p.active ? 'Deactivate' : 'Activate'}</button>` }])}<div id="prod"></div></div>
      <h2>Promo codes</h2><div class="card">${table(promos, [{ label: 'Code', key: 'code' }, { label: 'Off', render: (p) => (p.percent_off ? `${p.percent_off}%` : fmtAED(p.amount_off_fils)) }, { label: 'Used', render: (p) => `${p.redemptions}${p.max_redemptions ? '/' + p.max_redemptions : ''}` }, { label: 'Expires', key: 'expires_at' }, { label: 'Active', render: (p) => (p.active ? '✓' : '✗') }, { label: '', render: (p) => (p.active ? html`<button class="btn sm" data-action="deact" data-id="${p.id}">Deactivate</button>` : '') }])}<div id="promo"></div></div>
      <h2>Refund requests</h2><div class="card">${table(refunds, [{ label: 'Order', key: 'order_id' }, { label: 'User', key: 'email' }, { label: 'Amount', render: (r) => fmtAED(r.amount_fils) }, { label: 'Channel', key: 'channel' }, { label: 'Reason', key: 'reason' }, { label: 'Status', render: (r) => badge(r.status) }, { label: '', render: (r) => (r.status === 'requested' ? html`<button class="btn sm primary" data-action="ref" data-id="${r.id}" data-d="approved">Refund</button> <button class="btn sm" data-action="ref" data-id="${r.id}" data-d="rejected">Reject</button>` : '') }])}</div>
      <h2>Payment history</h2><div class="card">${table(orders, [{ label: '#', key: 'id' }, { label: 'User', key: 'email' }, { label: 'Product', key: 'product' }, { label: 'Amount', render: (o) => fmtAED(o.amount_fils) }, { label: 'Channel', key: 'channel' }, { label: 'Status', render: (o) => badge(o.status) }, { label: 'Risk', render: (o) => (o.risk_flags !== '[]' ? html`<span class="badge warn">${o.risk_flags}</span>` : '') }, { label: '', render: (o) => d(o.created_at) }])}</div>`);
    el.querySelector('#prod').append(form({ fields: [{ name: 'kind', label: 'Kind', type: 'select', required: true, options: [['tournament_pass', 'Tournament pass'], ['event_pass', 'Event (single stream) pass'], ['registration_fee', 'Registration fee']] }, { name: 'name', label: 'Name', required: true }, { name: 'name_ar', label: 'Name (AR)' }, { name: 'tournament_id', label: 'Tournament', type: 'select', options: tours.map((x) => [x.id, x.name]) }, { name: 'stream_id', label: 'Stream', type: 'select', options: streams.map((x) => [x.id, x.title]) }, { name: 'price_aed', label: 'Price (AED)', type: 'number', step: '0.01', required: true }, { name: 'store_product_ids', label: 'Store product IDs (JSON: {"apple":"…","google":"…"})', type: 'json' }], submit: '+ Add product', onSubmit: async (v) => { await post('/admin/products', { ...v, tournament_id: v.tournament_id ? Number(v.tournament_id) : undefined, stream_id: v.stream_id ? Number(v.stream_id) : undefined }); reload(); } }));
    el.querySelector('#promo').append(form({ fields: [{ name: 'code', label: 'Code', required: true }, { name: 'percent_off', label: '% off', type: 'number' }, { name: 'amount_off_aed', label: 'AED off', type: 'number', step: '0.01' }, { name: 'product_id', label: 'Only for product', type: 'select', options: products.map((p) => [p.id, p.name]) }, { name: 'max_redemptions', label: 'Max redemptions', type: 'number' }, { name: 'expires_at', label: 'Expires', type: 'date' }], submit: '+ Add promo code', onSubmit: async (v) => { await post('/admin/promo-codes', { ...v, product_id: v.product_id ? Number(v.product_id) : undefined }); reload(); } }));
    actions(el, {
      flags: async () => { await put('/admin/settings', { 'payments.enabled': el.querySelector('#pay-en').checked, 'registration.paid_enabled': el.querySelector('#reg-en').checked }); toast('Saved'); },
      price: async (x) => { const p = prompt('New price (AED)'); if (p) { await put(`/admin/products/${x.id}`, { price_aed: Number(p) }); reload(); } },
      act: async (x) => { await put(`/admin/products/${x.id}`, { active: !!x.a }); reload(); },
      deact: async (x) => { await post(`/admin/promo-codes/${x.id}/deactivate`); reload(); },
      ref: async (x) => { await post(`/admin/refunds/${x.id}`, { decision: x.d }); reload(); },
    });
  },

  async notifications(el) {
    const [sports, tours] = await Promise.all([get('/public/sports'), get('/admin/tournaments')]);
    el.innerHTML = String(html`<h1>Notifications</h1><p class="small muted">Targeted to followers of a sport or tournament. Users' preferences, de-duplication and the hourly cap always apply.</p><div class="card" id="f"></div>`);
    el.querySelector('#f').append(form({ fields: [{ name: 'type', label: 'Type', type: 'select', required: true, options: [['major_news', 'Major news'], ['schedule_change', 'Schedule change'], ['broadcast_upcoming', 'Upcoming broadcast'], ['system', 'System']] }, { name: 'title', label: 'Title', required: true }, { name: 'body', label: 'Body' }, { name: 'link', label: 'Link (e.g. /tournaments/1)' }, { name: 'sport', label: 'Followers of sport', type: 'select', options: sports.map((s) => [s.code, s.name_en]) }, { name: 'tournament_id', label: 'Followers of tournament', type: 'select', options: tours.map((x) => [x.id, x.name]) }], submit: 'Send', onSubmit: async (v) => { const r = await post('/admin/notifications/broadcast', { ...v, tournament_id: v.tournament_id ? Number(v.tournament_id) : undefined }); toast(`Delivered to ${r.delivered} of ${r.audience}`); } }));
  },

  async partners(el, { reload }) {
    const list = await get('/admin/partners');
    const perms = ['read_results', 'read_rankings', 'submit_federation_results', 'embed_streams', 'publish_news_drafts'];
    el.innerHTML = String(html`<h1>Partners</h1><p class="small muted">Partners receive scoped permissions only; no partner can override the platform administrator. Federation results enter rankings only after a data agreement and verification process.</p>
      <div class="card">${table(list, [{ label: 'Name', key: 'name' }, { label: 'Kind', key: 'kind' }, { label: 'Permissions', render: (p) => p.permissions.join(', ') }, { label: 'Active', render: (p) => (p.active ? '✓' : '✗') }, { label: '', render: (p) => html`<button class="btn sm" data-action="toggle" data-id="${p.id}" data-a="${p.active ? '' : '1'}">${p.active ? 'Suspend' : 'Activate'}</button>` }])}<div id="new"></div></div>`);
    el.querySelector('#new').append(form({ fields: [{ name: 'name', label: 'Name', required: true }, { name: 'kind', label: 'Kind', type: 'select', required: true, options: ['federation', 'media', 'data', 'sponsor', 'technology'].map((x) => [x, x]) }, { name: 'contact_email', label: t('email'), type: 'email' }, ...perms.map((p) => ({ name: p, label: p.replace(/_/g, ' '), type: 'checkbox' }))], submit: '+ Add partner', onSubmit: async (v) => { await post('/admin/partners', { name: v.name, kind: v.kind, contact_email: v.contact_email, permissions: perms.filter((p) => v[p]) }); reload(); } }));
    actions(el, { toggle: async (x) => { await put(`/admin/partners/${x.id}`, { active: !!x.a }); reload(); } });
  },

  async applications(el, { reload, ctx }) {
    const qs = new URLSearchParams(location.search);
    const [apps, don] = await Promise.all([get(`/admin/applications?${qs}`), get('/admin/donations')]);
    const f = (k, v, l) => html`<a class="pill" href="/admin/applications?${new URLSearchParams({ ...Object.fromEntries(qs), [k]: v })}" data-link aria-pressed="${(qs.get(k) || '') === v}">${l}</a>`;
    el.innerHTML = String(html`<h1>Applications</h1><p class="small muted">Programme sign-ups, volunteer / representative / ambassador applications and partnership enquiries.</p>
      <div class="pills">${f('kind', '', 'All')}${f('kind', 'program', 'Programmes')}${f('kind', 'role', 'Roles')}${f('kind', 'partner', 'Partners')}</div>
      <div class="pills" style="margin:6px 0 12px">${f('status', '', 'Any status')}${['new', 'reviewing', 'accepted', 'declined'].map((s) => f('status', s, s))}</div>
      <div class="card">${table(apps, [{ label: 'When', render: (a) => d(a.created_at) }, { label: 'Type', render: (a) => html`<span class="badge">${a.kind}</span> ${a.ref.replace(/_/g, ' ')}` },
        { label: 'Applicant', render: (a) => html`<strong>${a.full_name}</strong>${a.organisation ? html` · ${a.organisation}` : ''}<div class="small muted">${a.email}${a.phone ? ` · ${a.phone}` : ''}</div>` },
        { label: 'Where', render: (a) => `${a.country || ''} ${a.city || ''}` }, { label: 'Message', render: (a) => html`<span class="small">${(a.message || '').slice(0, 200)}</span>` }, { label: 'Status', render: (a) => badge(a.status) },
        { label: '', render: (a) => html`<div class="row">${['reviewing', 'accepted', 'declined'].filter((s) => s !== a.status).map((s) => html`<button class="btn sm" data-action="set" data-id="${a.id}" data-s="${s}">${s}</button>`)}</div>` }])}</div>
      <h2>Donations</h2><div class="card">${table(don.items, [{ label: '#', key: 'id' }, { label: 'Cause', key: 'cause' }, { label: 'Amount', render: (x) => fmtAED(x.amount_fils) }, { label: 'Frequency', key: 'frequency' }, { label: 'Donor', render: (x) => `${x.name || ''} ${x.email || ''}` }, { label: 'Status', render: (x) => badge(x.status) }, { label: '', render: (x) => d(x.created_at) }])}</div>`);
    actions(el, { set: async (x) => { const note = x.s === 'declined' ? prompt('Note to the applicant (optional)') ?? '' : ''; await post(`/admin/applications/${x.id}`, { status: x.s, admin_note: note || undefined }); reload(); } });
    void ctx;
  },

  async integrations(el, { reload }) {
    const [fd, ai] = await Promise.all([get('/admin/integrations/football-data'), get('/admin/integrations/anthropic')]);
    el.innerHTML = String(html`<h1>Integrations</h1>
      <section class="card stack"><div class="spread"><h2 style="margin:0">✦ AI (Claude) – BIFA+ assistant and AI newsroom</h2>${ai.configured ? html`<span class="badge ok">connected${ai.source === 'environment' ? ' (server environment)' : ''}</span>` : html`<span class="badge warn">setup required</span>`}</div>
        <p class="small muted">Powers the "Ask BIFA+" chat for visitors and the AI newsroom summaries. Usage is billed to your Claude account. Visitors are limited to 20 messages per 10 minutes, plus a site-wide daily limit (Settings → assistant.daily_limit).</p>
        <ol class="small"><li>Sign in at <a href="https://platform.claude.com" target="_blank" rel="noopener">platform.claude.com</a> and add billing credit.</li><li>Open <strong>API Keys</strong> and create a key (it starts with <code>sk-ant-</code>).</li><li>Paste it below and press <strong>Save & test</strong>. The key is checked, stored on the server only and never shown again.</li></ol>
        <div id="aif"></div>
        ${ai.configured ? html`<div class="row"><button class="btn" data-action="aitest">Test connection</button>
          <button class="btn" data-action="aitoggle">${ai.assistant_enabled ? 'Turn the assistant off' : 'Turn the assistant on'}</button>
          ${ai.source === 'admin' ? html`<button class="btn danger" data-action="airemove">Remove key</button>` : ''}</div>
          <p class="small">Assistant: <strong>${ai.assistant_enabled ? 'on – the Ask BIFA+ button is shown on every page' : 'off – the button is hidden'}</strong> · Model: <code>${ai.model}</code></p><div id="aiout" class="small"></div>` : ''}
      </section>
      <section class="card stack"><div class="spread"><h2 style="margin:0">⚽ football-data.org</h2>${fd.configured ? html`<span class="badge ok">connected${fd.source === 'environment' ? ' (server environment)' : ''}</span>` : html`<span class="badge warn">setup required</span>`}</div>
        <p class="small muted">Licensed football fixtures, live scores and standings for Global Scores. Free plan: Champions League, Premier League, La Liga, Serie A, Bundesliga, Ligue 1, Eredivisie, Primeira Liga, Championship, Brasileirão, World Cup and Euros.</p>
        <ol class="small"><li>Open <a href="https://www.football-data.org/client/register" target="_blank" rel="noopener">football-data.org/client/register</a> and create a free account.</li><li>Copy the <strong>API token</strong> from the confirmation email (or your account page).</li><li>Paste it below and press <strong>Save & test</strong>. The key is stored on the server only and never shown to visitors.</li></ol>
        <div id="fdf"></div>
        ${fd.configured ? html`<div class="row"><button class="btn" data-action="test">Test connection</button>${fd.source === 'admin' ? html`<button class="btn danger" data-action="remove">Remove key</button>` : ''}<a class="btn" href="/global" data-link>Open Global Scores →</a></div><div id="out" class="small"></div>` : ''}
      </section>`);
    if (ai.source !== 'environment') el.querySelector('#aif').append(form({ fields: [{ name: 'api_key', label: ai.configured ? 'Replace API key' : 'Claude API key', type: 'password', required: true, autocomplete: 'off', dir: 'ltr' }], submit: 'Save & test', onSubmit: async (v) => { const r = await put('/admin/integrations/anthropic', v); toast(`Connected ✓ – ${r.test.name || r.test.model}`); reload(); } }));
    if (fd.source !== 'environment') el.querySelector('#fdf').append(form({ fields: [{ name: 'api_key', label: 'API token', type: 'password', required: true, autocomplete: 'off', dir: 'ltr' }], submit: 'Save & test', onSubmit: async (v) => { const r = await put('/admin/integrations/football-data', v); toast(`Connected ✓ – ${r.test.competitions} competitions available`); reload(); } }));
    actions(el, {
      test: async () => { const r = await post('/admin/integrations/football-data/test'); el.querySelector('#out').textContent = `✓ Working – ${r.competitions} competitions: ${r.sample.join(', ')}`; },
      remove: async () => { if (confirm('Remove the football-data.org key?')) { await put('/admin/integrations/football-data', {}); reload(); } },
      aitest: async () => { const r = await post('/admin/integrations/anthropic/test'); el.querySelector('#aiout').textContent = `✓ Working – ${r.name || r.model} is available`; },
      aitoggle: async () => { await put('/admin/settings', { 'assistant.enabled': !ai.assistant_enabled }); toast(ai.assistant_enabled ? 'Assistant turned off' : 'Assistant turned on'); reload(); },
      airemove: async () => { if (confirm('Remove the Claude API key? The assistant and AI newsroom will stop.')) { await put('/admin/integrations/anthropic', {}); reload(); } },
    });
  },

  async branding(el, { reload }) {
    const [assets, settings] = await Promise.all([get('/admin/brand-assets'), get('/admin/settings')]);
    const th = settings.settings['brand.theme'] || {};
    el.innerHTML = String(html`<h1>Branding</h1>
      <div class="setup small"><strong>The official BIFA logo is built in</strong> (black/white lockup with the star emblem). Upload a file here only to replace it with a newer approved version. Colours default to the monochrome identity of the logo; set codes below only if BIFA issues official brand colours.</div>
      <section class="card"><h2 style="margin-top:0">Logo files</h2>${table(assets, [{ label: 'Preview', render: (a) => html`<img src="/api/admin/brand-assets/${a.id}/preview" alt="" style="height:40px;background:#888;padding:4px;border-radius:6px">` }, { label: 'Kind', key: 'kind' }, { label: 'Type', key: 'mime' }, { label: 'Approved', render: (a) => (a.approved ? badge('approved') : html`<button class="btn sm primary" data-action="approve" data-id="${a.id}">Approve & use</button>`) }])}<div id="up"></div></section>
      <section class="card"><h2 style="margin-top:0">Brand colours</h2><div id="colors"></div></section>`);
    el.querySelector('#up').append(form({ fields: [{ name: 'kind', label: 'Asset', type: 'select', required: true, options: [['logo', 'Logo (light backgrounds)'], ['logo_dark', 'Logo (dark backgrounds)'], ['icon', 'App icon'], ['other', 'Other']] }, { name: 'file', label: 'File (SVG/PNG/WebP)', type: 'file', accept: 'image/svg+xml,image/png,image/webp,image/jpeg', required: true }], submit: 'Upload', onSubmit: async (v) => { const fd = new FormData(); fd.append('kind', v.kind); fd.append('file', v.file); await api('/admin/brand-assets', { method: 'POST', form: fd }); reload(); } }));
    el.querySelector('#colors').append(form({ fields: [{ name: 'primary', label: 'Primary (#RRGGBB)', value: th.primary || '', placeholder: '#' }, { name: 'secondary', label: 'Secondary (#RRGGBB)', value: th.secondary || '' }, { name: 'accent', label: 'Accent (#RRGGBB)', value: th.accent || '' }, { name: 'name_en', label: 'Product name (EN)', value: settings.settings['brand.name'].en }, { name: 'name_ar', label: 'Product name (AR)', value: settings.settings['brand.name'].ar }], onSubmit: async (v) => { await put('/admin/settings', { 'brand.theme': { primary: v.primary || null, secondary: v.secondary || null, accent: v.accent || null }, 'brand.name': { en: v.name_en, ar: v.name_ar } }); toast('Saved – reload to apply'); } }));
    actions(el, { approve: async (x) => { await post(`/admin/brand-assets/${x.id}/approve`); reload(); } });
  },

  async settings(el, { ctx }) {
    const { settings: s } = await get('/admin/settings');
    el.innerHTML = String(html`<h1>System settings</h1><div class="card" id="f"></div><p class="small muted">Security settings can only be changed by the platform owner.</p>`);
    el.querySelector('#f').append(form({
      fields: [{ name: 'streaming.enabled', label: 'Streaming enabled', type: 'checkbox', value: s['streaming.enabled'] },
        { name: 'donations.page_enabled', label: 'Show Donate page (only once the collecting entity, regulator permissions and payment channels are verified)', type: 'checkbox', value: s['donations.page_enabled'] }, { name: 'results.verification', label: 'Result verification', type: 'select', required: true, value: s['results.verification'], options: [['admin', 'Administrator verifies every result']] },
        { name: 'notifications.max_per_hour', label: 'Max notifications per user per hour', type: 'number', value: s['notifications.max_per_hour'] }, { name: 'privacy.minor_age', label: 'Age of majority (minor protections apply below)', type: 'number', value: s['privacy.minor_age'] },
        { name: 'privacy.retention_days_deleted_accounts', label: 'Retention after account deletion (days)', type: 'number', value: s['privacy.retention_days_deleted_accounts'] },
        ...(ctx.user.role === 'super_admin' ? [{ name: 'security.admin_mfa_required', label: 'Require MFA for administrators', type: 'checkbox', value: s['security.admin_mfa_required'] }] : [])],
      onSubmit: async (v) => { await put('/admin/settings', v); toast('Saved'); },
    }));
  },

  async audit(el, { ctx }) {
    const qs = new URLSearchParams(location.search);
    const list = await get(`/admin/audit?${qs}`);
    el.innerHTML = String(html`<h1>Audit log</h1><form class="row" id="f"><input name="action" placeholder="Action prefix (e.g. result.)" value="${qs.get('action') || ''}"><input name="entity_type" placeholder="Entity type" value="${qs.get('entity_type') || ''}"><input name="actor" placeholder="Actor email" value="${qs.get('actor') || ''}"><button class="btn">Filter</button></form>
      <div class="card">${table(list, [{ label: 'When', render: (l) => d(l.created_at) }, { label: 'Actor', key: 'actor' }, { label: 'Action', render: (l) => html`<code>${l.action}</code>` }, { label: 'Entity', render: (l) => (l.entity_type ? `${l.entity_type} #${l.entity_id ?? ''}` : '') }, { label: 'Details', render: (l) => html`<span class="small muted">${(l.details || '').slice(0, 160)}</span>` }, { label: 'IP', key: 'ip' }])}</div>`);
    el.querySelector('#f').addEventListener('submit', (e) => { e.preventDefault(); const p = new URLSearchParams([...new FormData(e.target)].filter(([, v]) => v)); ctx.navigate(`/admin/audit?${p}`); });
  },
};

function articleForm(a, onSubmit) {
  return form({
    fields: [
      { name: 'category', label: 'Category', type: 'select', required: true, value: a.category, options: ['breaking', 'transfer_official', 'transfer_rumor', 'injury', 'preview', 'report', 'tournament', 'interview', 'results', 'bifa_official', 'general'].map((c) => [c, t(`cat_${c}`)]) },
      { name: 'verification', label: 'Verification', type: 'select', value: a.verification, options: [['official', 'Official source'], ['confirmed', 'Confirmed (multiple reliable)'], ['unverified', 'Unverified'], ['rumor', 'Rumour']] },
      { name: 'sport', label: 'Sport code', value: a.sport }, { name: 'title_en', label: 'Title (EN)', required: true, value: a.title_en }, { name: 'title_ar', label: 'Title (AR)', required: true, value: a.title_ar, dir: 'rtl' },
      { name: 'summary_en', label: 'Summary (EN)', type: 'textarea', required: true, value: a.summary_en }, { name: 'summary_ar', label: 'Summary (AR)', type: 'textarea', required: true, value: a.summary_ar },
      { name: 'body_en', label: 'Body (EN)', type: 'textarea', value: a.body_en }, { name: 'body_ar', label: 'Body (AR)', type: 'textarea', value: a.body_ar },
      { name: 'image_path', label: 'Image URL (licensed)', value: a.image_path }, { name: 'image_credit', label: 'Image credit (required with image)', value: a.image_credit }, { name: 'video_url', label: 'Video URL', type: 'url', value: a.video_url },
      { name: 'tags', label: 'Tags (teams, athletes, competitions)', type: 'csv', value: a.tags || [] },
      ...(a.id ? [] : [{ name: 'sources', label: 'Sources JSON [{"name":"…","url":"…","primary":true}]', type: 'json' }]),
    ],
    onSubmit,
  });
}

async function articleEditor(el, id, reload, isAdmin) {
  const a = await get(`/admin/news/articles/${id}`);
  el.innerHTML = String(html`<p class="small"><a href="/admin/news" data-link>← News</a></p><h1>${a.title_en}</h1>
    <div class="row">${badge(a.status)}${badge(a.verification)}<span class="badge">${a.origin}</span>${a.ai_model ? html`<span class="small muted">${a.ai_model}</span>` : ''}</div>
    <div class="row card"><button class="btn primary" data-action="publish">${a.status === 'published' ? 'Republish' : 'Approve & publish'}</button><button class="btn" data-action="suspend">Suspend</button><button class="btn" data-action="correct">Add correction</button>${a.status === 'review' ? html`<button class="btn" data-action="reject">Reject</button>` : ''}${isAdmin ? html`<button class="btn danger" data-action="remove">Remove</button>` : ''}</div>
    ${a.sources.length ? html`<div class="card"><h3>Sources</h3>${a.sources.map((s) => html`<p><a href="${s.url}" target="_blank" rel="noopener">${s.source_name}</a>${s.is_primary ? ' (primary)' : ''}</p>`)}</div>` : ''}
    <div class="card" id="f"></div>
    <div class="card"><h3>Editorial history</h3>${table(a.log, [{ label: 'When', render: (l) => d(l.created_at) }, { label: 'By', render: (l) => l.actor || 'AI pipeline' }, { label: 'Action', key: 'action' }, { label: 'Details', render: (l) => html`<span class="small muted">${(l.details || '').slice(0, 200)}</span>` }])}</div>`);
  el.querySelector('#f').append(articleForm(a, async (v) => { await put(`/admin/news/articles/${id}`, v); toast('Saved'); reload(); }));
  actions(el, {
    publish: async () => { await post(`/admin/news/articles/${id}/publish`); reload(); },
    suspend: async () => { await post(`/admin/news/articles/${id}/suspend`); reload(); },
    reject: async () => { await post(`/admin/news/articles/${id}/reject`); reload(); },
    remove: async () => { if (confirm('Remove article?')) { await post(`/admin/news/articles/${id}/remove`); reload(); } },
    correct: async () => {
      const en = prompt('Correction note (English)'); if (!en) return;
      const ar = prompt('Correction note (Arabic)'); if (!ar) return;
      const v = prompt('New verification (official / confirmed / unverified / rumor) – leave blank to keep', '');
      await post(`/admin/news/articles/${id}/correct`, { note_en: en, note_ar: ar, verification: v || undefined });
      reload();
    },
  });
}

async function tournamentDetail(el, id, reload, ctx) {
  const tour = await get(`/admin/tournaments/${id}`);
  const [regs, matches, conflicts, refs] = await Promise.all([get(`/admin/tournaments/${id}/registrations`), get(`/admin/tournaments/${id}/matches`), get(`/admin/tournaments/${id}/conflicts`), get('/admin/referees')]);
  const tab = new URLSearchParams(location.search).get('tab') || 'setup';
  const tabs = [['setup', 'Setup & categories'], ['registrations', `Registrations (${regs.filter((r) => r.status === 'pending').length} pending)`], ['draws', 'Draws'], ['schedule', `Schedule${conflicts.length ? ` ⚠${conflicts.length}` : ''}`]];
  const statuses = ['draft', 'published', 'registration_open', 'registration_closed', 'in_progress', 'completed', 'cancelled'];
  el.innerHTML = String(html`<p class="small"><a href="/admin/tournaments" data-link>← Tournaments</a> · <a href="/tournaments/${id}" data-link>Public page</a></p>
    <div class="spread"><h1>${tour.name}</h1><div class="row">${badge(tour.status)}<select id="st">${statuses.map((s) => html`<option ${s === tour.status ? raw('selected') : ''}>${s}</option>`)}</select><button class="btn sm" data-action="status">Set status</button></div></div>
    <p class="muted small">${tour.sport} · ${tour.starts_on} → ${tour.ends_on} · registration ${tour.registration_opens} → ${tour.registration_closes} · ${tour.is_official ? 'Official (ranking)' : 'Non-ranking'}</p>
    <div class="tabs">${tabs.map(([k, l]) => html`<a href="/admin/tournaments/${id}?tab=${k}" data-link aria-selected="${tab === k}">${l}</a>`)}</div><div id="tab"></div>`);
  const T = el.querySelector('#tab');
  actions(el, { status: async () => { await post(`/admin/tournaments/${id}/status`, { status: el.querySelector('#st').value }); reload(); } });

  if (tab === 'setup') {
    T.innerHTML = String(html`<section class="card"><h3>Competition areas (courts, mats, rings)</h3><div class="pills">${tour.areas.map((a) => html`<span class="pill">${a.name} <small class="muted">#${a.id}</small> <button class="btn sm" data-action="delarea" data-id="${a.id}">✕</button></span>`)}</div><div id="area"></div></section>
      <section class="card"><h3>Categories</h3>${table(tour.divisions, [{ label: 'Name', key: 'name' }, { label: 'Type', key: 'participant_type' }, { label: 'G', key: 'gender' }, { label: 'Age', render: (x) => `${x.age_min ?? ''}–${x.age_max ?? ''}` }, { label: 'Weight', render: (x) => `${x.weight_min ?? ''}–${x.weight_max ?? ''}` }, { label: 'Belts', render: (x) => (x.belt_levels || []).join(', ') }, { label: 'Format', key: 'format' }, { label: 'Approved', key: 'approved', num: true }, { label: 'Pending', key: 'pending', num: true }, { label: 'Draw', render: (x) => badge(x.draw_status) }, { label: '', render: (x) => (x.draw_status === 'none' && !x.approved && !x.pending ? html`<button class="btn sm" data-action="deldiv" data-id="${x.id}">✕</button>` : '') }])}
        <details><summary><strong>+ Add category</strong></summary><div id="div" style="margin-top:12px"></div></details></section>`);
    T.querySelector('#area').append(form({ fields: [{ name: 'name', label: 'Area name', required: true, placeholder: 'Mat 1' }, { name: 'kind', label: 'Kind', type: 'select', options: ['court', 'mat', 'ring', 'pool', 'pitch', 'track', 'cage'].map((x) => [x, x]) }], submit: '+ Add', onSubmit: async (v) => { await post(`/admin/tournaments/${id}/areas`, v); reload(); } }));
    T.querySelector('#div').append(form({
      fields: [{ name: 'name', label: 'Name (EN)', required: true, placeholder: 'Senior Men -68kg' }, { name: 'name_ar', label: 'Name (AR)', dir: 'rtl' }, { name: 'participant_type', label: 'Participants', type: 'select', required: true, options: [['individual', 'Individual'], ['team', 'Team']] }, { name: 'gender', label: 'Gender', type: 'select', options: [['M', 'Men'], ['F', 'Women'], ['X', 'Mixed']] },
        { name: 'age_min', label: 'Min age', type: 'number' }, { name: 'age_max', label: 'Max age', type: 'number' }, { name: 'weight_min', label: 'Min weight kg', type: 'number', step: '0.1' }, { name: 'weight_max', label: 'Max weight kg', type: 'number', step: '0.1' }, { name: 'belt_levels', label: 'Eligible belts / skill levels', type: 'csv' },
        { name: 'max_participants', label: 'Max participants', type: 'number' }, { name: 'format', label: 'Format', type: 'select', required: true, options: tour.supported_formats.map((f) => [f, f.replace(/_/g, ' ')]) }, { name: 'format_config', label: 'Format options JSON e.g. {"third_place":true,"group_size":4,"advance":2}', type: 'json' },
        { name: 'seeding', label: 'Seeding', type: 'select', options: [['auto', 'Auto (ranking if available, else random)'], ['random', 'Random'], ['ranking', 'Ranking']] }, { name: 'separate_same_org', label: 'Avoid early same-organization matches', type: 'checkbox', value: true }, { name: 'match_minutes', label: 'Slot length (min)', type: 'number', value: 10 }, { name: 'rest_minutes', label: 'Minimum rest (min)', type: 'number', value: 20 }],
      submit: t('create'),
      onSubmit: async (v) => { await post(`/admin/tournaments/${id}/divisions`, v); reload(); },
    }));
    actions(T, { delarea: async (x) => { await api(`/admin/areas/${x.id}`, { method: 'DELETE' }); reload(); }, deldiv: async (x) => { await api(`/admin/divisions/${x.id}`, { method: 'DELETE' }); reload(); } });
  }

  if (tab === 'registrations') {
    T.innerHTML = String(html`<div class="row" style="margin-bottom:8px"><button class="btn primary" data-action="bulk" data-s="approved">Approve selected</button><button class="btn" data-action="bulk" data-s="rejected">Reject selected</button><label class="row small"><input type="checkbox" id="all"> select all pending</label></div>
      <div class="card">${table(regs, [{ label: '', render: (r) => (r.status === 'pending' ? html`<input type="checkbox" class="sel" value="${r.id}">` : '') }, { label: 'Category', key: 'division' }, { label: 'Athlete / team', render: (r) => html`${r.athlete || r.team}<div class="small muted">${r.athlete_code || ''}</div>` }, { label: 'Org', key: 'org' }, { label: 'G', key: 'gender' }, { label: 'DOB', key: 'date_of_birth' }, { label: 'kg', key: 'weight_kg', num: true }, { label: 'Belt', key: 'belt' }, { label: 'Payment', key: 'payment_status' }, { label: 'Status', render: (r) => badge(r.status) }])}</div>`);
    T.querySelector('#all').addEventListener('change', (e) => T.querySelectorAll('.sel').forEach((c) => { c.checked = e.target.checked; }));
    actions(T, { bulk: async (x) => { const ids = [...T.querySelectorAll('.sel:checked')].map((c) => Number(c.value)); if (!ids.length) return; const r = await post('/admin/registrations/decision', { ids, status: x.s }); toast(`${r.updated} updated`); reload(); } });
  }

  if (tab === 'draws') {
    const parts = await Promise.all(tour.divisions.map(async (dv) => {
      const pv = dv.draw_status !== 'none' ? await get(`/public/divisions/${dv.id}`) : null;
      const entries = dv.draw_status === 'generated' ? await get(`/admin/divisions/${dv.id}/entries`) : [];
      const first = pv?.matches.filter((m) => (m.round === 1 && ['main', 'knockout'].includes(m.stage)) || m.stage === 'group' || m.stage === 'heat') || [];
      return html`<section class="card"><div class="spread"><h3>${dv.name}</h3><div class="row">${badge(dv.draw_status)}<span class="small muted">${dv.approved} approved · ${dv.format.replace(/_/g, ' ')}</span></div></div>
        <div class="row">${['none', 'generated'].includes(dv.draw_status) ? html`<button class="btn" data-action="gen" data-id="${dv.id}">${dv.draw_status === 'none' ? 'Generate draw' : 'Regenerate'}</button>` : ''}
          ${dv.draw_status === 'generated' ? html`<button class="btn primary" data-action="draw" data-id="${dv.id}" data-a="approve">Approve</button>` : ''}
          ${dv.draw_status === 'approved' ? html`<button class="btn primary" data-action="draw" data-id="${dv.id}" data-a="publish">Publish to organizations & public</button><button class="btn" data-action="draw" data-id="${dv.id}" data-a="reopen">Reopen for edits</button>` : ''}</div>
        ${first.length ? html`<div class="table-wrap" style="margin-top:8px">${table(first, [{ label: 'Stage', render: (m) => `${m.stage}${m.group_label ? ' ' + m.group_label : ''} R${m.round}/${m.position}` }, { label: 'A', render: (m) => m.a?.name || m.a?.placeholder || (m.is_bye ? 'BYE' : '') }, { label: 'B', render: (m) => m.b?.name || m.b?.placeholder || (m.is_bye ? 'BYE' : '') }, { label: 'Heat lanes', render: (m) => (m.lanes ? m.lanes.map((l) => `L${l.lane} ${l.name}`).join(', ') : '') }])}</div>` : ''}
        ${entries.length ? html`<div class="row" style="margin-top:8px"><span class="small">Adjust: swap</span><select data-sw1="${dv.id}">${entries.map((e) => html`<option value="${e.regId}">${e.name} (${e.org})</option>`)}</select><span class="small">with</span><select data-sw2="${dv.id}">${entries.map((e) => html`<option value="${e.regId}">${e.name} (${e.org})</option>`)}</select><button class="btn sm" data-action="swap" data-id="${dv.id}">Swap</button></div>` : ''}</section>`;
    }));
    T.innerHTML = String(html`<p class="small muted">Draws are generated from approved registrations: ranking seeding when BIFA Plus ranking points exist (otherwise random), automatic byes to top seeds, and same-organization separation. Review, adjust, approve, then publish.</p>${parts}`);
    actions(T, {
      gen: async (x) => { const r = await post(`/admin/divisions/${x.id}/draw`); toast(`Draw generated: ${JSON.stringify(r)}`); reload(); },
      draw: async (x) => { await post(`/admin/divisions/${x.id}/draw/${x.a}`); reload(); },
      swap: async (x) => { await post(`/admin/divisions/${x.id}/draw/swap`, { reg_a: Number(T.querySelector(`[data-sw1="${x.id}"]`).value), reg_b: Number(T.querySelector(`[data-sw2="${x.id}"]`).value) }); reload(); },
    });
  }

  if (tab === 'schedule') {
    T.innerHTML = String(html`<div class="row" style="margin-bottom:8px"><button class="btn primary" data-action="sched">Generate schedule</button><button class="btn" data-action="refs">Auto-assign referees</button></div>
      ${conflicts.length ? html`<div class="setup"><strong>${conflicts.length} conflict(s)</strong>${conflicts.map((c) => html`<p class="small">${c.type.replace(/_/g, ' ')} – matches ${c.matches.join(', ')}</p>`)}</div>` : html`<p class="small"><span class="badge ok">No conflicts</span></p>`}
      <div class="card">${table(matches, [{ label: '#', key: 'id' }, { label: 'When (UTC)', render: (m) => html`<input type="datetime-local" data-when="${m.id}" value="${m.scheduled_at ? m.scheduled_at.slice(0, 16) : ''}">` }, { label: 'Area', render: (m) => html`<select data-area="${m.id}"><option value=""></option>${tour.areas.map((a) => html`<option value="${a.id}" ${a.id === m.area_id ? raw('selected') : ''}>${a.name}</option>`)}</select>` }, { label: 'Category', key: 'division' }, { label: 'Match', render: (m) => `${m.a || 'TBD'} v ${m.b || 'TBD'}` }, { label: 'Referee', render: (m) => html`<select data-ref="${m.id}"><option value=""></option>${refs.filter((r) => r.active).map((r) => html`<option value="${r.user_id}" ${r.user_id === m.referee_user_id ? raw('selected') : ''}>${r.display_name}</option>`)}</select>` }, { label: 'Status', render: (m) => badge(m.status) }, { label: '', render: (m) => html`<button class="btn sm" data-action="save" data-id="${m.id}">Save</button>` }])}</div>`);
    actions(T, {
      sched: async () => { const r = await post(`/admin/tournaments/${id}/schedule`); toast(`Scheduled ${r.scheduled}, unscheduled ${r.unscheduled.length}, conflicts ${r.conflicts.length}`); reload(); },
      refs: async () => { const r = await post(`/admin/tournaments/${id}/assign-referees`); toast(`Assigned ${r.assigned}`); reload(); },
      save: async (x) => { const w = T.querySelector(`[data-when="${x.id}"]`).value; const a = T.querySelector(`[data-area="${x.id}"]`).value; const rf = T.querySelector(`[data-ref="${x.id}"]`).value; await put(`/admin/matches/${x.id}`, { scheduled_at: w ? `${w}:00Z` : undefined, area_id: a ? Number(a) : undefined, referee_user_id: rf ? Number(rf) : undefined }); toast('Saved'); },
    });
  }
  void ctx; void getLang;
}
