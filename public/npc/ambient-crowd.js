// Far street crowd: hundreds of cheap pedestrians on the same pavement graph as the near citizens (npc.js chunk nets).
// The near tier (npc.js active and crowd, about 50 people) keeps the detailed life: names, talk, plans, benches, shops.
// This tier only walks, so it scales: typed arrays, no per person objects, one sort per frame, no allocation per frame.
// Rules (all estimated, simplified for a game, not a forecast):
//   Density: the chunk's outdoor people (citizen-density.js outdoorAt, living population fit) times a pavement share, spread
//     over the chunk's pavement length by the chain weight (evalHab v). Capped at 1.2 people per metre.
//   Keep right: most people keep to the right of the pavement (Seoul right-hand walking campaign since 2010), some drift.
//   Speed: free speed 1.0 to 1.6 m/s (mean about 1.3, older people slower), slowed by local density with Weidmann's
//     fundamental diagram v = v0 (1 - exp(-1.913 (1/rho - 1/5.4))), and by the person ahead (0.8 s headway).
//   Passing: a faster walker passes on the left, oncoming walkers both step to their own right.
//   Crossings: wait at the kerb until the walk light is steady (traffic pedGo, same rule as the near citizens) and no
//     vehicle is in the way (crosswalk.js crossingClear), then cross a little faster. Waiting people spread along the kerb.
//   Churn: people step into shops and doorways and others come out (fade in and out), dead ends lead into a building.
//   Pairs: about one in five walk with a companion side by side.
// The sim part (createAmbientSim) has no THREE and no DOM so it can be tested in node (tests/ambient-crowd.mjs).

const { abs, min, max, sqrt, exp, floor, atan2, hypot, cos, sin } = Math;
const FREE = 0, WALK = 1, WAIT = 2, CROSS = 3, STOP = 4;

export const AMB = {
  share: .45,      // outdoor people of a chunk on its visible pavements (estimated)
  rhoMax: 1.2,     // people per metre of pavement chain
  keepRight: .78,  // share keeping right (estimated)
  pairs: .2,       // share walking in pairs (estimated)
  rIn: 32,         // drawn from this distance (the near tier lives closer)
  band: 8,         // dither band beyond rIn
  rOut: 230,       // simulated and drawn up to here
  stopRate: 1 / 70, // stops per second of walking on a commercial chain (window, phone), estimated
  churn: 1 / 240,  // doorway exits per second of walking (estimated)
};

// Weidmann (1993) speed at density rho (people per m2), as a factor of the free speed.
export const weidmann = rho => rho <= .05 ? 1 : max(.08, 1 - exp(-1.913 * (1 / rho - 1 / 5.4)));

export function createAmbientSim(N, rand = Math.random) {
  const ch = new Array(N).fill(null), pv = new Array(N).fill(null), path = new Array(N).fill(null), nx = new Array(N).fill(null);
  const F = () => new Float32Array(N);
  const s = F(), lat = F(), latT = F(), rr = F(), v0 = F(), v = F(), tm = F(), fade = F(), x = F(), y = F(), z = F(), yaw = F(), ph = F(), yT = F(), yG = F(), cap = F(), ev = F();
  const d = new Int8Array(N), st = new Uint8Array(N), sg = new Int16Array(N), fdir = new Int8Array(N), mate = new Int16Array(N).fill(-1), gait = new Int8Array(N);
  const seed = new Uint32Array(N), arch = new Uint8Array(N), order = new Int32Array(N);
  let live = 0, cid = 0, cands = [], candW = [], candT = 0, target = 0, sinceCand = 1e9, nOrd = 0;
  const stats = { n: 0, walk: 0, wait: 0, cross: 0, stop: 0, target: 0, spawned: 0, left: 0, crossings: 0, redStarts: 0 };
  const ob = [];
  const id = c => c._ai ||= ++cid;
  const chainOk = (E, c) => !E.ok || E.ok(c);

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
  const latMax = c => c.c <= 3 ? .8 : c.c === 4 ? .6 : .55;

  function place(i, c, t, dir, E) {
    ch[i] = c; s[i] = t; d[i] = dir; sg[i] = at(c, t, 0); pv[i] = null; path[i] = null; nx[i] = null;
    const m = latMax(c);
    lat[i] = latT[i] = dir * rr[i] * m;
    // right of travel for d = +1 is (-tz, tx)
    x[i] = P.x - P.tz * lat[i]; z[i] = P.z + P.tx * lat[i];
    yaw[i] = atan2(P.tx * dir, P.tz * dir);
    const g = E.ground(x[i], z[i]); y[i] = yG[i] = Number.isFinite(g) ? g : (dir > 0 ? c.y0 : c.y1) ?? 0;
    yT[i] = rand() * .35; st[i] = WALK; v[i] = v0[i];
    ev[i] = 5 + rand() * 40;
  }

  function spawn(i, c, t, dir, E, fadeIn, look) {
    seed[i] = (rand() * 4294967295) >>> 0;
    const old = rand() < (E.oldShare ?? .17);
    v0[i] = (old ? 1.05 : 1.34) + (rand() - .5) * .36;
    rr[i] = rand() < AMB.keepRight ? .3 + rand() * .7 : (rand() * 2 - 1) * .8;
    mate[i] = -1; ph[i] = rand(); gait[i] = 1; cap[i] = 9;
    place(i, c, t, dir, E);
    fade[i] = fadeIn ? 0 : 1; fdir[i] = 1;
    arch[i] = look ? look(i, seed[i], old) : 0;
    live++; stats.spawned++;
  }
  function free(i) {
    if (!ch[i] && st[i] === FREE) return;
    ch[i] = pv[i] = path[i] = nx[i] = null; st[i] = FREE; fade[i] = 0; fdir[i] = 0;
    if (mate[i] >= 0 && mate[mate[i]] === i) mate[mate[i]] = -1;
    mate[i] = -1; live--;
  }
  const leave = i => { if (fdir[i] >= 0) { fdir[i] = -1; stats.left++; const m = mate[i]; if (m >= 0 && fdir[m] >= 0) fdir[m] = -1; } };

  // Chains within reach and their weight (people). Rebuilt every 2 s or when the nets change.
  function candidates(E) {
    cands = []; candW = []; candT = 0;
    const R = AMB.rOut;
    for (const net of E.nets) for (const c of net.chs) {
      if (!(c.l > 0) || !c.u || !chainOk(E, c)) continue;
      const dx = c.x - E.px, dz = c.z - E.pz, r = R + c.l * .5;
      if (abs(dx) > r || abs(dz) > r) continue;
      const dd = hypot(dx, dz); if (dd > r) continue;
      const rho = min(AMB.rhoMax, E.density(c)); if (!(rho > 0)) continue;
      const inside = min(1, max(.15, (R - dd) / c.l + .5)), w = rho * c.l * inside;
      cands.push(c); candW.push(w); candT += w;
    }
    target = min(N, Math.round(candT));
    stats.target = target;
  }
  function pickChain() {
    let r = rand() * candT;
    for (let k = 0; k < cands.length; k++) if ((r -= candW[k]) <= 0) return cands[k];
    return cands[cands.length - 1];
  }
  // A point on the chain inside reach and (after the first fill) out of the near ring, so nobody pops up beside the player.
  function spawnPoint(c, E, first) {
    for (let k = 0; k < 6; k++) {
      const t = rand() * c.l; at(c, t, 0);
      const dd = hypot(P.x - E.px, P.z - E.pz);
      if (dd < AMB.rOut && (first || dd > AMB.rIn + AMB.band + 4)) return t;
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
      // Mostly straight on, but turns are common: weight by heading change, random per person.
      const p = B.p, j = l[1] ? p.length - 2 : 0, k = l[1] ? p.length - 4 : 2;
      const bx = p[k] - p[j], bz = p[k + 1] - p[j + 1], bl = hypot(bx, bz) || 1, dot = (tx * bx + tz * bz) / (tl * bl);
      const w = (.35 + max(0, dot)) * (.5 + rand());
      if (w > bw) { bw = w; best = l; }
    }
    best ||= any;
    if (best) return best;
    const hop = end ? c.hp1 : c.hp0;
    if (hop && hop[0]?.u && chainOk(E, hop[0])) return [hop[0], -1, !!hop[2], null, hop[1]];
    return null;
  }
  function enterChain(i, B, e, vi) {
    pv[i] = ch[i]; ch[i] = B;
    if (e === -1) { // hop onto vertex vi, either way
      const n = B.u.length - 1;
      d[i] = vi <= 0 ? 1 : vi >= n ? -1 : (seed[i] & 1 ? 1 : -1); s[i] = B.u[min(n, max(0, vi))];
    } else { d[i] = e ? -1 : 1; s[i] = e ? B.l : 0; }
    sg[i] = at(B, s[i], d[i] > 0 ? 0 : B.u.length - 2);
    latT[i] = d[i] * rr[i] * latMax(B);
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
    lat[i] = latT[i] = max(-latMax(ch[i]), min(latMax(ch[i]), side * 1.6));
    s[i] = d[i] > 0 ? max(0, ch[i].l - .2 - q * .55) : min(ch[i].l, .2 + q * .55);
  }

  function step(i, dt, E) {
    const c = ch[i];
    if (st[i] === CROSS) {
      const P2 = path[i], pts = P2.pts;
      let rem = v[i] * dt;
      while (rem > 0 && P2.k < pts.length - 2) {
        const ax = pts[P2.k], az = pts[P2.k + 1], bx = pts[P2.k + 2], bz = pts[P2.k + 3];
        const dx = bx - x[i], dz = bz - z[i], L = hypot(dx, dz);
        if (L <= rem) { x[i] = bx; z[i] = bz; rem -= L; P2.k += 2; continue; }
        x[i] += dx / L * rem; z[i] += dz / L * rem; yaw[i] = atan2(dx, dz); rem = 0;
        void ax; void az;
      }
      if (P2.k >= pts.length - 2) {
        const l = P2.l; path[i] = null; st[i] = WALK;
        enterChain(i, l[0], l[1], l[4]);
        at(ch[i], s[i], sg[i]);
        lat[i] = ((x[i] - P.x) * -P.tz + (z[i] - P.z) * P.tx);
        lat[i] = max(-latMax(ch[i]), min(latMax(ch[i]), lat[i]));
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
      if ((tm[i] -= dt) <= 0) { st[i] = WALK; gait[i] = 1; }
      return;
    }
    // walking along the chain
    const m = latMax(c);
    latT[i] = max(-m, min(m, latT[i]));
    lat[i] += max(-.7 * dt, min(.7 * dt, latT[i] - lat[i]));
    s[i] += d[i] * v[i] * dt;
    if (s[i] < 0 || s[i] > c.l) {
      s[i] = max(0, min(c.l, s[i]));
      const l = chooseNext(i, E);
      if (!l) {
        // Dead end: mostly a doorway or a shop; sometimes turn back.
        if (rand() < .6) leave(i); else { d[i] = -d[i]; latT[i] = d[i] * rr[i] * m; }
      } else if (l[2]) {
        nx[i] = l; st[i] = WAIT; tm[i] = 0; cap[i] = 0; waitAt(i); gait[i] = 0;
      } else enterChain(i, l[0], l[1], l[4]);
    }
    // events: a stop on a busy street, a doorway
    if ((ev[i] -= dt) <= 0 && st[i] === WALK && mate[i] < 0) {
      const busy = c.zn === 'commercial' || c.v >= .75;
      ev[i] = 8 + rand() * 30;
      const r = rand();
      if (r < (busy ? AMB.stopRate : AMB.stopRate * .4) * 30) { st[i] = STOP; tm[i] = 3 + rand() * 9; gait[i] = rand() < .4 ? -1 : 0; }
      else if (r > 1 - AMB.churn * 30 * (busy ? 1.6 : .8)) leave(i);
    }
  }

  // Leader to follower and passing, from the chain order. Mates walk beside their leader.
  function interact(dt) {
    nOrd = 0;
    for (let i = 0; i < N; i++) if (ch[i] && (st[i] === WALK || st[i] === STOP || st[i] === WAIT)) order[nOrd++] = i;
    const key = i => ch[i]._ai * 1e5 + s[i];
    // insertion sort on the previous order is near linear, but a fresh array each frame is simpler: sort the small view
    const a = Array.prototype.slice.call(order, 0, nOrd).sort((p, q) => key(p) - key(q));
    for (let k = 0; k < a.length; k++) order[k] = a[k];
    for (let k = 0; k < nOrd; k++) {
      const i = order[k];
      if (st[i] !== WALK) { v[i] = 0; continue; }
      const c = ch[i], di = d[i];
      let gap = 99, lead = -1, cnt = 0, oncoming = 0;
      for (let q = k + 1; q < nOrd; q++) { const j = order[q]; if (ch[j] !== c || s[j] - s[i] > 6) break; scan(i, j, s[j] - s[i]); }
      for (let q = k - 1; q >= 0; q--) { const j = order[q]; if (ch[j] !== c || s[i] - s[j] > 6) break; scan(i, j, s[j] - s[i]); }
      function scan(i, j, ds) {
        if (abs(ds) < 5) cnt++;
        const ahead = ds * di; if (ahead <= 0) return;
        const dl = abs(lat[j] - lat[i]);
        if (d[j] === di || st[j] !== WALK) { if (dl < .5 && ahead < gap) { gap = ahead; lead = j; } }
        else if (dl < .6 && ahead < 4) oncoming = 1;
      }
      // local density over 10 m of a pavement about 3 m wide
      const rho = cnt / (10 * (c.c <= 3 ? 3 : 2.2));
      let vc = v0[i] * weidmann(rho);
      if (mate[i] >= 0 && mate[mate[i]] === i && i > mate[i]) vc = v[mate[i]] || vc;
      if (lead >= 0) {
        vc = min(vc, max(0, (gap - .7) / .8));
        const slower = st[lead] !== WALK || v0[lead] < v0[i] - .06;
        if (gap < 2.6 && slower && mate[i] !== lead) {
          const m = latMax(c), left = lat[lead] - di * .7;
          latT[i] = abs(left) <= m ? left : lat[lead] + di * .7;
        }
      } else if (!oncoming) latT[i] += (di * rr[i] * latMax(c) - latT[i]) * min(1, dt * .5);
      if (oncoming) latT[i] = lat[i] + di * .45;
      v[i] += max(-3 * dt, min(dt, vc - v[i]));
      if (v[i] < 0) v[i] = 0;
    }
  }

  function frame(dt, E) {
    if (!E.nets?.length) { stats.n = live; return; }
    if ((sinceCand += dt) > 2 || E.netsChanged) { sinceCand = 0; candidates(E); }
    const first = !stats.spawned;
    // spawn toward the target, a few per frame after the first fill
    let budget = first ? N : 4;
    if (cands.length) for (let i = 0; i < N && live < target && budget > 0; i++) {
      if (ch[i] || st[i] !== FREE) continue;
      const c = pickChain(), t = spawnPoint(c, E, first); if (t < 0) { budget--; continue; }
      spawn(i, c, t, rand() < .5 ? 1 : -1, E, !first, E.look); budget--;
        if (rand() < AMB.pairs && live < target) for (let j = i + 1; j < N; j++) if (!ch[j] && st[j] === FREE) {
        spawn(j, c, t, d[i], E, !first, E.look);
        mate[j] = i; mate[i] = j; v0[j] = v0[i]; rr[i] = .65; rr[j] = .05;
        lat[i] = latT[i] = d[i] * .65 * latMax(c); lat[j] = latT[j] = d[i] * .05;
        break;
      }
    }
    let over = live - target - max(4, target * .1) | 0;
    interact(dt);
    stats.walk = stats.wait = stats.cross = stats.stop = 0;
    ob.length = 0;
    for (let i = 0; i < N; i++) {
      if (!ch[i]) continue;
      const dd = hypot(x[i] - E.px, z[i] - E.pz);
      if (dd > AMB.rOut + 25 || !chainOk(E, ch[i]) && st[i] !== CROSS) { free(i); continue; }
      if (over > 0 && fdir[i] > 0 && dd > AMB.rIn + 30 && st[i] === WALK) { leave(i); over--; }
      fade[i] += fdir[i] * dt / (fdir[i] > 0 ? 1.4 : .9);
      if (fade[i] <= 0 && fdir[i] < 0) { free(i); continue; }
      if (fade[i] > 1) fade[i] = 1;
      const m = mate[i];
      if (m >= 0 && m < i && mate[m] === i && ch[m] === ch[i] && st[m] === WALK && st[i] === WALK) {
        // follower keeps beside the leader
        s[i] = s[m]; d[i] = d[m]; v[i] = v[m];
        lat[i] += max(-.7 * dt, min(.7 * dt, lat[m] - d[m] * .6 - lat[i]));
      } else step(i, dt, E);
      if (!ch[i]) continue;
      const S = st[i];
      if (S === WALK) {
        stats.walk++;
        sg[i] = at(ch[i], s[i], sg[i]);
        const tx = P.x - P.tz * lat[i], tz = P.z + P.tx * lat[i], k = min(1, dt * 7);
        const ox = x[i], oz = z[i];
        x[i] += (tx - x[i]) * k; z[i] += (tz - z[i]) * k;
        const mx = x[i] - ox, mz = z[i] - oz, ml = hypot(mx, mz);
        if (ml > 1e-4) { const ty = atan2(mx, mz), dy = atan2(sin(ty - yaw[i]), cos(ty - yaw[i])); yaw[i] += dy * min(1, dt * 6); }
        gait[i] = v[i] > .12 ? 1 : 0;
        ph[i] = E.phase ? E.phase(ph[i], ml, arch[i]) : (ph[i] + ml * .7) % 1;
      } else if (S === WAIT) {
        stats.wait++;
        sg[i] = at(ch[i], s[i], sg[i]);
        const tx = P.x - P.tz * lat[i], tz = P.z + P.tx * lat[i], k = min(1, dt * 3);
        const ox = x[i], oz = z[i]; x[i] += (tx - x[i]) * k; z[i] += (tz - z[i]) * k;
        const ml = hypot(x[i] - ox, z[i] - oz);
        if (ml > .01 * dt * 60) { gait[i] = 1; ph[i] = E.phase ? E.phase(ph[i], ml, arch[i]) : (ph[i] + ml * .7) % 1; } else gait[i] = 0;
        // face the crossing
        const l = nx[i]; if (l) { const p = l[0].p, j = l[1] === -1 ? 2 * l[4] : l[1] ? p.length - 2 : 0, ty = atan2(p[j] - x[i], p[j + 1] - z[i]); yaw[i] += atan2(sin(ty - yaw[i]), cos(ty - yaw[i])) * min(1, dt * 4); }
      } else if (S === CROSS) {
        stats.cross++; gait[i] = 1;
        ph[i] = E.phase ? E.phase(ph[i], v[i] * dt, arch[i]) : (ph[i] + v[i] * dt * .7) % 1;
        ob.push(i);
      } else stats.stop++;
      if ((yT[i] -= dt) <= 0) { yT[i] = .35; const g = E.ground(x[i], z[i]); if (Number.isFinite(g)) yG[i] = g; }
      y[i] += max(-2 * dt, min(2 * dt, yG[i] - y[i])); if (abs(yG[i] - y[i]) > 1.5) y[i] = yG[i];
    }
    stats.n = live;
  }

  return {
    N, frame, stats, ob, st, x, y, z, yaw, ph, gait, fade, arch, seed, ch, d, lat, s, v, v0, mate,
    get live() { return live; }, get target() { return target; },
    clear() { for (let i = 0; i < N; i++) if (ch[i]) free(i); stats.spawned = 0; sinceCand = 1e9; },
    STATES: { FREE, WALK, WAIT, CROSS, STOP },
  };
}

// Rendering: the citizen merged geometry split by archetype (drawRange on shared buffers, so no copy), one InstancedMesh per
// archetype, the citizen material with a screen door fade, no shadows. Per instance culling against the camera frustum.
export function createAmbientCrowd(o) {
  const { THREE, scene, G, mat, archs, animName, look, phase, low } = o;
  const N = low ? 0 : (o.max || 360);
  const sim = createAmbientSim(N);
  const meshes = [], looks = new Array(N).fill(null);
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
    for (const b of [an, fa, am]) b.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute(animName, an); g.setAttribute('aFade', fa); g.setAttribute('aAmb', am);
    let la = null; if (G.attributes.aCls) { la = new IA(new Float32Array(cap * 3), 3); la.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aLk', la); }
    m.setColorAt(0, new THREE.Color(1, 1, 1));
    Object.assign(m, { count: 0, visible: false, castShadow: false, receiveShadow: true, frustumCulled: false, name: 'ambient-crowd' });
    scene.add(m);
    meshes[k] = { m, an, am, la, k: 0, h: a.h || 1.68, id: a.id };
  });
  const usable = meshes.map((m, k) => m ? k : -1).filter(k => k >= 0);
  const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), sp = new THREE.Sphere(new THREE.Vector3(), 1.4), col = new THREE.Color();
  let ms = 0, visible = 0;
  const E0 = { look: (i, sd, old) => {
    const k = o.pick ? o.pick(sd, old, usable) : usable[sd % usable.length];
    const M = meshes[k]; looks[i] = look(M.id, sd, M.h);
    return k;
  }, phase: (p, dist, k) => phase(p, dist, meshes[k]?.id) };
  function frame(dt, E, camera) {
    if (!N) return;
    const t0 = performance.now();
    E.look = E0.look; E.phase = E0.phase;
    sim.frame(dt, E);
    for (const M of meshes) if (M) M.k = 0;
    camera.updateMatrixWorld(); pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); fr.setFromProjectionMatrix(pm);
    const { x, y, z, yaw, ph, gait, fade, arch, ch } = sim, rIn = AMB.rIn, band = AMB.band;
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
      M.m.setColorAt(k, col.setHex(L.c));
      M.an.array[k * 3] = ph[i] - floor(ph[i]); M.an.array[k * 3 + 1] = gait[i]; M.an.array[k * 3 + 2] = arch[i] + .19 + .19 * .2;
      M.am.array[k] = f;
      if (M.la && L.lk) M.la.array.set(L.lk, k * 3);
      visible++;
    }
    for (const M of meshes) if (M) {
      const m = M.m; m.count = M.k; m.visible = M.k > 0;
      if (!m.visible) continue;
      m.instanceMatrix.needsUpdate = M.an.needsUpdate = M.am.needsUpdate = true;
      if (M.la) M.la.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
    ms = ms * .95 + (performance.now() - t0) * .05;
  }
  function hide() { for (const M of meshes) if (M) M.m.visible = false; }
  function dispose() { for (const M of meshes) if (M) { scene.remove(M.m); M.m.geometry.dispose(); M.m.dispose?.(); } amat.dispose(); sim.clear(); }
  // objects for the traffic obstacle grid (people on the carriageway)
  const obs = Array.from({ length: 64 }, () => ({ x: 0, y: 0, z: 0, ab: 0, amb: 1 })), obList = [];
  return {
    sim, frame, hide, dispose,
    get ob() { obList.length = 0; for (let k = 0; k < sim.ob.length && k < 64; k++) { const i = sim.ob[k], b = obs[k]; b.x = sim.x[i]; b.y = sim.y[i]; b.z = sim.z[i]; obList.push(b); } return obList; },
    stats: () => ({ ...sim.stats, visible, ms: +ms.toFixed(3), cap: N }),
  };
}
