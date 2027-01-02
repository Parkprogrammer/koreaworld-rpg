// The active selection belongs to one tab, the live wallet to the shared
// save. Check them only at a handoff or charge, never during a frame.
export const STORE = 'seoulworld-rpg.body.v1';
export const selection = new WeakMap();
export const selectedBody = ls => selection.get(ls);

// STORE is the commit marker written last by swap. The phone and life
// retain mutable state between saves. Remember the selection they loaded,
// even for a first game with neither a marker nor a possession event.
// A different marker can also mean A -> B -> A at the same millisecond.
const watched = new WeakMap();
export function watchBody() {
  let ls;
  try {
    ls = globalThis.localStorage;
    if (!ls || watched.has(ls)) return;
    const raw = ls.getItem(STORE), id = owner(ls, raw);
    if (id) selection.set(ls, id);
    watched.set(ls, id ? raw : undefined);
  } catch {
    // A later successful read must not silently adopt another session.
    if (ls) watched.set(ls, undefined);
  }
}

export const bodyChanged = (ls, raw) => watched.has(ls) && watched.get(ls) !== raw;
export function selectBody(ls, id, raw) {
  selection.set(ls, id);
  if (watched.has(ls)) watched.set(ls, raw);
}

function owner(ls, raw) {
  // Reuse a checked marker. Never parse all the inactive citizens on a timer.
  if (watched.has(ls)) return bodyChanged(ls, raw) ? null : selectedBody(ls);
  const stored = raw == null ? { v: 1, cur: 'me', by: {} } : JSON.parse(raw);
  if (stored?.v !== 1 || !stored.by || typeof stored.by !== 'object' || Array.isArray(stored.by) ||
      typeof stored.cur !== 'string' || !stored.cur || stored.cur in Object.prototype) return null;
  const here = selectedBody(ls);
  return here && here !== stored.cur ? null : stored.cur;
}

// NPC conversations and idle journal flushes share the same per-body keys.
export function bodyWriter(write) {
  watchBody();
  return (key, value) => !!walletHolder() && write(key, value);
}

export function walletHolder() {
  try {
    const ls = globalThis.localStorage;
    if (!ls) return 'me';
    return owner(ls, ls.getItem(STORE));
  } catch {
    return null;
  }
}
