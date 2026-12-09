// Optional clock in the corner.
import { hhmm } from '../core/time.js';
let timer = null;
export function renderClock(el, on) {
  el.hidden = !on;
  clearInterval(timer);
  if (!on) return;
  const tick = () => { el.textContent = hhmm(new Date()); };
  tick();
  timer = setInterval(tick, 10e3);
}
