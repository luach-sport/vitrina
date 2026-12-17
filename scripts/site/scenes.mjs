// The screenshots on Vitrina's site, taken by the Itzko site kit (kit/lib/shots.mjs in luach-sport/itzko).
// Everything runs in demo mode (?demo): the "cloud" lives in the browser, so the shop screen (/app/tv/) and the
// phone app (/app/) talk to each other inside one browser, with no internet. The products are drawn on a canvas.
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const SAMPLES = readFileSync(join(here, 'samples.js'), 'utf8');
const PHONE = { width: 360, height: 740 }, TV = { width: 960, height: 540 };
const CAPS = ['סניקרס X1 · ₪299', 'שעון ספורט · ₪449', 'תיק עור · ₪389', 'אוזניות אלחוטיות', 'משקפי שמש · 1+1', 'בושם חדש'];
const FRAMES = ['sale', 'gold', 'polaroid', 'new', 'neon', 'luxury'];

const cloud = (page, fn, arg) => page.evaluate(({ fn, arg }) => {
  const db = JSON.parse(localStorage.getItem('vt.demo-cloud'));
  new Function('db', 'arg', fn)(db, arg);
  localStorage.setItem('vt.demo-cloud', JSON.stringify(db));
}, { fn, arg });

async function phone(page, arg, hash, extra) {
  await page.setViewportSize(PHONE);
  await page.goto(arg.app + 'index.html?demo&r=' + Date.now() + '#/' + hash); // a fresh page each time (no sheet left open)
  await page.waitForSelector('#view .bar');
  await page.waitForTimeout(700);
  if (extra) await extra(page);
}

async function tv(page, arg, before) {
  await page.setViewportSize(TV);
  if (before) await before(page);
  await page.goto(arg.app + 'tv/?demo');
  await page.waitForTimeout(900);
}

export async function prepare(page, { base }) {
  const app = base + '/app/';
  const arg = { app };
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('vt.appLang', '"he"'); localStorage.setItem('vt.lang', '"he"'); });
  // 1) A shop screen shows a code, and the "phone" connects with it.
  await page.setViewportSize(TV);
  await page.goto(app + 'tv/?demo');
  await page.waitForFunction(() => /\d{3} \d{3}/.test((document.querySelector('.pair-code') || {}).textContent || ''));
  const code = (await page.textContent('.pair-code')).replace(/\D/g, '');
  await page.setViewportSize(PHONE);
  await page.goto(app + 'index.html?demo#/connect/' + code);
  await page.waitForSelector('.big-check');
  await page.fill('main input', 'חלון ראווה');
  await page.click('main .btn.primary');
  await page.waitForSelector('.tabs');
  arg.sid = (await page.evaluate(() => location.hash)).split('/')[2];
  // 2) Six products added "from the phone".
  const files = await page.evaluate(`(${SAMPLES})()`);
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click('.content-top .btn.primary')]);
  await chooser.setFiles(files.map((f) => ({ name: f.name, mimeType: 'image/jpeg', buffer: Buffer.from(f.b64, 'base64') })));
  await page.waitForFunction(() => document.querySelectorAll('.item').length === 6, null, { timeout: 30000 });
  // 3) Texts, frames, a schedule, one hidden item, and the screen's settings.
  await cloud(page, `
    const s = db.screens[arg.sid];
    const ids = Object.keys(s.items).sort((a, b) => s.items[a].order - s.items[b].order);
    ids.forEach((id, i) => Object.assign(s.items[id], { cap: arg.caps[i], frame: arg.frames[i], name: arg.caps[i].split(' · ')[0] }));
    s.items[ids[1]].dur = 15;
    s.items[ids[4]].sched = { days: [0, 1, 2, 3, 4], from: '10:00', to: '19:00' };
    s.items[ids[5]].on = false;
    Object.assign(s.settings, { dur: 60, clock: true, banner: { on: true, text: 'מבצע חנוכה! 1+1 על כל המשקפיים · משלוח חינם מעל ₪200', theme: 'gold', speed: 'mid', pos: 'bottom' },
      shabbat: { on: true, city: 'bnei-brak', before: 30, after: 10 }, night: { on: true, from: '23:00', to: '07:00' }, offShow: 'message', offText: '' });
  `, { sid: arg.sid, caps: CAPS, frames: FRAMES });
  // 4) The screen downloads the files once, so it can show them.
  await tv(page, arg);
  await page.waitForSelector('.slide', { timeout: 20000 });
  await page.waitForTimeout(2500);
  arg.items = await page.evaluate(() => localStorage.getItem('vt.items'));
  return arg;
}

export const reset = () => {};

const sheetScroll = (sel) => async (page) => { await page.evaluate((s) => { const el = document.querySelector(s); if (el) el.scrollIntoView({ block: 'start' }); }, sel); };
// Scroll a settings group (found by its title) to just under the sticky bars.
const group = (title) => async (page) => {
  await page.evaluate((t) => {
    const el = [...document.querySelectorAll('.group')].find((g) => g.querySelector('h3') && g.querySelector('h3').textContent.trim() === t);
    if (el) { el.scrollIntoView({ block: 'start' }); window.scrollBy(0, -112); }
  }, title);
};

export const SCENES = [
  // The phone app
  { name: 'home', run: (p, a) => phone(p, a, '') },
  { name: 'lang', run: (p, a) => phone(p, a, '', (pg) => pg.click('.lang-icon')), wait: 600 },
  { name: 'content', run: (p, a) => phone(p, a, 's/' + a.sid) },
  { name: 'select', run: (p, a) => phone(p, a, 's/' + a.sid, async (pg) => { await pg.click('.content-top .btn:not(.primary)'); for (const n of [0, 2, 4]) await pg.click('.item >> nth=' + n); }) },
  { name: 'frames', run: (p, a) => phone(p, a, 's/' + a.sid, async (pg) => { await pg.click('.item >> nth=2'); await pg.waitForSelector('.sheet .pv-btn'); await pg.click('.sheet .btn.full'); await pg.waitForSelector('.frame-grid'); }), wait: 1200 },
  { name: 'item', run: (p, a) => phone(p, a, 's/' + a.sid, async (pg) => { await pg.click('.item >> nth=0'); await pg.waitForSelector('.sheet .pv-btn'); }), wait: 900 },
  { name: 'item-sched', run: (p, a) => phone(p, a, 's/' + a.sid, async (pg) => { await pg.click('.item >> nth=4'); await pg.waitForSelector('.sheet .sched'); }), wait: 900, scroll: '.sheet .sched' },
  { name: 'settings', run: (p, a) => phone(p, a, 's/' + a.sid + '/settings') },
  { name: 'settings-play', run: (p, a) => phone(p, a, 's/' + a.sid + '/settings'), scroll: '#g-play' },
  { name: 'settings-banner', run: (p, a) => phone(p, a, 's/' + a.sid + '/settings'), scroll: '#g-banner' },
  { name: 'settings-closed', run: (p, a) => phone(p, a, 's/' + a.sid + '/settings'), scroll: '#g-closed' },
  { name: 'settings-phones', run: (p, a) => phone(p, a, 's/' + a.sid + '/settings'), scroll: '#g-phones' },
  { name: 'app', run: (p, a) => phone(p, a, 'app') },
  { name: 'english', run: (p, a) => phone(p, a, 's/' + a.sid, (pg) => pg.evaluate(() => localStorage.setItem('vt.appLang', '"en"')).then(() => pg.reload()).then(() => pg.waitForSelector('.item'))), after: 600 },
  { name: 'spanish', run: (p, a) => phone(p, a, 's/' + a.sid + '/settings', (pg) => pg.evaluate(() => localStorage.setItem('vt.appLang', '"es"')).then(() => pg.reload()).then(() => pg.waitForSelector('.group'))), after: 600 },
  // The shop screen (landscape)
  { name: 'tv-play', run: (p, a) => tv(p, a, (pg) => pg.evaluate(() => localStorage.setItem('vt.appLang', '"he"'))).then(() => p.waitForSelector('.slide.fr-sale:not(.leave)', { timeout: 15000 })), wait: 1600 },
  { name: 'tv-next', run: (p, a) => tv(p, a, (pg) => cloud(pg, 'db.screens[arg.sid].cmd = { t: "next", at: Date.now() };', { sid: a.sid })).then(() => p.waitForSelector('.slide.fr-gold:not(.leave)', { timeout: 15000 })), wait: 1800 },
  { name: 'tv-tools', run: (p, a) => tv(p, a).then(async () => { await p.waitForSelector('.slide'); await p.mouse.move(400, 300); await p.mouse.move(420, 310); }), wait: 500, after: 100 },
  { name: 'tv-pair', run: (p, a) => tv(p, a, (pg) => pg.evaluate(() => { localStorage.removeItem('vt.sid'); localStorage.removeItem('vt.items'); })).then(() => p.waitForFunction(() => /\d{3} \d{3}/.test((document.querySelector('.pair-code') || {}).textContent || ''))), wait: 900 },
  { name: 'tv-closed', run: (p, a) => tv(p, a, (pg) => pg.evaluate(({ sid, items }) => {
      localStorage.setItem('vt.sid', JSON.stringify(sid)); localStorage.setItem('vt.items', items);
      const db = JSON.parse(localStorage.getItem('vt.demo-cloud'));
      db.screens[sid].settings.night = { on: true, from: '00:00', to: '23:59' };
      localStorage.setItem('vt.demo-cloud', JSON.stringify(db));
    }, { sid: a.sid, items: a.items })).then(() => p.waitForSelector('#off:not([hidden])', { timeout: 15000 })), wait: 700 }
];
