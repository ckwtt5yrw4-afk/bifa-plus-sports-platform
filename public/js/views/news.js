import { get, html, subscribe, safeUrl } from '../core.js';
import { t, loc, fmtDate, getLang, L, locale } from '../i18n.js';
import { sportIcon } from './components.js';

const CATS = ['breaking', 'transfer_official', 'transfer_rumor', 'injury', 'preview', 'report', 'tournament', 'interview', 'results', 'bifa_official'];
export const verBadge = (v) => html`<span class="badge ${v === 'official' || v === 'confirmed' ? 'ok' : 'warn'}">${t(`v_${v}`)}</span>`;

export const newsCard = (a) => html`<a class="card news-card lift" href="/news/${a.slug}" data-link>
  ${a.image_path ? html`<div class="img"><img src="${safeUrl(a.image_path)}" alt="" loading="lazy"></div>` : html`<div class="img img-ph sport-${a.sport || 'other'}"><span>${sportIcon(a.sport)}</span></div>`}
  <div class="row small"><span class="badge">${t(`cat_${a.category}`)}</span>${verBadge(a.verification)}${a.corrected_at ? html`<span class="badge warn">${t('correction')}</span>` : ''}</div>
  <h3>${loc(a, 'title')}</h3>
  <p class="small muted">${loc(a, 'summary').slice(0, 180)}${loc(a, 'summary').length > 180 ? '…' : ''}</p>
  <p class="small muted">${fmtDate(a.published_at, (a.published_at || '').length === 10 ? { dateStyle: 'medium' } : { dateStyle: 'medium', timeStyle: 'short' })}${a.primary_source ? ` · ${L(a.primary_source)}` : ''}</p></a>`;

// Live headlines from the monitored feeds: headline + source + time, linking out to the publisher.
const ago = (iso) => {
  if (!iso) return '';
  const s = Math.round((Date.parse(iso.includes('T') ? iso : `${iso.replace(' ', 'T')}Z`) - Date.now()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(locale(), { numeric: 'auto' });
  for (const [u, n] of [['day', 86400], ['hour', 3600], ['minute', 60]]) if (Math.abs(s) >= n) return rtf.format(Math.round(s / n), u);
  return rtf.format(0, 'minute');
};
const TRUST = { official: ['Official source', 'مصدر رسمي'], reliable: ['News outlet', 'وسيلة إعلامية'], aggregator: ['Partner feed', 'مصدر شريك'] };
export function headlinesBlock(data, { limit = 12, more = false } = {}) {
  const items = (data?.items || []).slice(0, limit);
  if (!items.length && window.BP_STATIC) return ''; // static preview: no live feed, so no promise of one
  return html`<section class="headlines"><div class="section-head"><h2><span class="dot-live"></span>${L('Latest headlines', 'آخر العناوين')}</h2>${more ? html`<a href="/news" data-link class="small">${t('see_all')} →</a>` : ''}</div>
    <p class="small muted">${L('Checked automatically every few minutes from the publishers’ own feeds. Tap a headline to read the full story on the publisher’s site.', 'تُحدَّث تلقائيًا كل بضع دقائق من مصادر الناشرين مباشرة. اضغط على العنوان لقراءة الخبر كاملًا في موقع الناشر.')}${data?.last_checked ? html` · ${L('Last checked', 'آخر تحقق')} ${ago(data.last_checked)}` : ''}</p>
    ${items.length ? html`<ol class="card hl-list">${items.map((h) => html`<li><a href="${safeUrl(h.url)}" target="_blank" rel="noopener"><span class="hl-title">${h.title}</span>
        <span class="hl-meta"><strong>${h.source}</strong> · ${L(...(TRUST[h.trust_level] || TRUST.reliable))}${h.sources > 1 ? html` · ${L(`${h.sources} sources`, `${h.sources} مصادر`)}` : ''} · ${ago(h.published_at || h.created_at)} ↗</span></a></li>`)}</ol>`
      : html`<div class="card empty small">${L('Headlines will appear here within a few minutes of the server starting.', 'ستظهر العناوين هنا خلال دقائق من تشغيل الخادم.')}</div>`}</section>`;
}

export async function render(main, { query }) {
  const cat = query.category || '';
  const draw = async () => {
    const [items, heads] = await Promise.all([get(`/public/news?limit=40${cat ? `&category=${cat}` : ''}${query.sport ? `&sport=${query.sport}` : ''}`), get('/public/headlines?limit=30').catch(() => null)]);
    main.innerHTML = String(html`<h1>${t('nav_news')}</h1>
      <div class="pills" style="margin-bottom:16px"><a class="pill" href="/news" data-link aria-pressed="${!cat}">${t('news_all')}</a>${CATS.map((c) => html`<a class="pill" href="/news?category=${c}" data-link aria-pressed="${cat === c}">${t(`cat_${c}`)}</a>`)}</div>
      ${cat === 'transfer_rumor' ? html`<div class="setup small" style="margin-bottom:12px">${t('v_rumor')}</div>` : ''}
      ${items.length ? html`<div class="grid cols-3">${items.map(newsCard)}</div>` : ''}
      ${cat ? (items.length ? '' : html`<div class="empty card">${t('no_data')}</div>`) : headlinesBlock(heads, { limit: 30 })}`);
  };
  await draw();
  const iv = setInterval(draw, 5 * 60e3);
  const un = subscribe('news', () => draw());
  return () => { clearInterval(iv); un(); };
}
