// The shop screen. Opens in a browser on the shop computer, full screen, and is controlled from the phone.
import '../styles/fonts.css';
import '../styles/frames.css';
import '../styles/player.css';
import { backend, isDemo } from '../backend/index.js';
import { withDefaults, DEFAULT_SETTINGS } from '../config/defaults.js';
import { HEARTBEAT_MS, PAIR_MINUTES, VERSION, BUILD } from '../config/app.js';
import { setLang, getLang, deviceLang, t } from '../i18n/index.js';
import { load, save } from '../core/store.js';
import { rid } from '../core/ids.js';
import { keepFiles } from '../core/idb.js';
import { offReason } from '../core/offtime.js';
import { $ } from '../core/dom.js';
import * as lib from './library.js';
import * as pl from './playlist.js';
import { initStage, unblockSound } from './stage.js';
import { ensureCode, revokeCode } from './pairing.js';
import { renderPairing, renderCornerCode } from './pairview.js';
import { renderBanner } from './banner.js';
import { renderClock } from './clock.js';
import { renderOff } from './offview.js';
import { initToolbar, renderToolbar } from './toolbar.js';
import { pickFiles, addFiles } from './addfiles.js';
import { applyRotation } from './rotate.js';
import { watchForNewVersion } from './selfupdate.js';

const el = {
  root: $('#root'), stage: $('#stage'), banner: $('#banner'), clock: $('#clock'), empty: $('#empty'),
  off: $('#off'), pair: $('#pairing'), corner: $('#corner'), toast: $('#toast'), toolbar: $('#toolbar'), sound: $('#sound')
};
let unsubs = [];
let api = null, sid = null, screen = null, items = [], settings = withDefaults(load('settings'));
let mode = 'boot', ownersCount = 0, pairUntil = 0, shownCode = '', offNow = null, lastCmd = load('lastCmd', 0);

setLang(load('lang', settings.lang || deviceLang()));

function toast(text, ms = 4000) {
  el.toast.textContent = text;
  el.toast.hidden = !text;
  clearTimeout(toast.t);
  if (text && ms) toast.t = setTimeout(() => { el.toast.hidden = true; }, ms);
}

const ctx = () => ({ frame: settings.frame, dur: settings.dur, transition: settings.transition, sound: settings.sound, shuffle: settings.shuffle, lang: getLang() });

function statusText() {
  const ready = items.filter((i) => lib.isReady(i.id)).length;
  return `${ready}/${items.length} · ${navigator.onLine ? '●' : '○'} · v${VERSION}${BUILD ? '.' + BUILD : ''}${isDemo() ? ' · demo' : ''}`;
}
const actions = {
  add: async () => {
    if (!api) { toast(t('pNeedCloud')); return; }
    const files = await pickFiles();
    if (files.length) await doAdd(files);
  },
  pair: () => startPairMore(),
  full: () => { const d = document.documentElement; (d.requestFullscreen ? d.requestFullscreen() : Promise.reject()).catch(() => {}); }
};

async function doAdd(files) {
  const n = await addFiles(files, { api, sid, items, settings, onStep: (left) => toast(t('pAdding', { n: left }), 0) });
  toast(t('pAdded', { n }));
}

function applySettings() {
  applyRotation(el.root, settings.rotate);
  renderBanner(el.banner, settings.banner);
  renderClock(el.clock, settings.clock);
  pl.setContext(ctx());
  pl.setPaused(!settings.playing);
  checkOff();
  renderToolbar(el.toolbar, actions, statusText());
}

let offKey = '';
function checkOff() {
  const r = mode === 'play' ? offReason(settings) : null;
  const key = [r, settings.offShow, settings.offText, getLang()].join('|');
  if (key !== offKey) { offKey = key; renderOff(el.off, r, settings); }
  if (r === offNow) return;
  offNow = r;
  pl.setClosed(!!r);
  heartbeat();
}

async function setMode(m) {
  mode = m;
  el.pair.hidden = m !== 'pair';
  if (m === 'pair') {
    el.empty.hidden = true;
    const code = await ensureCode(api, sid, screen).catch(() => '');
    if (code && code !== shownCode) { shownCode = code; await renderPairing(el.pair, code, chooseLang); }
  }
}

async function chooseLang(l) {
  setLang(l); save('lang', l); shownCode = '';
  if (api && sid) await api.updateScreen(sid, { 'settings.lang': l }).catch(() => {});
  if (mode === 'pair') setMode('pair');
}

async function startPairMore() {
  pairUntil = Date.now() + PAIR_MINUTES * 60e3;
  const code = await ensureCode(api, sid, screen).catch(() => '');
  renderCornerCode(el.corner, code);
}

async function onScreen(s, fromServer) {
  if (!s) { if (fromServer) await newScreen(); return; }
  screen = s;
  settings = withDefaults(s.settings);
  save('settings', settings);
  if (settings.lang !== getLang()) { setLang(settings.lang); save('lang', settings.lang); shownCode = ''; }
  const owners = (s.owners || []).length;
  if (!owners) await setMode('pair');
  else {
    if (mode === 'pair' || (ownersCount && owners > ownersCount)) { pairUntil = 0; renderCornerCode(el.corner, ''); revokeCode(api, sid, s); toast('✓'); }
    else if (s.pairCode && Date.now() > pairUntil && mode !== 'pair') revokeCode(api, sid, s);
    if (mode !== 'play') { await setMode('play'); }
  }
  const firstOwner = owners && !ownersCount;
  ownersCount = owners;
  handleCmd(s.cmd);
  applySettings();
  if (firstOwner) heartbeat();
}

function handleCmd(c) {
  if (!c || !(c.at > lastCmd)) return;
  lastCmd = c.at; save('lastCmd', lastCmd);
  if (c.t === 'next') pl.skip(1);
  else if (c.t === 'prev') pl.skip(-1);
  else if (c.t === 'pair') startPairMore();
  else if (c.t === 'reload') location.reload();
}

const heartbeatSoon = (() => { let tm; return () => { clearTimeout(tm); tm = setTimeout(heartbeat, 15e3); }; })();
function onItems(list, fromServer) {
  items = list;
  heartbeatSoon();
  save('items', list.map(({ thumb, ...rest }) => rest));
  lib.sync(api, sid, list, fromServer);
  pl.setItems(list);
  renderToolbar(el.toolbar, actions, statusText());
}

async function newScreen() {
  unsubs.forEach((u) => u()); unsubs = [];
  screen = null; items = []; ownersCount = 0; pl.setItems([]);
  sid = rid();
  await api.createScreen(sid, { settings: { ...DEFAULT_SETTINGS, lang: getLang() }, created: Date.now(), status: {} });
  save('sid', sid);
  watch();
}

function watch() {
  unsubs.forEach((u) => u());
  const mine = sid;
  unsubs = [
    api.watchScreen(sid, onScreen, (e) => {
      console.warn('screen', e);
      // The screen doesn't exist in the cloud (deleted from the phone, or left over from demo mode):
      // the rules then refuse to read it, so start over with a new screen and a new pairing code.
      if (e && e.code === 'permission-denied' && mine === sid) { save('items', []); newScreen(); }
    }),
    api.watchItems(sid, onItems, (e) => console.warn('items', e))
  ];
}

function heartbeat() {
  if (!api || !sid || !screen || !(screen.owners || []).length) return;
  const ready = items.filter((i) => lib.isReady(i.id)).length;
  api.updateScreen(sid, { status: { seen: Date.now(), ready, total: items.length, missing: lib.missingCount(), off: offNow || '', ver: VERSION + '.' + BUILD, w: window.screen.width, h: window.screen.height } }).catch(() => {});
}

function wireDrop() {
  window.addEventListener('dragover', (e) => { e.preventDefault(); document.body.classList.add('dropping'); });
  window.addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('dropping'); });
  window.addEventListener('drop', (e) => {
    e.preventDefault(); document.body.classList.remove('dropping');
    const files = [...(e.dataTransfer && e.dataTransfer.files || [])];
    if (files.length && api) doAdd(files);
  });
}

async function boot() {
  initStage(el.stage, () => { el.sound.hidden = false; });
  el.sound.textContent = t('pSound');
  el.sound.onclick = () => { unblockSound(); el.sound.hidden = true; pl.skip(0); };
  initToolbar(el.toolbar, actions);
  pl.setEmptyHandler((empty) => {
    el.empty.hidden = !(empty && mode === 'play');
    el.empty.querySelector('h2').textContent = t('pEmpty');
    el.empty.querySelector('p').textContent = t('pEmptyHint');
  });
  lib.setHandlers(() => { pl.refresh(); renderToolbar(el.toolbar, actions, statusText()); }, (n) => toast(n ? t('pDownloading', { n }) : '', n ? 0 : 1));
  wireDrop();
  keepFiles();
  watchForNewVersion();
  window.addEventListener('online', () => renderToolbar(el.toolbar, actions, statusText()));
  window.addEventListener('offline', () => { renderToolbar(el.toolbar, actions, statusText()); toast(t('pOffline')); });

  // Start playing what's already saved on this computer, even before (or without) the cloud.
  items = load('items', []);
  await lib.sync(null, null, items, false);
  mode = load('sid') && items.length ? 'play' : 'boot';
  pl.start(ctx());
  pl.setItems(items);
  applySettings();

  try {
    api = await backend();
  } catch (e) {
    console.warn('cloud unavailable', e);
    toast(t('pOffline'), 0);
    return;
  }
  sid = load('sid');
  if (!sid) await newScreen(); else watch();
  setInterval(heartbeat, HEARTBEAT_MS);
  setInterval(() => {
    checkOff();
    if (mode === 'pair') setMode('pair');
    if (pairUntil) {
      if (Date.now() > pairUntil) { pairUntil = 0; renderCornerCode(el.corner, ''); revokeCode(api, sid, screen); }
      else ensureCode(api, sid, screen).then((c) => renderCornerCode(el.corner, c)).catch(() => {});
    }
    pl.refresh();
  }, 30e3);
}

boot();
