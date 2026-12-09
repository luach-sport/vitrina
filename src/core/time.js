// Time helpers: "HH:MM" ranges, dates, and whether an item is scheduled right now.
export const toMin = (hhmm) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || ''));
  return m ? Math.min(23, +m[1]) * 60 + Math.min(59, +m[2]) : null;
};
const nowMin = (d) => d.getHours() * 60 + d.getMinutes();
const ymd = (d) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
const parseYmd = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '')); return m ? +m[1] * 10000 + +m[2] * 100 + +m[3] : null; };

// Inside a daily range? Handles ranges that cross midnight (22:00 → 07:00).
export function inRange(from, to, d = new Date()) {
  const a = toMin(from), b = toMin(to);
  if (a == null || b == null || a === b) return false;
  const n = nowMin(d);
  return a < b ? n >= a && n < b : n >= a || n < b;
}

// sched = { days: [0..6] (empty = every day), from, to, start: 'YYYY-MM-DD', end }
export function scheduledNow(sched, d = new Date()) {
  if (!sched) return true;
  const day = d.getDay();
  if (Array.isArray(sched.days) && sched.days.length && !sched.days.includes(day)) return false;
  if (sched.from && sched.to && !inRange(sched.from, sched.to, d)) return false;
  const today = ymd(d), s = parseYmd(sched.start), e = parseYmd(sched.end);
  if (s && today < s) return false;
  if (e && today > e) return false;
  return true;
}

export const hasSchedule = (s) => !!(s && ((s.days && s.days.length) || (s.from && s.to) || s.start || s.end));
export const hhmm = (d) => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
export const pad2 = (n) => String(n).padStart(2, '0');
