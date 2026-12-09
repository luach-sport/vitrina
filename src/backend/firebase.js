// Firebase (free Spark plan): anonymous sign-in + Firestore. No Storage, no Functions.
// Data (all prefixed vitrina_ because the project is shared): vitrina_screens/{sid} (settings, owners, status), vitrina_screens/{sid}/items/{iid}, vitrina_screens/{sid}/chunks/{iid_n},
// vitrina_codes/{code} → { sid, exp } for pairing a phone with a screen.
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager, doc, collection, getDoc, setDoc, updateDoc,
  deleteDoc, onSnapshot, query, where, writeBatch, arrayUnion, arrayRemove, Bytes, getDocs
} from 'firebase/firestore';
import { firebaseConfig } from '../config/firebase-config.js';

let auth, db, uid = null;
const SCREENS = 'vitrina_screens', CODES = 'vitrina_codes';

export async function init() {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  let cache;
  try { cache = persistentLocalCache({ tabManager: persistentMultipleTabManager() }); } catch (e) { cache = undefined; }
  db = initializeFirestore(app, cache ? { localCache: cache } : {});
  uid = await new Promise((resolve, reject) => {
    const stop = onAuthStateChanged(auth, async (u) => {
      if (u) { stop(); resolve(u.uid); return; }
      try { await signInAnonymously(auth); } catch (e) { stop(); reject(e); }
    });
  });
  return uid;
}
export const myUid = () => uid;

const sdoc = (sid) => doc(db, SCREENS, sid);
const items = (sid) => collection(db, SCREENS, sid, 'items');
const withId = (d) => ({ id: d.id, ...d.data() });

export function watchScreen(sid, cb, onErr) {
  return onSnapshot(sdoc(sid), (d) => cb(d.exists() ? withId(d) : null, !d.metadata.fromCache), (e) => onErr && onErr(e));
}
export function watchMyScreens(cb, onErr) {
  return onSnapshot(query(collection(db, SCREENS), where('owners', 'array-contains', uid)),
    (q) => cb(q.docs.map(withId)), (e) => onErr && onErr(e));
}
export async function createScreen(sid, data) { await setDoc(sdoc(sid), { ...data, owners: [], playerUid: uid }); }
export const updateScreen = (sid, patch) => updateDoc(sdoc(sid), patch);
export async function deleteScreen(sid) { await deleteDoc(sdoc(sid)); }

export async function getCode(code) {
  const d = await getDoc(doc(db, CODES, code));
  return d.exists() ? d.data() : null;
}
export async function setCode(code, sid, exp) { await setDoc(doc(db, CODES, code), { sid, exp }); }
export async function delCode(code) { try { await deleteDoc(doc(db, CODES, code)); } catch (e) { /* already gone */ } }
export const claimScreen = (sid, code) => updateDoc(sdoc(sid), { owners: arrayUnion(uid), claim: code });
export const leaveScreen = (sid) => updateDoc(sdoc(sid), { owners: arrayRemove(uid) });

// cb(list, fromServer): fromServer is false while only the offline copy is known.
export function watchItems(sid, cb, onErr) {
  return onSnapshot(items(sid), { includeMetadataChanges: true }, (q) => cb(q.docs.map(withId), !q.metadata.fromCache), (e) => onErr && onErr(e));
}
export async function addItem(sid, iid, data) { await setDoc(doc(items(sid), iid), data); }
export const updateItem = (sid, iid, patch) => updateDoc(doc(items(sid), iid), patch);
export async function updateItems(sid, list) {
  for (let i = 0; i < list.length; i += 400) {
    const b = writeBatch(db);
    for (const { id, patch } of list.slice(i, i + 400)) b.update(doc(items(sid), id), patch);
    await b.commit();
  }
}
export async function deleteItem(sid, iid, parts) {
  const b = writeBatch(db);
  b.delete(doc(items(sid), iid));
  for (let i = 0; i < (parts || 0); i++) b.delete(doc(db, SCREENS, sid, 'chunks', iid + '_' + i));
  await b.commit();
}

// File pieces (a phone photo or a short video), each up to ~900 KB.
export async function putChunk(sid, iid, i, bytes) {
  await setDoc(doc(db, SCREENS, sid, 'chunks', iid + '_' + i), { d: Bytes.fromUint8Array(bytes) });
}
export async function getChunk(sid, iid, i) {
  const d = await getDoc(doc(db, SCREENS, sid, 'chunks', iid + '_' + i));
  if (!d.exists()) throw new Error('missing-chunk');
  return d.data().d.toUint8Array();
}
// When a whole screen is removed, its items and pieces go too.
export async function wipeScreen(sid) {
  for (const sub of ['items', 'chunks']) {
    const q = await getDocs(collection(db, SCREENS, sid, sub));
    const docs = q.docs;
    for (let i = 0; i < docs.length; i += 400) {
      const b = writeBatch(db);
      docs.slice(i, i + 400).forEach((d) => b.delete(d.ref));
      await b.commit();
    }
  }
}
