// Light / dark look and the app language.
import { load, save } from '../core/store.js';
import { setLang } from '../i18n/index.js';

export function applyTheme() {
  const v = load('theme', 'auto');
  const dark = v === 'dark' || (v === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = dark ? '#0f1226' : '#ffffff';
}
export function applyLang(l) { save('appLang', l); setLang(l); }
