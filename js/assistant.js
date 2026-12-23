// BIFA+ assistant: floating chat window. Shown only when the server has the assistant switched on
// and an API key configured (config.features.assistant); the key itself never reaches the browser.
import { post, esc, ApiError } from './core.js';
import { L, getLang } from './i18n.js';

const KEY = 'bp_chat';
const load = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) || []; } catch { return []; } };
const save = (m) => { try { sessionStorage.setItem(KEY, JSON.stringify(m.slice(-30))); } catch {} };
let messages = load();
let busy = false;
let root;

// Minimal, safe formatting: escape first, then links, bold and simple lists.
function format(text) {
  const inline = (s) => esc(s)
    .replace(/\[([^\]]+)\]\((\/[^\s)]*|https:\/\/[^\s)]+)\)/g, (_, t, u) => (u.startsWith('/')
      ? `<a href="${u}" data-link>${t}</a>`
      : `<a href="${u}" target="_blank" rel="noopener nofollow">${t} ↗</a>`))
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  const out = [];
  let list = null;
  for (const line of String(text).split('\n')) {
    const m = line.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)$/);
    if (m) { (list ??= []).push(`<li>${inline(m[1])}</li>`); continue; }
    if (list) { out.push(`<ul>${list.join('')}</ul>`); list = null; }
    if (line.trim()) out.push(`<p>${inline(line)}</p>`);
  }
  if (list) out.push(`<ul>${list.join('')}</ul>`);
  return out.join('');
}

const SUGGEST = () => [
  L('What is BIFA+?', 'ما هي بيفا بلس؟'),
  L('Who is the founder?', 'من هو المؤسس؟'),
  L('Latest BIFA news', 'آخر أخبار بيفا'),
  L('How can I join?', 'كيف يمكنني الانضمام؟'),
];

function renderLog() {
  const log = root.querySelector('.ai-log');
  const hello = `<div class="ai-msg bot">${format(L('Hello! I’m the BIFA+ assistant. Ask me about BIFA+, its member countries, programmes, tournaments or the latest news.', 'مرحبًا! أنا مساعد بيفا بلس. اسألني عن بيفا بلس ودولها الأعضاء وبرامجها وبطولاتها وآخر الأخبار.'))}</div>`;
  const chips = messages.length ? '' : `<div class="ai-chips">${SUGGEST().map((s) => `<button type="button" class="chip" data-ask="${esc(s)}">${esc(s)}</button>`).join('')}</div>`;
  log.innerHTML = hello + chips + messages.map((m) => `<div class="ai-msg ${m.role === 'user' ? 'me' : 'bot'}">${m.role === 'user' ? `<p>${esc(m.content)}</p>` : format(m.content)}</div>`).join('')
    + (busy ? `<div class="ai-msg bot ai-typing" aria-label="${esc(L('Thinking…', 'جارٍ التفكير…'))}"><i></i><i></i><i></i></div>` : '');
  log.scrollTop = log.scrollHeight;
}

function labels() {
  if (!root) return;
  root.querySelector('.ai-fab').setAttribute('aria-label', L('Ask the BIFA+ assistant', 'اسأل مساعد بيفا بلس'));
  root.querySelector('.ai-fab span').textContent = L('Ask BIFA+', 'اسأل بيفا بلس');
  root.querySelector('.ai-title').textContent = L('BIFA+ assistant', 'مساعد بيفا بلس');
  root.querySelector('.ai-sub').textContent = L('AI answers can contain mistakes. Please don’t share personal information.', 'قد تحتوي إجابات الذكاء الاصطناعي على أخطاء. يُرجى عدم مشاركة معلومات شخصية.');
  root.querySelector('.ai-input').placeholder = L('Type your question…', 'اكتب سؤالك…');
  root.querySelector('.ai-send').setAttribute('aria-label', L('Send', 'إرسال'));
  root.querySelector('.ai-clear').textContent = L('New chat', 'محادثة جديدة');
  root.querySelector('.ai-close').setAttribute('aria-label', L('Close', 'إغلاق'));
  if (!root.querySelector('.ai-panel').hidden) renderLog();
}
export const updateAssistantLang = labels;

async function ask(text) {
  text = text.trim().slice(0, 2000);
  if (!text || busy) return;
  messages.push({ role: 'user', content: text });
  busy = true; save(messages); renderLog();
  try {
    const r = await post('/public/assistant', { lang: getLang(), messages });
    messages.push({ role: 'assistant', content: r.reply });
  } catch (e) {
    messages.pop();
    const msg = e instanceof ApiError && e.status === 429
      ? L('The assistant is busy right now. Please try again in a few minutes.', 'المساعد مشغول حاليًا. يُرجى المحاولة بعد بضع دقائق.')
      : L('Sorry, the assistant could not answer just now. Please try again.', 'عذرًا، تعذّر على المساعد الإجابة الآن. يُرجى المحاولة مرة أخرى.');
    root.querySelector('.ai-input').value = text;
    busy = false; renderLog();
    root.querySelector('.ai-log').insertAdjacentHTML('beforeend', `<div class="ai-msg bot ai-err"><p>${esc(msg)}</p></div>`);
    return;
  }
  busy = false; save(messages); renderLog();
}

export function mountAssistant(config) {
  if (!config?.features?.assistant || root) return;
  root = document.createElement('div');
  root.className = 'ai';
  root.innerHTML = `<button type="button" class="ai-fab" aria-expanded="false"><b aria-hidden="true">✦</b><span></span></button>
    <section class="ai-panel card" role="dialog" aria-modal="false" hidden>
      <header class="ai-head"><div><strong class="ai-title"></strong><p class="ai-sub"></p></div>
        <button type="button" class="ai-clear"></button><button type="button" class="icon-btn ai-close">✕</button></header>
      <div class="ai-log" aria-live="polite"></div>
      <form class="ai-form"><textarea class="ai-input" rows="1" maxlength="2000" required></textarea><button class="btn ai-send" type="submit">➤</button></form>
    </section>`;
  document.body.append(root);
  const panel = root.querySelector('.ai-panel'), fab = root.querySelector('.ai-fab'), input = root.querySelector('.ai-input');
  const open = (on) => { panel.hidden = !on; fab.setAttribute('aria-expanded', String(on)); root.classList.toggle('open', on); if (on) { renderLog(); input.focus(); } };
  fab.addEventListener('click', () => open(panel.hidden));
  root.querySelector('.ai-close').addEventListener('click', () => open(false));
  root.querySelector('.ai-clear').addEventListener('click', () => { if (busy) return; messages = []; save(messages); renderLog(); input.focus(); });
  root.querySelector('.ai-form').addEventListener('submit', (e) => { e.preventDefault(); const v = input.value; input.value = ''; ask(v); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); root.querySelector('.ai-form').requestSubmit(); } });
  root.querySelector('.ai-log').addEventListener('click', (e) => {
    const c = e.target.closest('[data-ask]'); if (c) ask(c.dataset.ask);
    if (e.target.closest('a[data-link]') && innerWidth < 700) open(false);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) open(false); });
  labels();
}
