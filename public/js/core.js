// API client, realtime client, safe HTML templating, forms & tables.
import { t } from './i18n.js';

export class ApiError extends Error {
  constructor(status, code, details, body) { super(code); this.status = status; this.code = code; this.details = details; this.body = body; }
}
export async function api(path, { method = 'GET', body, form } = {}) {
  const opts = { method, headers: { 'X-Requested-With': 'bifa' }, credentials: 'same-origin' };
  if (form) opts.body = form;
  else if (body !== undefined) { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body); }
  const r = await fetch('/api' + path, opts);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new ApiError(r.status, j.error || 'error', j.details, j);
  return j;
}
export const get = (p) => api(p);
export const post = (p, body) => api(p, { method: 'POST', body: body ?? {} });
export const put = (p, body) => api(p, { method: 'PUT', body });
export const del = (p) => api(p, { method: 'DELETE' });

// ── Realtime ──
const subs = new Map(); // channel -> Set<fn>
let ws, wsTimer, backoff = 1000;
function connect() {
  ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
  ws.onopen = () => { backoff = 1000; for (const ch of subs.keys()) if (!ch.startsWith('user:')) ws.send(JSON.stringify({ sub: ch })); };
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.type === 'hello') return;
    const ch = m.channel.startsWith('user:') ? 'user' : m.channel;
    subs.get(ch)?.forEach((fn) => fn(m));
  };
  ws.onclose = () => { clearTimeout(wsTimer); wsTimer = setTimeout(connect, (backoff = Math.min(backoff * 2, 30000))); };
}
export function subscribe(channel, fn) {
  if (!ws) connect();
  if (!subs.has(channel)) {
    subs.set(channel, new Set());
    if (ws.readyState === 1 && channel !== 'user') ws.send(JSON.stringify({ sub: channel }));
  }
  subs.get(channel).add(fn);
  return () => {
    subs.get(channel)?.delete(fn);
    if (!subs.get(channel)?.size) { subs.delete(channel); if (ws?.readyState === 1 && channel !== 'user') ws.send(JSON.stringify({ unsub: channel })); }
  };
}
export const reconnectRealtime = () => { try { ws?.close(); } catch {} };

// ── Safe templating: every interpolation is escaped unless wrapped in raw() ──
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = (s) => new Raw(s);
export function html(strings, ...vals) {
  let out = strings[0];
  vals.forEach((v, i) => {
    out += Array.isArray(v) ? v.map((x) => (x instanceof Raw ? x.s : esc(x))).join('') : v instanceof Raw ? v.s : v === false || v == null ? '' : esc(v);
    out += strings[i + 1];
  });
  return raw(out);
}
export const safeUrl = (u) => (/^(https?:)?\/\//i.test(u || '') || String(u || '').startsWith('/') ? u : '#');

export function toast(msg, err = false) {
  const el = document.createElement('div');
  el.className = `t${err ? ' err' : ''}`;
  el.textContent = msg;
  document.getElementById('toast').append(el);
  setTimeout(() => el.remove(), 4200);
}
export const errMsg = (e) => {
  if (e instanceof ApiError) return `${e.code.replace(/_/g, ' ')}${e.details ? ': ' + (typeof e.details === 'string' ? e.details.replace(/_/g, ' ') : Array.isArray(e.details) ? e.details.map((d) => (typeof d === 'object' ? d.reason || JSON.stringify(d) : d)).join(', ') : Object.entries(e.details).map(([k, v]) => `${k} ${typeof v === 'object' ? '' : v}`).join(', ')) : ''}`;
  return t('err_generic');
};

/**
 * Declarative form. fields: [{ name, label, type: text|email|password|number|date|datetime|select|textarea|checkbox|file|json, options:[[v,l]], required, value }]
 * onSubmit(values, formEl) may return a promise; errors are shown inline.
 */
export function form({ fields, submit = t('save'), onSubmit, cls = '' }) {
  const f = document.createElement('form');
  f.className = `form ${cls}`;
  f.noValidate = false;
  f.innerHTML = String(html`<div class="fields">${fields.map((fd) => raw(fieldHtml(fd)))}</div><div class="error-text" role="alert"></div><div class="row"><button class="btn primary" type="submit">${submit}</button></div>`);
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const values = {};
    for (const fd of fields) {
      const el = f.elements[fd.name];
      if (!el) continue;
      if (fd.type === 'checkbox') values[fd.name] = el.checked;
      else if (fd.type === 'file') values[fd.name] = el.files[0];
      else if (fd.type === 'number') values[fd.name] = el.value === '' ? undefined : Number(el.value);
      else if (fd.type === 'json' || fd.type === 'csv') {
        if (fd.type === 'csv') values[fd.name] = el.value ? el.value.split(',').map((s) => s.trim()).filter(Boolean) : undefined;
        else try { values[fd.name] = el.value ? JSON.parse(el.value) : undefined; } catch { f.querySelector('.error-text').textContent = `${fd.label}: invalid JSON`; return; }
      } else if (fd.type === 'datetime') values[fd.name] = el.value ? new Date(el.value).toISOString() : undefined;
      else values[fd.name] = el.value === '' ? undefined : el.value;
    }
    const btn = f.querySelector('button[type=submit]');
    btn.disabled = true;
    f.querySelector('.error-text').textContent = '';
    try { await onSubmit(values, f); } catch (err) { f.querySelector('.error-text').textContent = errMsg(err); } finally { btn.disabled = false; }
  });
  return f;
}
function fieldHtml(fd) {
  const req = fd.required ? 'required' : '';
  const v = fd.value ?? '';
  let input;
  switch (fd.type) {
    case 'select': input = html`<select name="${fd.name}" ${raw(req)}>${!fd.required ? raw('<option value=""></option>') : ''}${(fd.options || []).map(([ov, ol]) => html`<option value="${ov}" ${String(ov) === String(v) ? raw('selected') : ''}>${ol}</option>`)}</select>`; break;
    case 'textarea': input = html`<textarea name="${fd.name}" ${raw(req)}>${v}</textarea>`; break;
    case 'json': input = html`<textarea name="${fd.name}" spellcheck="false" placeholder='${fd.placeholder || ''}'>${typeof v === 'object' ? JSON.stringify(v, null, 2) : v}</textarea>`; break;
    case 'checkbox': return String(html`<label class="field row"><input type="checkbox" name="${fd.name}" ${v ? raw('checked') : ''}> ${fd.label}</label>`);
    case 'file': input = html`<input type="file" name="${fd.name}" accept="${fd.accept || ''}" ${raw(req)}>`; break;
    case 'datetime': input = html`<input type="datetime-local" name="${fd.name}" value="${v}" ${raw(req)}>`; break;
    case 'csv': input = html`<input type="text" name="${fd.name}" value="${Array.isArray(v) ? v.join(', ') : v}" placeholder="${fd.placeholder || 'a, b, c'}">`; break;
    default: input = html`<input type="${fd.type || 'text'}" name="${fd.name}" value="${v}" ${raw(req)} ${fd.step ? raw(`step="${fd.step}"`) : ''} placeholder="${fd.placeholder || ''}" autocomplete="${fd.autocomplete || 'off'}" dir="${fd.dir || 'auto'}">`;
  }
  return String(html`<label class="field">${fd.label}${fd.required ? ' *' : ''}${input}</label>`);
}

/** Table: cols [{ key, label, render?(row) → string|Raw, num? }] */
export function table(rows, cols, { empty = t('no_data') } = {}) {
  if (!rows?.length) return html`<div class="empty">${empty}</div>`;
  return html`<div class="table-wrap"><table><thead><tr>${cols.map((c) => html`<th class="${c.num ? 'num' : ''}">${c.label}</th>`)}</tr></thead>
    <tbody>${rows.map((r) => html`<tr>${cols.map((c) => html`<td class="${c.num ? 'num' : ''}">${c.render ? c.render(r) : r[c.key] ?? ''}</td>`)}</tr>`)}</tbody></table></div>`;
}

export const setupNotice = (title, body, env) => html`<div class="setup"><strong>${title}</strong><p>${body}</p>${env ? html`<p class="small muted">Configure: <code>${env}</code></p>` : ''}</div>`;

/** Wire up [data-action] buttons inside root to handlers map. */
export function actions(root, handlers) {
  root.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-action]');
    if (!b || !root.contains(b)) return;
    const fn = handlers[b.dataset.action];
    if (!fn) return;
    e.preventDefault();
    b.disabled = true;
    try { await fn(b.dataset, b); } catch (err) { toast(errMsg(err), true); } finally { b.disabled = false; }
  });
}
