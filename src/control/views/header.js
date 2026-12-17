// Top bar: back (or logo), title, settings.
import { h } from '../../core/dom.js';
import { t, getLang } from '../../i18n/index.js';
import { icon } from '../icons.js';
import { back, go } from '../router.js';
import { langSheet } from '../sheets/lang.js';

export function header(title, { home, extra } = {}) {
  return h('header.bar',
    home ? h('img.bar-logo', { src: './icon.svg', alt: '' }) : h('button.icon-btn', { 'aria-label': t('back'), onclick: back }, icon(document.dir === 'rtl' ? 'fwd' : 'back')),
    h('h1', title),
    extra || null,
    home ? h('button.icon-btn.lang-icon', { 'aria-label': t('appLang'), onclick: langSheet }, icon('globe'), h('span', getLang().toUpperCase())) : null,
    home ? h('button.icon-btn', { 'aria-label': t('appSettings'), onclick: () => go('app') }, icon('gear')) : null);
}
