// Ideas and problems → the developer's e-mail (same Apps Script as the other Itzko apps).
// If there's no internet the message waits in an outbox and is sent later.
import { h } from '../../core/dom.js';
import { t } from '../../i18n/index.js';
import { FEEDBACK_URL, FEEDBACK_KEY, FEEDBACK_APP, VERSION, BUILD } from '../../config/app.js';
import { load, save } from '../../core/store.js';
import { sheet, toast, field, seg } from '../ui.js';
import { isNative } from '../updates.js';

const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(s || '').trim());

async function send(m) {
  const body = {
    key: FEEDBACK_KEY, app: FEEDBACK_APP, name: m.name, email: m.email, type: m.type, message: m.message,
    when: new Date(m.ts).toLocaleString('he-IL'), version: 'Vitrina ' + VERSION + ' (' + (BUILD || 'dev') + ')',
    device: isNative() ? 'Android' : 'Web'
  };
  const r = await fetch(FEEDBACK_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' });
  let d = {};
  try { d = await r.json(); } catch (e) { /* opaque */ }
  if (!(r.ok && d.ok !== false)) throw new Error(d.error || 'http ' + r.status);
}

export async function flushOutbox() {
  const box = load('outbox', []);
  if (!box.length || !navigator.onLine) return;
  const left = [];
  for (const m of box) { try { await send(m); } catch (e) { left.push(m); } }
  save('outbox', left);
}

export function feedbackSheet() {
  const me = load('me', {});
  let type = 'idea';
  sheet(t('feedback'), (body, close) => {
    const name = h('input', { value: me.name || '', autocomplete: 'name' });
    const email = h('input', { type: 'email', value: me.email || '', autocomplete: 'email', dir: 'ltr' });
    const msg = h('textarea', { rows: 5 });
    const err = h('p.err', { hidden: true });
    const btn = h('button.btn.primary.full', { onclick: submit }, t('fbSend'));
    body.append(field(t('fbName'), name), field(t('fbEmail'), email),
      field(t('fbType'), seg([['idea', 'fbIdea'], ['bug', 'fbBug'], ['other', 'fbOther']].map(([v, k]) => ({ v, label: t(k) })), type, (v) => { type = v; })),
      field(t('fbMessage'), msg), err, btn);
    async function submit() {
      const m = { name: name.value.trim(), email: email.value.trim(), type, message: msg.value.trim(), ts: Date.now() };
      const e = m.name.length < 2 ? 'fbErrName' : !isEmail(m.email) ? 'fbErrEmail' : m.message.length < 5 ? 'fbErrMsg' : '';
      if (e) { err.textContent = t(e); err.hidden = false; return; }
      save('me', { name: m.name, email: m.email });
      btn.disabled = true;
      try { await send(m); toast(t('fbSent')); }
      catch (x) { save('outbox', [...load('outbox', []), m]); toast(t('fbQueued')); }
      close();
    }
  });
}
