// Editing one item: preview, name, text on screen, time, frame, when to show, show/hide, delete.
import { h, debounce, isTyping, put } from '../../core/dom.js';
import { t, nameOf } from '../../i18n/index.js';
import { frameById } from '../../frames/frames.js';
import { S } from '../state.js';
import { sheet, toast, confirmBox, toggle, field, row } from '../ui.js';
import { icon } from '../icons.js';
import { preview } from '../preview.js';
import { framesSheet } from './frames.js';
import { DURATIONS } from './duration.js';

export function itemSheet(ctx, iid) {
  const get = () => ctx.items.find((i) => i.id === iid);
  if (!get()) return;
  const upd = (patch) => S.api.updateItem(ctx.sid, iid, patch).catch(() => toast(t('errGeneric')));

  const s = sheet(get().cap || get().name || t('image'), (body, close) => {
    const it = get();
    if (!it) { close(); return; }
    const sched = it.sched || {};
    const pv = h('button.pv-btn', { onclick: () => framesSheet(ctx, { ids: [iid] }) }, preview(it, it.frame || 'none', ctx.settings.lang, 'big'));

    const name = h('input', { value: it.name || '', onchange: () => upd({ name: name.value.trim() }) });
    const saveCap = debounce(() => upd({ cap: cap.value }), 600);
    const cap = h('textarea', { rows: 2, placeholder: t('captionPh'), value: it.cap || '', oninput: saveCap });

    const durChips = it.kind === 'image' ? h('div.chips',
      h('button.chip' + (it.dur ? '' : '.on'), { onclick: () => upd({ dur: null }) }, t('defaultDur', { n: ctx.settings.dur })),
      DURATIONS.map((d) => h('button.chip' + (it.dur === d ? '.on' : ''), { onclick: () => upd({ dur: d }) }, d + ' ' + t('secShort')))) : null;

    const dayNames = t('days').split(',');
    const days = new Set(sched.days || []);
    const dayChips = h('div.chips.days', dayNames.map((d, i) => h('button.chip' + (days.has(i) ? '.on' : ''), {
      onclick: () => { days.has(i) ? days.delete(i) : days.add(i); upd({ 'sched.days': [...days].sort() }); }
    }, d)));
    const time = (k) => h('input', { type: 'time', value: sched[k] || '', onchange: (e) => upd({ ['sched.' + k]: e.target.value || null }) });
    const date = (k) => h('input', { type: 'date', value: sched[k] || '', onchange: (e) => upd({ ['sched.' + k]: e.target.value || null }) });

    put(body,
      pv,
      h('button.btn.full', { onclick: () => framesSheet(ctx, { ids: [iid] }) }, icon('frame'), t('frame') + ': ' + nameOf(frameById(it.frame))),
      row(t('showOnScreen'), toggle(it.on !== false, (v) => upd({ on: v })), 'eye'),
      field(t('caption'), cap),
      field(t('itemName'), name),
      durChips ? field(t('secondsOnScreen'), durChips) : null,
      h('section.sched',
        h('h3', icon('calendar', 18), t('schedule')),
        field(t('daysLbl'), dayChips),
        h('div.two', field(t('hoursLbl') + ' · ' + t('from'), time('from')), field(t('to'), time('to'))),
        h('div.two', field(t('datesLbl') + ' · ' + t('from'), date('start')), field(t('to'), date('end'))),
        h('button.link', { onclick: () => upd({ sched: null }) }, t('clearSched'))),
      it.src === 'local' ? h('p.hint', icon('monitor', 16), t('pLocalFile')) : null,
      h('button.btn.danger.full', { onclick: async () => {
        if (!(await confirmBox(t('deleteOne'), t('delete'), true))) return;
        await S.api.deleteItem(ctx.sid, iid, it.parts).catch(() => {});
        toast(t('deleted')); close();
      } }, icon('trash'), t('delete')));
  }, { tall: true });

  // Keep the sheet in sync when the item changes (but don't redraw while typing).
  const timer = setInterval(() => {
    if (!document.body.contains(s.el)) { clearInterval(timer); return; }
    const it = get();
    const key = JSON.stringify([it && it.frame, it && it.on, it && it.dur, it && it.sched]);
    if (key !== s.key && !isTyping(s.el)) { if (s.key) s.rebuild(); s.key = key; }
  }, 500);
}
