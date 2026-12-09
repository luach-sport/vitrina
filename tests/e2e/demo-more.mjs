// More checks in demo mode: files added on the shop computer, closed hours, rotation, language,
// a second phone, removing the screen.
import { chromium } from 'playwright';

const BASE = process.env.BASE || 'http://localhost:4173/';
const MEDIA = process.env.MEDIA || '/home/claude/testmedia/';
const OUT = process.env.OUT || '/home/claude/shots/';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({ locale: 'he-IL' });
const errors = [];
const watch = (p, n) => { p.on('pageerror', (e) => errors.push(n + ': ' + e.message)); p.on('console', (m) => m.type() === 'error' && errors.push(n + ' console: ' + m.text())); };
const tv = await ctx.newPage(); watch(tv, 'tv');
await tv.setViewportSize({ width: 1280, height: 720 });
await tv.goto(BASE + 'tv/?demo');
await tv.waitForFunction(() => /\d{3} \d{3}/.test((document.querySelector('.pair-code') || {}).textContent || ''));
const code = (await tv.textContent('.pair-code')).replace(/\D/g, '');

const phone = await ctx.newPage(); watch(phone, 'phone');
await phone.setViewportSize({ width: 390, height: 844 });
await phone.goto(BASE + '?demo#connect=' + code);            // as if the QR code was scanned
await phone.waitForSelector('.big-check', { timeout: 15000 });
await phone.click('button:has-text("שמירה")');
await phone.waitForSelector('.tabs');
const sid = (await phone.evaluate(() => location.hash)).split('/')[2];
console.log('paired by QR link, sid', sid);
await tv.waitForSelector('#pairing', { state: 'hidden' });
await phone.waitForSelector('.status.st-online', { timeout: 20000 });
console.log('phone sees the screen online');

// add files on the shop computer through the hidden toolbar
await tv.mouse.move(300, 300);
await tv.waitForSelector('.toolbar.show');
await tv.screenshot({ path: OUT + '11-tv-toolbar-empty.png' });
const [fc] = await Promise.all([tv.waitForEvent('filechooser'), tv.click('.toolbar button >> nth=0')]);
await fc.setFiles([MEDIA + 'p4.jpg', MEDIA + 'p2.jpg']);
await phone.waitForFunction(() => document.querySelectorAll('.item').length === 2, null, { timeout: 20000 });
await phone.waitForTimeout(600);
await phone.screenshot({ path: OUT + '12-phone-pc-items.png' });
await tv.waitForSelector('.slide.fr-none', { timeout: 15000 });
await tv.waitForTimeout(1500);
await tv.screenshot({ path: OUT + '13-tv-fullscreen-frame.png' });

// settings: English screen, rotate 90, night off now with message
await phone.click('.tabs a >> nth=1');
await phone.waitForSelector('.group');
await phone.click('.seg button:has-text("English")');
await tv.waitForFunction(() => document.documentElement.lang === 'en');
await phone.click('.seg button:has-text("90°")');
await tv.waitForTimeout(1500);
await tv.screenshot({ path: OUT + '14-tv-rotated.png' });
await phone.click('.seg button:has-text("0°")');
const now = new Date(); const pad = (n) => String(n).padStart(2, '0');
const from = pad((now.getHours() + 23) % 24) + ':00', to = pad((now.getHours() + 2) % 24) + ':00';
await phone.locator('.group:has(h3:has-text("כיבוי בלילה")) .switch').click();
await phone.waitForSelector('.group:has(h3:has-text("כיבוי בלילה")) input[type=time]');
await phone.locator('.group:has(h3:has-text("כיבוי בלילה")) input[type=time] >> nth=0').fill(from);
await phone.locator('.group:has(h3:has-text("כיבוי בלילה")) input[type=time] >> nth=0').dispatchEvent('change');
await phone.locator('.group:has(h3:has-text("כיבוי בלילה")) input[type=time] >> nth=1').fill(to);
await phone.locator('.group:has(h3:has-text("כיבוי בלילה")) input[type=time] >> nth=1').dispatchEvent('change');
await phone.click('.seg button:has-text("הודעה")');
await tv.waitForSelector('#off:not([hidden])', { timeout: 40000 });
await tv.waitForTimeout(800);
await tv.screenshot({ path: OUT + '15-tv-closed-message.png' });
console.log('closed text:', await tv.textContent('#off'));
await phone.locator('.group:has(h3:has-text("כיבוי בלילה")) .switch').click();
await tv.waitForSelector('#off', { state: 'hidden', timeout: 40000 });

// Shabbat section shows next closing time
await phone.locator('.group:has(h3:has-text("כיבוי בשבת")) .switch').click();
await phone.waitForSelector('.group:has(h3:has-text("כיבוי בשבת")) .hint');
console.log('shabbat hint:', await phone.textContent('.group:has(h3:has-text("כיבוי בשבת")) .hint'));

// second phone
await phone.click('button:has-text("חיבור טלפון נוסף")');
await tv.waitForSelector('#corner:not([hidden]) .corner-code', { timeout: 10000 });
await phone.waitForFunction(() => /\d{6}/.test((document.querySelector('#code-box') || {}).textContent || ''), null, { timeout: 10000 });
const code2 = (await tv.textContent('.corner-code')).replace(/\D/g, '');
await tv.screenshot({ path: OUT + '16-tv-corner-code.png' });
const ctx2 = await browser.newContext({ locale: 'es-ES' });
// a second phone in demo mode has to share storage with the screen, so use another tab path instead
const phone2 = await ctx.newPage(); watch(phone2, 'phone2');
await phone2.setViewportSize({ width: 390, height: 844 });
await phone2.goto(BASE + 'index.html?demo#/connect/' + code2);
await phone2.waitForSelector('.big-check', { timeout: 15000 });
await tv.waitForSelector('#corner', { state: 'hidden', timeout: 10000 });
console.log('second phone connected, corner code gone');
await phone2.evaluate(() => { localStorage.setItem('vt.appLang', '"es"'); });
await phone2.goto(BASE + 'index.html?demo#/s/' + sid + '/settings');
await phone2.waitForSelector('.group');
await phone2.screenshot({ path: OUT + '17-phone2-spanish.png' });

// remove the screen entirely → computer goes back to pairing
await phone.locator('button:has-text("מחיקת המסך")').click();
await phone.click('.sheet .btn.danger');
await tv.waitForSelector('#pairing:not([hidden])', { timeout: 15000 });
await phone.waitForSelector('.hero', { timeout: 10000 });
console.log('screen deleted, computer back to pairing');
console.log('errors:', errors.length ? errors.join('\n') : 'none');
await ctx2.close();
await browser.close();
