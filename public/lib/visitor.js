// A subway round trip can restore the same person and position without
// changing tpFrom. Invalidate pending actions even if the place stays loaded.
const trips = new WeakMap();
export function interruptVisitors(st) {
  if (st) trips.set(st, (trips.get(st) || 0) + 1);
}

// An E-key candidate can live longer than a character, a teleport or a payment dialog.
export function visitor(ctx) {
  const g = ctx.G(), st = ctx.st ?? g.st, from = st.tpFrom;
  const who = () => (typeof g.npc === 'function' ? g.npc() : g.npc)?.life?.n?.uuid;
  const id = who(), trip = trips.get(st);
  return () => !ctx.signal?.aborted && !st.metro && trips.get(st) === trip && ctx.G() === g && (ctx.st ?? g.st) === st && st.tpFrom === from && who() === id;
}
