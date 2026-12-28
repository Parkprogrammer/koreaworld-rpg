// The countryside already draws these estimated wooden platforms. Read only
// the front edge of a finished one. Its path and the seated villagers share
// the same 42 cm boards and face local +z.
import { visitor } from '../../lib/visitor.js';
import { mats, peppers } from './season.js';

const providers = new WeakMap();
const G = () => globalThis.__game;
const EDGE = .75;
const RANGE = 1.65;

export function detach(data) {
  const p = data.provider;
  if (p?.data === data) p.data = p.env = null;
  data.provider = null;
}

export function attach(data, env) {
  const interact = G()?.interact;
  if (env.signal?.aborted || !interact?.register) return detach(data);
  let p = providers.get(interact);
  if (!p) {
    p = { near };
    providers.set(interact, p);
    interact.register(p);
  }
  if (data.provider === p && p.data === data && p.env === env) return;
  if (data.provider !== p) detach(data);
  data.provider = p;
  p.data = data;
  p.env = env;
}

function open(env, b) {
  const built = G()?.scene?.userData?.nature?.built;
  return built?.get(b.key)?.coll === b.coll && !env.signal?.aborted && !env.villageOccupied?.(b.crew)
    && (!b.drying || !peppers(env.day, env.hour)) && b.mat === mats(env.day);
}

function distance(pos, b, seated) {
  const x = pos.x - b.x, z = pos.z - b.z;
  if (!(Math.abs(x) < 3 && Math.abs(z) < 3 && Math.abs(pos.y - b.y) < .55)) return Infinity;
  const s = Math.sin(b.yaw), c = Math.cos(b.yaw);
  const across = x * c - z * s, front = x * s + z * c;
  // The shared seat controller stands .34 m in front of the seat, so
  // the landing is beyond the .90 m edge. Never approach through the tree.
  if (front < (seated ? EDGE - .05 : .92) || Math.abs(across) > .95) return Infinity;
  return Math.hypot(across, front - EDGE);
}

function near(x, z, out) {
  const { data, env } = this;
  if (!data) return;
  const st = G()?.st;
  if (!st?.pos || st.mode !== 'walk' || st.seat || st.metro || st.stay) return;
  let best, d = RANGE;
  for (const seats of data.nearby) for (const b of seats) {
    const delta = distance(st.pos, b, false);
    if (delta <= d && open(env, b)) { best = b; d = delta; }
  }
  if (!best) return;
  const current = visitor({ G, st, signal: env.signal });
  const { yaw, y, mat } = best;
  out.push({
    kind: 'seat', x: best.x + Math.sin(yaw) * EDGE, z: best.z + Math.cos(yaw) * EDGE, y,
    yaw, d, r: RANGE, seatHeight: mat ? .44 : .42, label: '평상에 앉기', icon: '🪑',
    seatReady: seated => this.data === data && current() && st.mode === 'walk' && !st.stay
      && distance(st.pos, best, seated) <= RANGE && open(env, best),
  });
}
