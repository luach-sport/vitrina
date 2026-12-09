// How long each picture stays on screen (for many items at once).
import { h } from '../../core/dom.js';
import { t } from '../../i18n/index.js';
import { S } from '../state.js';
import { sheet, toast } from '../ui.js';

export const DURATIONS = [3, 5, 8, 10, 15, 20, 30, 60];

export function durationSheet(ctx, ids) {
  sheet(t('setDur'), (body, close) => {
    const apply = async (v) => {
      await S.api.updateItems(ctx.sid, ids.map((id) => ({ id, patch: { dur: v } }))).catch(() => toast(t('errGeneric')));
      toast(t('appliedN', { n: ids.length })); close();
    };
    body.append(h('div.chips',
      h('button.chip', { onclick: () => apply(null) }, t('defaultDur', { n: ctx.settings.dur })),
      DURATIONS.map((d) => h('button.chip', { onclick: () => apply(d) }, d + ' ' + t('secShort')))));
  });
}
