// A small bar that appears when the mouse moves (hidden the rest of the time).
import { h, clear } from '../core/dom.js';
import { t } from '../i18n/index.js';

let hideTimer = null;
export function initToolbar(el, actions) {
  const show = () => {
    el.classList.add('show');
    document.body.classList.add('cursor');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => { el.classList.remove('show'); document.body.classList.remove('cursor'); }, 4000);
  };
  ['mousemove', 'mousedown', 'keydown', 'touchstart'].forEach((ev) => window.addEventListener(ev, show, { passive: true }));
  renderToolbar(el, actions, '');
}

export function renderToolbar(el, actions, status) {
  clear(el);
  el.append(
    h('button', { onclick: actions.add }, '＋ ', t('pAddFiles')),
    h('button', { onclick: actions.pair }, t('pPairPhone')),
    h('button', { onclick: actions.full }, t('pFullscreen')),
    h('span.tb-status', status || '')
  );
}
