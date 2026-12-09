// Adding pictures and videos from the phone: photos are shrunk to screen size first, so it's quick.
import { kindOf, prepareImage, prepareVideo, baseName } from '../core/media.js';
import { rid } from '../core/ids.js';
import { MAX_PHONE_VIDEO_MB } from '../config/app.js';
import { uploadPieces } from '../services/files.js';
import { nextOrder } from '../services/order.js';
import { t } from '../i18n/index.js';
import { S } from './state.js';
import { toast } from './ui.js';

export function pickFromPhone() {
  return new Promise((resolve) => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.multiple = true; inp.accept = 'image/*,video/*';
    inp.onchange = () => resolve([...inp.files]);
    inp.click();
  });
}

export async function uploadFiles(sid, files, items, settings, onProgress) {
  const list = files.filter((f) => kindOf(f));
  let order = nextOrder(items), added = 0;
  for (let i = 0; i < list.length; i++) {
    const f = list[i], kind = kindOf(f);
    onProgress(t('uploading', { i: i + 1, n: list.length }), i / list.length);
    if (kind === 'video' && f.size > MAX_PHONE_VIDEO_MB * 1048576) { toast(t('videoTooBig', { name: baseName(f.name), mb: MAX_PHONE_VIDEO_MB }), 5000); continue; }
    try {
      const p = kind === 'image' ? await prepareImage(f) : await prepareVideo(f);
      const iid = rid();
      const parts = await uploadPieces(S.api, sid, iid, p.blob, (x) => onProgress(t('uploading', { i: i + 1, n: list.length }), (i + x) / list.length));
      await S.api.addItem(sid, iid, {
        name: baseName(f.name) || (kind === 'image' ? t('image') : t('video')), kind, src: 'cloud', parts,
        order: order++, on: true, frame: kind === 'image' ? settings.frame || 'none' : 'none', cap: '',
        thumb: p.thumb, w: p.w, h: p.h, len: p.len || 0, size: p.blob.size, mime: p.blob.type || f.type, added: Date.now(), by: 'phone'
      });
      added++;
    } catch (e) { console.warn('upload failed', f.name, e); toast(t('errGeneric')); }
  }
  onProgress('', 1);
  return added;
}
