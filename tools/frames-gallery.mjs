// Renders all 20 frames into one picture (for the explanation site / README).
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';

const css = "@font-face{font-family:'Rubik';src:url('file://" + process.cwd() + "/public/fonts/Rubik-var.ttf');font-weight:300 900}\n" + readFileSync('src/styles/frames.css', 'utf8');
const src = readFileSync('src/frames/frames.js', 'utf8');
const frames = [...src.matchAll(/\{ id: '([a-z]+)', he: '([^']+)'/g)].map((m) => ({ id: m[1], he: m[2] }));
const media = process.env.MEDIA || '/home/claude/testmedia/';
const imgs = ['p1.jpg', 'p2.jpg', 'p3.jpg', 'p4.jpg', 'p5.jpg'].map((f) => 'data:image/jpeg;base64,' + readFileSync(media + f).toString('base64'));
const sizes = [[1600, 1067], [1200, 1200], [1080, 1350], [1920, 1080], [1500, 1000]];
const caps = ['', 'שעון פרו · ₪499', '', 'אוזניות · חדש!', ''];
const badge = { sale: 'מבצע!', new: 'חדש!' };
const cells = frames.map((f, i) => {
  const k = i % 5, ar = (sizes[k][0] / sizes[k][1]).toFixed(4), cap = caps[k];
  return `<figure><div class="pv"><div class="slide fr-${f.id}${cap ? ' has-cap' : ''}" style="--img:url('${imgs[k]}');--ar:${ar}">
    <div class="fr-bg"></div><div class="fr-box"><div class="fr-media"><img src="${imgs[k]}"></div>${cap ? `<div class="fr-cap" dir="rtl">${cap}</div>` : ''}</div>
    ${badge[f.id] ? `<div class="fr-badge">${badge[f.id]}</div>` : ''}</div></div><figcaption>${i + 1}. ${f.he}</figcaption></figure>`;
}).join('');
const html = `<html dir="rtl"><head><style>${css}
body{margin:0;background:#151a3d;font-family:Rubik,sans-serif;padding:28px}
h1{color:#ffcc1f;margin:0 0 20px;font-size:30px}
.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:18px}
figure{margin:0}.pv{position:relative;aspect-ratio:16/9;border-radius:10px;overflow:hidden;isolation:isolate}
figcaption{color:#fff;text-align:center;margin-top:6px;font-size:17px}</style></head>
<body><h1>Vitrina · 20 המסגרות</h1><div class="grid">${cells}</div></body></html>`;
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
await page.setContent(html);
await page.waitForTimeout(600);
await page.screenshot({ path: process.env.OUT || 'frames-gallery.png', fullPage: true });
await browser.close();
console.log('done');
