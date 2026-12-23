import { get, html, safeUrl, toast } from '../core.js';
import { t, loc, fmtDate, getLang, L } from '../i18n.js';
import { verBadge } from './news.js';

export async function render(main, { slug }) {
  const a = await get(`/public/news/${slug}`);
  const body = loc(a, 'body');
  const embed = a.video_url && /^https:\/\//.test(a.video_url);
  main.innerHTML = String(html`<article class="article">
    <p class="small"><a href="/news?category=${a.category}" data-link>${t(`cat_${a.category}`)}</a></p>
    <h1>${loc(a, 'title')}</h1>
    <div class="row small muted">${verBadge(a.verification)}<span>${fmtDate(a.published_at, { dateStyle: 'long', timeStyle: 'short' })}</span>${a.updated_at && a.updated_at !== a.created_at ? html`<span>· updated ${fmtDate(a.updated_at, { dateStyle: 'medium', timeStyle: 'short' })}</span>` : ''}</div>
    ${a.correction_note_en ? html`<div class="correction" style="margin:12px 0"><strong>${t('correction')}:</strong> ${L(a.correction_note_en, a.correction_note_ar)} <span class="small muted">(${fmtDate(a.corrected_at, { dateStyle: 'medium', timeStyle: 'short' })})</span></div>` : ''}
    ${a.image_path ? html`<figure style="margin:16px 0"><img src="${safeUrl(a.image_path)}" alt="" style="border-radius:12px"><figcaption class="small muted">${a.image_credit || ''}</figcaption></figure>` : ''}
    <p class="lead">${loc(a, 'summary')}</p>
    ${body ? html`<div style="white-space:pre-wrap">${body}</div>` : ''}
    ${embed ? html`<p><a class="btn" href="${a.video_url}" target="_blank" rel="noopener">▶ Video</a></p>` : ''}
    ${a.origin === 'ai' ? html`<p class="small muted">${t('ai_note')}</p>` : ''}
    ${a.sources.length ? html`<h2>${t('sources')}</h2><ul class="sources">${a.sources.map((s) => html`<li><a href="${safeUrl(s.url)}" target="_blank" rel="noopener nofollow">${s.source_name}</a>${s.is_primary ? ' (original source)' : ''}</li>`)}</ul>` : ''}
    <p><button class="btn" id="share">↗ ${t('share')}</button></p>
  </article>`);
  main.querySelector('#share').addEventListener('click', async () => {
    const data = { title: loc(a, 'title'), url: location.href };
    if (navigator.share) { try { await navigator.share(data); } catch {} } else { await navigator.clipboard.writeText(location.href); toast('Link copied'); }
  });
}
