// Shared app state: the cloud connection and the list of my screens (kept live).
import { ONLINE_GRACE_MS } from '../config/app.js';

export const S = { api: null, screens: [], screensReady: false, listeners: new Set(), error: null };

export function startScreens() {
  S.api.watchMyScreens((list) => {
    S.screens = list.sort((a, b) => (a.created || 0) - (b.created || 0));
    S.screensReady = true;
    S.listeners.forEach((f) => f());
  }, (e) => { S.error = e; S.listeners.forEach((f) => f()); });
}
export const onScreens = (f) => { S.listeners.add(f); return () => S.listeners.delete(f); };
export const screenById = (sid) => S.screens.find((s) => s.id === sid) || null;

// 'online' | 'offline' | 'shabbat' | 'night'
export function liveState(s) {
  const st = (s && s.status) || {};
  if (!st.seen || Date.now() - st.seen > ONLINE_GRACE_MS) return 'offline';
  return st.off || 'online';
}

export const sendCmd = (sid, t) => S.api.updateScreen(sid, { cmd: { t, at: Date.now() } });
export const setSetting = (sid, key, value) => S.api.updateScreen(sid, { ['settings.' + key]: value });
