const key = 'seoulworld-rpg.rural-tickets.v1';

// Read on each stamp attempt. The phone can remain open during a ride.
export function walker() {
  const game = globalThis.__game;
  const st = game?.st;
  if (st?.mode !== 'walk' || !st.onGround || st.seat || st.bike || st.swimP) return null;
  if (game.traffic?.riding || st.metro || st.busRide || st.airRide || st.boatRide) return null;
  if (st.stay || st.hallEye || st.airView?.inside ||
      globalThis.document?.body?.matches?.('.hm-in,.ci-inside,.metro-inside')) return null;
  const {x,z} = st.pos ?? {};
  return Number.isFinite(x) && Number.isFinite(z) ? {x,z} : null;
}

// ticket-progress validates the trip and earned station names.
const isBook = value => value !== null && typeof value === 'object' && !Array.isArray(value);

export function loadTickets() {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const book = JSON.parse(raw);
    return isBook(book) ? book : null;
  } catch {
    return null;
  }
}

export function saveTickets(book) {
  try {
    if (!isBook(book)) return false;
    localStorage.setItem(key, JSON.stringify(book));
    return true;
  } catch {
    return false;
  }
}