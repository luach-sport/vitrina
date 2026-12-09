// New version check (Android app): looks at the latest GitHub release and offers the new APK.
import { h } from '../core/dom.js';
import { t } from '../i18n/index.js';
import { REPO, BUILD, APK_URL } from '../config/app.js';
import { icon } from './icons.js';

export const isNative = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
let latest = null, checkedAt = 0;

export async function checkUpdate(force) {
  if (!isNative() || !BUILD) return null;
  if (!force && Date.now() - checkedAt < 6 * 3600e3) return latest;
  try {
    const r = await fetch('https://api.github.com/repos/' + REPO + '/releases/latest', { headers: { Accept: 'application/vnd.github+json' } });
    const j = await r.json();
    const m = /build(\d+)/.exec(j.tag_name || '');
    checkedAt = Date.now();
    latest = m && +m[1] > BUILD ? { build: +m[1], name: (j.tag_name || '').replace(/^v/, '').replace('-build', '.') } : null;
  } catch (e) { /* offline */ }
  return latest;
}

export const openApk = () => { window.open(APK_URL, '_blank'); };

export function updateBanner() {
  if (!latest) return null;
  return h('button.note.update', { onclick: openApk }, icon('download', 18), h('span', t('newVersion', { v: latest.name })), h('b', t('download')));
}
