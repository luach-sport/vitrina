// Translation: every string is [Hebrew, English, Spanish]. The whole UI flips direction with the language.
import { COMMON } from './common.js';
import { PLAYER } from './player.js';
import { CONTROL } from './control.js';
import { CONTROL2 } from './control2.js';

export const LANGS = [
  { id: 'he', name: 'עברית', dir: 'rtl' },
  { id: 'en', name: 'English', dir: 'ltr' },
  { id: 'es', name: 'Español', dir: 'ltr' }
];
const IDX = { he: 0, en: 1, es: 2 };
const ALL = { ...COMMON, ...PLAYER, ...CONTROL, ...CONTROL2 };
let lang = 'he';

export const getLang = () => lang;
export const isLang = (l) => l in IDX;
export const dirOf = (l) => (l === 'he' ? 'rtl' : 'ltr');

export function setLang(l) {
  lang = isLang(l) ? l : 'he';
  document.documentElement.lang = lang;
  document.documentElement.dir = dirOf(lang);
}

// t('key', { n: 3 }) → text with {n} replaced. Missing keys show the key, so they're easy to spot.
export function t(key, vars) {
  const row = ALL[key];
  let s = row ? row[IDX[lang]] || row[1] : key;
  if (vars) for (const k in vars) s = s.split('{' + k + '}').join(String(vars[k]));
  return s;
}

// Text in one specific language (the screen shows its own language, not the phone's).
export function tIn(l, key, vars) {
  const prev = lang; lang = isLang(l) ? l : 'he';
  try { return t(key, vars); } finally { lang = prev; }
}

// Name of a city / frame object { he, en, es? } in the current language.
export const nameOf = (o) => (o ? o[lang] || o.en || o.he : '');

// Guess a language from the device.
export function deviceLang() {
  const n = (navigator.language || 'he').slice(0, 2).toLowerCase();
  return n === 'iw' ? 'he' : isLang(n) ? n : 'he';
}
