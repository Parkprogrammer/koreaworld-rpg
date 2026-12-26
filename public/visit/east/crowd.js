// Where a crowd stands and how it behaves: rows behind a line with gaps, everyone on real free ground. The figures are parts of the mesh of the sight.
import { visitor, poseVisitor, VISITOR } from './people.js';

const hash = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/** n places in rows: [x, z] of the middle of the front row, yaw the way they look, gap between two people and depth between rows. Pure. */
export function rows(n, [x, z], yaw, { wide = 12, gap = 1.0, deep = 1.25, bend = 0 } = {}) {
  const out = [], c = Math.cos(yaw), s = Math.sin(yaw), per = Math.max(1, Math.floor(wide / gap));
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / per), u = (i % per - (per - 1) / 2 + (row & 1) * .5) * gap + (hash(i) - .5) * .4, v = -row * deep + (hash(i + 77) - .5) * .5 - bend * u * u;
    out.push({ x: x + c * u + s * v, z: z - s * u + c * v, yaw: yaw + (hash(i + 31) - .5) * .5, k: hash(i + 9) });
  }
  return out;
}

/** Drops places that are in a building, on a road, in the water or on a step. free(x, z): may somebody stand there, ground(x, z): height */
export function settle(places, free, ground, y0, step = 2.2) {
  const out = []; for (const p of places) { if (!free(p.x, p.z)) continue; const y = ground(p.x, p.z); if (Math.abs(y - y0) < step) out.push({ ...p, y }); } return out;
}

/** The game's test for settle(): solid ground without a wall, a carriageway or water. gap: room round a person */
export function openGround(G, gap = .35) {
  const at = { x: 0, y: 0, z: 0 };
  return (x, z) => { const c = G.streamer?.collider; if (!c || G.coverAt(x, z) === 3 || c.kindAt?.(x, z) === 1) return false; at.x = x; at.z = z; at.y = G.heightAt(x, z); return !c.hits?.(at, gap); };
}

/** T: shapes of the mesh, first: bone of the first figure. Places are world metres, the origin of the mesh is [ox, oy, oz] */
export function createCrowd(T, first, places, [ox, oy, oz], options = {}) {
  T.lit = options.lit || 0;          // the light of an event on them at night
  const F = places.map((p, i) => { const b = first + i * VISITOR, kind = visitor(T, b, i + (options.seed || 0), { ...options, sit: p.sit ?? options.sit }); return { ...p, x: p.x - ox, y: p.y - oy, z: p.z - oz, b, shoulder: kind.shoulder, sit: p.sit ?? options.sit, on: false }; });
  T.lit = 0; let t = 0, turn = 0;
  return {
    F, bones: F.length * VISITOR,
    /** share: how many of them are here now, 0 to 1. A third is moved in each frame, all of them while they cheer */
    step(R, dt, share, mood) {
      t += dt; turn = (turn + 1) % 3; const n = Math.round(F.length * share), all = mood.cheer > 0 || mood.clap > 0;
      for (let i = 0; i < F.length; i++) {
        const f = F[i];
        if (i >= n) { if (f.on) { f.on = false; R.hide(f.b, VISITOR); } continue; }
        if (all || !f.on || i % 3 === turn) poseVisitor(R, f.b, f, t, mood);
        f.on = true;
      }
    },
  };
}
