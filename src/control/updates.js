// In-app updates (the same system as the other Itzko apps).
// Every release publishes a signed update.json next to the APK. The app checks it, verifies the signature with
// the public key it was built with, then downloads the new app content and switches to it (the native plugin
// checks the zip's SHA-256 and rolls back if the new version doesn't start). When a release also changes the
// Android part itself, the app offers the new APK instead.
import { CapacitorHttp } from '@capacitor/core';
import { App } from '@capacitor/app';
import { CapacitorUpdater } from '@capgo/capacitor-updater';
import { REPO, BUILD, APK_URL } from '../config/app.js';

const APP_ID = 'com.luachsport.vitrina';
const RELEASES = 'https://github.com/' + REPO + '/releases/';
const MANIFESTS = [RELEASES + 'latest/download/update.json', 'https://raw.githubusercontent.com/' + REPO + '/main/update.json'];
const KEY = (() => { try { return JSON.parse(import.meta.env.VITE_UPDATE_KEY || 'null'); } catch (e) { return null; } })();

export const isNative = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
export const U = { state: 'idle', info: null, payload: null, progress: 0, error: '', checkedAt: 0 };
const listeners = new Set();
export const onUpdate = (f) => { listeners.add(f); return () => listeners.delete(f); };
const notify = () => listeners.forEach((f) => { try { f(U); } catch (e) { console.warn(e); } });

// This version started fine. Without it, a broken update is rolled back automatically.
export function appReady() {
  if (isNative()) CapacitorUpdater.notifyAppReady().catch(() => {});
}

const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function verify(doc) {
  if (!KEY || !crypto.subtle) throw new Error('no-key');
  if (!doc || typeof doc.payload !== 'string' || typeof doc.sig !== 'string') throw new Error('bad-manifest');
  const ec = KEY.kty === 'EC';
  const key = await crypto.subtle.importKey('jwk', KEY, ec ? { name: 'ECDSA', namedCurve: KEY.crv } : { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify(ec ? { name: 'ECDSA', hash: 'SHA-256' } : { name: 'RSASSA-PKCS1-v1_5' }, key, b64(doc.sig), new TextEncoder().encode(doc.payload));
  if (!ok) throw new Error('bad-signature');
  const p = JSON.parse(doc.payload);
  if (p.app !== APP_ID) throw new Error('wrong-app');
  if (!/^[0-9a-f]{64}$/.test(String(p.sha256 || ''))) throw new Error('bad-checksum');
  if (typeof p.url !== 'string' || p.url.indexOf(RELEASES + 'download/') !== 0) throw new Error('bad-url');
  return p;
}

async function manifest() {
  let last = null;
  for (const url of MANIFESTS) {
    try {
      // Native HTTP: GitHub's download links don't allow browser (CORS) requests.
      const r = await CapacitorHttp.get({ url: url + '?t=' + Date.now(), responseType: 'text', connectTimeout: 15000, readTimeout: 15000 });
      if (r.status !== 200) { last = new Error('http ' + r.status); continue; }
      return await verify(typeof r.data === 'string' ? JSON.parse(r.data) : r.data);
    } catch (e) { last = e; }
  }
  throw last || new Error('no-manifest');
}

async function nativeBuild() {
  try { return parseInt((await App.getInfo()).build, 10) || 0; } catch (e) { return 0; }
}

// Returns U.info when a newer version exists, otherwise null.
export async function checkUpdate(manual) {
  if (!isNative() || !KEY) return null;
  if (U.state !== 'idle') return U.info;
  if (!manual && Date.now() - U.checkedAt < 30 * 60e3) return U.info;
  if (!navigator.onLine) { if (manual) { U.error = 'offline'; notify(); } return U.info; }
  U.state = 'checking'; U.error = ''; notify();
  try {
    const p = await manifest();
    U.checkedAt = Date.now();
    if (+p.build > BUILD) {
      U.payload = p;
      U.info = { version: String(p.version), build: +p.build, notes: Array.isArray(p.notes) ? p.notes.map(String).slice(0, 8) : [], inApp: (await nativeBuild()) >= (+p.minNative || 0) };
    } else { U.payload = null; U.info = null; }
  } catch (e) {
    console.warn('update check', e && e.message);
    if (manual) U.error = 'failed';
  }
  U.state = 'idle';
  notify();
  return U.info;
}

// Downloads, checks and switches to the new version. The app restarts into it.
export async function applyUpdate() {
  const p = U.payload;
  if (!p || !U.info) return false;
  if (!U.info.inApp) { openApk(); return false; }
  U.state = 'downloading'; U.progress = 0; U.error = ''; notify();
  let sub = null;
  try { sub = await CapacitorUpdater.addListener('download', (e) => { U.progress = Math.max(0, Math.min(100, +e.percent || 0)); notify(); }); } catch (e) { /* progress is optional */ }
  try {
    const bundle = await CapacitorUpdater.download({ url: p.url, version: p.version + '-b' + p.build, checksum: p.sha256 });
    U.state = 'applying'; notify();
    await new Promise((r) => setTimeout(r, 400));
    await CapacitorUpdater.set({ id: bundle.id });
    return true;
  } catch (e) {
    console.warn('update apply', e && e.message);
    U.state = 'idle'; U.error = 'failed'; notify();
    return false;
  } finally {
    try { if (sub && sub.remove) sub.remove(); } catch (e) { /* ignore */ }
  }
}

export const openApk = () => { window.open(APK_URL, '_blank'); };
