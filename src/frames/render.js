// Builds one slide (picture or video inside its frame). Used by the screen and by the phone previews.
import { BADGE, isFrame } from './frames.js';

const hasRtl = (s) => /[֐-׿؀-ۿ]/.test(s || '');

export function buildSlide({ frame, kind, src, caption, lang, video }) {
  const id = isFrame(frame) ? frame : 'none';
  const slide = document.createElement('div');
  slide.className = 'slide fr-' + id;
  slide.style.setProperty('--img', kind === 'image' && src ? 'url("' + src + '")' : 'none');

  const bg = document.createElement('div');
  bg.className = 'fr-bg';
  slide.appendChild(bg);

  const box = document.createElement('div');
  box.className = 'fr-box';
  const media = document.createElement('div');
  media.className = 'fr-media';
  let el;
  if (kind === 'video') {
    el = video || document.createElement('video');
    el.playsInline = true;
    el.setAttribute('playsinline', '');
    if (src && !video) el.src = src;
  } else {
    el = document.createElement('img');
    el.alt = '';
    el.decoding = 'async';
    if (src) el.src = src;
  }
  media.appendChild(el);
  box.appendChild(media);

  const capText = String(caption || '').trim();
  if (capText) {
    const cap = document.createElement('div');
    cap.className = 'fr-cap';
    cap.dir = hasRtl(capText) ? 'rtl' : 'ltr';
    cap.textContent = capText;
    box.appendChild(cap);
    slide.classList.add('has-cap');
  }
  slide.appendChild(box);

  if (BADGE[id]) {
    const b = document.createElement('div');
    b.className = 'fr-badge';
    b.textContent = BADGE[id][lang] || BADGE[id].en;
    slide.appendChild(b);
  }
  return { slide, media: el };
}
