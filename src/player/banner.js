// The moving text strip (sales, prices). Scrolls the way the text reads.
import { h, clear } from '../core/dom.js';

const SPEED = { slow: 60, mid: 100, fast: 160 }; // pixels per second
let last = '';

export function renderBanner(el, b) {
  const key = JSON.stringify(b);
  if (key === last) return;
  last = key;
  clear(el);
  const text = String(b.text || '').trim();
  el.hidden = !b.on || !text;
  if (el.hidden) return;
  el.className = 'banner theme-' + (b.theme || 'gold') + ' pos-' + (b.pos || 'bottom');
  const rtl = /[֐-׿]/.test(text);
  const line = text.replace(/\s*\n+\s*/g, '   •   ');
  const track = h('div.banner-track' + (rtl ? '.rtl' : ''));
  const unit = () => h('span.banner-unit', { dir: rtl ? 'rtl' : 'ltr' }, line);
  track.append(unit(), unit());
  el.appendChild(track);
  requestAnimationFrame(() => {
    const w = track.firstChild.offsetWidth || 800;
    track.style.animationDuration = Math.max(6, w / (SPEED[b.speed] || 100)) + 's';
  });
}
