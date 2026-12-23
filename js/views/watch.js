// Stream player: HLS (adaptive bitrate) via native playback or hls.js, live score overlay, court/mat switcher, pass purchase.
import { get, post, html, subscribe, toast, errMsg, ApiError } from '../core.js';
import { t, loc, fmtAED } from '../i18n.js';

let hlsLoaded;
const loadHls = () => (hlsLoaded ??= new Promise((res, rej) => {
  const s = document.createElement('script');
  s.src = 'https://cdnjs.cloudflare.com/ajax/libs/hls.js/1.5.13/hls.min.js';
  s.onload = () => res(window.Hls);
  s.onerror = rej;
  document.head.append(s);
}));

export async function render(main, { id }, ctx) {
  const all = await get('/public/streams');
  const s = all.find((x) => String(x.id) === String(id));
  if (!s) throw new ApiError(404, 'stream_not_found');
  const siblings = all.filter((x) => x.tournament_id && x.tournament_id === s.tournament_id && x.id !== s.id && x.kind === 'live');
  let hls, unsubMatch = () => {};

  main.innerHTML = String(html`<p class="small">${s.tournament ? html`<a href="/tournaments/${s.tournament_id}" data-link>← ${s.tournament}</a>` : ''}</p>
    <h1>${loc(s, 'title')}</h1>
    <div class="player"><video id="vid" controls playsinline></video><div class="overlay" id="ovl" hidden></div><div class="gate" id="gate"></div></div>
    ${siblings.length ? html`<h2>${t('courts')}</h2><div class="pills">${siblings.map((x) => html`<a class="pill" href="/live/${x.id}" data-link>${x.status === 'live' ? '● ' : ''}${x.area || loc(x, 'title')}</a>`)}</div>` : ''}`);
  const gate = main.querySelector('#gate');
  const video = main.querySelector('#vid');

  async function play() {
    if (!ctx.user) { gate.innerHTML = String(html`<div><p>${t('sign_in_to_watch')}</p><a class="btn primary" href="/login?next=/live/${s.id}" data-link>${t('sign_in')}</a></div>`); return; }
    let p;
    try { p = await get(`/me/streams/${s.id}/play`); } catch (e) {
      if (e.status === 402) {
        // Purchase flow (server-side pricing; admin-controlled).
        const r = e.body || { products: [] };
        gate.innerHTML = String(html`<div class="stack"><p>${t('paid')}</p>${r.products.map((pr) => html`<div><button class="btn primary" data-buy="${pr.id}">${t('buy_pass')}: ${loc(pr, 'name')} – ${fmtAED(pr.price_aed_fils)}</button></div>`)}
          <div class="row" style="justify-content:center"><input id="promo" placeholder="Promo code" style="max-width:160px"></div></div>`);
        gate.querySelectorAll('[data-buy]').forEach((b) => b.addEventListener('click', async () => {
          try {
            const o = await post('/me/checkout', { product_id: Number(b.dataset.buy), promo_code: gate.querySelector('#promo').value || undefined });
            if (o.status === 'redirect') location.href = o.url; else play();
          } catch (err) { toast(errMsg(err), true); }
        }));
        return;
      }
      gate.innerHTML = String(html`<p>${errMsg(e)}</p>`);
      return;
    }
    if (!p.playback_url) { gate.innerHTML = String(html`<p>${t('stream_waiting')}</p>`); return; }
    gate.hidden = true;
    if (video.canPlayType('application/vnd.apple.mpegurl')) video.src = p.playback_url;
    else {
      const Hls = await loadHls();
      hls = new Hls({ lowLatencyMode: true });
      hls.loadSource(p.playback_url);
      hls.attachMedia(video);
    }
    video.play().catch(() => {});
    if (p.match_id) {
      const ovl = main.querySelector('#ovl');
      const upd = async () => { const m = await get(`/public/matches/${p.match_id}`); ovl.hidden = false; ovl.textContent = `${m.a?.name || ''} ${m.score?.a ?? 0} – ${m.score?.b ?? 0} ${m.b?.name || ''}`; };
      upd();
      unsubMatch = subscribe(`match:${p.match_id}`, upd);
    }
  }
  await play();
  const unsub = subscribe(`stream:${s.id}`, () => { if (gate.hidden === false) play(); });
  return () => { hls?.destroy(); unsub(); unsubMatch(); };
}
