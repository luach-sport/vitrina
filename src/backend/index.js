// Picks the cloud: Firebase when it's set up, otherwise a demo "cloud" that lives in this browser only
// (lets you try the phone app and the screen side by side in two tabs).
import { isFirebaseConfigured } from '../config/firebase-config.js';

let api = null;
export const isDemo = () => !isFirebaseConfigured;

export async function backend() {
  if (api) return api;
  api = isFirebaseConfigured ? await import('./firebase.js') : await import('./local.js');
  await api.init();
  return api;
}
