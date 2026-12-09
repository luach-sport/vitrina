// Decides what comes next: in order or shuffled, only items that are on, scheduled now and ready.
import { scheduledNow } from '../core/time.js';
import { byOrder } from '../services/order.js';
import { isReady } from './library.js';
import { show, currentId, currentSig, sigOf, pauseCurrent, resumeCurrent, clearStage, cancelCurrent } from './stage.js';

let items = [], ctx = null, held = false, paused = false, closed = false, wake = null, running = false;
let lastId = null, step = 1, sameAgain = false, bag = [], forceOne = false;
let onEmpty = () => {};

export const setEmptyHandler = (fn) => { onEmpty = fn; };
const kick = () => { if (wake) { const w = wake; wake = null; w(); } };
const sleep = () => new Promise((r) => { wake = r; setTimeout(r, 30e3); });

export function playable() {
  const now = new Date();
  return items.filter((it) => it.on !== false && scheduledNow(it.sched, now) && isReady(it.id)).sort(byOrder);
}

function pick() {
  const list = playable();
  if (!list.length) return null;
  if (sameAgain) { sameAgain = false; const same = list.find((i) => i.id === lastId); if (same) return same; }
  if (ctx.shuffle && step === 1) {
    bag = bag.filter((id) => list.some((i) => i.id === id));
    if (!bag.length) {
      bag = list.map((i) => i.id).sort(() => Math.random() - 0.5);
      if (bag.length > 1 && bag[0] === lastId) bag.push(bag.shift());
    }
    return list.find((i) => i.id === bag.shift());
  }
  const idx = list.findIndex((i) => i.id === lastId);
  const n = idx < 0 ? (step > 0 ? 0 : list.length - 1) : (idx + step + list.length) % list.length;
  step = 1;
  return list[n];
}

async function loop() {
  if (running) return;
  running = true;
  while (true) {
    if (held && !forceOne) { await sleep(); continue; }
    forceOne = false;
    const it = pick();
    if (!it) { clearStage(); onEmpty(true); await sleep(); continue; }
    onEmpty(false);
    lastId = it.id;
    const done = show(it, ctx);
    if (held) pauseCurrent();
    await done;
  }
}

export function start(c) { ctx = c; loop(); }

export function setContext(c) {
  const before = ctx;
  ctx = c;
  if (before && before.shuffle !== c.shuffle) bag = [];
  checkCurrent();
}

export function setItems(list) { items = list; checkCurrent(); kick(); }
export const refresh = () => { checkCurrent(); kick(); };

// The item on screen was hidden, deleted or changed → move on or redraw it.
function checkCurrent() {
  const id = currentId();
  if (!id || !ctx) return;
  const it = playable().find((i) => i.id === id);
  if (!it) { skip(1); return; }
  if (sigOf(it, ctx) !== currentSig()) { sameAgain = true; skip(0); }
}

export function skip(dir) {
  step = dir === 0 ? 1 : dir;
  if (dir === 0) sameAgain = true;
  if (held && !closed) forceOne = true;
  cancelCurrent();
  kick();
}

// Paused from the phone, or the shop is closed (night / Shabbat): the current item freezes and continues later.
export const setPaused = (on) => { paused = on; apply(); };
export const setClosed = (on) => { closed = on; apply(); };
function apply() {
  const on = paused || closed;
  if (held === on) return;
  held = on;
  if (on) pauseCurrent(); else { resumeCurrent(); kick(); }
}
