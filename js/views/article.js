import { get, html, safeUrl, toast } from '../core.js';
import { t, loc, fmtDate, getLang, L } from '../i18n.js';
import { verBadge } from './news.js';

// Arabic captions for the photo credits of the built-in official articles (server/services/officialNews.js).
const CREDIT_AR = {
  'Wang Min. Photo: bifa.ai': 'وانغ مين. الصورة: bifa.ai',
  'Dr. Salem Humaid Saif Al Mazini. Photo: BRICS Africa Festival brochure': 'الدكتور سالم حميد سيف المزيني. الصورة: كتيّب مهرجان بريكس أفريقيا',
};

export async function render(main, { slug }) {
  const a = await get(`/public/news/${slug}`);
  const body = loc(a, 'body');
  const embed = a.video_url && /^https:\/\//.test(a.video_url);
  main.innerHTML = String(html`<article class="article">
    <p class="small"><a href="/news?category=${a.category}" data-link>${t(`cat_${a.category}`)}</a></p>
    <h1>${loc(a, 'title')}</h1>
    <div class="row small muted">${verBadge(a.verification)}<span>${fmtDate(a.published_at, /^\d{4}-\d{2}-\d{2}$/.test(a.published_at || '') ? { dateStyle: 'long' } : { dateStyle: 'long', timeStyle: 'short' })}</span>${a.updated_at && a.updated_at !== a.created_at ? html`<span>· ${L('updated', 'حُدّث')} ${fmtDate(a.updated_at, { dateStyle: 'medium', timeStyle: 'short' })}</span>` : ''}</div>
    ${a.correction_note_en ? html`<div class="correction" style="margin:12px 0"><strong>${t('correction')}:</strong> ${L(a.correction_note_en, a.correction_note_ar)} <span class="small muted">(${fmtDate(a.corrected_at, { dateStyle: 'medium', timeStyle: 'short' })})</span></div>` : ''}
    ${a.image_path ? html`<figure style="margin:16px 0"><img src="${safeUrl(a.image_path)}" alt="" style="border-radius:12px"><figcaption class="small muted">${L(a.image_credit || '', CREDIT_AR[a.image_credit])}</figcaption></figure>` : ''}
    <p class="lead">${loc(a, 'summary')}</p>
    ${body ? html`<div style="white-space:pre-wrap">${body}</div>` : ''}
    ${embed ? html`<p><a class="btn" href="${a.video_url}" target="_blank" rel="noopener">▶ Video</a></p>` : ''}
    ${a.origin === 'ai' ? html`<p class="small muted">${t('ai_note')}</p>` : ''}
    ${a.sources.length ? html`<h2>${t('sources')}</h2><ul class="sources">${a.sources.map((s) => html`<li>${s.url ? html`<a href="${safeUrl(s.url)}" target="_blank" rel="noopener nofollow">${L(s.source_name)}</a>` : L(s.source_name)}${s.is_primary ? ` (${L('original source', 'المصدر الأصلي')})` : ''}</li>`)}</ul>` : ''}
    <p><button class="btn" id="share">↗ ${t('share')}</button></p>
  </article>`);
  main.querySelector('#share').addEventListener('click', async () => {
    const data = { title: loc(a, 'title'), url: location.href };
    if (navigator.share) { try { await navigator.share(data); } catch {} } else { await navigator.clipboard.writeText(location.href); toast(L('Link copied', 'تم نسخ الرابط')); }
  });
}
