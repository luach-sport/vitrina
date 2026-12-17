// Settings of one screen. Every change is saved right away and reaches the shop screen in a second or two.
import { h, clear, debounce, isTyping } from '../../core/dom.js';
import { t, nameOf, LANGS } from '../../i18n/index.js';
import { CITIES } from '../../config/cities.js';
import { frameById } from '../../frames/frames.js';
import { nextHoly } from '../../core/offtime.js';
import { S, setSetting, sendCmd } from '../state.js';
import { go } from '../router.js';
import { icon } from '../icons.js';
import { toggle, seg, field, row, group, toast, confirmBox } from '../ui.js';
import { framesSheet } from '../sheets/frames.js';
import { DURATIONS } from '../sheets/duration.js';

const THEMES = ['gold', 'red', 'black', 'white', 'blue', 'green'];

export function settingsPanel(body, ctx) {
  const sid = ctx.sid;
  const set = (k, v) => setSetting(sid, k, v).catch(() => toast(t('errGeneric')));
  let lastKey = '';

  function draw() {
    const s = ctx.settings;
    clear(body);
    const name = h('input', { value: s.name || '', placeholder: t('untitled'), onchange: () => set('name', name.value.trim()) });
    const saveBanner = debounce(() => set('banner.text', bannerText.value), 700);
    const bannerText = h('textarea', { rows: 2, placeholder: t('bannerPh'), value: s.banner.text || '', oninput: saveBanner });
    const saveOff = debounce(() => set('offText', offText.value), 700);
    const offText = h('textarea', { rows: 2, placeholder: t('offTextPh'), value: s.offText || '', oninput: saveOff });
    const num = (k, v, min, max) => h('input.num', { type: 'number', min, max, value: v, onchange: (e) => set(k, Math.max(min, Math.min(max, +e.target.value || 0))) });
    const time = (k, v) => h('input', { type: 'time', value: v, onchange: (e) => e.target.value && set(k, e.target.value) });
    const holy = s.shabbat.on ? nextHoly(s.shabbat) : null;
    const fmt = (d) => d.toLocaleString(document.documentElement.lang, { weekday: 'short', hour: '2-digit', minute: '2-digit' });

    body.append(
      group(t('sScreen'),
        field(t('sName'), name),
        field(t('sLang'), seg(LANGS.map((l) => ({ v: l.id, label: l.name })), s.lang, (v) => set('lang', v))),
        field(t('sRotate'), seg([0, 90, 180, 270].map((d) => ({ v: d, label: d + '°' })), s.rotate, (v) => set('rotate', v)))),

      group(t('sPlayback'),
        field(t('sDefaultDur'), h('div.chips', DURATIONS.map((d) => h('button.chip' + (s.dur === d ? '.on' : ''), { onclick: () => set('dur', d) }, d + ' ' + t('secShort'))))),
        field(t('sTransition'), seg([['fade', 'trFade'], ['slide', 'trSlide'], ['zoom', 'trZoom'], ['none', 'trNone']].map(([v, k]) => ({ v, label: t(k) })), s.transition, (v) => set('transition', v))),
        row(t('shuffle'), toggle(s.shuffle, (v) => set('shuffle', v)), 'shuffle'),
        row(t('sSound'), toggle(s.sound, (v) => set('sound', v)), 'video'),
        row(t('sClock'), toggle(s.clock, (v) => set('clock', v)), 'clock'),
        h('button.set-row.btn-row', { onclick: () => framesSheet(ctx, { asDefault: true }) }, icon('frame', 20), h('span.set-label', t('sDefaultFrame')), h('b', nameOf(frameById(s.frame))))),

      group(t('sBanner'),
        row(t('enable'), toggle(s.banner.on, (v) => set('banner.on', v)), 'text'),
        field('', bannerText),
        field(t('bColor'), h('div.swatches', THEMES.map((th) => h('button.swatch.theme-' + th + (s.banner.theme === th ? '.on' : ''), { 'aria-label': th, onclick: () => set('banner.theme', th) }, 'A')))),
        h('div.two',
          field(t('bSpeed'), seg([['slow', 'slow'], ['mid', 'mid'], ['fast', 'fast']].map(([v, k]) => ({ v, label: t(k) })), s.banner.speed, (v) => set('banner.speed', v))),
          field(t('bPos'), seg([['top', 'top'], ['bottom', 'bottom']].map(([v, k]) => ({ v, label: t(k) })), s.banner.pos, (v) => set('banner.pos', v))))),

      group(t('sShabbat'),
        row(t('enable'), toggle(s.shabbat.on, (v) => set('shabbat.on', v)), 'candle'),
        s.shabbat.on ? h('div',
          field(t('sCity'), h('select', { onchange: (e) => set('shabbat.city', e.target.value) },
            CITIES.map((c) => h('option', { value: c.id, selected: c.id === s.shabbat.city }, nameOf(c))))),
          h('div.two', field(t('sBefore'), num('shabbat.before', s.shabbat.before, 0, 120)), field(t('sAfter'), num('shabbat.after', s.shabbat.after, 0, 120))),
          holy ? h('p.hint', icon('info', 16), t('nextOff', { from: fmt(holy.from), to: fmt(holy.to) })) : null) : null),

      group(t('sNight'),
        row(t('enable'), toggle(s.night.on, (v) => set('night.on', v)), 'moon'),
        s.night.on ? h('div.two', field(t('from'), time('night.from', s.night.from)), field(t('to'), time('night.to', s.night.to))) : null),

      group(t('sOffShow'),
        seg([['black', 'offBlack'], ['message', 'offMsg']].map(([v, k]) => ({ v, label: t(k) })), s.offShow, (v) => set('offShow', v)),
        s.offShow === 'message' ? field('', offText) : null,
        h('p.hint', t('offNote'))),

      group(t('sPhones'),
        h('button.set-row.btn-row', { onclick: addPhone }, icon('phone', 20), h('span.set-label', t('addPhone'))),
        h('div.code-box', { id: 'code-box', hidden: true }),
        h('button.set-row.btn-row', { onclick: () => { sendCmd(sid, 'reload'); toast('✓'); } }, icon('refresh', 20), h('span.set-label', t('reloadScreen'))),
        h('button.set-row.btn-row', { onclick: leave }, icon('x', 20), h('span.set-label', t('leaveScreen'))),
        h('button.set-row.btn-row.danger', { onclick: wipe }, icon('trash', 20), h('span.set-label', t('deleteScreen'))))
    );
  }

  // Each section gets an id (#g-banner and so on), so the guide and the site can point to it.
  const IDS = ['g-screen', 'g-play', 'g-banner', 'g-closed', 'g-night', 'g-off', 'g-phones'];
  const label = () => [...body.querySelectorAll(':scope > .group')].forEach((g, i) => { if (IDS[i]) g.id = IDS[i]; });

  let waitingCode = false;
  function showCode() {
    const box = body.querySelector('#code-box');
    if (!box || !waitingCode) return;
    const sc = ctx.screen;
    box.hidden = false;
    box.textContent = sc && sc.pairCode && sc.pairExp > Date.now() ? t('addPhoneCode', { code: sc.pairCode }) : t('waitingCode');
  }
  async function addPhone() { waitingCode = true; await sendCmd(sid, 'pair').catch(() => toast(t('errGeneric'))); showCode(); }
  async function leave() {
    if (!(await confirmBox(t('leaveConfirm'), t('ok')))) return;
    await S.api.leaveScreen(sid).catch(() => toast(t('errGeneric')));
    go('', true);
  }
  async function wipe() {
    if (!(await confirmBox(t('deleteScreenConfirm'), t('delete'), true))) return;
    try { await S.api.wipeScreen(sid); await S.api.deleteScreen(sid); go('', true); } catch (e) { toast(t('errGeneric')); }
  }

  draw(); label();
  return {
    screenChanged() {
      const key = JSON.stringify(ctx.settings);
      if (key !== lastKey && !isTyping(body)) { lastKey = key; draw(); label(); }
      showCode();
    }
  };
}
