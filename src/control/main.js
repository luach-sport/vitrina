// The phone app (also works in any browser, and on iPhone from Safari → "Add to Home Screen").
import '../styles/fonts.css';
import '../styles/frames.css';
import '../styles/control.css';
import { App } from '@capacitor/app';
import { backend } from '../backend/index.js';
import { setLang, deviceLang, t } from '../i18n/index.js';
import { load } from '../core/store.js';
import { h, clear } from '../core/dom.js';
import { S, startScreens } from './state.js';
import { route, startRouter, back, go } from './router.js';
import { closeTopSheet } from './ui.js';
import { applyTheme } from './theme.js';
import { homeView } from './views/home.js';
import { connectView } from './views/connect.js';
import { screenView } from './views/screen.js';
import { appView } from './views/app.js';
import { guideView } from './views/guide.js';
import { checkUpdate, isNative, appReady } from './updates.js';
import { flushOutbox } from './sheets/feedback.js';

const view = document.getElementById('view');
setLang(load('appLang', deviceLang()));
applyTheme();
if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

route(/^$/, () => homeView(view));
route(/^connect(?:[=/](\d{6}))?$/, (code) => connectView(view, code));
route(/^s\/([a-z0-9]+)(?:\/(settings))?$/, (sid, tab) => screenView(view, sid, tab));
route(/^app$/, () => appView(view));
route(/^guide$/, () => guideView(view));

// The QR code on the shop screen opens ".../#connect=123456".
if (/^#connect=\d{6}$/.test(location.hash)) history.replaceState(null, '', '#/connect/' + location.hash.slice(9));

async function boot() {
  try {
    S.api = await backend();
  } catch (e) {
    console.error(e);
    clear(view).appendChild(h('main.page', h('div.hero', h('img.hero-icon', { src: './icon.svg', alt: '' }), h('h2', t('noInternet')), h('button.btn.primary', { onclick: () => location.reload() }, '↻'))));
    window.addEventListener('online', () => location.reload(), { once: true });
    return;
  }
  startScreens();
  startRouter();
  flushOutbox();
  window.addEventListener('online', flushOutbox);
  if (isNative()) {
    appReady();
    checkUpdate();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate(); });
    App.addListener('backButton', () => {
      if (closeTopSheet()) return;
      if (location.hash.replace(/^#\/?/, '')) back(); else App.exitApp();
    });
  }
  if ('serviceWorker' in navigator && !isNative() && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(() => {});
}
boot();
