// Renders public/icon.svg to the PNG sizes the web app and Android need (run: node tools/make-icons.mjs).
import { chromium } from 'playwright';
import { readFileSync, mkdirSync } from 'node:fs';

const svg = readFileSync('public/icon.svg', 'utf8');
const fg = svg.replace('<rect width="512" height="512" rx="112" fill="#151a3d"/>', '').replace('viewBox="0 0 512 512"', 'viewBox="-96 -96 704 704"');
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const page = await browser.newPage();
async function png(src, size, out, round) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0;background:transparent">
    <div style="width:${size}px;height:${size}px;${round ? 'border-radius:50%;overflow:hidden;' : ''}">${src.replace('<svg ', `<svg width="${size}" height="${size}" `)}</div></body></html>`);
  await page.screenshot({ path: out, omitBackground: true });
}
await png(svg, 512, 'public/icon-512.png');
await png(svg, 192, 'public/icon-192.png');
await png(svg, 180, 'public/apple-touch-icon.png');
const dens = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
for (const [d, s] of Object.entries(dens)) {
  const dir = `android-res/mipmap-${d}`;
  mkdirSync(dir, { recursive: true });
  await png(svg, s, `${dir}/ic_launcher.png`);
  await png(svg, s, `${dir}/ic_launcher_round.png`, true);
  await png(fg, Math.round(s * 2.25), `${dir}/ic_launcher_foreground.png`);
}
await browser.close();
console.log('icons done');
