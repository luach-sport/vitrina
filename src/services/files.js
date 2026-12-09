// Moving files through the cloud in pieces (a phone photo → the screen).
import { CHUNK_BYTES } from '../config/app.js';

export async function uploadPieces(api, sid, iid, blob, onProgress) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const parts = Math.max(1, Math.ceil(bytes.length / CHUNK_BYTES));
  for (let i = 0; i < parts; i++) {
    await api.putChunk(sid, iid, i, bytes.subarray(i * CHUNK_BYTES, (i + 1) * CHUNK_BYTES));
    onProgress && onProgress((i + 1) / parts);
  }
  return parts;
}

export async function downloadPieces(api, sid, item) {
  const out = [];
  for (let i = 0; i < (item.parts || 1); i++) out.push(await api.getChunk(sid, item.id, i));
  return new Blob(out, { type: item.mime || (item.kind === 'video' ? 'video/mp4' : 'image/jpeg') });
}
