// Connecting a screen with the 6-digit code it shows (or from the QR code, already filled in).
import { h, clear } from '../../core/dom.js';
import { t } from '../../i18n/index.js';
import { S, setSetting } from '../state.js';
import { go } from '../router.js';
import { header } from './header.js';
import { toast, field } from '../ui.js';

export function connectView(view, preset) {
  clear(view);
  const input = h('input.code-input', { inputmode: 'numeric', maxlength: 6, autocomplete: 'one-time-code', placeholder: '••••••', value: preset || '' });
  const err = h('p.err', { hidden: true });
  const btn = h('button.btn.primary.big', { onclick: submit }, t('connect'));
  input.addEventListener('input', () => { input.value = input.value.replace(/\D/g, '').slice(0, 6); err.hidden = true; });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
  view.append(header(t('connectScreen')),
    h('main.page', h('h2.center', t('codeTitle')), input, err, h('p.hint.center', t('codeHint')), btn));
  setTimeout(() => input.focus(), 150);
  if (preset && preset.length === 6) setTimeout(submit, 300);

  async function submit() {
    const code = input.value;
    if (code.length !== 6) { err.textContent = t('codeShort'); err.hidden = false; return; }
    btn.disabled = true;
    try {
      const c = await S.api.getCode(code);
      if (!c || !c.sid || c.exp < Date.now()) throw new Error('bad');
      await S.api.claimScreen(c.sid, code);
      askName(c.sid);
    } catch (e) {
      console.warn(e);
      err.textContent = navigator.onLine ? t('codeBad') : t('noInternet');
      err.hidden = false;
    } finally { btn.disabled = false; }
  }

  function askName(sid) {
    clear(view);
    const name = h('input', { placeholder: t('namePh'), value: t('untitled') });
    const save = async () => {
      try { await setSetting(sid, 'name', name.value.trim() || t('untitled')); } catch (e) { /* name can be set later */ }
      go('s/' + sid, true);
    };
    view.append(header(t('connected')),
      h('main.page', h('div.big-check', '✓'), field(t('nameIt'), name), h('button.btn.primary.big', { onclick: save }, t('save'))));
    setTimeout(() => { name.focus(); name.select(); }, 150);
    toast(t('connected'));
  }
}
