// Referee scoring console. Optimistic local state using the SAME scoring engine as the server
// (/js/shared/scoring.js), an offline queue persisted in localStorage, idempotent sync by
// client_event_id, and optimistic-concurrency conflict detection (expected_version).
import { get, post, html, toast, errMsg, subscribe } from '../core.js';
import { t } from '../i18n.js';
import { scoreboard, clockText } from './match.js';
import { engineFor } from '../shared/scoring.js';

const qKey = (id) => `bp_queue_${id}`;
const loadQ = (id) => { try { return JSON.parse(localStorage.getItem(qKey(id)) || '[]'); } catch { return []; } };
const saveQ = (id, q) => { try { localStorage.setItem(qKey(id), JSON.stringify(q)); } catch {} };
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

export async function render(main, { id }, ctx) {
  if (!ctx.user) return ctx.navigate(`/login?next=/referee/${id}`, true);
  let m = await get(`/referee/matches/${id}`);
  let serverVersion = m.version;
  let queue = loadQ(id);
  let syncing = false;
  const eng = engineFor(m.engine);
  const cfg = m.sport_config;

  // Local optimistic state = server state + queued events applied with the shared engine.
  const localState = () => {
    let s = m.state || { ...eng.init(cfg), ...(m.lanes ? { lanes: m.lanes.map((l) => ({ regId: l.regId, lane: l.lane })) } : {}) };
    for (const ev of queue) {
      if (ev.type === 'undo') continue;
      try { s = eng.apply(s, { type: ev.type, ...ev.payload }, cfg, ev.ts); } catch { /* server will reject; shown after sync */ }
    }
    return s;
  };

  function view() {
    const s = localState();
    const r = eng.result(s, cfg, { allowDraw: m.stage === 'group' });
    const preview = { ...m, state: s, score: { a: r.score_a, b: r.score_b }, summary: r.summary, status: s.status === 'finished' ? 'finished' : m.status };
    return html`<p class="small"><a href="/referee" data-link>← ${t('referee')}</a> · ${m.tournament} – ${m.division}</p>
      ${scoreboard(preview)}
      <div class="spread small" style="margin:8px 0"><span>${navigator.onLine ? '🟢 online' : '🔴 offline'} · v${serverVersion}</span><span class="queue">${queue.length ? `${t('offline_queue')}: ${queue.length}` : t('synced')}</span></div>
      <div class="row" style="margin-bottom:12px">
        ${btn('start', {}, t('start'))}${btn(s.clock?.running ? 'clock_stop' : 'clock_start', {}, s.clock?.running ? '⏸ Clock' : '▶ Clock')}
        ${btn(s.status === 'paused' ? 'resume' : 'pause', {}, s.status === 'paused' ? t('resume') : t('pause'))}
        ${!['sets', 'timed'].includes(m.engine) ? btn('next_period', {}, t('next_period')) : ''}
        ${m.engine === 'judo' ? btn('golden_score', {}, 'Golden score') : ''}
        <button class="btn" data-ev="undo">↶ ${t('undo')}</button>
      </div>
      ${pad(s)}
      <details class="card" style="margin-top:12px"><summary>Decision (KO / submission / DSQ / walkover)</summary>
        <div class="row" style="margin-top:8px"><select id="dec-method">${['KO', 'TKO', 'RSC', 'SUB', 'DSQ', 'WO', 'ABD', 'DEC'].map((x) => html`<option>${x}</option>`)}</select>${btn('decision', { side: 'a', method: '?' }, `${m.a?.name || 'A'} wins`)}${btn('decision', { side: 'b', method: '?' }, `${m.b?.name || 'B'} wins`)}</div></details>
      <div class="row" style="margin-top:16px">${btn('end', {}, t('end_match'), 'danger')}<button class="btn primary" data-submit ${!(s.status === 'finished' && r.decided) || queue.length ? 'disabled' : ''}>${t('submit_result')}</button></div>
      <h3>Event log</h3><ol class="small muted" reversed>${m.events.slice(0, 15).map((e) => html`<li>#${e.seq} ${e.type} ${JSON.stringify(e.payload)} <span>(${e.source})</span></li>`)}</ol>`;
  }
  const btn = (type, payload, label, cls = '') => html`<button class="btn ${cls}" data-ev="${type}" data-p='${JSON.stringify(payload)}'>${label}</button>`;
  const both = (render1) => html`<div class="ref-pad"><div class="col a"><h3>${m.a?.name || 'A'}</h3>${render1('a')}</div><div class="col b"><h3>${m.b?.name || 'B'}</h3>${render1('b')}</div></div>`;

  function pad(s) {
    switch (m.engine) {
      case 'goals': return both((sd) => html`${btn('goal', { side: sd }, '⚽ Goal')}${btn('card', { side: sd, color: 'yellow' }, '🟨')}${btn('card', { side: sd, color: 'red' }, '🟥')}${btn('shootout_kick', { side: sd, scored: true }, 'Pen ✓')}${btn('shootout_kick', { side: sd, scored: false }, 'Pen ✗')}`);
      case 'points_periods': return both((sd) => html`${(cfg.point_values || [1, 2, 3]).map((v) => btn('score', { side: sd, value: v }, `+${v}`))}${btn('foul', { side: sd }, 'Foul')}`);
      case 'sets': return both((sd) => html`${btn('point', { side: sd }, `+1 ${t('score')}`)}`);
      case 'combat_points': return both((sd) => html`${Object.entries(cfg.point_values || {}).map(([k, v]) => btn('score', { side: sd, technique: k }, `${k} (${v})`))}${btn('penalty', { side: sd }, `⚠ ${t('penalty')}`)}`);
      case 'combat_rounds':
        if (s.mode === 'judges') return html`<div class="card"><p class="small">Round ${s.rounds.length} – enter each judge's card (${cfg.point_values.join('/')})</p>
          ${Array.from({ length: cfg.judges }, (_, i) => html`<div class="row" data-judge="${i + 1}"><strong>J${i + 1}</strong><select class="ja">${cfg.point_values.map((v) => html`<option>${v}</option>`)}</select><select class="jb">${cfg.point_values.map((v) => html`<option>${v}</option>`)}</select><button class="btn sm" data-card="${i + 1}">Save</button></div>`)}
          </div>${both((sd) => btn('penalty', { side: sd }, `⚠ ${t('penalty')}`))}`;
        return both((sd) => html`${(cfg.point_values || []).map((v) => btn('score', { side: sd, value: v }, `+${v}`))}${btn('penalty', { side: sd }, `⚠ ${cfg.penalty || t('penalty')}`)}`);
      case 'judo': return both((sd) => html`${btn('score', { side: sd, kind: 'waza-ari' }, 'Waza-ari')}${btn('score', { side: sd, kind: 'ippon' }, 'Ippon')}${btn('penalty', { side: sd }, 'Shido')}`);
      case 'runs': return html`<div class="card"><div class="row">${[0, 1, 2, 3, 4, 6].map((r) => btn('ball', { runs: r }, String(r)))}${btn('ball', { runs: 0, extra: 'wide' }, 'Wide')}${btn('ball', { runs: 0, extra: 'no_ball' }, 'No ball')}${btn('ball', { runs: 0, wicket: true }, 'Wicket')}${btn('end_innings', {}, 'End innings')}</div>
        <div class="row" style="margin-top:8px"><span class="small">Batting first:</span>${btn('set_batting', { side: 'a' }, m.a?.name || 'A')}${btn('set_batting', { side: 'b' }, m.b?.name || 'B')}</div></div>`;
      case 'timed': return html`<div class="card">${(m.lanes || []).map((l) => html`<div class="row" data-lane="${l.regId}" style="padding:6px 0"><strong style="width:50px">L${l.lane}</strong><span style="flex:1">${l.name}</span><input class="tm" placeholder="mm:ss.hh" style="width:120px" dir="ltr"><button class="btn sm" data-time="${l.regId}">Save</button>${btn('dq', { regId: l.regId }, 'DQ', 'sm')}${btn('dns', { regId: l.regId }, 'DNS', 'sm')}</div>`)}</div>`;
      default: return '';
    }
  }

  function draw() { main.innerHTML = String(view()); }

  function enqueue(type, payload) {
    const ev = { client_event_id: uuid(), type, payload, ts: Date.now(), client_ts: new Date().toISOString() };
    queue.push(ev);
    saveQ(id, queue);
    draw();
    sync();
  }

  async function sync() {
    if (syncing || !queue.length || !navigator.onLine) return;
    syncing = true;
    try {
      const batch = queue.map((e, i) => ({ client_event_id: e.client_event_id, type: e.type, payload: e.payload, client_ts: e.client_ts, ...(i === 0 ? { expected_version: serverVersion } : {}) }));
      const res = batch.length === 1 ? { results: [await post(`/referee/matches/${id}/events`, batch[0]).then((r) => ({ ok: true, ...r })).catch((e) => ({ ok: false, error: e.code, details: e.details }))] } : await post(`/referee/matches/${id}/events`, { events: batch });
      for (const r of res.results) {
        const ev = queue[0];
        if (!r.ok) {
          if (r.error === 'version_conflict') {
            // Another device/scorer changed the match: refresh authoritative state, keep our queue for review.
            toast('Score changed on another device – review the scoreboard before continuing. Your pending entries were kept.', true);
            m = await get(`/referee/matches/${id}`);
            serverVersion = m.version;
            if (!confirm(`Apply your ${queue.length} pending entr${queue.length === 1 ? 'y' : 'ies'} on top of the latest score?`)) { queue = []; saveQ(id, queue); }
          } else {
            toast(`Rejected: ${r.error}`, true);
            queue.shift();
          }
          break;
        }
        queue.shift();
        serverVersion = r.version;
        if (!r.duplicate) m.state = r.state;
        m.status = r.status || m.status;
        void ev;
      }
      saveQ(id, queue);
      m = { ...(await get(`/referee/matches/${id}`)) };
      serverVersion = m.version;
    } catch (e) {
      if (e.status && e.status < 500) toast(errMsg(e), true);
    } finally {
      syncing = false;
      draw();
      if (queue.length && navigator.onLine) setTimeout(sync, 1500);
    }
  }

  main.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.ev) {
      let payload = JSON.parse(b.dataset.p || '{}');
      if (b.dataset.ev === 'decision') payload = { ...payload, method: main.querySelector('#dec-method').value };
      if (b.dataset.ev === 'undo' && queue.length) { queue.pop(); saveQ(id, queue); draw(); return; } // still local: just drop it
      if (b.dataset.ev === 'end' && !confirm(t('end_match') + '?')) return;
      enqueue(b.dataset.ev, payload);
    } else if (b.dataset.card) {
      const row = b.closest('[data-judge]');
      enqueue('judge_card', { judge: Number(b.dataset.card), a: Number(row.querySelector('.ja').value), b: Number(row.querySelector('.jb').value) });
    } else if (b.dataset.time) {
      const v = b.closest('[data-lane]').querySelector('.tm').value.trim();
      const mm = v.match(/^(?:(\d+):)?(\d+(?:\.\d+)?)$/);
      if (!mm) return toast('Format mm:ss.hh', true);
      enqueue('time', { regId: Number(b.dataset.time), time_ms: Math.round(((Number(mm[1] || 0) * 60) + Number(mm[2])) * 1000) });
    } else if ('submit' in b.dataset) {
      try { await post(`/referee/matches/${id}/submit`); toast(t('submitted')); ctx.navigate('/referee'); } catch (err) { toast(errMsg(err), true); }
    }
  });

  draw();
  sync();
  const online = () => { draw(); sync(); };
  window.addEventListener('online', online);
  window.addEventListener('offline', draw);
  const tick = setInterval(() => { const c = main.querySelector('[data-clock]'); const s = localState(); if (c && s.clock?.running) c.textContent = clockText(s, cfg); }, 250);
  const unsub = subscribe(`match:${id}`, async (msg) => {
    if (msg.type === 'score' && msg.data.version > serverVersion && !queue.length && !syncing) { m = await get(`/referee/matches/${id}`); serverVersion = m.version; draw(); }
  });
  return () => { window.removeEventListener('online', online); window.removeEventListener('offline', draw); clearInterval(tick); unsub(); };
}
