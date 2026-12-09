// Pairing codes: a 6-digit code (valid PAIR_MINUTES) that a phone types to take control of this screen.
import { PAIR_MINUTES } from '../config/app.js';
import { pairCode } from '../core/ids.js';

let busy = false;

// Make sure the screen has a valid code. Returns the code.
export async function ensureCode(api, sid, screen) {
  const now = Date.now();
  if (screen && screen.pairCode && screen.pairExp - now > 60e3) return screen.pairCode;
  if (busy) return screen && screen.pairCode;
  busy = true;
  try {
    const exp = now + PAIR_MINUTES * 60e3;
    for (let tries = 0; tries < 6; tries++) {
      const code = pairCode();
      try {
        await api.setCode(code, sid, exp);
      } catch (e) { continue; } // taken by another screen
      if (screen && screen.pairCode) api.delCode(screen.pairCode);
      await api.updateScreen(sid, { pairCode: code, pairExp: exp });
      return code;
    }
    throw new Error('no-code');
  } finally { busy = false; }
}

// After a phone connected (or the time ran out), the code stops working.
export async function revokeCode(api, sid, screen) {
  if (!screen || !screen.pairCode) return;
  api.delCode(screen.pairCode);
  await api.updateScreen(sid, { pairCode: null, pairExp: 0 }).catch(() => {});
}
