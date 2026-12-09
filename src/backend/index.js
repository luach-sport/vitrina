// Picks the cloud: Firebase when it's set up, otherwise a demo "cloud" that lives in this browser only
// (lets you try the phone app and the screen side by side in two tabs).
import { isFirebaseConfigured } from '../config/firebase-config.js';

let api = null;
// "?demo" in the address forces demo mode (used by the browser tests).
const forced = typeof location !== 'undefined' && new URLSearchParams(location.search).has('demo');
export const isDemo = () => forced || !isFirebaseConfigured;

export async function backend() {
  if (api) return api;
  api = isDemo() ? await import('./local.js') : await import('./firebase.js');
  await api.init();
  return api;
}
