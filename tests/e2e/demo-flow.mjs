// End-to-end check in demo mode: the shop screen and the phone app side by side in one browser.
// Run: npx vite build && npx vite preview --port 4173 &  then  node tests/e2e/demo-flow.mjs
import { chromium } from 'playwright';

const BASE = process.env.BASE || 'http://localhost:4173/';
const MEDIA = process.env.MEDIA || '/home/claude/testmedia/';
const OUT = process.env.OUT || '/home/claude/shots/';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({ locale: 'he-IL' });
const errors = [];

const tv = await ctx.newPage();
await tv.setViewportSize({ width: 1280, height: 720 });
tv.on('pageerror', (e) => errors.push('tv: ' + e.message));
tv.on('console', (m) => m.type() === 'error' && errors.push('tv console: ' + m.text()));
await tv.goto(BASE + 'tv/?demo');
await tv.waitForSelector('.pair-code');
await tv.waitForFunction(() => /\d{3} \d{3}/.test(document.querySelector('.pair-code').textContent));
const code = (await tv.textContent('.pair-code')).replace(/\D/g, '');
await tv.screenshot({ path: OUT + '01-tv-pairing.png' });
console.log('code', code);

const phone = await ctx.newPage();
await phone.setViewportSize({ width: 390, height: 844 });
phone.on('pageerror', (e) => errors.push('phone: ' + e.message));
phone.on('console', (m) => m.type() === 'error' && errors.push('phone console: ' + m.text()));
await phone.goto(BASE + '?demo');
await phone.waitForSelector('.hero');
await phone.screenshot({ path: OUT + '02-phone-home-empty.png' });
await phone.click('button:has-text("חיבור מסך")');
await phone.fill('.code-input', code);
await phone.click('button:has-text("חיבור")');
await phone.waitForSelector('.big-check');
await phone.fill('input', 'חלון ראווה');
await phone.click('button:has-text("שמירה")');
await phone.waitForSelector('.tabs');
await tv.waitForSelector('#pairing', { state: 'hidden' });
await phone.screenshot({ path: OUT + '03-phone-screen-empty.png' });

// add pictures + a video from the phone
const [chooser] = await Promise.all([phone.waitForEvent('filechooser'), phone.click('button:has-text("הוספה מהטלפון")')]);
await chooser.setFiles(['p1.jpg', 'p2.jpg', 'p3.jpg', 'p4.jpg', 'p5.jpg', 'clip.mp4'].map((f) => MEDIA + f));
await phone.waitForFunction(() => document.querySelectorAll('.item').length === 6, null, { timeout: 30000 });
await phone.waitForTimeout(800);
await phone.screenshot({ path: OUT + '04-phone-content.png' });
await tv.waitForSelector('.slide', { timeout: 15000 });
await tv.waitForTimeout(1200);
await tv.screenshot({ path: OUT + '05-tv-playing.png' });

// select all → frame polaroid… then pick "gold" for all pictures
await phone.click('button:has-text("בחירה")');
await phone.click('.bulk-head .link');
await phone.click('.bulk-btns button:has-text("מסגרת")');
await phone.waitForSelector('.frame-grid');
await phone.waitForTimeout(500);
await phone.screenshot({ path: OUT + '06-phone-frames.png' });
await phone.click('.frame-opt[data-id="gold"]');
await phone.click('.sheet-foot button:has-text("לכל התמונות")');
await phone.click('button:has-text("סיום")');
await tv.waitForSelector('.slide.fr-gold', { timeout: 15000 });
await tv.waitForTimeout(1000);
await tv.screenshot({ path: OUT + '07-tv-gold.png' });

// edit one item: caption + sale frame
await phone.click('.item >> nth=0');
await phone.waitForSelector('.sheet textarea');
await phone.fill('.sheet textarea', 'סניקרס X1 · ₪299');
await phone.waitForTimeout(900);
await phone.click('.sheet .btn.full:has-text("מסגרת")');
await phone.click('.sheet-wrap:last-child .frame-opt[data-id="sale"]');
await phone.click('.sheet-wrap:last-child .sheet-foot .btn.primary');
await phone.waitForTimeout(700);
await phone.screenshot({ path: OUT + '08-phone-item.png' });
await phone.click('.sheet-wrap:last-child .sheet-head .icon-btn');

// banner + clock from settings
await phone.click('.tabs a:has-text("הגדרות")');
await phone.waitForSelector('.group');
const bannerToggle = phone.locator('.group:has(h3:has-text("פס טקסט")) .switch');
await bannerToggle.click();
await phone.fill('.group:has(h3:has-text("פס טקסט")) textarea', 'מבצע חנוכה! 1+1 על כל המשקפיים · משלוח חינם מעל ₪200');
await phone.waitForTimeout(1200);
await phone.locator('.group:has(h3:has-text("הצגה")) .set-row:has-text("שעון") .switch').click();
await phone.screenshot({ path: OUT + '09-phone-settings.png', fullPage: true });

// jump the screen to the item with the caption
await tv.waitForSelector('.banner:not([hidden])', { timeout: 10000 });
for (let i = 0; i < 8; i++) {
  if (await tv.$('.slide.fr-sale:not(.leave)')) break;
  await phone.evaluate(() => 0);
  await tv.waitForTimeout(400);
  const nextBtn = phone.locator('.ctl[aria-label="הבא"]');
  await nextBtn.click();
  await tv.waitForTimeout(1300);
}
await tv.waitForTimeout(800);
await tv.screenshot({ path: OUT + '10-tv-sale-banner.png' });

console.log('errors:', errors.length ? errors.join('\n') : 'none');
await browser.close();
