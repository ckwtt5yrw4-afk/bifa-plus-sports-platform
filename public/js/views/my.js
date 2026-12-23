// My Sports: personalisation, feed, notifications, preferences, purchases, account & privacy.
import { get, post, put, del, api, html, form, table, actions, toast } from '../core.js';
import { t, getLang, fmtDate, fmtAED, L } from '../i18n.js';
import { newsCard } from './news.js';

const TABS = ['feed', 'notifications', 'settings', 'orders', 'account'];

export async function render(main, { tab = 'feed', query }, ctx) {
  if (!ctx.user) {
    main.innerHTML = String(html`<h1>${t('nav_my')}</h1><div class="card stack"><p>${t('my_sports_intro')}</p><div class="row"><a class="btn primary" href="/register" data-link>${t('sign_up')}</a><a class="btn" href="/login?next=/my" data-link>${t('sign_in')}</a></div></div>`);
    return;
  }
  const head = html`<h1>${t('nav_my')}</h1><div class="tabs">${TABS.map((k) => html`<a href="/my/${k}" data-link aria-selected="${tab === k}">${t({ feed: 'my_feed', notifications: 'notifications', settings: 'notif_prefs', orders: 'orders', account: 'account' }[k])}</a>`)}</div>`;
  if (query.status === 'success') toast('Payment received – your pass is active once confirmed by the payment provider.');

  if (tab === 'feed') {
    const [sports, feed] = await Promise.all([get('/public/sports'), get('/me/feed')]);
    const fset = new Set(feed.follows.map((f) => `${f.entity_type}:${f.entity_key}`));
    main.innerHTML = String(html`${head}
      <section class="card"><h2 style="margin-top:0">${t('choose_sports')}</h2><p class="small muted">${t('my_sports_intro')}</p>
        <div class="pills" style="flex-wrap:wrap">${sports.map((s) => html`<button class="pill" data-action="toggle" data-key="${s.code}" aria-pressed="${fset.has(`sport:${s.code}`)}">${L(s.name_en, s.name_ar)}</button>`)}</div>
        ${feed.follows.filter((f) => f.entity_type !== 'sport').length ? html`<h3>${t('my_follows')}</h3><div class="pills" style="flex-wrap:wrap">${feed.follows.filter((f) => f.entity_type !== 'sport').map((f) => html`<button class="pill" aria-pressed="true" data-action="unfollow" data-type="${f.entity_type}" data-key="${f.entity_key}">✕ ${f.label || f.entity_key}</button>`)}</div>` : ''}
        <form class="row" id="add-follow" style="margin-top:12px"><select name="type"><option value="ext_team">Club / team</option><option value="athlete">Athlete</option><option value="ext_competition">Competition</option></select><input name="key" placeholder="e.g. Al Ain, Real Madrid, UEFA Champions League" required style="flex:1;min-width:180px"><button class="btn">+ ${t('follow')}</button></form>
      </section>
      ${feed.tournaments.length ? html`<h2>${t('tournaments')}</h2><div class="pills">${feed.tournaments.map((x) => html`<a class="pill" href="/tournaments/${x.id}" data-link>${getLang() === 'ar' && x.name_ar ? x.name_ar : x.name} · ${fmtDate(x.starts_on)}</a>`)}</div>` : ''}
      <h2>${t('my_feed')}</h2>${feed.articles.length ? html`<div class="grid cols-3">${feed.articles.map(newsCard)}</div>` : html`<div class="empty card">${t('no_data')}</div>`}`);
    actions(main, {
      toggle: async (d, b) => {
        const on = b.getAttribute('aria-pressed') === 'true';
        if (on) await del(`/me/follows/sport/${d.key}`); else await post('/me/follows', { entity_type: 'sport', entity_key: d.key, label: b.textContent });
        b.setAttribute('aria-pressed', String(!on));
      },
      unfollow: async (d, b) => { await del(`/me/follows/${d.type}/${encodeURIComponent(d.key)}`); b.remove(); },
    });
    main.querySelector('#add-follow').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target;
      const key = f.key.value.trim().toLowerCase();
      await post('/me/follows', { entity_type: f.type.value, entity_key: key, label: f.key.value.trim() });
      ctx.navigate(location.pathname, true);
    });
    return;
  }

  if (tab === 'notifications') {
    const n = await get('/me/notifications');
    if (n.unread) post('/me/notifications/read').then(() => { document.getElementById('notif-dot').hidden = true; });
    main.innerHTML = String(html`${head}<div class="card list">${n.items.length ? n.items.map((x) => html`<a class="match" href="${x.link || '#'}" data-link style="grid-template-columns:1fr"><div><strong>${x.read_at ? '' : '● '}${x.title}</strong>${x.body ? html`<div class="small muted">${x.body}</div>` : ''}</div><div class="meta">${t(x.type)} · ${fmtDate(x.created_at + 'Z', { dateStyle: 'medium', timeStyle: 'short' })}</div></a>`) : html`<div class="empty">${t('no_data')}</div>`}</div>`);
    return;
  }

  if (tab === 'settings') {
    const { prefs, types } = await get('/me/notification-prefs');
    main.innerHTML = String(html`${head}<div class="card" id="prefs"></div>`);
    main.querySelector('#prefs').append(form({
      fields: [...types.filter((x) => !['org_status', 'registration_status', 'system'].includes(x)).map((k) => ({ name: k, label: k.replace(/_/g, ' '), type: 'checkbox', value: prefs[k] })), { name: 'push', label: 'Push notifications on this account', type: 'checkbox', value: prefs.push }],
      onSubmit: async (v) => { await put('/me/notification-prefs', v); toast(t('save') + ' ✓'); },
    }));
    if ('Notification' in window && Notification.permission === 'default') {
      const b = document.createElement('button');
      b.className = 'btn';
      b.textContent = 'Enable browser notifications';
      b.onclick = () => Notification.requestPermission();
      main.querySelector('#prefs').append(b);
    }
    return;
  }

  if (tab === 'orders') {
    const orders = await get('/me/orders');
    main.innerHTML = String(html`${head}<div class="card">${table(orders, [
      { label: '#', key: 'id' }, { label: 'Product', key: 'product' }, { label: 'Amount', render: (o) => fmtAED(o.amount_fils) }, { label: 'Channel', key: 'channel' },
      { label: 'Status', render: (o) => html`<span class="badge">${o.status}</span>` }, { label: '', render: (o) => fmtDate(o.created_at + 'Z') },
      { label: '', render: (o) => (o.status === 'paid' && o.channel === 'web' && o.amount_fils > 0 ? html`<button class="btn sm" data-action="refund" data-id="${o.id}">Request refund</button>` : '') },
    ])}</div>`);
    actions(main, { refund: async (d) => { const reason = prompt('Reason'); if (reason === null) return; await post(`/me/orders/${d.id}/refund-request`, { reason }); ctx.navigate(location.pathname, true); } });
    return;
  }

  // account
  main.innerHTML = String(html`${head}<div class="grid cols-2"><section class="card"><h2 style="margin-top:0">Password</h2><div id="pw"></div></section>
    <section class="card"><h2 style="margin-top:0">${t('mfa_title')}</h2><p class="small muted">${ctx.user.mfa_enabled ? 'Enabled ✓' : 'Not enabled'}</p>${ctx.user.mfa_enabled ? '' : html`<a class="btn" href="/mfa" data-link>Set up</a>`}</section>
    <section class="card"><h2 style="margin-top:0">${t('privacy')}</h2><p class="small muted">Your data is processed in line with the UAE Personal Data Protection Law. Download a copy or delete your account at any time. Purchase records are retained in de-identified form as required for financial record-keeping.</p>
      <div class="row"><a class="btn" href="/api/auth/export" download>${t('export_data')}</a><button class="btn danger" data-action="delete">${t('delete_account')}</button></div></section></div>`);
  main.querySelector('#pw').append(form({ fields: [{ name: 'current', label: 'Current password', type: 'password', required: true, autocomplete: 'current-password' }, { name: 'next', label: 'New password (min 10, letters + digits)', type: 'password', required: true, autocomplete: 'new-password' }], onSubmit: async (v, f) => { await post('/auth/password', v); f.reset(); toast('Password changed ✓'); } }));
  actions(main, { delete: async () => { if (!confirm('Permanently delete your account?')) return; await api('/auth/account', { method: 'DELETE' }); await ctx.refreshUser(); ctx.navigate('/'); } });
}
