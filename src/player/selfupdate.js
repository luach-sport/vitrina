// When a new version of the screen is published, the screen reloads itself (checked every hour).
import { BUILD } from '../config/app.js';

export function watchForNewVersion() {
  if (!BUILD) return;
  setInterval(async () => {
    try {
      const r = await fetch('../version.json?t=' + Date.now(), { cache: 'no-store' });
      const v = await r.json();
      if (+v.build > BUILD) location.reload();
    } catch (e) { /* offline */ }
  }, 3600e3);
}
