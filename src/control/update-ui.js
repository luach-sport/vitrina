// What the person sees about updates: a bar on the home screen and a sheet with "what's new" and a button.
import { h, clear } from '../core/dom.js';
import { t } from '../i18n/index.js';
import { icon } from './icons.js';
import { sheet } from './ui.js';
import { U, onUpdate, applyUpdate } from './updates.js';

export function updateBanner() {
  if (!U.info) return null;
  return h('button.note.update', { onclick: updateSheet }, icon('download', 18), h('span', t('newVersion', { v: U.info.version })), h('b', t('updateNow')));
}

export function updateSheet() {
  if (!U.info) return;
  const s = sheet(t('newVersion', { v: U.info.version }), (body) => {
    const info = U.info || {};
    const busy = U.state === 'downloading' || U.state === 'applying';
    body.append(
      info.notes && info.notes.length ? h('div', h('b', t('whatsNew')), h('ul.notes', info.notes.map((n) => h('li', n)))) : h('span'),
      busy ? h('div.progress', h('span.progress-text', U.state === 'applying' ? t('updApplying') : t('updDownloading', { p: Math.round(U.progress) })), h('div.progress-bar', h('i', { style: { width: Math.round(U.progress) + '%' } }))) : h('span'),
      U.error ? h('p.err', t('updFailed')) : h('span'),
      h('button.btn.primary.full', { disabled: busy, onclick: applyUpdate }, icon('download', 20), info.inApp ? t('updateNow') : t('downloadApk')),
      h('p.hint', info.inApp ? t('updInAppHint') : t('updApkHint')));
  });
  const off = onUpdate(() => { if (document.body.contains(s.el)) s.rebuild(); else off(); });
}
