// Adding pictures and videos from the shop computer itself (file picker or drag and drop).
// The file stays on this computer; only a small thumbnail goes to the cloud so the phone can see it.
import { kindOf, prepareImage, prepareVideo, baseName } from '../core/media.js';
import { rid } from '../core/ids.js';
import { addLocal } from './library.js';
import { nextOrder } from '../services/order.js';

export function pickFiles() {
  return new Promise((resolve) => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.multiple = true; inp.accept = 'image/*,video/*';
    inp.onchange = () => resolve([...inp.files]);
    inp.click();
  });
}

export async function addFiles(files, { api, sid, items, settings, onStep }) {
  let order = nextOrder(items), added = 0;
  const list = files.filter((f) => kindOf(f));
  for (const f of list) {
    onStep && onStep(list.length - added);
    try {
      const kind = kindOf(f);
      const p = kind === 'image' ? await prepareImage(f) : await prepareVideo(f);
      const iid = rid();
      await addLocal(iid, p.blob);
      await api.addItem(sid, iid, {
        name: baseName(f.name), kind, src: 'local', order: order++, on: true, frame: settings.frame || 'none',
        cap: '', thumb: p.thumb, w: p.w, h: p.h, len: p.len || 0, size: p.blob.size, mime: p.blob.type, added: Date.now(), by: 'pc'
      });
      added++;
    } catch (e) { console.warn('add failed', f.name, e); }
  }
  return added;
}
