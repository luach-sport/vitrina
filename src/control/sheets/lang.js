// Choosing the app's language (Hebrew / English / Spanish). The shop screen has its own language, in the screen's settings.
import { h } from '../../core/dom.js';
import { t, LANGS, getLang } from '../../i18n/index.js';
import { sheet } from '../ui.js';
import { icon } from '../icons.js';
import { applyLang } from '../theme.js';
import { render } from '../router.js';

export function langButtons(onDone) {
  return h('div.lang-pick', LANGS.map((l) => h('button.lang-btn' + (l.id === getLang() ? '.on' : ''), {
    lang: l.id, onclick: () => { applyLang(l.id); render(); onDone && onDone(); }
  }, l.name)));
}

export function langSheet() {
  sheet(t('appLang'), (body, close) => {
    body.append(h('p.hint', icon('globe', 16), t('langHint')), langButtons(close));
  });
}
