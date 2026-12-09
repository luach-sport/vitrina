// Pictures and videos: shrinking photos, thumbnails, sizes.
import { IMAGE_MAX_SIDE, THUMB_SIDE } from '../config/app.js';

export const kindOf = (file) => (String(file.type).startsWith('video/') ? 'video' : String(file.type).startsWith('image/') ? 'image' : null);
export const baseName = (name) => String(name || '').replace(/\.[^.]+$/, '').slice(0, 60);

function loadImage(blob) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => resolve({ img, url });
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('bad-image')); };
    img.src = url;
  });
}

function draw(src, w, h, side, type = 'image/jpeg', q = 0.85) {
  const k = Math.min(1, side / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * k));
  c.height = Math.max(1, Math.round(h * k));
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(src, 0, 0, c.width, c.height);
  return c;
}
const toBlob = (c, type, q) => new Promise((r) => c.toBlob(r, type, q));

// A photo from the phone: shrink to screen size (fast to upload) + a small thumbnail.
export async function prepareImage(file, maxSide = IMAGE_MAX_SIDE) {
  const { img, url } = await loadImage(file);
  try {
    const w = img.naturalWidth, h = img.naturalHeight;
    const big = draw(img, w, h, maxSide);
    const blob = Math.max(w, h) <= maxSide && file.size < 600e3 && file.type === 'image/jpeg' ? file : await toBlob(big, 'image/jpeg', 0.86);
    const thumb = draw(img, w, h, THUMB_SIDE).toDataURL('image/jpeg', 0.7);
    return { blob, thumb, w, h };
  } finally { URL.revokeObjectURL(url); }
}

// A video: a thumbnail from the first second, plus its size and length.
export function prepareVideo(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement('video');
    v.muted = true; v.preload = 'metadata'; v.playsInline = true;
    let done = false;
    const finish = (thumb) => {
      if (done) return; done = true;
      const out = { blob: file, thumb: thumb || '', w: v.videoWidth || 16, h: v.videoHeight || 9, len: Math.round(v.duration || 0) };
      URL.revokeObjectURL(url);
      resolve(out);
    };
    v.onloadedmetadata = () => { try { v.currentTime = Math.min(1, (v.duration || 2) / 2); } catch (e) { finish(''); } };
    v.onseeked = () => {
      try { finish(draw(v, v.videoWidth, v.videoHeight, THUMB_SIDE).toDataURL('image/jpeg', 0.7)); } catch (e) { finish(''); }
    };
    v.onerror = () => finish('');
    setTimeout(() => finish(''), 8000);
    v.src = url;
  });
}

export const mb = (bytes) => Math.round((bytes / 1048576) * 10) / 10;
