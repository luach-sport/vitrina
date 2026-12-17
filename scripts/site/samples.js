// Six sample "products" drawn on a canvas (no photos of anything real), used only for the site's screenshots.
// Runs inside the page: returns [{ name, b64 }] JPEG files.
async () => {
  const W = 1200, H = 900;
  const items = [
    ['sneakers', ['#ff6b5a', '#c2185b'], (g) => { g.beginPath(); g.moveTo(330, 560); g.quadraticCurveTo(360, 420, 520, 400); g.lineTo(640, 470); g.quadraticCurveTo(800, 500, 880, 560); g.quadraticCurveTo(900, 620, 860, 630); g.lineTo(340, 630); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.fillRect(330, 610, 550, 26); }],
    ['watch', ['#4facfe', '#1a3a8f'], (g) => { g.fillRect(540, 180, 120, 540); g.fillStyle = '#fff'; g.beginPath(); g.arc(600, 450, 170, 0, 7); g.fill(); g.fillStyle = '#1a3a8f'; g.beginPath(); g.arc(600, 450, 140, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 12; g.beginPath(); g.moveTo(600, 450); g.lineTo(600, 350); g.moveTo(600, 450); g.lineTo(670, 470); g.stroke(); }],
    ['bag', ['#b388ff', '#5e35b1'], (g) => { g.lineWidth = 34; g.strokeStyle = g.fillStyle; g.beginPath(); g.arc(600, 380, 120, Math.PI, 0); g.stroke(); g.beginPath(); g.roundRect(380, 370, 440, 330, 40); g.fill(); g.fillStyle = '#ffd54f'; g.fillRect(570, 450, 60, 40); }],
    ['headphones', ['#43e97b', '#0b7a4b'], (g) => { g.lineWidth = 40; g.strokeStyle = g.fillStyle; g.beginPath(); g.arc(600, 470, 210, Math.PI, 0); g.stroke(); g.beginPath(); g.roundRect(355, 440, 110, 200, 40); g.fill(); g.beginPath(); g.roundRect(735, 440, 110, 200, 40); g.fill(); }],
    ['sunglasses', ['#ffd54f', '#e65100'], (g) => { g.beginPath(); g.ellipse(470, 470, 150, 110, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(730, 470, 150, 110, 0, 0, 7); g.fill(); g.lineWidth = 26; g.strokeStyle = g.fillStyle; g.beginPath(); g.moveTo(560, 440); g.quadraticCurveTo(600, 400, 640, 440); g.stroke(); }],
    ['perfume', ['#ff9ac2', '#ad1457'], (g) => { g.beginPath(); g.roundRect(470, 380, 260, 330, 50); g.fill(); g.fillRect(560, 300, 80, 90); g.fillStyle = '#ffd54f'; g.beginPath(); g.roundRect(540, 250, 120, 60, 14); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(500, 420, 40, 240); }]
  ];
  const out = [];
  for (const [name, [a, b], draw] of items) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, a); gr.addColorStop(1, b);
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); g.arc(600, 460, 330, 0, 7); g.fill();
    g.fillStyle = b; draw(g);
    g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(600, 760, 260, 26, 0, 0, 7); g.fill();
    out.push({ name: name + '.jpg', b64: c.toDataURL('image/jpeg', 0.86).split(',')[1] });
  }
  return out;
}
