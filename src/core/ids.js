// Random ids and pairing codes.
const ABC = 'abcdefghijkmnpqrstuvwxyz23456789';
export function rid(n = 16) {
  const a = crypto.getRandomValues(new Uint8Array(n));
  return Array.from(a, (x) => ABC[x % ABC.length]).join('');
}
export function pairCode() {
  const a = crypto.getRandomValues(new Uint32Array(1))[0] % 900000;
  return String(100000 + a);
}
