// Order of items: a number per item; new items go to the end.
export const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0) || String(a.added || 0).localeCompare(String(b.added || 0));
export const nextOrder = (items) => items.reduce((m, it) => Math.max(m, +it.order || 0), 0) + 1;

// After dragging: give every item its new position, and return only the ones that changed.
export function reorderPatches(items, idsInOrder) {
  const out = [];
  idsInOrder.forEach((id, i) => {
    const it = items.find((x) => x.id === id);
    if (it && it.order !== i + 1) out.push({ id, patch: { order: i + 1 } });
  });
  return out;
}
