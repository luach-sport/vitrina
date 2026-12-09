// Demo cloud: the same functions as firebase.js, kept in this browser's localStorage and shared
// between tabs, so the phone app and the screen can be tried side by side without any setup.
import { rid } from '../core/ids.js';

const KEY = 'vt.demo-cloud';
const chan = 'BroadcastChannel' in window ? new BroadcastChannel('vt-demo') : null;
const subs = new Set();
let uid = null;

const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || { screens: {}, codes: {}, chunks: {} }; } catch (e) { return { screens: {}, codes: {}, chunks: {} }; } };
function write(db) {
  localStorage.setItem(KEY, JSON.stringify(db));
  chan && chan.postMessage(1);
  notify();
}
const notify = () => setTimeout(() => subs.forEach((f) => f()), 0);
chan && (chan.onmessage = () => notify());
window.addEventListener('storage', (e) => e.key === KEY && notify());
const sub = (fn) => { subs.add(fn); fn(); return () => subs.delete(fn); };
const clone = (x) => JSON.parse(JSON.stringify(x));

export async function init() {
  uid = sessionStorage.getItem('vt.demo-uid') || localStorage.getItem('vt.demo-uid.' + location.pathname) || rid(12);
  localStorage.setItem('vt.demo-uid.' + location.pathname, uid);
  return uid;
}
export const myUid = () => uid;

function screenOut(s, sid) { if (!s) return null; const { items, ...rest } = s; return clone({ id: sid, ...rest }); }

export const watchScreen = (sid, cb) => sub(() => cb(screenOut(read().screens[sid], sid), true));
export const watchMyScreens = (cb) => sub(() => {
  const all = read().screens;
  cb(Object.keys(all).filter((k) => (all[k].owners || []).includes(uid)).map((k) => screenOut(all[k], k)));
});
export async function createScreen(sid, data) { const db = read(); db.screens[sid] = { ...clone(data), owners: [], playerUid: uid, items: {} }; write(db); }

function setPath(obj, path, val) {
  const parts = path.split('.');
  let o = obj;
  while (parts.length > 1) { const p = parts.shift(); o[p] = o[p] && typeof o[p] === 'object' ? o[p] : {}; o = o[p]; }
  o[parts[0]] = val;
}
export async function updateScreen(sid, patch) {
  const db = read(); const s = db.screens[sid]; if (!s) throw new Error('not-found');
  for (const k in patch) setPath(s, k, clone(patch[k]));
  write(db);
}
export async function deleteScreen(sid) { const db = read(); delete db.screens[sid]; write(db); }
export async function getCode(code) { return read().codes[code] || null; }
export async function setCode(code, sid, exp) { const db = read(); db.codes[code] = { sid, exp }; write(db); }
export async function delCode(code) { const db = read(); delete db.codes[code]; write(db); }
export async function claimScreen(sid, code) {
  const db = read(); const s = db.screens[sid];
  if (!s || s.pairCode !== code || s.pairExp < Date.now()) throw new Error('permission-denied');
  if (!s.owners.includes(uid)) s.owners.push(uid);
  write(db);
}
export async function leaveScreen(sid) { const db = read(); const s = db.screens[sid]; if (s) s.owners = s.owners.filter((u) => u !== uid); write(db); }

export const watchItems = (sid, cb) => sub(() => {
  const s = read().screens[sid];
  cb(s ? Object.keys(s.items || {}).map((k) => ({ id: k, ...s.items[k] })) : [], true);
});
export async function addItem(sid, iid, data) { const db = read(); db.screens[sid].items[iid] = clone(data); write(db); }
export async function updateItem(sid, iid, patch) {
  const db = read(); const it = db.screens[sid] && db.screens[sid].items[iid]; if (!it) return;
  for (const k in patch) setPath(it, k, clone(patch[k]));
  write(db);
}
export async function updateItems(sid, list) {
  const db = read(); const s = db.screens[sid];
  for (const { id, patch } of list) if (s.items[id]) for (const k in patch) setPath(s.items[id], k, clone(patch[k]));
  write(db);
}
export async function deleteItem(sid, iid, parts) {
  const db = read(); delete db.screens[sid].items[iid];
  for (let i = 0; i < (parts || 0); i++) delete db.chunks[sid + '/' + iid + '_' + i];
  write(db);
}
const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768)); return btoa(s); };
export async function putChunk(sid, iid, i, bytes) { const db = read(); db.chunks[sid + '/' + iid + '_' + i] = b64(bytes); write(db); }
export async function getChunk(sid, iid, i) {
  const s = read().chunks[sid + '/' + iid + '_' + i];
  if (!s) throw new Error('missing-chunk');
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}
export async function wipeScreen(sid) { const db = read(); for (const k of Object.keys(db.chunks)) if (k.startsWith(sid + '/')) delete db.chunks[k]; write(db); }
