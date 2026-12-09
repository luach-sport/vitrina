// The screen's own copy of every file. Phone uploads are downloaded once and kept on this computer.
import { getFile, putFile, delFile, fileIds } from '../core/idb.js';
import { downloadPieces } from '../services/files.js';

const urls = new Map();      // iid → object URL, ready to play
const missing = new Set();   // items whose file isn't on this computer
const fresh = new Map();     // iid → time, files just added here (protect from early cleanup)
let queue = [], busy = false, onChange = () => {}, onBusy = () => {};

export const urlOf = (iid) => urls.get(iid) || null;
export const isReady = (iid) => urls.has(iid);
export const missingCount = () => missing.size;
export const setHandlers = (change, busyCb) => { onChange = change; onBusy = busyCb || onBusy; };
export const markFresh = (iid) => fresh.set(iid, Date.now());

async function loadLocal(iid) {
  if (urls.has(iid)) return true;
  const blob = await getFile(iid).catch(() => null);
  if (!blob) return false;
  urls.set(iid, URL.createObjectURL(blob));
  return true;
}

export async function addLocal(iid, blob) {
  markFresh(iid);
  await putFile(iid, blob);
  urls.set(iid, URL.createObjectURL(blob));
}

// Bring the files in line with the list of items. fromServer: the list is confirmed by the cloud.
export async function sync(api, sid, items, fromServer) {
  const ids = new Set(items.map((i) => i.id));
  let changed = false;
  for (const it of items) {
    if (urls.has(it.id)) { missing.delete(it.id); continue; }
    if (await loadLocal(it.id)) { missing.delete(it.id); changed = true; continue; }
    if (it.src === 'cloud') { if (api && !queue.some((q) => q.id === it.id)) queue.push(it); }
    else missing.add(it.id);
  }
  for (const id of [...missing]) if (!ids.has(id)) missing.delete(id);
  if (fromServer) {
    const now = Date.now();
    for (const id of await fileIds().catch(() => [])) {
      if (ids.has(id) || now - (fresh.get(id) || 0) < 120e3) continue;
      await delFile(id).catch(() => {});
      if (urls.has(id)) { URL.revokeObjectURL(urls.get(id)); urls.delete(id); changed = true; }
    }
  }
  if (changed) onChange();
  if (api) pump(api, sid);
}

async function pump(api, sid) {
  if (busy) return;
  busy = true;
  try {
    while (queue.length) {
      onBusy(queue.length);
      const it = queue[0];
      try {
        const blob = await downloadPieces(api, sid, it);
        await putFile(it.id, blob);
        urls.set(it.id, URL.createObjectURL(blob));
        missing.delete(it.id);
        onChange();
      } catch (e) {
        console.warn('download failed', it.id, e);
        missing.add(it.id);
      }
      queue.shift();
    }
  } finally { busy = false; onBusy(0); }
}
