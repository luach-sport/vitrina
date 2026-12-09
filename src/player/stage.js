// Shows one item at a time with a transition, inside its frame. Resolves when the item is done.
import { buildSlide } from '../frames/render.js';
import { urlOf } from './library.js';

const MAX_VIDEO_MS = 10 * 60e3;
let stage, current = null, soundBlocked = false, onSoundBlocked = () => {};

export function initStage(el, soundCb) { stage = el; onSoundBlocked = soundCb || onSoundBlocked; }
export const isSoundBlocked = () => soundBlocked;
export const unblockSound = () => { soundBlocked = false; };
export const currentId = () => (current ? current.id : null);

function swap(slide, transition) {
  slide.classList.add('enter', 't-' + transition);
  stage.appendChild(slide);
  const old = [...stage.children].filter((c) => c !== slide);
  requestAnimationFrame(() => requestAnimationFrame(() => slide.classList.remove('enter')));
  old.forEach((o) => {
    o.classList.add('leave', 't-' + transition);
    const v = o.querySelector('video');
    setTimeout(() => { if (v) { v.pause(); v.removeAttribute('src'); v.load(); } o.remove(); }, transition === 'none' ? 0 : 900);
  });
}

export function clearStage() {
  if (current) current.cancel();
  current = null;
  [...stage.children].forEach((c) => c.remove());
}

// show(item, ctx) → Promise that resolves when the picture's time is up or the video ended.
export function show(item, ctx) {
  if (current) current.cancel();
  const src = urlOf(item.id);
  const { slide, media } = buildSlide({ frame: item.frame || ctx.frame, kind: item.kind, src, caption: item.cap, lang: ctx.lang });
  if (item.w && item.h) slide.style.setProperty('--ar', (item.w / item.h).toFixed(4));
  let timer = null, done, cancelled = false, paused = false, left = 0, startedAt = 0;
  const p = new Promise((r) => { done = r; });
  const finish = () => { if (!cancelled) { cancelled = true; clearTimeout(timer); done(); } };

  const startTimer = (ms) => { left = ms; startedAt = Date.now(); timer = setTimeout(finish, ms); };
  if (item.kind === 'video') {
    media.muted = !ctx.sound || soundBlocked;
    media.onended = finish;
    media.onerror = () => setTimeout(finish, 1000);
    media.onloadedmetadata = () => { if (media.videoWidth) slide.style.setProperty('--ar', (media.videoWidth / media.videoHeight).toFixed(4)); };
    const play = () => media.play().catch(() => {
      if (!media.muted) { soundBlocked = true; media.muted = true; onSoundBlocked(); media.play().catch(() => setTimeout(finish, 2000)); }
      else setTimeout(finish, 2000);
    });
    play();
    startTimer(MAX_VIDEO_MS);
  } else {
    media.onload = () => { if (!item.w && media.naturalWidth) slide.style.setProperty('--ar', (media.naturalWidth / media.naturalHeight).toFixed(4)); };
    startTimer(Math.max(2, +item.dur || +ctx.dur || 8) * 1000);
  }
  swap(slide, ctx.transition || 'fade');

  current = {
    id: item.id, sig: sigOf(item, ctx), slide,
    cancel: () => { cancelled = true; clearTimeout(timer); done(); },
    pause() {
      if (paused) return; paused = true; clearTimeout(timer);
      left = Math.max(500, left - (Date.now() - startedAt));
      if (item.kind === 'video') media.pause();
    },
    resume() {
      if (!paused || cancelled) return; paused = false;
      if (item.kind === 'video') media.play().catch(() => {});
      startTimer(left);
    }
  };
  return p;
}

// What the slide looks like; if this changes while it's on screen, it is redrawn.
export const sigOf = (item, ctx) => [item.frame || ctx.frame, item.cap || '', item.kind === 'video' ? ctx.sound : '', ctx.lang].join('|');
export const currentSig = () => (current ? current.sig : null);
export const cancelCurrent = () => { if (current) { current.cancel(); current = null; } };
export const pauseCurrent = () => current && current.pause();
export const resumeCurrent = () => current && current.resume();
