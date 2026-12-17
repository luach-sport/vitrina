// Home: my screens, or the first-time explanation.
import { h, clear } from '../../core/dom.js';
import { t } from '../../i18n/index.js';
import { TV_URL } from '../../config/app.js';
import { S, onScreens, liveState } from '../state.js';
import { go } from '../router.js';
import { icon } from '../icons.js';
import { header } from './header.js';
import { updateBanner } from '../update-ui.js';
import { onUpdate } from '../updates.js';
import { isDemo } from '../../backend/index.js';
import { isFirebaseConfigured } from '../../config/firebase-config.js';
import { load } from '../../core/store.js';
import { langButtons } from '../sheets/lang.js';

export function homeView(view) {
  const draw = () => {
    clear(view);
    view.append(header(t('myScreens'), { home: true }));
    const main = h('main.page');
    view.appendChild(main);
    if (isDemo() && !isFirebaseConfigured) main.appendChild(h('div.note.demo', icon('info', 18), h('span', t('cloudMissing')), h('a.btn.small', { href: './tv/', target: '_blank' }, t('openDemoScreen'))));
    // First time: let the person pick the language right away (later it's the globe button at the top).
    if (!load('appLang', null)) main.appendChild(h('div.lang-first', h('b', 'שפה · Language · Idioma'), langButtons()));
    const upd = updateBanner();
    if (upd) main.appendChild(upd);
    if (!S.screensReady) { main.appendChild(h('div.loading')); return; }
    if (!S.screens.length) {
      main.append(
        h('div.hero',
          h('img.hero-icon', { src: './icon.svg', alt: '' }),
          h('h2', t('emptyTitle')),
          h('ol.steps',
            h('li', t('emptyS1'), h('div.url', TV_URL.replace('https://', ''))),
            h('li', t('emptyS2')),
            h('li', t('emptyS3')))),
        h('button.btn.primary.big', { onclick: () => go('connect') }, icon('plus'), t('connectScreen')),
        h('button.btn.ghost', { onclick: () => go('guide') }, icon('monitor'), t('setupGuide'))
      );
      return;
    }
    const list = h('div.screens');
    for (const s of S.screens) {
      const st = liveState(s);
      const label = { online: t('online'), offline: t('offline'), shabbat: t('closedShabbat'), night: t('closedNight') }[st];
      list.appendChild(h('button.screen-card', { onclick: () => go('s/' + s.id) },
        h('span.screen-ic', icon('tv', 26)),
        h('span.screen-main',
          h('b', (s.settings && s.settings.name) || t('untitled')),
          h('span.status.st-' + st, h('i'), label, s.status && s.status.total != null ? ' · ' + t('itemsCount', { n: s.status.total }) : '')),
        icon(document.dir === 'rtl' ? 'back' : 'fwd', 20)));
    }
    main.append(list,
      h('button.btn.primary', { onclick: () => go('connect') }, icon('plus'), t('connectScreen')),
      h('button.btn.ghost', { onclick: () => go('guide') }, icon('monitor'), t('setupGuide')));
  };
  draw();
  const off = onScreens(draw);
  const offUpd = onUpdate(draw);
  const tick = setInterval(draw, 60e3);
  return { leave: () => { off(); offUpd(); clearInterval(tick); } };
}
