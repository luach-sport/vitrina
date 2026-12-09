import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inRange, scheduledNow } from '../../src/core/time.js';
import { holyRanges, offReason } from '../../src/core/offtime.js';

test('daily range across midnight', () => {
  assert.equal(inRange('22:00', '07:00', new Date(2026, 0, 1, 23, 0)), true);
  assert.equal(inRange('22:00', '07:00', new Date(2026, 0, 1, 6, 59)), true);
  assert.equal(inRange('22:00', '07:00', new Date(2026, 0, 1, 7, 0)), false);
  assert.equal(inRange('09:00', '17:00', new Date(2026, 0, 1, 12, 0)), true);
});

test('item schedule: days, hours and dates', () => {
  const fri = new Date(2026, 11, 11, 10, 0); // Friday
  assert.equal(scheduledNow({ days: [5] }, fri), true);
  assert.equal(scheduledNow({ days: [0, 1] }, fri), false);
  assert.equal(scheduledNow({ from: '08:00', to: '12:00' }, fri), true);
  assert.equal(scheduledNow({ start: '2026-12-12' }, fri), false);
  assert.equal(scheduledNow({ end: '2026-12-10' }, fri), false);
  assert.equal(scheduledNow({ start: '2026-12-01', end: '2026-12-31' }, fri), true);
});

test('Shabbat in Bnei Brak: off from before candle lighting to after havdalah', () => {
  const sh = { on: true, city: 'bnei-brak', before: 30, after: 10 };
  const fri = new Date('2026-12-11T10:00:00Z').getTime();
  const r = holyRanges(sh, fri).find(([a, b]) => b > fri);
  // candle lighting 14:06Z, minus 30 min; havdalah 15:17Z on Saturday, plus 10 min
  assert.equal(new Date(r[0]).toISOString(), '2026-12-11T13:36:00.000Z');
  assert.equal(new Date(r[1]).toISOString(), '2026-12-12T15:27:00.000Z');
  const s = { shabbat: sh, night: { on: false } };
  assert.equal(offReason(s, new Date('2026-12-12T08:00:00Z')), 'shabbat');
  assert.equal(offReason(s, new Date('2026-12-13T08:00:00Z')), null);
});

test('Pesach 2027: Yom Tov followed by Shabbat stays off the whole time', () => {
  const sh = { on: true, city: 'bnei-brak', before: 0, after: 0 };
  const t = new Date('2027-04-22T12:00:00Z');
  assert.equal(offReason({ shabbat: sh, night: {} }, t), 'shabbat');
});
