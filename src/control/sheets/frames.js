// Pick one of the 20 frames, with live previews. Apply to the chosen items, or to all pictures at once.
// opts: { ids } → items to change;  { asDefault: true } → the frame for new pictures.
import { h, clear } from '../../core/dom.js';
import { t, nameOf } from '../../i18n/index.js';
import { FRAMES } from '../../frames/frames.js';
import { S, setSetting } from '../state.js';
import { sheet, toast } from '../ui.js';
import { preview } from '../preview.js';

export function framesSheet(ctx, opts) {
  const ids = opts.ids || [];
  const first = ctx.items.find((i) => i.id === ids[0]) || ctx.items.find((i) => i.kind === 'image' && i.thumb) || null;
  let chosen = opts.asDefault ? ctx.settings.frame : (first && first.frame) || 'none';
  const lang = ctx.settings.lang;

  sheet(t('pickFrame'), (body, close) => {
    const grid = h('div.frame-grid');
    const paint = () => [...grid.children].forEach((c) => c.classList.toggle('on', c.dataset.id === chosen));
    for (const f of FRAMES) {
      grid.appendChild(h('button.frame-opt', { 'data-id': f.id, onclick: () => { chosen = f.id; paint(); } },
        preview(first, f.id, lang), h('span', nameOf(f))));
    }
    paint();
    const images = ctx.items.filter((i) => i.kind === 'image');
    const apply = async (targets) => {
      if (!targets.length) { close(); return; }
      await S.api.updateItems(ctx.sid, targets.map((id) => ({ id, patch: { frame: chosen } }))).catch(() => toast(t('errGeneric')));
      toast(t('appliedN', { n: targets.length }));
      close();
    };
    const btns = h('div.sheet-foot');
    if (opts.asDefault) {
      btns.append(
        h('button.btn.primary', { onclick: async () => { await setSetting(ctx.sid, 'frame', chosen); toast(t('saved')); close(); } }, t('save')),
        images.length ? h('button.btn', { onclick: async () => { await setSetting(ctx.sid, 'frame', chosen); apply(images.map((i) => i.id)); } }, t('applyAll')) : null);
    } else {
      btns.append(
        h('button.btn.primary', { onclick: () => apply(ids) }, ids.length > 1 ? t('applySelected', { n: ids.length }) : t('applyThis')),
        h('button.btn', { onclick: () => apply(images.map((i) => i.id)) }, t('applyAll')));
    }
    body.append(grid, btns);
  }, { tall: true });
}
