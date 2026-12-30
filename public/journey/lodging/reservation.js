// Game reservations only. All timestamps use absolute in-game minutes.
// Rates are the game's quote for each occupied night, never a live offer.
const busy = new WeakSet();
const integer = (n, min, max) => Number.isSafeInteger(n) && n >= min && n <= max;
const key = s => typeof s === 'string' && s.trim() === s && s.length > 0 && s.length <= 160;

export function status(s, now) {
  if (!integer(now, 0, 1440000000)) return 'locked';
  if (s == null) return 'free';
  if (!key(s.site) || !key(s.room) || !integer(s.guests, 1, s.capacity) ||
      !integer(s.capacity, 1, 999) || !integer(s.start, 0, 1440000000) ||
      !integer(s.until, s.start + 1, s.end) || !integer(s.end, s.until, 1440000000) ||
      !integer(s.total, 1, Number.MAX_SAFE_INTEGER) || typeof s.paid !== 'boolean' ||
      !Array.isArray(s.done) || s.done.length > 64 || !s.done.every(key) ||
      new Set(s.done).size !== s.done.length || (!s.paid && s.done.length)) return 'invalid';
  if (now >= (s.paid ? s.end : s.until)) return 'expired';
  return now < s.start ? (s.paid ? 'locked' : 'reserved') :
    s.paid ? 'guest' : 'arrival';
}

export function reserve(wallet, now, room, day, guests, prices) {
  if (busy.has(wallet) || !['free','expired'].includes(status(wallet.stay, now)) ||
      room?.open !== true || !integer(day, Math.floor(now / 1440), 999999) ||
      !integer(room.arrive, 0, 1439) || !integer(room.depart, 0, 1439) ||
      !integer(room.hold, 1, 1440) || !Array.isArray(prices) ||
      !integer(prices.length, 1, 365) || !integer(guests, 1, room.capacity)) return false;
  let total = 0;
  for (const rate of prices) {
    if (!integer(rate, 1, Number.MAX_SAFE_INTEGER)) return false;
    total += rate;
    if (total > Number.MAX_SAFE_INTEGER) return false;
  }
  const start = day * 1440 + room.arrive;
  const end = (day + prices.length) * 1440 + room.depart;
  const next = {site:room.site, room:room.id, capacity:room.capacity, guests,
    start, end, until:Math.min(start + room.hold, end), total, paid:false, done:[]};
  if (!['reserved','arrival'].includes(status(next, now))) return false;
  wallet.stay = next;
  return true;
}

export async function checkIn(wallet, site, time, here, pay) {
  const s = wallet.stay;
  if (!s || busy.has(wallet)) return false;
  const amount = s.total;
  const valid = () => here() && wallet.stay === s && s.site === site &&
    s.total === amount && status(s, time()) === 'arrival';
  if (!valid()) return false;
  busy.add(wallet);
  try {
    if (!await pay(amount, valid)) return false;
    wallet.stay = {...s, paid:true};
    return true;
  } finally { busy.delete(wallet); }
}

export function finish(wallet, now, site, action) {
  const s = wallet.stay, p = status(s, now);
  if (!s || busy.has(wallet) || site !== s.site) return false;
  if ((action === 'cancel' && (p === 'reserved' || p === 'arrival')) ||
      (action === 'checkout' && p === 'guest') ||
      (action === 'clear' && (p === 'expired' || p === 'invalid'))) {
    delete wallet.stay;
    return true;
  }
  return false;
}

export function visit(wallet, now, site, activity, allowed) {
  const s = wallet.stay;
  if (status(s, now) !== 'guest' || s.site !== site || !key(activity) ||
      !allowed.has(activity) || s.done.includes(activity) || s.done.length >= 64) return false;
  wallet.stay = {...s, done:[...s.done, activity]};
  return true;
}
