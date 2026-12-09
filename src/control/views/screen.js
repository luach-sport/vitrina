// One screen: live status, play controls, and two tabs (content / settings).
import { h, clear } from '../../core/dom.js';
import { t } from '../../i18n/index.js';
import { withDefaults } from '../../config/defaults.js';
import { S, liveState, sendCmd, setSetting } from '../state.js';
import { go } from '../router.js';
import { icon } from '../icons.js';
import { header } from './header.js';
import { contentPanel } from './content.js';
import { settingsPanel } from './settings.js';

export function screenView(view, sid, tab) {
  tab = tab === 'settings' ? 'settings' : 'content';
  let screen = null, items = [], panel = null;
  clear(view);
  const head = h('div');
  const controls = h('div.controls', { dir: 'ltr' }); // media buttons keep the universal left-to-right order
  const tabs = h('nav.tabs',
    h('a', { href: '#/s/' + sid, class: tab === 'content' ? 'on' : '' }, icon('image', 18), t('tabContent')),
    h('a', { href: '#/s/' + sid + '/settings', class: tab === 'settings' ? 'on' : '' }, icon('gear', 18), t('tabSettings')));
  const body = h('main.page.tight');
  view.append(head, controls, tabs, body);

  const ctx = {
    sid,
    get screen() { return screen; },
    get settings() { return withDefaults(screen && screen.settings); },
    get items() { return items; }
  };
  panel = tab === 'content' ? contentPanel(body, ctx) : settingsPanel(body, ctx);

  function drawHead() {
    const s = ctx.settings, st = liveState(screen);
    const label = { online: t('online'), offline: t('offline'), shabbat: t('closedShabbat'), night: t('closedNight') }[st];
    clear(head).appendChild(header(s.name || t('untitled'), { extra: h('span.status.st-' + st, h('i'), label) }));
    clear(controls).append(
      h('button.ctl', { 'aria-label': t('prev'), onclick: () => sendCmd(sid, 'prev') }, icon('prev')),
      h('button.ctl.main', { 'aria-label': s.playing ? t('pause') : t('play'), onclick: () => setSetting(sid, 'playing', !s.playing) }, icon(s.playing ? 'pause' : 'play', 26)),
      h('button.ctl', { 'aria-label': t('next'), onclick: () => sendCmd(sid, 'next') }, icon('next')),
      h('button.ctl.wide' + (s.shuffle ? '.on' : ''), { onclick: () => setSetting(sid, 'shuffle', !s.shuffle) }, icon('shuffle', 20), h('span', { dir: 'auto' }, s.shuffle ? t('shuffle') : t('inOrder'))));
  }

  const unsubs = [
    S.api.watchScreen(sid, (s) => {
      if (!s || !(s.owners || []).includes(S.api.myUid())) { go('', true); return; }
      screen = s; drawHead(); panel.screenChanged && panel.screenChanged();
    }, () => go('', true)),
    S.api.watchItems(sid, (list) => { items = list; panel.itemsChanged && panel.itemsChanged(); })
  ];
  return { leave: () => { unsubs.forEach((u) => u()); panel.leave && panel.leave(); } };
}
