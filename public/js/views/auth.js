import { post, html, form } from '../core.js';
import { t, L } from '../i18n.js';

export async function render(main, { mode, query }, ctx) {
  const next = query.next && query.next.startsWith('/') && !query.next.startsWith('//') ? query.next : '/my';
  main.innerHTML = '<div style="max-width:440px;margin:24px auto" class="card stack" id="box"></div>';
  const box = main.querySelector('#box');

  if (mode === 'mfa') {
    if (!ctx.user) return ctx.navigate('/login', true);
    if (ctx.user.mfa_enabled) {
      box.innerHTML = String(html`<h1>${t('mfa_title')}</h1>`);
      box.append(form({ fields: [{ name: 'code', label: t('mfa_code'), required: true, autocomplete: 'one-time-code', dir: 'ltr' }], submit: t('submit'), onSubmit: async (v) => { await post('/auth/mfa/verify', v); await ctx.refreshUser(); ctx.navigate(next); } }));
    } else {
      const s = await post('/auth/mfa/setup');
      box.innerHTML = String(html`<h1>${t('mfa_title')}</h1><p class="small">${t('mfa_enroll_help')}</p><p><code style="font-size:1.1rem;word-break:break-all" dir="ltr">${s.secret}</code></p><p class="small muted"><a href="${s.otpauth}">Open in authenticator app</a></p>`);
      box.append(form({ fields: [{ name: 'code', label: t('mfa_code'), required: true, autocomplete: 'one-time-code', dir: 'ltr' }], submit: t('submit'), onSubmit: async (v) => { await post('/auth/mfa/enable', v); await ctx.refreshUser(); ctx.navigate(next); } }));
    }
    return;
  }

  const isLogin = mode === 'login';
  box.innerHTML = String(html`<h1>${isLogin ? t('sign_in') : t('sign_up')}</h1>`);
  const fields = isLogin
    ? [{ name: 'email', label: t('email'), type: 'email', required: true, autocomplete: 'email', dir: 'ltr' }, { name: 'password', label: t('password'), type: 'password', required: true, autocomplete: 'current-password' }]
    : [{ name: 'display_name', label: t('display_name'), required: true, autocomplete: 'name' }, { name: 'email', label: t('email'), type: 'email', required: true, autocomplete: 'email', dir: 'ltr' }, { name: 'password', label: `${t('password')} (10+, letters & digits)`, type: 'password', required: true, autocomplete: 'new-password' }];
  box.append(form({
    fields,
    submit: isLogin ? t('sign_in') : t('sign_up'),
    onSubmit: async (v) => {
      const r = await post(isLogin ? '/auth/login' : '/auth/register', isLogin ? v : { ...v, locale: document.documentElement.lang });
      await ctx.refreshUser();
      if (r.mfa === 'challenge' || r.mfa === 'enroll') return ctx.navigate(`/mfa?next=${encodeURIComponent(next)}`);
      ctx.navigate(next);
    },
  }));
  box.insertAdjacentHTML('beforeend', String(isLogin
    ? html`<p class="small">${L('No account?', 'ليس لديك حساب؟')} <a href="/register?next=${encodeURIComponent(next)}" data-link>${t('sign_up')}</a></p>`
    : html`<p class="small">${L('Clubs, schools, universities and academies: create an account, then register your organization here:', 'الأندية والمدارس والجامعات والأكاديميات: أنشئ حسابًا ثم سجّل مؤسستك من هنا:')} <a href="/org" data-link>${t('org_apply')}</a></p>`));
}
