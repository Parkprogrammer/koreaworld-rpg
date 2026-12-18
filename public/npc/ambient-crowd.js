// Far street crowd: hundreds of cheap pedestrians on the same pavement graph as the near citizens (npc.js chunk nets).
// The near tier (npc.js active and crowd, about 50 people) keeps the detailed life: names, talk, plans, benches, shops.
// This tier only walks, so it scales: typed arrays, no per person objects, one sort per frame, no allocation per frame.
// Rules (all estimated, simplified for a game, not a forecast):
//   Density: a chunk's outdoor people (citizen-density.js outdoorAt, living population fit) times a pavement share by zone,
//     split over the chunk's chains by length x habitability x road class (main streets and station streets carry most,
//     alleys little), capped per metre by class. Rebuilt every quarter hour or when the nets change (npc.js ambFrame).
//   Keep right: most people keep to the right of the pavement (Seoul right-hand walking campaign since 2010), some drift.
//   Speed: free speed 1.0 to 1.6 m/s (mean about 1.3, older people slower), slowed by local density with Weidmann's
//     fundamental diagram v = v0 (1 - exp(-1.913 (1/rho - 1/5.4))), and by the person ahead (0.8 s headway).
//   Passing: a faster walker passes on the left, oncoming walkers both step to their own right. The near citizens and the
//     player are obstacles too (E.oth), and within 45 m of the player the carjack avoid() keeps them off lamps, trees,
//     shelters and the player (same code as the near tier, staggered, through small proxy objects).
//   Crossings: wait at the kerb until the walk light is steady (traffic pedGo, same rule as the near citizens) and no
//     vehicle is in the way (crosswalk.js crossingClear), then cross a little faster. Waiting people spread along the kerb.
//   Direction: at rush hours the walking direction follows the commute flow of the area (citizen-density flowAt).
//   Churn: people step into shops and doorways and others come out, but only out of view or far away, never in front of
//     the camera (E.seen). Dead ends in view make people turn back instead of vanishing.
//   Pairs: about one in five walk with a companion side by side; they glance at each other now and then (head turn).
//   Stops: on busy streets some stop by the building side to look at a window or a phone.
//   Player car: a car coming along the pavement makes people jump aside and stop.
// The sim part (createAmbientSim) has no THREE and no DOM so it can be tested in node (tests/ambient-crowd.mjs).

import { hypot } from '../lib/hyp.js'; // Math.hypot와 같은 값, 호출마다 배열을 만들지 않음
const { abs, min, max, exp, floor, ceil, atan2, cos, sin, round } = Math;
const FREE = 0, WALK = 1, WAIT = 2, CROSS = 3, STOP = 4;

export const AMB = {
  share: { commercial: .45, subway: .5, campus: .35, park: .3, residential: .15 }, // outdoor people on the pavements (estimated)
  shareOther: .2,
  cap: { main: 1.2, side: .8, alley: .35, residential: .25 }, // people per metre of chain
  classW: [1.8, 1.8, 1.3, 1.3, 1, .55, .55, .5], // by road class c (0..7)
  keepRight: .78,  // share keeping right (estimated)
  pairs: .2,       // share walking in pairs (estimated)
  rIn: 0,          // drawn from here (0: no hole around the player; the near citizens and avoid() keep them apart)
  band: 1,
  rOut: 200,       // simulated and drawn up to here
  seen: 110,       // within this distance nobody appears or vanishes in view
  stopRate: 1 / 70, // stops per second of walking on a commercial chain (window, phone), estimated
  churn: 1 / 240,  // doorway exits per second of walking (estimated)
};

// Night: what share of a chunk's evening (20:30) outdoor people is still on the street at hour h (estimated, simplified).
// The offline day curves (citizen-density curves.json) send nearly everyone home by 22:00, but nightlife districts stay busy past
// midnight (bars, clubs, last trains, taxis) and Friday and Saturday nights run later. Rows: hour 21..29 (29 = 5 a.m.).
// Relative to 20:30 (the floor eases in from there). nl: nightlife district (npc-places nt), cm: other commercial or station chunk, else residential. late: Friday or Saturday night.
// Shape only from the general pattern (late card spending and living population in nightlife areas peak 20 to 23 h and fall
// through the small hours, quieter since 2020); the numbers are model estimates, not counts.
export const NIGHT = {
  nl: [.95, .85, .7, .5, .32, .18, .1, .06, .07],
  nlLate: [1, .95, .85, .7, .55, .38, .22, .12, .09],
  cm: [.6, .4, .24, .12, .06, .035, .02, .02, .04],
  res: [.35, .2, .1, .05, .025, .015, .01, .01, .03],
};
export function nightKeep(h, kind, late) {
  const t = h < 6 ? h + 24 : h; if (t < 20.5 || t > 30) return 0;
  const R = kind === 'nl' ? late ? NIGHT.nlLate : NIGHT.nl : kind === 'cm' ? NIGHT.cm : NIGHT.res;
  const x = max(0, t - 21), k = min(R.length - 1, floor(x)), f = min(1, x - k);
  const v = R[k] * (1 - f) + R[min(R.length - 1, k + 1)] * f;
  return t < 21 ? v * (t - 20.5) * 2 : v;
}

// Squares and setbacks beside a main road in a station or shopping zone (paved ground with no building and no carriageway, E.pave open):
// the pavement chains only follow the kerb, so open paving more than about 10 m back stayed empty. Sampled once per chain every 12 m on
// both sides (pave(x, z, true) out to 45 m, 1.5 m steps); where it runs 16 m or more deep, paths are added: a loop in and across to the
// next deep spot and back out to the road (a shortcut over the square), or where there is no neighbour a path in to the far side and
// back (a doorway, a station exit). Paths join the road chain at their arc t (hops with an arc), walkers take them in passing (p).
// All shares estimated. budgetMs splits the work over frames. Returns new chains (same fields as the net chains); marks the base chain with _pz entries.
export function plazaChains(chs, pave, ground, rnd = Math.random, budgetMs = Infinity) {
  const tEnd = performance.now() + budgetMs; // over budget: stop after the current chain and say so (out.more); done chains are marked
  const out = [], mk = (pts, base, t0, t1) => {
    const u = [0]; for (let k = 2; k < pts.length; k += 2) u.push(u.at(-1) + hypot(pts[k] - pts[k - 2], pts[k + 1] - pts[k - 1]));
    const y0 = ground?.(pts[0], pts[1]) ?? base.y0 ?? 0, y1 = ground?.(pts.at(-2), pts.at(-1)) ?? y0;
    const P = { p: Float32Array.from(pts), u, l: u.at(-1), c: 2, v: .5, zn: base.zn, tx: base.tx, tz: base.tz, x: (pts[0] + pts.at(-2)) / 2, z: (pts[1] + pts.at(-1)) / 2, y0, y1,
      n0: [], n1: [], hp0: [base, 0, false, t0], hp1: t1 == null ? null : [base, 0, false, t1], plaza: 1, _wr: 2.2, _wl: 2.2, _pv: false }; // open ground: spread 2 m either side
    out.push(P); return P;
  };
  const line = (ax, az, bx, bz) => { const L = hypot(bx - ax, bz - az), n = ceil(L / 1.5); for (let k = 1; k < n; k++) if (!pave(ax + (bx - ax) * k / n, az + (bz - az) * k / n, true)) return false; return true; };
  for (const c of chs) {
    if (c._pzDone || !c.u || !(c.c <= 1 && (c.zn === 'subway' || c.zn === 'commercial')) || c.plaza) continue;
    if (performance.now() > tEnd) { out.more = true; break; }
    c._pzDone = 1;
    const deep = [[], []], p = c.p, u = c.u, n = u.length - 1;
    for (let t = 6, g = 0; t < c.l - 6; t += 12) {
      while (g < n - 1 && u[g + 1] < t) g++;
      const L = u[g + 1] - u[g] || 1, f = (t - u[g]) / L, j = 2 * g, dx = p[j + 2] - p[j], dz = p[j + 3] - p[j + 1], dl = hypot(dx, dz) || 1;
      const x = p[j] + dx * f, z = p[j + 1] + dz * f, tx = dx / dl, tz = dz / dl;
      for (let k = 0; k < 2; k++) {
        const sg = k ? -1 : 1, nx = -tz * sg, nz = tx * sg;
        let r = 1.5; while (r < 45 && pave(x + nx * r, z + nz * r, true)) r += 1.5;
        deep[k].push(r >= 16 ? { t, x, z, nx, nz, r: r - 3 } : null);
      }
    }
    const pz = c._pz || (c._pz = []);
    for (const D of deep) for (let q = 0; q < D.length; q++) {
      const a = D[q]; if (!a) continue;
      const b = D[q + 1], r0 = 2.5, ax = a.x + a.nx * r0, az = a.z + a.nz * r0, aX = a.x + a.nx * a.r, aZ = a.z + a.nz * a.r;
      if (b) {
        const dd = min(a.r, b.r) * (.5 + rnd() * .4), A2x = a.x + a.nx * dd, A2z = a.z + a.nz * dd, B2x = b.x + b.nx * dd, B2z = b.z + b.nz * dd;
        if (line(A2x, A2z, B2x, B2z)) {
          const P = mk([ax, az, A2x, A2z, B2x, B2z, b.x + b.nx * r0, b.z + b.nz * r0], c, a.t, b.t);
          pz.push({ t: a.t, P, e: 0, p: .18 }, { t: b.t, P, e: 1, p: .18 }); continue;
        }
      }
      // in to the far side and back (a doorway or a station exit there)
      const P = mk([ax, az, aX, aZ], c, a.t, null); pz.push({ t: a.t, P, e: 0, p: .08 });
    }
    if (!pz.length) delete c._pz;
  }
  return out;
}

// Weidmann (1993) speed at density rho (people per m2), as a factor of the free speed.
export const weidmann = rho => rho <= .05 ? 1 : max(.08, 1 - exp(-1.913 * (1 / rho - 1 / 5.4)));
export const classWeight = c => AMB.classW[min(7, max(0, c | 0))] || .5;
export const zoneCap = c => c.zn === 'residential' ? AMB.cap.residential : c.c > 4 ? AMB.cap.alley : c.c <= 1 ? AMB.cap.main : AMB.cap.side;

export function createAmbientSim(N, rand = Math.random) {
  const ch = new Array(N).fill(null), pv = new Array(N).fill(null), path = new Array(N).fill(null), nx = new Array(N).fill(null), px = new Array(N).fill(null);
  const F = () => new Float32Array(N);
  const s = F(), lat = F(), latT = F(), rr = F(), v0 = F(), v = F(), tm = F(), fade = F(), x = F(), y = F(), z = F(), yaw = F(), ph = F(), yT = F(), yG = F(), cap = F(), ev = F(), hd = F(), hdT = F(), hdA = F(), sdT = F(), pvT = F();
  const hl = new Uint8Array(N), tp = new Uint8Array(N), hlT = new Float32Array(N), dr = new Uint8Array(N), drX = new Float32Array(N), drZ = new Float32Array(N), d = new Int8Array(N), st = new Uint8Array(N), sg = new Int16Array(N), fdir = new Int8Array(N), mate = new Int16Array(N).fill(-1), gait = new Int8Array(N), sd = new Int8Array(N);
  const seed = new Uint32Array(N), arch = new Uint8Array(N), order = new Int32Array(N), okey = new Float64Array(N);
  // the comparator returns small integers only (a double result is boxed on every call)
  const byKey = (p, q) => okey[p] < okey[q] ? -1 : okey[p] > okey[q] ? 1 : p - q;
  let live = 0, cid = 0, cands = [], candW = [], candT = 0, target = 0, sinceCand = 1e9, nOrd = 0, frameN = 0;
  const stats = { hails: 0, taxis: 0, boarded: 0, plaza: 0, n: 0, walk: 0, wait: 0, cross: 0, stop: 0, target: 0, spawned: 0, left: 0, crossings: 0, redStarts: 0, turned: 0, dodged: 0, jumps: 0 };
  const ob = [];
  const id = c => c._ai || (c._ai = ++cid);
  const chainOk = (E, c) => !E.ok || E.ok(c);
  const inOrd = new Uint8Array(N), OGC = new Uint8Array(4096), oh = (gx, gz) => (gx * 73 ^ gz * 151) & 4095;
  const OG = new Map(), OGT = new Map(); let ON = new Int32Array(0); // other people grid (near citizens, player): first and last index per cell, next index

  // Point and tangent at arc length t on chain c. g is a segment hint, returns the segment.
  const P = { x: 0, z: 0, tx: 1, tz: 0 };
  function at(c, t, g) {
    const u = c.u, p = c.p, n = u.length - 1;
    if (!(g >= 0 && g < n)) g = 0;
    while (g < n - 1 && u[g + 1] < t) g++;
    while (g > 0 && u[g] > t) g--;
    const L = u[g + 1] - u[g] || 1, f = min(1, max(0, (t - u[g]) / L)), i = 2 * g;
    const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], l = hypot(dx, dz) || 1;
    P.x = p[i] + dx * f; P.z = p[i + 1] + dz * f; P.tx = dx / l; P.tz = dz / l;
    return g;
  }
  // Lateral room on a chain. The chain line is not the middle of the pavement (it follows the kerb at a fixed offset), so the
  // pavement on each side is measured once per chain at three points (E.width: metres of pavement along +lat and -lat, the
  // widest counts, so a station plaza beside the kerb is used too), else by road class. People keep .5 m off the edge and
  // spread over a wide pavement instead of filing along one line; each walker checks its own spot once a second (E.pave)
  // and pulls back where the pavement narrows.
  const latBase = c => c.c <= 3 ? .8 : c.c === 4 ? .6 : .55;
  let EE = null;
  // open paving beside the line (setbacks, station squares) counts only along main roads in station and commercial zones
  const openSide = c => c.c <= 1 && (c.zn === 'subway' || c.zn === 'commercial');
  function room(c) {
    if (c._wr !== undefined) return;
    const b = latBase(c), op = openSide(c); let r = 0, l = 0, n = 0;
    if (EE?.width) for (const f of [.25, .5, .75]) { at(c, c.l * f, 0); const w = EE.width(P.x, P.z, -P.tz, P.tx, op); if (w) { n++; r = max(r, w[0]); l = max(l, w[1]); } }
    c._wr = n ? max(b, min(10, r - .5)) : b; c._wl = n ? max(b, min(10, l - .5)) : b; c._pv = n > 0;
  }
  const latMax = (c, sgn) => c._wr === undefined ? latBase(c) : sgn < 0 ? c._wl : c._wr;
  const clampLat = (c, v) => max(-latMax(c, -1), min(latMax(c, 1), v));
  // kerb side of a chain in lat units (+1: the carriageway is on the +lat side (-tz, tx)), from E.kerb(x, z, nx, nz) once per chain
  const kerb = (c, E) => c._kb || (c._kb = (E.kerb ? (at(c, c.l * .5, 0), E.kerb(P.x, P.z, -P.tz, P.tx)) : 0) || 1);

  function place(i, c, t, dir, E) {
    id(c); EE = E; room(c);
    ch[i] = c; s[i] = t; d[i] = dir; sg[i] = at(c, t, 0); pv[i] = null; path[i] = null; nx[i] = null;
    lat[i] = latT[i] = dir * rr[i] * latMax(c, dir * rr[i]);
    // right of travel for d = +1 is (-tz, tx)
    x[i] = P.x - P.tz * lat[i]; z[i] = P.z + P.tx * lat[i];
    yaw[i] = atan2(P.tx * dir, P.tz * dir);
    const g = E.ground(x[i], z[i]); y[i] = yG[i] = Number.isFinite(g) ? g : (dir > 0 ? c.y0 : c.y1) ?? 0;
    yT[i] = rand() * .35; st[i] = WALK; v[i] = v0[i];
    ev[i] = 5 + rand() * 40; hd[i] = hdA[i] = 0; hdT[i] = 2 + rand() * 6; sd[i] = 0; sdT[i] = 0;
    if (px[i]) { const o = px[i]; o._cx = o._cz = o._sd = o._sdT = o._st = o._esc = undefined; }
  }

  // direction along the chain: the commute flow of the area at rush hours (E.flow(c) -> [ux, uz, bias] or null)
  function pickDir(c, E) {
    const f = E.flow?.(c);
    if (!f) return rand() < .5 ? 1 : -1;
    at(c, c.l * .5, 0);
    const dot = P.tx * f[0] + P.tz * f[1], p = .5 + .5 * f[2] * dot; // bias > 0: toward work (jobs gradient)
    return rand() < p ? 1 : -1;
  }

  function spawn(i, c, t, dir, E, fadeIn, look) {
    seed[i] = (rand() * 4294967295) >>> 0;
    const old = rand() < (E.oldShare ?? .17);
    v0[i] = ((old ? 1.05 : 1.34) + (rand() - .5) * .36) * (E.hurry || 1);
    // late at night in nightlife districts some people have had a few drinks: slower, a gentle sway (E.tipsy share, estimated)
    tp[i] = E.tipsy > 0 && !old && rand() < E.tipsy ? 1 : 0; if (tp[i]) v0[i] *= .8; hl[i] = 0;
    rr[i] = rand() < AMB.keepRight ? .1 + rand() * .9 : (rand() * 2 - 1) * .8;
    mate[i] = -1; ph[i] = rand(); gait[i] = 1; cap[i] = 9;
    place(i, c, t, dir, E);
    fade[i] = fadeIn ? 0 : 1; fdir[i] = 1;
    arch[i] = look ? look(i, seed[i], old) : 0;
    live++; stats.spawned++;
  }
  function free(i) {
    if (!ch[i] && st[i] === FREE) return;
    ch[i] = pv[i] = path[i] = nx[i] = null; st[i] = FREE; fade[i] = 0; fdir[i] = 0; hl[i] = dr[i] = 0;
    if (mate[i] >= 0 && mate[mate[i]] === i) mate[mate[i]] = -1;
    mate[i] = -1; live--;
  }
  // a couple in the rain: about half share one umbrella held by the leader (estimated), walking closer
  const shareUmb = m => (seed[m] >>> 9 & 3) < 2;
  const leave = i => { if (fdir[i] >= 0) { fdir[i] = -1; stats.left++; const m = mate[i]; if (m >= 0 && fdir[m] >= 0) fdir[m] = -1; } };
  const seen = (i, E) => !!E.seen && E.seen(x[i], z[i], y[i]);

  // Chains within reach and their weight (people). Rebuilt every 2 s or when the nets change.
  function candidates(E) {
    cands = []; candW = []; candT = 0;
    const R = AMB.rOut;
    for (const net of E.nets) for (const c of net.chs) {
      if (!(c.l > 0) || !c.u || !chainOk(E, c)) continue;
      const dx = c.x - E.px, dz = c.z - E.pz, r = R + c.l * .5;
      if (abs(dx) > r || abs(dz) > r) continue;
      const dd = hypot(dx, dz); if (dd > r) continue;
      const rho = min(zoneCap(c) * (E.capF ? E.capF(c) : 1), E.density(c)); if (!(rho > 0)) continue; // capF: night share of the cap
      const inside = min(1, max(.15, (R - dd) / c.l + .5)), w = rho * c.l * inside;
      cands.push(c); candW.push(w); candT += w;
    }
    target = min(N, round(candT));
    stats.target = target; stats.want = round(candT); // before the cap
  }
  function pickChain() {
    let r = rand() * candT;
    for (let k = 0; k < cands.length; k++) if ((r -= candW[k]) <= 0) return cands[k];
    return cands[cands.length - 1];
  }
  // A point on the chain inside reach and, after the first fill, out of sight: nobody appears in front of the camera.
  function spawnPoint(c, E, first) {
    for (let k = 0; k < 6; k++) {
      const t = rand() * c.l; at(c, t, 0);
      const dd = hypot(P.x - E.px, P.z - E.pz);
      if (dd > AMB.rOut) continue;
      if (first || !E.seen || !E.seen(P.x, P.z, (c.y0 + c.y1) * .5)) return t;
    }
    return -1;
  }

  // Next way at a chain end: on along a linked chain, across a marked crossing, a hop at a dead end, or into a doorway.
  function chooseNext(i, E) {
    const c = ch[i], end = d[i] > 0 ? 1 : 0, links = (end ? c.n1 : c.n0) || [];
    let best = null, bw = 0, any = null;
    // a companion follows the leader's choice
    const m = mate[i];
    if (m >= 0 && m < i && mate[m] === i) for (const l of links) if (l === nx[m] || l === path[m]?.l || l[0] === ch[m]) return l;
    const tx = end ? c.p.at(-2) - c.p.at(-4) : c.p[0] - c.p[2], tz = end ? c.p.at(-1) - c.p.at(-3) : c.p[1] - c.p[3], tl = hypot(tx, tz) || 1;
    for (const l of links) {
      const B = l[0];
      if (!B?.u || !chainOk(E, B)) continue;
      any = l;
      if (B === pv[i] && links.length > 1) continue;
      // Mostly straight on, but turns are common: weight by heading change, random per person. A busier street draws more.
      const p = B.p, j = l[1] ? p.length - 2 : 0, k = l[1] ? p.length - 4 : 2;
      const bx = p[k] - p[j], bz = p[k + 1] - p[j + 1], bl = hypot(bx, bz) || 1, dot = (tx * bx + tz * bz) / (tl * bl);
      const w = (.35 + max(0, dot)) * (.5 + rand()) * (.6 + .4 * min(1, (B.v || .5) * classWeight(B.c)));
      if (w > bw) { bw = w; best = l; }
    }
    best ||= any;
    if (best) return best;
    const hop = end ? c.hp1 : c.hp0;
    if (hop && hop[0]?.u && chainOk(E, hop[0])) return [hop[0], -1, !!hop[2], null, hop[1], hop[3]];
    return null;
  }
  function enterChain(i, B, e, vi, sA) {
    pv[i] = ch[i]; ch[i] = B; id(B); room(B);
    if (e === -1 && sA != null) { // a square path ends on this chain at arc sA: either way along it
      d[i] = seed[i] >>> 3 & 1 ? 1 : -1; s[i] = max(0, min(B.l, sA));
    } else if (e === -1) { // hop onto vertex vi, either way
      const n = B.u.length - 1;
      d[i] = vi <= 0 ? 1 : vi >= n ? -1 : (seed[i] & 1 ? 1 : -1); s[i] = B.u[min(n, max(0, vi))];
    } else { d[i] = e ? -1 : 1; s[i] = e ? B.l : 0; }
    sg[i] = at(B, s[i], d[i] > 0 ? 0 : B.u.length - 2);
    latT[i] = d[i] * rr[i] * latMax(B, d[i] * rr[i]);
  }
  function startCross(i, l, E) {
    const B = l[0], c = ch[i];
    const p = B.p, bx = l[1] === -1 ? p[2 * l[4]] : l[1] ? p.at(-2) : p[0], bz = l[1] === -1 ? p[2 * l[4] + 1] : l[1] ? p.at(-1) : p[1];
    const pts = [x[i], z[i]];
    if (l[3]?.length >= 4) for (let k = 0; k < l[3].length; k += 2) pts.push(l[3][k], l[3][k + 1]);
    pts.push(bx + (rand() - .5) * .8, bz + (rand() - .5) * .8);
    path[i] = { pts, k: 0, l, c };
    st[i] = CROSS; stats.crossings++;
    if (E.red?.(pts[0], pts[1], pts.at(-2) - pts[0], pts.at(-1) - pts[1])) stats.redStarts++;
  }
  // Kerb spot: back from the edge by a queue row, spread along the kerb
  function waitAt(i) {
    const q = (seed[i] >>> 3) % 4, side = ((seed[i] >>> 7) % 100) / 100 - .5;
    lat[i] = latT[i] = clampLat(ch[i], side * 1.6);
    s[i] = d[i] > 0 ? max(0, ch[i].l - .2 - q * .55) : min(ch[i].l, .2 + q * .55);
  }

  function step(i, dt, E) {
    const c = ch[i];
    if (st[i] === CROSS) {
      const P2 = path[i], pts = P2.pts;
      let rem = v[i] * dt;
      while (rem > 0 && P2.k < pts.length - 2) {
        const bx = pts[P2.k + 2], bz = pts[P2.k + 3];
        const dx = bx - x[i], dz = bz - z[i], L = hypot(dx, dz);
        if (L <= rem) { x[i] = bx; z[i] = bz; rem -= L; P2.k += 2; continue; }
        x[i] += dx / L * rem; z[i] += dz / L * rem; yaw[i] = atan2(dx, dz); rem = 0;
      }
      if (P2.k >= pts.length - 2) {
        const l = P2.l; path[i] = null; st[i] = WALK;
        enterChain(i, l[0], l[1], l[4], l[5]);
        at(ch[i], s[i], sg[i]);
        lat[i] = ((x[i] - P.x) * -P.tz + (z[i] - P.z) * P.tx);
        lat[i] = clampLat(ch[i], lat[i]);
      }
      return;
    }
    if (st[i] === WAIT) {
      gait[i] = 0;
      if ((tm[i] -= dt) <= 0) {
        tm[i] = .3 + rand() * .2;
        const l = nx[i], P2 = l && l[0];
        if (!P2?.u || !chainOk(E, P2)) { st[i] = WALK; d[i] = -d[i]; nx[i] = null; return; }
        const pts = l[3]?.length >= 4 ? l[3] : null, bx = l[1] === -1 ? P2.p[2 * l[4]] : l[1] ? P2.p.at(-2) : P2.p[0], bz = l[1] === -1 ? P2.p[2 * l[4] + 1] : l[1] ? P2.p.at(-1) : P2.p[1];
        const ex = pts ? pts.at(-2) : bx, ez = pts ? pts.at(-1) : bz, sx = pts ? pts[0] : x[i], sz = pts ? pts[1] : z[i];
        const dx = ex - sx, dz = ez - sz;
        if (E.walk(sx + dx * .5, sz + dz * .5, dx, dz, x[i], z[i], y[i])) { nx[i] = null; gait[i] = 1; v[i] = v0[i] * 1.1; startCross(i, l, E); }
        else if ((cap[i] -= .4) < -110) { st[i] = WALK; d[i] = -d[i]; nx[i] = null; } // a light that never turns: give up (about 2 min)
      }
      return;
    }
    if (st[i] === STOP) {
      if (!dr[i] && (tm[i] -= dt) <= 0) {
        // a taxi stopped for them (out of sight), or they give up and walk on
        if (hl[i] && !seen(i, E)) { leave(i); hl[i] = 0; tm[i] = 99; gait[i] = 0; stats.taxis++; return; }
        hl[i] = 0; st[i] = WALK; gait[i] = 1; latT[i] = d[i] * rr[i] * latMax(c, d[i] * rr[i]);
      }
      return;
    }
    // walking along the chain; off the measured pavement (a plaza that ended, a kiosk) the lateral aim comes back toward the line
    latT[i] = clampLat(c, latT[i]);
    if (c._pv && EE?.pave && (pvT[i] -= dt) <= 0) {
      pvT[i] = .8 + rand() * .4; at(c, s[i], sg[i]);
      const b = latBase(c), lt = latT[i], op = openSide(c);
      if (abs(lt) > b && !EE.pave(P.x - P.tz * lt, P.z + P.tx * lt, op)) latT[i] = abs(lt) * .5 > b ? lt * .5 : (lt < 0 ? -b : b);
      if (abs(lat[i]) > b + .2 && !EE.pave(x[i], z[i], op)) latT[i] = lat[i] < 0 ? -b : b;
    }
    const sw = tp[i] ? .32 * sin(clk * 1.9 + (seed[i] & 63)) * min(1, latMax(c, 1) / .8) : 0;
    lat[i] += max(-.7 * dt, min(.7 * dt, clampLat(c, latT[i] + sw) - lat[i]));
    const s0 = s[i]; s[i] += d[i] * v[i] * dt;
    // a square beside the road (plazaChains): now and then a walker turns off across it (solo walkers, estimated share)
    if (c._pz && mate[i] < 0 && !hl[i]) for (const q of c._pz) if ((q.t - s0) * (q.t - s[i]) < 0 && rand() < q.p && chainOk(E, q.P)) {
      enterChain(i, q.P, q.e, 0); stats.plaza++; break;
    }
    if (ch[i] === c && (s[i] < 0 || s[i] > c.l)) {
      s[i] = max(0, min(c.l, s[i]));
      const l = chooseNext(i, E);
      if (!l) {
        // Dead end: a doorway or a shop when nobody watches; in view, turn back (vanishing in front of the camera looks wrong).
        if (rand() < .6 && !seen(i, E)) leave(i); else { d[i] = -d[i]; latT[i] = d[i] * rr[i] * latMax(c, d[i] * rr[i]); stats.turned++; }
      } else if (l[2]) {
        nx[i] = l; st[i] = WAIT; tm[i] = 0; cap[i] = 0; waitAt(i); gait[i] = 0;
      } else enterChain(i, l[0], l[1], l[4], l[5]);
    }
    // events: a stop by the building side on a busy street, a doorway out of sight
    if ((ev[i] -= dt) <= 0 && st[i] === WALK && mate[i] < 0) {
      const busy = c.zn === 'commercial' || c.zn === 'subway' || c.v >= .75;
      ev[i] = 8 + rand() * 30;
      const r = rand();
      // late night by a main or side road: hail a taxi at the kerb, facing the traffic (E.hail by hour and district, estimated)
      if (E.hail > 0 && c.c <= 3 && rand() < E.hail) {
        st[i] = STOP; hl[i] = 1; hlT[i] = rand() * 3; tm[i] = 25 + rand() * 70; gait[i] = 0; stats.hails++;
        { const k = kerb(c, E); latT[i] = k * latMax(c, k); }
      }
      else if (r < (busy ? AMB.stopRate : AMB.stopRate * .4) * 30 * (E.stopMul || 1)) {
        st[i] = STOP; tm[i] = (3 + rand() * 9) * (E.stopMul > 1 ? 1.6 : 1); gait[i] = rand() < .4 && !E.umb ? -1 : 0; // no phone pose under an umbrella
        { const k = -kerb(c, E); latT[i] = k * latMax(c, k); } // by the building side, out of the stream
      }
      else if (r > 1 - AMB.churn * 30 * (busy ? 1.6 : .8) && !seen(i, E)) leave(i);
    }
  }

  // Leader to follower and passing, from the chain order; other people (near citizens, player) from a 2 m grid.
  function interact(dt, E) {
    // chain then position; ties keep index order (the same order as a stable sort), no array or closure per frame.
    // (key, index) is a total order, so the sorted list is the same whatever it is sorted from: start from last frame's
    // list (people move a step a frame, so it is nearly sorted) and settle it by insertion instead of a full sort.
    let bad = false;
    for (let i = 0; i < N; i++) {
      if (ch[i] && (st[i] === WALK || st[i] === STOP || st[i] === WAIT)) { const k = okey[i] = ch[i]._ai * 1e5 + s[i]; inOrd[i] = 1; if (k !== k) bad = true; }
      else inOrd[i] = 0;
    }
    let m = 0;
    for (let k = 0; k < nOrd; k++) { const i = order[k]; if (inOrd[i] === 1) { order[m++] = i; inOrd[i] = 2; } }
    for (let i = 0; i < N; i++) if (inOrd[i] === 1) order[m++] = i;
    nOrd = m;
    if (bad) { nOrd = 0; for (let i = 0; i < N; i++) if (inOrd[i]) order[nOrd++] = i; order.subarray(0, nOrd).sort(byKey); } // a NaN key: exactly the old path
    else for (let k = 1; k < nOrd; k++) {
      const i = order[k], ki = okey[i]; let q = k - 1;
      for (; q >= 0; q--) { const j = order[q], kj = okey[j]; if (kj < ki || kj === ki && j < i) break; order[q + 1] = j; }
      order[q + 1] = i;
    }
    OG.clear(); OGT.clear();
    OGC.fill(0); // 16 m cells within 4.9 m of any other person (hashed)
    const oth = E.oth, no = E.nOth | 0;
    // 2 m cells as small integer keys (cells 65 km apart share a key; the distance tests below drop them), people per cell as a list in index order
    const gk = (gx, gz) => (gx & 32767) * 32768 + (gz & 32767);
    if (ON.length < no) ON = new Int32Array(no * 2);
    for (let k = 0; k < no; k++) { const q = gk(floor(oth[k * 2] / 2) + 32768, floor(oth[k * 2 + 1] / 2) + 32768), t = OGT.get(q); ON[k] = -1; if (t === undefined) OG.set(q, k); else ON[t] = k; OGT.set(q, k); }
    for (let k = 0; k < no; k++) {
      const ox = oth[k * 2], oz = oth[k * 2 + 1], a0 = floor((ox - 4.9) / 16), a1 = floor((ox + 4.9) / 16), b0 = floor((oz - 4.9) / 16), b1 = floor((oz + 4.9) / 16);
      OGC[oh(a0, b0)] = 1; if (a1 !== a0) OGC[oh(a1, b0)] = 1; if (b1 !== b0) { OGC[oh(a0, b1)] = 1; if (a1 !== a0) OGC[oh(a1, b1)] = 1; }
    }
    // under umbrellas people keep wider gaps: canopies about 1 m across (gk 1 dry)
    const uk = E.umb > 0 ? 1.45 : 1;
    for (let k = 0; k < nOrd; k++) {
      const i = order[k];
      if (st[i] !== WALK) { v[i] = 0; continue; }
      const c = ch[i], di = d[i];
      let gap = 99, lead = -1, cnt = 0, oncoming = 0;
      for (let q = k + 1, dir = 1; ; q += dir) {
        if (q >= nOrd) { dir = -1; q = k; continue; }
        if (q < 0) break;
        const j = order[q], ds = s[j] - s[i];
        if (ch[j] !== c || ds * dir > 6) { if (dir > 0) { dir = -1; q = k; continue; } break; }
        if (abs(ds) < 5) cnt++;
        const ahead = ds * di; if (ahead <= 0) continue;
        const dl = abs(lat[j] - lat[i]);
        if (d[j] === di || st[j] !== WALK) { if (dl < .5 * uk && ahead < gap) { gap = ahead; lead = j; } }
        else if (dl < .6 * uk && ahead < 4) oncoming = 1;
      }
      // other people (near citizens, player) within 1.7 m ahead: like a slower leader
      let blockLat = 0, blocked = false;
      // the nine cells searched below lie within 4.8 m of the walker (probe 0.8 m ahead, 2 m cells): OGC marks the 16 m cells
      // within 4.9 m of anybody, so a walker in an unmarked cell has nobody to find and skips the heading and the lookups
      if (no && OGC[oh(floor(x[i] / 16), floor(z[i] / 16))]) {
        const fx = sin(yaw[i]), fz = cos(yaw[i]), gx = floor((x[i] + fx * .8) / 2) + 32768, gz = floor((z[i] + fz * .8) / 2) + 32768;
        for (let ax = -1; ax <= 1; ax++) for (let az = -1; az <= 1; az++) {
          const h0 = OG.get(gk(gx + ax, gz + az)); if (h0 === undefined) continue;
          for (let q = h0; q >= 0; q = ON[q]) {
            const ox = oth[q * 2] - x[i], oz = oth[q * 2 + 1] - z[i], ah = ox * fx + oz * fz, lt = -ox * fz + oz * fx;
            if (ah > -.3 && ah < 2.2 && abs(lt) < .7 && ah < gap) { gap = max(0, ah); lead = -1; blocked = true; blockLat = lt; }
          }
        }
      }
      // local density over 10 m of the pavement (measured width when known, else about 3 m)
      const rho = cnt / (10 * (c._wr !== undefined ? c._wl + c._wr + 1 : c.c <= 3 ? 3 : 2.2));
      let vc = v0[i] * weidmann(rho) * (E.pace ? E.pace(i) : 1); // 휴대폰을 보거나 통화하면 느리다(walk-style.js pace)
      if (mate[i] >= 0 && mate[mate[i]] === i && i > mate[i]) vc = v[mate[i]] || vc;
      if (blocked) {
        // slow, never a full stop: sliding around a standing person is what people do
        vc = min(vc, gap < .3 ? .2 : max(.4, (gap - .5) / .8));
        // step to the side with more room, remembered 1.2 s so nobody wobbles
        if (sdT[i] <= 0) { sd[i] = blockLat >= 0 ? -1 : 1; sdT[i] = 1.2; stats.dodged++; }
        latT[i] = clampLat(c, lat[i] + sd[i] * di * .55);
      } else if (lead >= 0) {
        vc = min(vc, max(0, (gap - .7 * uk) / .8));
        const slower = st[lead] !== WALK || v0[lead] < v0[i] - .06;
        if (gap < 2.6 * uk && slower && mate[i] !== lead) {
          const left = lat[lead] - di * .7 * uk;
          latT[i] = left === clampLat(c, left) ? left : lat[lead] + di * .7 * uk;
        }
      } else if (!oncoming) latT[i] += (di * rr[i] * latMax(c, di * rr[i]) - latT[i]) * min(1, dt * .5);
      if (oncoming && !blocked) latT[i] = lat[i] + di * .45 * uk;
      if (sdT[i] > 0) sdT[i] -= dt;
      v[i] += max(-3 * dt, min(dt, vc - v[i]));
      if (v[i] < 0) v[i] = 0;
    }
  }

  // the player's car on or beside the pavement: people within reach jump aside and stop (estimated reach 7 m ahead of the car)
  function carScare(i, E, dt) {
    const car = E.car; if (!car || st[i] === CROSS) return;
    const ox = x[i] - car.x, oz = z[i] - car.z, ah = ox * car.fx + oz * car.fz, lt = -ox * car.fz + oz * car.fx;
    if (ah < -1 || ah > 7 + car.v * .8 || abs(lt) > 2.4) return;
    const c = ch[i];
    // away from the car's line: the car's side direction (lt sign) projected on the chain normal (-tz, tx)
    at(c, s[i], sg[i]);
    const sx = -car.fz, sz = car.fx, nl = sx * -P.tz + sz * P.tx;
    const side = (lt >= 0 ? 1 : -1) * (nl >= 0 ? 1 : -1);
    latT[i] = clampLat(c, lat[i] + side * .8);
    lat[i] += max(-2.5 * dt, min(2.5 * dt, latT[i] - lat[i]));
    if (st[i] === WALK || st[i] === STOP) { st[i] = STOP; tm[i] = max(tm[i], 1.5 + rand()); gait[i] = 0; }
  }

  let lastPx = NaN, lastPz = NaN, freshT = 0;
  let clk = 0;
  function frame(dt, E) {
    frameN++; EE = E; clk += dt;
    if (!E.nets?.length) { stats.n = live; return; }
    // a teleport (subway, warp, shot): drop the walkers left behind and fill the new place as at the start, in view too, fading in
    const jump = hypot(E.px - lastPx, E.pz - lastPz); lastPx = E.px; lastPz = E.pz;
    if (jump > 120) { for (let i = 0; i < N; i++) if (ch[i] && hypot(x[i] - E.px, z[i] - E.pz) > AMB.rOut) free(i); sinceCand = 1e9; freshT = 5; stats.jumps++; }
    if ((sinceCand += dt) > 2 || E.netsChanged) { sinceCand = 0; candidates(E); }
    const first = !stats.spawned; if (first) freshT = 5;
    const fresh = first || (freshT -= dt) > 0;
    // spawn toward the target: everyone at the first fill, the whole cap within about 2.5 s while the place is fresh (so a slow
    // frame rate fills it just as fast), else a few per frame out of sight
    let budget = first ? N : fresh ? max(12, ceil(N * dt / 2.5)) : 4;
    if (cands.length) for (let i = 0; i < N && live < target && budget > 0; i++) {
      if (ch[i] || st[i] !== FREE) continue;
      const c = pickChain(), t = spawnPoint(c, E, fresh); if (t < 0) { budget--; continue; }
      spawn(i, c, t, pickDir(c, E), E, !first, E.look); budget--;
      if (rand() < (E.pairs ?? AMB.pairs) && live < target) for (let j = i + 1; j < N; j++) if (!ch[j] && st[j] === FREE) {
        spawn(j, c, t, d[i], E, !first, E.look);
        mate[j] = i; mate[i] = j; v0[j] = v0[i]; rr[i] = .65; rr[j] = .05;
        lat[i] = latT[i] = d[i] * .65 * latMax(c, d[i]); lat[j] = latT[j] = d[i] * .05;
        break;
      }
    }
    let over = live - target - max(4, target * .1) | 0;
    interact(dt, E);
    stats.walk = stats.wait = stats.cross = stats.stop = 0;
    ob.length = 0;
    const av = E.avoid, avR = 45, phase3 = frameN % 3; let gN = 0;
    for (let i = 0; i < N; i++) {
      if (!ch[i]) continue;
      const dd = hypot(x[i] - E.px, z[i] - E.pz);
      if (dd > AMB.rOut + 25 || !chainOk(E, ch[i]) && st[i] !== CROSS) { free(i); continue; }
      if (over > 0 && fdir[i] > 0 && st[i] === WALK && !seen(i, E)) { leave(i); over--; }
      fade[i] += fdir[i] * dt / (fdir[i] > 0 ? 1.4 : .9);
      if (fade[i] <= 0 && fdir[i] < 0) { free(i); continue; }
      if (fade[i] > 1) fade[i] = 1;
      const m = mate[i];
      if (m >= 0 && m < i && mate[m] === i && ch[m] === ch[i] && st[m] === WALK && st[i] === WALK) {
        // follower keeps beside the leader, unless stepping around somebody (sdT)
        s[i] = s[m]; d[i] = d[m]; v[i] = v[m];
        lat[i] += max(-.7 * dt, min(.7 * dt, (sdT[i] > 0 ? latT[i] : lat[m] - d[m] * (E.umb > 0 ? shareUmb(m) ? .5 : .95 : .6)) - lat[i]));
      } else step(i, dt, E);
      if (!ch[i]) continue;
      if (E.car && dd < 60) carScare(i, E, dt);
      const S = st[i];
      if (S === WALK) {
        stats.walk++;
        sg[i] = at(ch[i], s[i], sg[i]);
        const tx = P.x - P.tz * lat[i], tz = P.z + P.tx * lat[i], k = min(1, dt * 7);
        const ox = x[i], oz = z[i];
        x[i] += (tx - x[i]) * k; z[i] += (tz - z[i]) * k;
        // props, the player and the near citizens: the carjack avoid() through a proxy, every third frame near the player
        if (av && dd < avR && i % 3 === phase3) {
          const o = px[i] ||= { x: 0, y: 0, z: 0 };
          o.x = x[i]; o.z = z[i]; o.y = y[i];
          av(o, dt * 3);
          if (o.x !== x[i] || o.z !== z[i]) {
            const mx = o.x - x[i], mz = o.z - z[i];
            x[i] = o.x; z[i] = o.z;
            const dl = -mx * P.tz + mz * P.tx, c2 = ch[i];
            lat[i] = max(-latMax(c2, -1) - .4, min(latMax(c2, 1) + .4, lat[i] + dl)); latT[i] = clampLat(c2, lat[i]);
          }
        }
        const mx = x[i] - ox, mz = z[i] - oz, ml = hypot(mx, mz);
        if (ml > 1e-4) { const ty = atan2(mx, mz), dy = atan2(sin(ty - yaw[i]), cos(ty - yaw[i])); yaw[i] += dy * min(1, dt * 6); }
        gait[i] = v[i] > .12 ? 1 : 0;
        ph[i] = E.phase ? E.phase(ph[i], ml, arch[i], i) : (ph[i] + ml * .7) % 1;
      } else if (S === WAIT) {
        stats.wait++;
        sg[i] = at(ch[i], s[i], sg[i]);
        const tx = P.x - P.tz * lat[i], tz = P.z + P.tx * lat[i], k = min(1, dt * 3);
        const ox = x[i], oz = z[i]; x[i] += (tx - x[i]) * k; z[i] += (tz - z[i]) * k;
        const ml = hypot(x[i] - ox, z[i] - oz);
        if (ml > .01 * dt * 60) { gait[i] = 1; ph[i] = E.phase ? E.phase(ph[i], ml, arch[i], i) : (ph[i] + ml * .7) % 1; } else gait[i] = 0;
        // face the crossing
        const l = nx[i]; if (l) { const p = l[0].p, j = l[1] === -1 ? 2 * l[4] : l[1] ? p.length - 2 : 0, ty = atan2(p[j] - x[i], p[j + 1] - z[i]); yaw[i] += atan2(sin(ty - yaw[i]), cos(ty - yaw[i])) * min(1, dt * 4); }
      } else if (S === CROSS) {
        stats.cross++; gait[i] = 1;
        ph[i] = E.phase ? E.phase(ph[i], v[i] * dt, arch[i], i) : (ph[i] + v[i] * dt * .7) % 1;
        ob.push(i);
      } else if (dr[i]) {
        // a taxi stopped for them: walk off the kerb to its door (the traffic sets the door point and takes them in, door())
        stats.stop++;
        const ox = drX[i] - x[i], oz = drZ[i] - z[i], L = hypot(ox, oz), st2 = min(L, 1.25 * dt);
        if (L > .02) { x[i] += ox / L * st2; z[i] += oz / L * st2; const ty = atan2(ox, oz); yaw[i] += atan2(sin(ty - yaw[i]), cos(ty - yaw[i])) * min(1, dt * 6); }
        gait[i] = L > .1 ? 1 : 0; ph[i] = E.phase ? E.phase(ph[i], st2, arch[i], i) : (ph[i] + st2 * .7) % 1;
      } else {
        stats.stop++;
        // a stop by the building side: drift there
        sg[i] = at(ch[i], s[i], sg[i]);
        lat[i] += max(-.5 * dt, min(.5 * dt, latT[i] - lat[i]));
        const tx = P.x - P.tz * lat[i], tz = P.z + P.tx * lat[i], k = min(1, dt * 2);
        x[i] += (tx - x[i]) * k; z[i] += (tz - z[i]) * k;
        if (hl[i]) {
          // hailing: turn to the road, arm up for about 2.5 s every 7 s (the wave clip, -3), else stand watching the traffic
          const kb = kerb(ch[i], E), ry = atan2(-P.tz * kb, P.tx * kb);
          yaw[i] += atan2(sin(ry - yaw[i]), cos(ry - yaw[i])) * min(1, dt * 3);
          const c7 = ((hlT[i] += dt) % 7);
          if (c7 < 2.5 && abs(lat[i] - latT[i]) < .3) { gait[i] = -3; ph[i] = .4 + .1 * sin(c7 * 7); } else gait[i] = 0;
        }
      }
      // head: companions glance at each other, people glance at a player within 5 m ahead (like the near citizens), else ahead
      let ht = 0;
      if ((hdT[i] -= dt) <= 0) { hdT[i] = 3 + rand() * 7; hdA[i] = m >= 0 && mate[m] === i ? (rand() < .6 ? 1.2 : 0) : rand() < .25 ? 1 : 0; }
      if (hdA[i] > 0) {
        hdA[i] -= dt;
        if (m >= 0 && mate[m] === i) { const r = atan2(x[m] - x[i], z[m] - z[i]) - yaw[i]; ht = max(-1, min(1, atan2(sin(r), cos(r)))); }
        else ht = (seed[i] >>> 2) & 1 ? .6 : -.6;
      } else if (dd < 5 && S !== CROSS) {
        const r = atan2(E.px - x[i], E.pz - z[i]) - yaw[i], rr2 = atan2(sin(r), cos(r));
        if (abs(rr2) < 1.6 && ((seed[i] >>> 5) % 10) < 6) ht = max(-1, min(1, rr2));
      }
      hd[i] += (ht - hd[i]) * min(1, dt * 3.5);
      // ground every .35 s, at most 48 samples a frame so a slow frame does not pay for everyone at once
      if ((yT[i] -= dt) <= 0 && gN < 48) { gN++; yT[i] = .35; const g = E.ground(x[i], z[i]); if (Number.isFinite(g)) yG[i] = g; }
      y[i] += max(-2 * dt, min(2 * dt, yG[i] - y[i])); if (abs(yG[i] - y[i]) > 1.5) y[i] = yG[i];
    }
    stats.n = live;
  }

  return {
    N, frame, stats, ob, shareUmb, hl, tp, dr,
    // the traffic's taxi called this hailer to its door (x, z), or let them go (null); board: they got in
    door(i, X, Z) { if (!hl[i] || st[i] !== STOP) return; if (X == null) { dr[i] = 0; return; } dr[i] = 1; drX[i] = X; drZ[i] = Z; },
    board(i) { if (!ch[i]) return; stats.boarded++; free(i); }, st, x, y, z, yaw, ph, gait, fade, arch, seed, ch, d, lat, s, v, v0, mate, hd,
    get live() { return live; }, get target() { return target; },
    clear() { for (let i = 0; i < N; i++) if (ch[i]) free(i); stats.spawned = 0; sinceCand = 1e9; },
    STATES: { FREE, WALK, WAIT, CROSS, STOP },
  };
}

// Rendering: the citizen merged geometry split by archetype (drawRange on shared buffers, so no copy), one InstancedMesh per
// archetype, the citizen material with a screen door fade. Per instance culling against the camera frustum.
import { pickStyle, styPose, crowdPerson, strideOf, paceOf, switchOk } from './walk-style.js';

export function createAmbientCrowd(o) {
  const { THREE, scene, G, mat, archs, animName, look, phase, low, umb } = o;
  const N = low ? 0 : (o.max || 360);
  const sim = createAmbientSim(N);
  const meshes = [], looks = new Array(N).fill(null), pers = new Array(N).fill(null), sty = new Uint8Array(N), styN = new Uint8Array(N), styT = new Float32Array(N);
  let styClock = 0;
  // archetype index ranges in the merged index
  const kd = G.attributes.aKd.array, idx = G.index?.array;
  const ranges = [];
  if (!idx) {
    let k0 = kd[0], st0 = 0;
    for (let t = 1; t <= kd.length; t++) if (t === kd.length || kd[t] !== k0) { ranges[k0] = [st0, t - st0]; if (t < kd.length) { k0 = kd[t]; st0 = t; } }
  } else {
    let k0 = kd[idx[0]], st0 = 0;
    for (let t = 3; t <= idx.length; t += 3) if (t === idx.length || kd[idx[t]] !== k0) { ranges[k0] = [st0, t - st0]; if (t < idx.length) { k0 = kd[idx[t]]; st0 = t; } }
  }
  const amat = mat.clone();
  amat.onBeforeCompile = sh => {
    mat.onBeforeCompile(sh);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aAmb;\nvarying float vAmb;').replace(/void\s+main\s*\(\s*\)\s*\{/, 'void main(){vAmb=aAmb;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAmb;').replace(/void\s+main\s*\(\s*\)\s*\{/, 'void main(){if(vAmb<.999&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>vAmb)discard;');
  };
  amat.customProgramCacheKey = () => 'koop-amb';
  amat.userData = mat.userData;
  const cap = N;
  if (N) archs.forEach((a, k) => {
    const r = ranges[k]; if (!r) return;
    const g = new THREE.BufferGeometry();
    for (const n in G.attributes) g.setAttribute(n, G.attributes[n]);
    g.setIndex(G.index); g.setDrawRange(r[0], r[1]);
    const m = new THREE.InstancedMesh(g, amat, cap);
    const IA = m.instanceMatrix.constructor;
    const an = new IA(new Float32Array(cap * 3), 3), fa = new IA(new Float32Array(cap * 4), 4), am = new IA(new Float32Array(cap), 1);
    fa.setUsage(THREE.DynamicDrawUsage);
    for (const b of [an, fa, am]) b.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute(animName, an); g.setAttribute('aFade', fa); g.setAttribute('aAmb', am);
    let la = null; if (G.attributes.aCls) { la = new IA(new Float32Array(cap * 3), 3); la.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aLk', la); }
    m.setColorAt(0, new THREE.Color(1, 1, 1));
    // shadows like the near tier (bind pose depth, no bone pass); the near citizens cast, so a far walker beside them must too
    Object.assign(m, { count: 0, visible: false, castShadow: true, receiveShadow: true, frustumCulled: false, name: 'ambient-crowd' });
    scene.add(m);
    meshes[k] = { m, an, am, la, fa, k: 0, h: a.h || 1.68, id: a.id, gw: 0 };
  });
  const usable = meshes.map((m, k) => m ? k : -1).filter(k => k >= 0);
  // Umbrellas in the rain: the near tier's canopy (npc-places k.umbrellaMesh), one InstancedMesh, held in the same baked grip
  // as the near citizens (aFade.w: hand position packed for the arm reach in gait.js blendPoses). Sway from k.umbrellaStride.
  let U = null;
  if (N && umb?.mesh && mat.userData?.grip) {
    const { p, c, i } = umb.mesh, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(c.flatMap(v => [v / 100, v / 100, v / 100]), 3));
    g.setIndex(i); g.scale(.001, .001, .001); g.computeVertexNormals();
    const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }), N);
    Object.assign(m, { count: 0, visible: false, castShadow: true, frustumCulled: false, name: 'ambient-umbrellas' });
    m.setColorAt(0, new THREE.Color(1, 1, 1));
    scene.add(m);
    U = { m, n: 0 };
  }
  const byte = v => min(255, max(0, round(v)));
  const up = (a, n) => { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; };
  const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), sp = new THREE.Sphere(new THREE.Vector3(), 1.4), col = new THREE.Color();
  let ms = 0, visible = 0;
  const E0 = { look: (i, sd, old) => {
    const k = o.pick ? o.pick(sd, old, usable) : usable[sd % usable.length];
    const M = meshes[k]; looks[i] = look(M.id, sd, M.h); pers[i] = crowdPerson(M.id, sd); styT[i] = 0;
    return k;
  }, phase: (p, dist, k, i) => phase(p, i == null ? dist : dist / strideOf(sty[i]), meshes[k]?.id), pace: i => paceOf(sty[i]) }; // 보폭이 짧은 걸음걸이는 발걸음이 잦다
  let camX = 0, camZ = 0;
  const seenAt = (x, z, y) => { const dd = hypot(x - camX, z - camZ); if (dd > AMB.seen) return false; sp.center.set(x, (y || 0) + .9, z); return fr.intersectsSphere(sp); };
  function frame(dt, E, camera) {
    if (!N || !camera) return; // 카메라 없이 도는 시험(perf-guard-regional)과 시작 전 프레임
    const t0 = performance.now();
    E.look = E0.look; E.phase = E0.phase; E.pace = E0.pace; E.seen = seenAt;
    camera.updateMatrixWorld(); pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); fr.setFromProjectionMatrix(pm);
    camX = camera.position.x; camZ = camera.position.z;
    sim.frame(dt, E);
    syncHail();
    // 걸음걸이 개성(walk-style.js): 보이는 사람만 1초 남짓마다 다시 고른다(휴대폰 꺼내기, 기온)
    styClock += dt;
    const gm = globalThis.__game, wx = gm?.weather, sctx = { tempC: wx?.liveData?.tempC, hour: +gm?.hour || 12, rain: wx?.mode === 'rain', t: styClock };
    for (const M of meshes) if (M) M.k = 0;
    const { x, y, z, yaw, ph, gait, fade, arch, ch, hd, seed, mate } = sim, rIn = AMB.rIn, band = AMB.band;
    const share = U ? E.umb || 0 : 0; if (U) U.n = 0;
    visible = 0;
    for (let i = 0; i < N; i++) {
      if (!ch[i] || fade[i] <= 0) continue;
      const dd = hypot(x[i] - E.px, z[i] - E.pz); if (dd < rIn) continue;
      const f = fade[i] * min(1, (dd - rIn) / band); if (f <= .02) continue;
      const L = looks[i], M = meshes[arch[i]]; if (!L || !M) continue;
      sp.center.set(x[i], y[i] + .9, z[i]); if (!fr.intersectsSphere(sp)) continue;
      const k = M.k++, hs = L.hs || 1, w = hs * (L.wf || 1), c = cos(yaw[i]) * w, s = sin(yaw[i]) * w, e = M.m.instanceMatrix.array, q = k * 16;
      e[q] = c; e[q + 1] = 0; e[q + 2] = -s; e[q + 3] = 0; e[q + 4] = 0; e[q + 5] = hs; e[q + 6] = 0; e[q + 7] = 0; e[q + 8] = s; e[q + 9] = 0; e[q + 10] = c; e[q + 11] = 0;
      e[q + 12] = x[i]; e[q + 13] = y[i]; e[q + 14] = z[i]; e[q + 15] = 1;
      M.m.setColorAt(k, L._cl && L._ch === L.c ? L._cl : (L._ch = L.c, L._cl = new THREE.Color().setHex(L.c))); // the sRGB to linear conversion once per look, not per person per frame
      // aAnim.x: walk phase + head turn code (npc-geo.js look: 1 + (angle + 1.2) * 100), aAnim.y: clip, aAnim.z: archetype + mood
      const h = hd[i];
      M.an.array[k * 3] = (ph[i] - floor(ph[i])) + (abs(h) > .01 ? 1 + round((max(-1.2, min(1.2, h)) + 1.2) * 100) : 0);
      // umbrella: share of people by the rain rate (umbShare), a couple shares the leader's
      const sd = seed[i], m2 = mate[i], fol = m2 >= 0 && m2 < i && mate[m2] === i, pair = m2 >= 0 && mate[m2] === i;
      const holder = share > 0 && (sd >>> 5) % 100 < share * 100 && !(fol && sim.shareUmb(m2));
      const fresh = styT[i] === 0;
      if (styT[i] <= styClock && pers[i]) { styT[i] = styClock + 1 + (i & 7) * .06; sctx.umbrella = holder; styN[i] = pickStyle(pers[i], sctx); }
      // 팔다리가 몸 옆을 지날 때만 바꿔 튀지 않게 (walk-style.js switchOk)
      if (styN[i] !== sty[i] && (fresh || switchOk(M.id, ph[i], gait[i] === 1))) sty[i] = styN[i];
      M.an.array[k * 3 + 1] = gait[i] + (gait[i] >= 0 ? .38 * styPose(0, sty[i]) : 0); M.an.array[k * 3 + 2] = arch[i] + .19 + .19 * .2;
      M.am.array[k] = f;
      if (M.la && L.lk) { const K = L.lk, A = M.la.array, o = k * 3; if (K.length === 3) { A[o] = K[0]; A[o + 1] = K[1]; A[o + 2] = K[2]; } else A.set(K, o); }
      // umbrella in the hand: to the side and forward, over the couple when shared
      let gw = 0;
      if (holder && f > .5) {
        {
          const hM = M.h * hs, reach = max(.67, min(1, hM * (L.wf || 1) / 1.73)), S = umb.stride, b = S?.[(ph[i] * 48 | 0) % 48] || S?.[0] || [0, .38, 0];
          // over the couple when shared: toward the companion's side
          const sh = pair && !fol && sim.shareUmb(i), sgn = sh ? (sin(yaw[i]) * (z[m2] - z[i]) - cos(yaw[i]) * (x[m2] - x[i]) > 0 ? -1 : 1) : sd & 1 ? 1 : -1;
          const side = sgn * .21 * reach + b[0], fwd = .34 * reach + b[2] + max(0, hM - 1.68) * .3, cy = cos(yaw[i]), sy = sin(yaw[i]);
          const gx = x[i] + cy * side + sy * fwd, gz = z[i] - sy * side + cy * fwd, gy = y[i] + hM + .77 + (b[1] - .38);
          // hand in the instance's local frame (crowdGrip in npc-places.js, walking clip so no pose tilt)
          const lx = (cy * (gx - x[i]) - sy * (gz - z[i])) / w, ly = (gy - .77 - y[i]) / hs, lz = (sy * (gx - x[i]) + cy * (gz - z[i])) / w;
          gw = (lx >= 0 ? 1 : -1) * (byte(lx * 160 + 96) * 65536 + byte(ly * 128) * 256 + byte(lz * 160 + 96));
          const u = U.n++, ue = U.m.instanceMatrix.array, uq = u * 16;
          ue[uq] = cy; ue[uq + 1] = 0; ue[uq + 2] = -sy; ue[uq + 3] = 0; ue[uq + 4] = 0; ue[uq + 5] = 1; ue[uq + 6] = 0; ue[uq + 7] = 0;
          ue[uq + 8] = sy; ue[uq + 9] = 0; ue[uq + 10] = cy; ue[uq + 11] = 0; ue[uq + 12] = gx; ue[uq + 13] = gy; ue[uq + 14] = gz; ue[uq + 15] = 1;
          U.m.setColorAt(u, col.setHex(umb.colors?.[(sd >>> 11) % (umb.colors?.length || 1)] ?? 0x1f2937));
        }
      }
      M.fa.array[k * 4 + 3] = gw; if (gw) M.gw = 2;
      visible++;
    }
    for (const M of meshes) if (M) {
      const m = M.m; m.count = M.k; m.visible = M.k > 0;
      if (!m.visible) continue;
      // upload only the drawn instances (bufferSubData of k items, not the whole capacity of every archetype each frame)
      up(m.instanceMatrix, M.k); up(M.an, M.k); up(M.am, M.k);
      if (M.la) up(M.la, M.k); if (m.instanceColor) up(m.instanceColor, M.k);
      // the grip column only while someone holds one (and one more frame to clear it)
      if (M.gw > 0) { up(M.fa, max(M.k, M.gk || 0)); M.gw--; }
      M.gk = M.k;
    }
    if (U) { const m = U.m; m.count = U.n; m.visible = U.n > 0; if (U.n) { up(m.instanceMatrix, U.n); if (m.instanceColor) up(m.instanceColor, U.n); } }
    ms = ms * .95 + (performance.now() - t0) * .05;
  }
  function hide() { for (const M of meshes) if (M) M.m.visible = false; if (U) U.m.visible = false; }
  function dispose() { for (const M of meshes) if (M) { scene.remove(M.m); M.m.geometry.dispose(); M.m.dispose?.(); } if (U) { scene.remove(U.m); U.m.geometry.dispose(); U.m.material.dispose(); U.m.dispose?.(); } amat.dispose(); sim.clear(); }
  // objects for the traffic obstacle grid (people on the carriageway)
  const obs = Array.from({ length: 64 }, () => ({ x: 0, y: 0, z: 0, ab: 0, amb: 1 })), obList = [];
  // Hailers stand in the traffic's people grid as crowd citizens (isCrowd), so a passing taxi pulls over for them with the same rule as
  // for the near citizens (src/traffic hail): it sets st (the door point beside it) and, once they are there, ab (aboard).
  const hp = new Map();
  function syncHail() {
    const { hl, st, ch, x, y, z } = sim;
    for (const [i, h] of hp) {
      if (!ch[i] || !hl[i] || st[i] !== 4) { h.ab = 1; hp.delete(i); continue; } // walked on or gone: the taxi lets go (dropHail)
      if (h.ab) { hp.delete(i); sim.board(i); continue; }
      h.x = x[i]; h.y = y[i]; h.z = z[i];
      if (h.st?.tx) sim.door(i, h.st.x, h.st.z); else if (sim.dr[i]) sim.door(i, null);
    }
    for (let i = 0; i < sim.N && hp.size < 16; i++) if (ch[i] && hl[i] && st[i] === 4 && !hp.has(i) && sim.fade[i] >= 1) hp.set(i, { x: x[i], y: y[i], z: z[i], isCrowd: true, amb: 1, ab: 0, st: 0, wt: 0 });
  }
  return {
    sim, frame, hide, dispose,
    get ob() {
      obList.length = 0; for (let k = 0; k < sim.ob.length && k < 48; k++) { const i = sim.ob[k], b = obs[k]; b.x = sim.x[i]; b.y = sim.y[i]; b.z = sim.z[i]; obList.push(b); }
      for (const [i, h] of hp) obList.push(h);
      return obList;
    },
    stats: () => ({ ...sim.stats, visible, umbrellas: U?.n || 0, ms: +ms.toFixed(3), cap: N }),
  };
}
