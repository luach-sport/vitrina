// What the screen shows while the shop is closed: black, or a short message.
import { h, clear } from '../core/dom.js';
import { t } from '../i18n/index.js';

export function renderOff(el, reason, settings) {
  clear(el);
  el.hidden = !reason;
  if (!reason) return;
  el.className = 'off ' + (settings.offShow === 'message' ? 'msg' : 'black');
  if (settings.offShow !== 'message') return;
  const text = String(settings.offText || '').trim() || (reason === 'shabbat' ? t('shabbatShalom') : t('closedNow'));
  el.appendChild(h('div.off-text', text));
}
