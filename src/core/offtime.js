// When does the screen go dark? At night (a daily range) and on Shabbat and holidays (from before
// candle lighting until after havdalah), computed on the computer itself with the Hebrew calendar.
import { HebrewCalendar, Location } from '@hebcal/core';
import { cityById } from '../config/cities.js';
import { inRange } from './time.js';

let cache = { key: '', ranges: [], until: 0 };

// List of [start, end] times (ms) when Shabbat or Yom Tov is on, around "now".
export function holyRanges(shabbat, now = Date.now()) {
  const c = cityById(shabbat.city);
  const key = [c.id, shabbat.before, shabbat.after, Math.floor(now / 864e5)].join('|');
  if (cache.key === key && now < cache.until) return cache.ranges;
  const loc = new Location(c.lat, c.lng, c.il, c.tz, c.en, c.il ? 'IL' : '');
  const start = new Date(now - 3 * 864e5), end = new Date(now + 10 * 864e5);
  const ev = HebrewCalendar.calendar({ start, end, location: loc, candlelighting: true, il: c.il, candleLightingMins: c.cl, noModern: true, noMinorFast: true, noRoshChodesh: true, noSpecialShabbat: true });
  const marks = ev.filter((e) => e.eventTime && (e.getDesc() === 'Candle lighting' || e.getDesc() === 'Havdalah'))
    .map((e) => ({ on: e.getDesc() === 'Candle lighting', t: e.eventTime.getTime() }))
    .sort((a, b) => a.t - b.t);
  const before = (+shabbat.before || 0) * 60e3, after = (+shabbat.after || 0) * 60e3;
  const ranges = [];
  let open = null;
  for (const m of marks) {
    if (m.on && open == null) open = m.t - before;
    else if (!m.on && open != null) { ranges.push([open, m.t + after]); open = null; }
  }
  cache = { key, ranges, until: now + 6 * 3600e3 };
  return ranges;
}

// Returns 'shabbat', 'night' or null.
export function offReason(settings, now = new Date()) {
  const t = now.getTime();
  if (settings.shabbat && settings.shabbat.on) {
    try { if (holyRanges(settings.shabbat, t).some(([a, b]) => t >= a && t < b)) return 'shabbat'; } catch (e) { console.warn('calendar', e); }
  }
  if (settings.night && settings.night.on && inRange(settings.night.from, settings.night.to, now)) return 'night';
  return null;
}

// Next time the screen goes dark for Shabbat / holiday (for showing in the app).
export function nextHoly(shabbat, now = Date.now()) {
  const r = holyRanges(shabbat, now).find(([a, b]) => b > now);
  return r ? { from: new Date(r[0]), to: new Date(r[1]) } : null;
}
