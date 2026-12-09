// Small values saved on this device (localStorage), with a safe fallback when storage is blocked.
const mem = {};
export function load(key, def) {
  try { const v = localStorage.getItem('vt.' + key); return v == null ? def : JSON.parse(v); } catch (e) { return key in mem ? mem[key] : def; }
}
export function save(key, val) {
  try { localStorage.setItem('vt.' + key, JSON.stringify(val)); } catch (e) { mem[key] = val; }
}
export function remove(key) {
  try { localStorage.removeItem('vt.' + key); } catch (e) { delete mem[key]; }
}
