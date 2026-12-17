// The content list: drag to reorder, tap to edit, select many for frame / time / show / hide / delete.
import Sortable from 'sortablejs';
import { h, clear, put } from '../../core/dom.js';
import { t, nameOf } from '../../i18n/index.js';
import { frameById } from '../../frames/frames.js';
import { hasSchedule } from '../../core/time.js';
import { byOrder, reorderPatches } from '../../services/order.js';
import { S } from '../state.js';
import { icon } from '../icons.js';
import { toast, confirmBox } from '../ui.js';
import { pickFromPhone, uploadFiles } from '../upload.js';
import { itemSheet } from '../sheets/item.js';
import { framesSheet } from '../sheets/frames.js';
import { durationSheet } from '../sheets/duration.js';

export function contentPanel(body, ctx) {
  let selecting = false, sel = new Set(), sortable = null, uploading = false, dragging = false, pending = false, lastDur = null;
  const top = h('div.content-top');
  const progress = h('div.progress', { hidden: true }, h('span.progress-text'), h('div.progress-bar', h('i')));
  const list = h('div.items');
  const actions = h('div.bulk', { hidden: true });
  body.append(top, progress, list, actions);

  const sorted = () => [...ctx.items].sort(byOrder);

  function drawTop() {
    put(clear(top),
      h('button.btn.primary', { onclick: add, disabled: uploading }, icon('plus'), t('addFromPhone')),
      ctx.items.length ? h('button.btn' + (selecting ? '.on' : ''), { onclick: toggleSelect }, icon(selecting ? 'check' : 'select'), selecting ? t('done') : t('select')) : null);
  }

  function sub(it) {
    const bits = [it.kind === 'video' ? t('video') + (it.len ? ' · ' + fmtLen(it.len) : '') : (it.dur || ctx.settings.dur) + ' ' + t('secShort')];
    if (it.kind === 'image' || (it.frame && it.frame !== 'none')) bits.push(nameOf(frameById(it.frame)));
    bits.push(it.src === 'local' ? t('fromPc') : t('fromPhone'));
    return bits.join(' · ');
  }

  function row(it) {
    const on = it.on !== false;
    const r = h('div.item' + (on ? '' : '.off') + (sel.has(it.id) ? '.sel' : ''), { 'data-id': it.id },
      selecting ? h('span.check', sel.has(it.id) ? icon('check', 16) : null) : h('span.grip', { 'aria-label': t('dragHint') }, icon('grip', 20)),
      h('span.thumb', it.thumb ? h('img', { src: it.thumb, alt: '', loading: 'lazy' }) : icon(it.kind === 'video' ? 'video' : 'image'), it.kind === 'video' ? h('span.thumb-badge', icon('play', 12)) : null),
      h('span.item-main',
        h('b', it.cap || it.name || (it.kind === 'video' ? t('video') : t('image'))),
        h('span.item-sub', sub(it), hasSchedule(it.sched) ? h('span.tag', icon('clock', 13), t('scheduled')) : null, on ? null : h('span.tag', t('hidden')))),
      selecting ? null : h('button.icon-btn.eye', { 'aria-label': on ? t('hide') : t('show'), onclick: (e) => { e.stopPropagation(); S.api.updateItem(ctx.sid, it.id, { on: !on }); } }, icon(on ? 'eye' : 'eyeOff', 20)));
    r.addEventListener('click', () => {
      if (selecting) { sel.has(it.id) ? sel.delete(it.id) : sel.add(it.id); drawList(); drawBulk(); }
      else itemSheet(ctx, it.id);
    });
    return r;
  }

  function drawList() {
    if (dragging) { pending = true; return; }
    clear(list);
    const items = sorted();
    if (!items.length) { list.appendChild(h('div.empty-note', icon('image', 40), h('p', t('noContent')))); }
    items.forEach((it) => list.appendChild(row(it)));
    if (sortable) { sortable.destroy(); sortable = null; }
    if (!selecting && items.length > 1) {
      sortable = Sortable.create(list, {
        handle: '.grip', animation: 160, ghostClass: 'drag-ghost', delay: 0,
        onStart: () => { dragging = true; },
        onEnd: () => {
          dragging = false;
          const ids = [...list.children].map((c) => c.dataset.id).filter(Boolean);
          const patches = reorderPatches(ctx.items, ids);
          if (patches.length) S.api.updateItems(ctx.sid, patches).catch(() => toast(t('errGeneric')));
          if (pending) { pending = false; setTimeout(drawList, 50); }
        }
      });
    }
  }

  function drawBulk() {
    actions.hidden = !selecting;
    if (!selecting) return;
    const ids = [...sel];
    const n = ids.length;
    clear(actions).append(
      h('div.bulk-head', h('b', t('selectedN', { n })), h('button.link', { onclick: () => { sel = n === ctx.items.length ? new Set() : new Set(ctx.items.map((i) => i.id)); drawList(); drawBulk(); } }, t('selectAll'))),
      h('div.bulk-btns',
        h('button', { disabled: !n, onclick: () => framesSheet(ctx, { ids }) }, icon('frame'), t('frame')),
        h('button', { disabled: !n, onclick: () => durationSheet(ctx, ids) }, icon('clock'), t('duration')),
        h('button', { disabled: !n, onclick: () => bulkPatch(ids, { on: true }) }, icon('eye'), t('show')),
        h('button', { disabled: !n, onclick: () => bulkPatch(ids, { on: false }) }, icon('eyeOff'), t('hide')),
        h('button.danger', { disabled: !n, onclick: () => bulkDelete(ids) }, icon('trash'), t('delete'))));
  }

  async function bulkPatch(ids, patch) {
    await S.api.updateItems(ctx.sid, ids.map((id) => ({ id, patch }))).catch(() => toast(t('errGeneric')));
    toast(t('appliedN', { n: ids.length }));
  }
  async function bulkDelete(ids) {
    if (!(await confirmBox(t('deleteN', { n: ids.length }), t('delete'), true))) return;
    for (const id of ids) { const it = ctx.items.find((i) => i.id === id); await S.api.deleteItem(ctx.sid, id, it && it.parts).catch(() => {}); }
    sel = new Set(); toast(t('deleted'));
  }

  function toggleSelect() { selecting = !selecting; sel = new Set(); drawTop(); drawList(); drawBulk(); }

  async function add() {
    const files = await pickFromPhone();
    if (!files.length) return;
    uploading = true; drawTop();
    progress.hidden = false;
    const n = await uploadFiles(ctx.sid, files, ctx.items, ctx.settings, (text, frac) => {
      progress.querySelector('.progress-text').textContent = text;
      progress.querySelector('i').style.width = Math.round(frac * 100) + '%';
    });
    uploading = false; progress.hidden = true; drawTop();
    if (n) toast(t('uploaded', { n }));
  }

  drawTop(); drawList();
  return {
    itemsChanged() {
      for (const id of [...sel]) if (!ctx.items.some((i) => i.id === id)) sel.delete(id);
      if (!ctx.items.length && selecting) selecting = false;
      drawTop(); drawList(); drawBulk();
    },
    screenChanged() { const d = ctx.settings.dur + '|' + ctx.settings.frame; if (d !== lastDur) { lastDur = d; drawList(); } },
    leave() { if (sortable) sortable.destroy(); }
  };
}

const fmtLen = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
