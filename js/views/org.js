// Organization portal (clubs, schools, universities, academies).
import { get, post, put, api, html, form, table, actions, toast, errMsg } from '../core.js';
import { t, fmtDate, getLang, L } from '../i18n.js';

const TABS = ['overview', 'athletes', 'teams', 'coaches', 'registrations', 'transfers'];

export async function render(main, { tab = 'overview' }, ctx) {
  if (!ctx.user) return ctx.navigate('/login?next=/org', true);
  const { organization: org } = await get('/org/mine');
  const sports = await get('/public/sports');
  const sportOpts = sports.map((s) => [s.code, L(s.name_en, s.name_ar)]);

  if (!org) {
    main.innerHTML = String(html`<h1>${t('org_apply')}</h1><p class="muted">Clubs, schools, universities and academies must be approved by the BIFA Plus administrator before registering athletes for official competitions.</p><div class="card" id="f"></div>`);
    main.querySelector('#f').append(form({
      fields: [
        { name: 'name', label: 'Organization name (English)', required: true }, { name: 'name_ar', label: 'Organization name (Arabic)', dir: 'rtl' },
        { name: 'type', label: 'Type', type: 'select', required: true, options: [['club', 'Club'], ['school', 'School'], ['university', 'University'], ['academy', 'Academy'], ['other', 'Other']] },
        { name: 'emirate', label: 'Emirate', type: 'select', options: ['Abu Dhabi', 'Dubai', 'Sharjah', 'Ajman', 'Umm Al Quwain', 'Ras Al Khaimah', 'Fujairah'].map((e) => [e, e]) },
        { name: 'license_no', label: 'Trade / sports licence number' }, { name: 'contact_email', label: t('email'), type: 'email', required: true }, { name: 'contact_phone', label: 'Phone', type: 'tel' },
        { name: 'sports', label: 'Sports (codes, comma separated)', type: 'csv', placeholder: 'taekwondo, karate, football' },
      ],
      submit: t('apply'),
      onSubmit: async (v) => { await post('/org/apply', v); await ctx.refreshUser(); ctx.navigate('/org', true); },
    }));
    return;
  }
  if (org.status !== 'approved') {
    main.innerHTML = String(html`<h1>${org.name}</h1><div class="setup"><strong>${org.status === 'pending' ? t('org_pending') : `Status: ${org.status}`}</strong>${org.review_note ? html`<p>${org.review_note}</p>` : ''}</div>`);
    return;
  }
  if (ctx.user.role !== 'org_admin' && !['admin', 'super_admin'].includes(ctx.user.role)) {
    main.innerHTML = String(html`<div class="setup">Your organization was approved. Please sign out and sign in again to activate your organization dashboard.</div>`);
    return;
  }

  const head = html`<div class="spread"><h1>${org.name}</h1><span class="badge ok">Approved</span></div><div class="tabs">${TABS.map((k) => html`<a href="/org/${k}" data-link aria-selected="${tab === k}">${t(k === 'overview' ? 'org_portal' : k)}</a>`)}</div>`;
  const reload = () => ctx.navigate(location.pathname, true);

  if (tab === 'overview') {
    const o = await get('/org/overview');
    const medals = Object.fromEntries(o.medals.map((m) => [m.medal, m.n]));
    main.innerHTML = String(html`${head}<div class="grid cols-4">
      <div class="card kpi"><span class="v">${o.athletes}</span><span class="l">${t('athletes')}</span></div>
      <div class="card kpi"><span class="v">${o.teams}</span><span class="l">${t('teams')}</span></div>
      <div class="card kpi"><span class="v">${o.coaches}</span><span class="l">${t('coaches')}</span></div>
      <div class="card kpi"><span class="v">🥇${medals.gold || 0} 🥈${medals.silver || 0} 🥉${medals.bronze || 0}</span><span class="l">${t('medals')}</span></div></div>
      <h2>${t('schedule')}</h2><div class="card">${table(o.upcoming, [{ label: '', render: (m) => (m.scheduled_at ? fmtDate(m.scheduled_at, { dateStyle: 'short', timeStyle: 'short' }) : '—') }, { label: t('tournaments'), key: 'tournament' }, { label: t('divisions'), key: 'division' }, { label: '', key: 'area' }, { label: '', render: (m) => html`<a href="/match/${m.id}" data-link>→</a>` }])}</div>
      <h2>${t('results')}</h2><div class="card">${table(o.results, [{ label: t('tournaments'), key: 'tournament' }, { label: t('divisions'), key: 'division' }, { label: '', render: (r) => (r.winner_reg === r.reg ? html`<span class="badge ok">W</span>` : html`<span class="badge">L</span>`) }, { label: '', key: 'result_summary' }])}</div>
      <h2>${t('rankings')}</h2><div class="card">${table(o.ranking_points, [{ label: 'Sport', key: 'sport' }, { label: t('points'), key: 'points', num: true }])}</div>`);
    return;
  }

  if (tab === 'athletes') {
    const list = await get('/org/athletes');
    main.innerHTML = String(html`${head}<details class="card"><summary><strong>+ Register athlete</strong></summary><div id="add" style="margin-top:12px"></div></details>
      <div class="card" style="margin-top:12px">${table(list, [
        { label: 'ID', key: 'athlete_code' }, { label: t('athlete'), render: (a) => html`<a href="/athletes/${a.id}" data-link>${a.first_name} ${a.last_name}</a>` },
        { label: 'DOB', key: 'date_of_birth' }, { label: 'Sport', key: 'primary_sport' }, { label: 'kg', key: 'weight_kg', num: true }, { label: 'Belt', key: 'belt' },
        { label: 'Status', render: (a) => html`<span class="badge ${a.status === 'active' ? 'ok' : 'warn'}">${a.status.replace('_', ' ')}</span>` },
        { label: 'Docs', key: 'documents', num: true },
        { label: '', render: (a) => html`<button class="btn sm" data-action="doc" data-id="${a.id}">Upload document</button> <button class="btn sm" data-action="edit" data-id="${a.id}" data-w="${a.weight_kg ?? ''}" data-b="${a.belt ?? ''}">Edit</button>` },
      ])}</div>
      <p class="small muted">Registration documents are private: visible only to your organization and BIFA Plus administrators, never on public profiles. Minors require a guardian consent document before they can be entered into competitions.</p>`);
    main.querySelector('#add').append(form({
      fields: [
        { name: 'first_name', label: 'First name', required: true }, { name: 'last_name', label: 'Last name', required: true }, { name: 'name_ar', label: 'Name (Arabic)', dir: 'rtl' },
        { name: 'gender', label: 'Gender', type: 'select', required: true, options: [['M', 'Male'], ['F', 'Female']] }, { name: 'date_of_birth', label: 'Date of birth', type: 'date', required: true },
        { name: 'nationality', label: 'Nationality' }, { name: 'identity_document', label: 'Emirates ID / passport no. (stored hashed – duplicate check)' },
        { name: 'primary_sport', label: 'Sport', type: 'select', required: true, options: sportOpts }, { name: 'weight_kg', label: 'Weight (kg)', type: 'number', step: '0.1' },
        { name: 'belt', label: 'Belt / grade' }, { name: 'skill_level', label: 'Skill level' }, { name: 'public_profile', label: 'Public profile (adults only show full name)', type: 'checkbox', value: true },
      ],
      submit: t('create'),
      onSubmit: async (v) => {
        try {
          const r = await post('/org/athletes', v);
          toast(r.possible_duplicates.length ? `${r.athlete_code} created – pending duplicate review` : `${r.athlete_code} created`);
          reload();
        } catch (e) {
          if (e.code === 'athlete_exists_request_transfer') throw new Error(`This athlete already has a BIFA Plus profile (${e.details.map((d) => d.athlete_code).join(', ')}). Request a transfer instead.`);
          throw e;
        }
      },
    }));
    actions(main, {
      doc: async (d) => {
        const inp = Object.assign(document.createElement('input'), { type: 'file', accept: 'application/pdf,image/jpeg,image/png' });
        const kind = prompt('Document type: id_card, passport, guardian_consent, medical', 'guardian_consent');
        if (!kind) return;
        inp.onchange = async () => {
          const fd = new FormData();
          fd.append('kind', kind);
          fd.append('file', inp.files[0]);
          try { await api(`/org/athletes/${d.id}/documents`, { method: 'POST', form: fd }); toast('Uploaded ✓'); reload(); } catch (e) { toast(errMsg(e), true); }
        };
        inp.click();
      },
      edit: async (d) => {
        const w = prompt('Weight (kg)', d.w);
        if (w === null) return;
        const b = prompt('Belt / grade', d.b);
        await put(`/org/athletes/${d.id}`, { weight_kg: w === '' ? undefined : Number(w), belt: b || undefined });
        reload();
      },
    });
    return;
  }

  if (tab === 'teams') {
    const [teams, athletes, coaches] = await Promise.all([get('/org/teams'), get('/org/athletes'), get('/org/coaches')]);
    main.innerHTML = String(html`${head}<details class="card"><summary><strong>+ Create team</strong></summary><div id="add" style="margin-top:12px"></div></details>
      <div class="grid cols-2" style="margin-top:12px">${teams.map((tm) => html`<section class="card"><div class="spread"><h3>${tm.name}</h3><span class="badge">${tm.sport}</span></div><p class="small muted">${tm.coach ? `Coach: ${tm.coach}` : ''} ${tm.age_group || ''}</p>
        <ul>${tm.members.map((m) => html`<li>${m.shirt_no ? `#${m.shirt_no} ` : ''}${m.first_name} ${m.last_name} <button class="btn sm" data-action="rm" data-team="${tm.id}" data-a="${m.id}">✕</button></li>`)}</ul>
        <form class="row" data-team="${tm.id}"><select name="athlete_id">${athletes.filter((a) => a.primary_sport === tm.sport && a.status === 'active').map((a) => html`<option value="${a.id}">${a.first_name} ${a.last_name}</option>`)}</select><input name="shirt_no" type="number" placeholder="#" style="width:70px"><button class="btn sm">Add</button></form></section>`)}</div>`);
    main.querySelector('#add').append(form({
      fields: [{ name: 'name', label: 'Team name', required: true }, { name: 'sport', label: 'Sport', type: 'select', required: true, options: sportOpts }, { name: 'gender', label: 'Gender', type: 'select', options: [['M', 'Men'], ['F', 'Women'], ['X', 'Mixed']] }, { name: 'age_group', label: 'Age group' }, { name: 'coach_id', label: 'Coach', type: 'select', options: coaches.map((c) => [c.id, c.full_name]) }],
      submit: t('create'),
      onSubmit: async (v) => { await post('/org/teams', { ...v, coach_id: v.coach_id ? Number(v.coach_id) : undefined }); reload(); },
    }));
    main.querySelectorAll('form[data-team]').forEach((f) => f.addEventListener('submit', async (e) => {
      e.preventDefault();
      try { await post(`/org/teams/${f.dataset.team}/members`, { athlete_id: Number(f.athlete_id.value), shirt_no: f.shirt_no.value ? Number(f.shirt_no.value) : undefined }); reload(); } catch (err) { toast(errMsg(err), true); }
    }));
    actions(main, { rm: async (d) => { await api(`/org/teams/${d.team}/members/${d.a}`, { method: 'DELETE' }); reload(); } });
    return;
  }

  if (tab === 'coaches') {
    const coaches = await get('/org/coaches');
    main.innerHTML = String(html`${head}<div class="card" id="add"></div><div class="card" style="margin-top:12px">${table(coaches, [{ label: 'Name', key: 'full_name' }, { label: 'Sport', key: 'sport' }, { label: 'Certification', key: 'certification' }, { label: t('email'), key: 'email' }, { label: '', render: (c) => html`<button class="btn sm danger" data-action="del" data-id="${c.id}">✕</button>` }])}</div>`);
    main.querySelector('#add').append(form({ fields: [{ name: 'full_name', label: 'Full name', required: true }, { name: 'sport', label: 'Sport', type: 'select', options: sportOpts }, { name: 'certification', label: 'Certification' }, { name: 'email', label: t('email'), type: 'email' }, { name: 'phone', label: 'Phone' }], submit: '+ Add coach', onSubmit: async (v) => { await post('/org/coaches', v); reload(); } }));
    actions(main, { del: async (d) => { if (confirm('Remove coach?')) { await api(`/org/coaches/${d.id}`, { method: 'DELETE' }); reload(); } } });
    return;
  }

  if (tab === 'registrations') {
    const [regs, tours, athletes, teams] = await Promise.all([get('/org/registrations'), get('/public/tournaments?status=registration_open'), get('/org/athletes'), get('/org/teams')]);
    const open = (await Promise.all(tours.map((x) => get(`/public/tournaments/${x.id}`)))).filter(Boolean);
    main.innerHTML = String(html`${head}<h2>Open for registration</h2>
      ${open.length ? open.map((tour) => html`<section class="card" style="margin-bottom:12px"><div class="spread"><h3>${tour.name}</h3><span class="small muted">Closes ${fmtDate(tour.registration_closes)}</span></div>
        ${tour.divisions.map((d) => html`<form class="row" data-div="${d.id}" style="padding:6px 0;border-bottom:1px solid var(--border)"><span style="flex:1;min-width:180px">${d.name} <span class="small muted">(${d.participants}${d.max_participants ? `/${d.max_participants}` : ''})</span></span>
          <select name="who">${d.participant_type === 'team' ? teams.filter((x) => x.sport === tour.sport).map((x) => html`<option value="team:${x.id}">${x.name}</option>`) : athletes.filter((a) => a.primary_sport === tour.sport && a.status === 'active').map((a) => html`<option value="athlete:${a.id}">${a.first_name} ${a.last_name}</option>`)}</select>
          <button class="btn sm primary">Register</button></form>`)}</section>`) : html`<div class="empty card">${t('no_data')}</div>`}
      <h2>${t('registrations')}</h2><div class="card">${table(regs, [{ label: t('tournaments'), key: 'tournament' }, { label: t('divisions'), key: 'division' }, { label: t('athlete'), render: (r) => r.athlete || r.team }, { label: 'Status', render: (r) => html`<span class="badge ${r.status === 'approved' ? 'ok' : r.status === 'rejected' ? 'warn' : ''}">${r.status}</span>` }, { label: '', render: (r) => (['pending', 'approved'].includes(r.status) ? html`<button class="btn sm" data-action="withdraw" data-id="${r.id}">Withdraw</button>` : '') }])}</div>`);
    main.querySelectorAll('form[data-div]').forEach((f) => f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const [kind, id] = f.who.value.split(':');
      try { await post('/org/registrations', { division_id: Number(f.dataset.div), [`${kind}_id`]: Number(id) }); toast('Submitted for approval ✓'); reload(); } catch (err) { toast(errMsg(err), true); }
    }));
    actions(main, { withdraw: async (d) => { if (confirm('Withdraw?')) { await post(`/org/registrations/${d.id}/withdraw`); reload(); } } });
    return;
  }

  // transfers
  const tr = await get('/org/transfers');
  main.innerHTML = String(html`${head}<div class="card"><p class="small muted">Request an athlete who already holds a BIFA Plus athlete ID. Their full history, medals and ranking points move with them; the administrator approves every transfer.</p><div id="add"></div></div>
    <div class="card" style="margin-top:12px">${table(tr, [{ label: 'ID', key: 'athlete_code' }, { label: t('athlete'), render: (x) => `${x.first_name} ${x.last_name}` }, { label: 'From', key: 'from_name' }, { label: 'To', key: 'to_name' }, { label: 'Status', render: (x) => html`<span class="badge">${x.status}</span>` }, { label: '', render: (x) => fmtDate(x.created_at + 'Z') }])}</div>`);
  main.querySelector('#add').append(form({ fields: [{ name: 'athlete_code', label: 'BIFA Plus athlete ID (BP-AE-…)', required: true, dir: 'ltr' }], submit: 'Request transfer', onSubmit: async (v) => { await post('/org/transfers', v); reload(); } }));
}
