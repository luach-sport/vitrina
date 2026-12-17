// The "connect a phone" screen: big code, three steps, QR code that opens the app with the code filled in.
import QRCode from 'qrcode';
import { h, clear } from '../core/dom.js';
import { t, LANGS, getLang } from '../i18n/index.js';
import { SITE, APP_URL, PAIR_MINUTES } from '../config/app.js';

const qrUrl = (code) => APP_URL + '#connect=' + code;

async function qr(code, size) {
  const c = h('canvas.qr');
  try { await QRCode.toCanvas(c, qrUrl(code), { width: size, margin: 1, color: { dark: '#101326', light: '#ffffff' } }); } catch (e) { /* no QR */ }
  return c;
}
const spaced = (code) => String(code || '').replace(/(\d{3})(\d{3})/, '$1 $2');

export async function renderPairing(el, code, onLang) {
  clear(el);
  el.appendChild(h('div.pair',
    h('div.pair-brand', h('img', { src: '../icon.svg', alt: '' }), h('span', 'Vitrina')),
    h('h1', t('pTitle')),
    h('div.pair-row',
      h('ol.pair-steps',
        h('li', t('pStep1')),
        h('li', t('pStep2')),
        h('li', t('pStep3'), h('div.pair-code', code ? spaced(code) : '······'))
      ),
      h('div.pair-qr', await qr(code, 260))
    ),
    h('p.pair-small', t('pValid', { n: PAIR_MINUTES })),
    h('p.pair-small', t('pGetApp'), ' ', h('bdi', { dir: 'ltr' }, h('b', SITE.replace('https://', '')))),
    h('div.pair-langs', LANGS.map((l) => h('button', { class: l.id === getLang() ? 'on' : '', onclick: () => onLang(l.id) }, l.name)))
  ));
}

// Small box in the corner while another phone is being connected.
export async function renderCornerCode(el, code) {
  clear(el);
  if (!code) { el.hidden = true; return; }
  el.hidden = false;
  el.appendChild(h('div', t('pCodeCorner')));
  el.appendChild(h('div.corner-code', spaced(code)));
  el.appendChild(await qr(code, 120));
}
