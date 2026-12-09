// A small live preview of an item inside a frame (the same code the shop screen uses).
import { h } from '../core/dom.js';
import { buildSlide } from '../frames/render.js';
import { SAMPLE } from './sample.js';

export function preview(item, frameId, lang, cls = '') {
  const src = (item && item.thumb) || SAMPLE;
  const { slide } = buildSlide({ frame: frameId, kind: 'image', src, caption: item ? item.cap : '', lang });
  const ar = item && item.w && item.h ? item.w / item.h : 1.5;
  slide.style.setProperty('--ar', ar.toFixed(4));
  return h('div.pv' + (cls ? '.' + cls : ''), slide);
}
