// How to set up the shop computer: address, auto-start file, code, adding content.
import { h, clear } from '../../core/dom.js';
import { t } from '../../i18n/index.js';
import { TV_URL, SITE } from '../../config/app.js';
import { icon } from '../icons.js';
import { toast } from '../ui.js';
import { header } from './header.js';

export function guideView(view) {
  clear(view);
  const copy = async (text) => { try { await navigator.clipboard.writeText(text); toast(t('copied')); } catch (e) { toast(text, 5000); } };
  view.append(header(t('setupGuide')), h('main.page',
    h('h2', t('gTitle')),
    h('ol.guide',
      h('li', h('p', t('g1')), h('div.url-row', h('code.url', TV_URL.replace('https://', '')), h('button.icon-btn', { 'aria-label': t('copyLink'), onclick: () => copy(TV_URL) }, icon('copy', 20)))),
      h('li', h('p', t('g2')),
        h('div.url-row', h('a.btn', { href: SITE + 'vitrina-setup.cmd', download: 'vitrina-setup.cmd' }, icon('download', 20), t('setupFile')),
          h('button.icon-btn', { 'aria-label': t('copyLink'), onclick: () => copy(SITE + 'vitrina-setup.cmd') }, icon('copy', 20))),
        h('p.hint', t('g2b'))),
      h('li', h('p', t('g3'))),
      h('li', h('p', t('g4'))),
      h('li', h('p', t('g5'))))));
}
