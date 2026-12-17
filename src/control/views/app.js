// App settings: language, look, setup guide, feedback, share, version, credit.
import { h, clear } from '../../core/dom.js';
import { t, LANGS, getLang } from '../../i18n/index.js';
import { VERSION, BUILD, SITE, APK_URL } from '../../config/app.js';
import { load, save } from '../../core/store.js';
import { go } from '../router.js';
import { icon } from '../icons.js';
import { seg, group, toast } from '../ui.js';
import { header } from './header.js';
import { feedbackSheet } from '../sheets/feedback.js';
import { checkUpdate, isNative } from '../updates.js';
import { updateSheet } from '../update-ui.js';
import { applyTheme, applyLang } from '../theme.js';

export function appView(view) {
  function draw() {
    clear(view);
    const verText = h('span.set-label', t('version', { v: VERSION + (BUILD ? '.' + BUILD : '') }));
    view.append(header(t('appSettings')), h('main.page',
      group(t('appLang'), seg(LANGS.map((l) => ({ v: l.id, label: l.name })), getLang(), (v) => { applyLang(v); draw(); })),
      group(t('theme'), seg([['auto', 'thAuto'], ['light', 'thLight'], ['dark', 'thDark']].map(([v, k]) => ({ v, label: t(k) })), load('theme', 'auto'), (v) => { save('theme', v); applyTheme(); })),
      group('',
        h('button.set-row.btn-row', { onclick: () => go('guide') }, icon('monitor', 20), h('span.set-label', t('setupGuide'))),
        h('button.set-row.btn-row', { onclick: feedbackSheet }, icon('mail', 20), h('span.set-label', t('feedback'))),
        h('button.set-row.btn-row', { onclick: share }, icon('share', 20), h('span.set-label', t('shareApp')))),
      group(t('about'),
        h('div.set-row', icon('info', 20), verText),
        isNative() ? h('button.set-row.btn-row', { onclick: upd }, icon('refresh', 20), h('span.set-label', t('checkUpdate'))) : null,
        h('p.credit', t('devBy')))));
  }
  async function upd() {
    toast(t('updChecking'));
    const u = await checkUpdate(true);
    if (u) updateSheet(); else toast(t('upToDate'));
  }
  async function share() {
    const text = t('shareText') + ' ' + SITE;
    try {
      if (navigator.share) await navigator.share({ title: 'Vitrina', text, url: SITE });
      else { await navigator.clipboard.writeText(text + '\n' + APK_URL); toast(t('copied')); }
    } catch (e) { /* cancelled */ }
  }
  draw();
}
