// NGII HD Map via V-World, KOGL Type 1. Positions and directed links are
// mapped. The association to graph edges, pole offsets and speeds over
// markings are estimates. C1 has no live phases or timing information.
import { hdNear } from './hd-roads.js';

const { abs, floor, min, max, hypot } = Math;
const key = (x, z) => floor(x / 40) * 100003 + floor(z / 40);
const radius = 500;

// Index only the ground approaches near the player. The traffic graph's
// 250 m buckets hold edge midpoints, which can be well outside this window.
function segments({ edges, edgeBuckets }, x, z, signalEdge) {
  const grid = new Map();
  for (let i = floor(x / 250) - 6; i <= floor(x / 250) + 6; i++)
    for (let j = floor(z / 250) - 6; j <= floor(z / 250) + 6; j++)
      for (const id of edgeBuckets.get(i * 100003 + j) || []) {
        const e = edges[id];
        if (e.dead || e.c === 0 || e.bridge || e.ys || e.tun || e.ring) continue;
        const p = e.pts;
        if (signalEdge && e.el >= 0 && abs(p.at(-2)-x) <= radius+40 && abs(p.at(-1)-z) <= radius+40) signalEdge(e);
        for (let k = 0; k + 3 < p.length; k += 2) {
          const ax = p[k], az = p[k+1], bx = p[k+2], bz = p[k+3];
          if (min(ax,bx) > x+radius+40 || max(ax,bx) < x-radius-40 ||
              min(az,bz) > z+radius+40 || max(az,bz) < z-radius-40) continue;
          const len = hypot(bx-ax, bz-az);
          if (!len) continue;
          const dx = (bx-ax)/len, dz = (bz-az)/len, right = e.ow || e.sep ? 0 : e.w/4;
          const seg = { e, x:ax-dz*right, z:az+dx*right, dx, dz, len, base:e.cumLen[k/2] };
          for (let u = floor(max(x-radius-40,min(ax,bx)-40)/40); u <= floor(min(x+radius+40,max(ax,bx)+40)/40); u++)
            for (let v = floor(max(z-radius-40,min(az,bz)-40)/40); v <= floor(min(z+radius+40,max(az,bz)+40)/40); v++) {
              const cell = u*100003+v;
              if (!grid.has(cell)) grid.set(cell, []);
              grid.get(cell).push(seg);
            }
        }
      }
  return grid;
}

// A stop bar covers one direction. A crossing or bump can cover both.
// Intersect the travelling side of each carriageway with the marking's
// transverse axis, including on oblique and curved approaches.
function project(grid, x, z, ux, uz, width, depth, visit) {
  for (const a of grid.get(key(x,z)) || []) {
    const dot = a.dx*ux+a.dz*uz;
    if (abs(dot) < .86) continue;
    const t = ((x-a.x)*ux+(z-a.z)*uz)/dot;
    if (t < -.1 || t > a.len+.1) continue;
    const lateral = abs((a.x+a.dx*t-x)*uz - (a.z+a.dz*t-z)*ux);
    if (lateral <= width+.8) visit(a.e, a.base+t, lateral, depth/abs(dot));
  }
}

// Infer the approach from the directed lane near the marking. Zero in
// the WFS max-speed field means unknown, never a request to stop.
function lanes(grid, rows, state) {
  for (const [x,z,X,Z,,kmh] of rows) {
    const dx = X-x, dz = Z-z, len = hypot(dx,dz);
    if (!len) continue;
    const cx = x+dx/2, cz = z+dz/2;
    let best, bestD = Infinity, station;
    for (const a of grid.get(key(cx,cz)) || []) {
      if (a.dx*dx+a.dz*dz < .94*len) continue;
      const t = (cx-a.x)*a.dx + (cz-a.z)*a.dz;
      if (t < -1 || t > a.len+1) continue;
      const d = abs((cx-a.x)*a.dz-(cz-a.z)*a.dx);
      if (d < bestD && d <= min(7, a.e.w*(a.e.ow || a.e.sep ? .5 : .25)+1)) {
        bestD = d; best = a.e; station = a.base+t;
      }
    }
    if (!best) continue;
    const row = state(best);
    row.links.push([station,len/2,dx/len,dz/len]);
    if (kmh >= 5 && kmh <= 130) row.zones.push([station-len/2,station+len/2,kmh/3.6]);
  }
}

function hold(row, end, range) {
  let best = Infinity, line, crossing;
  for (const [s,d] of row.bars) {
    if (s < 3 || s > end-1 || end-s > range) continue;
    const linked = row.links.some(([t,r]) => t-r <= s+3 && t+r >= s-10);
    const score = d + (linked ? 0 : 5) + abs(end-s-12)*.2;
    if (score < best) { best = score; line = s; }
  }
  for (const [s,r] of row.crossings) {
    if (s < 3 || s > end+1 || end-s > range || line != null && abs(s-line) > 12) continue;
    crossing = min(crossing ?? Infinity, s-r-1);
  }
  // The front bumper waits just behind the stripe or before the near
  // edge of the crossing if the survey has no stripe for this approach.
  const station = min(line == null ? Infinity : line-.4, crossing ?? Infinity);
  return station > 2 && station < end ? station : null;
}

// Only move an existing vehicle head, preserving its axis, controller
// and aspect. C1 locates a lamp, not the base of the cantilevered pole.
// Match a single approach per point, then repeat the normal sidewalk,
// building and road clearance checks whenever nearby chunks change.
function anchorHeads(approaches, signals, touched) {
  const slots = new Map();
  for (const [x,z,type] of signals) {
    if (+type !== 1 && +type !== 2) continue;
    let best, score = Infinity;
    for (const a of approaches) {
      const dx = x-a.L[0], dz = z-a.L[1];
      const f = dx*a.ux+dz*a.uz, right = dz*a.ux-dx*a.uz;
      if (f < 2 || f > 40 || right < -.5 || right > 18) continue;
      const d = abs(f-a.span*.76)+abs(right-a.span*.48+2.35)+a.penalty;
      if (d < score) { score = d; best = a; }
    }
    if (!best || score > 18) continue;
    const {L,ax,ux,uz} = best;
    if (!slots.has(L)) slots.set(L, []);
    const list = slots.get(L);
    const slot = list.find(h => h.ax === ax && h.ux*ux+h.uz*uz > 0);
    if (!slot) list.push({x,z,ax,ux,uz,score});
    else if (score < slot.score) Object.assign(slot,{x,z,ux,uz,score});
  }
  for (const [L, list] of slots) {
    touched.add(L);
    L.hd = (heads, clear) => {
      if (!heads) return;
      const out = heads.slice();
      for (let i=0; i<heads.length; i++) {
        const [ax,,,yaw] = heads[i], ux = Math.sin(yaw), uz = Math.cos(yaw);
        const h = list.find(v => v.ax === ax && v.ux*ux+v.uz*uz > .8);
        if (!h) continue;
        for (let arm = 2.35; arm <= 6.35; arm += 1) {
          const x = h.x-uz*arm+ux*.16, z = h.z+ux*arm+uz*.16;
          if (!clear(x,z) || out.some((p,j) => j !== i && hypot(x-p[1],z-p[2]) < 3.5)) continue;
          out[i] = [ax,x,z,yaw];
          break;
        }
      }
      return out;
    };
  }
}

function bind(graph, x, z, data, touched, stopRem) {
  const { links=[], stops=[], crossings=[], bumps=[], signals=[] } = data;
  if (!links.length && !stops.length && !crossings.length && !bumps.length && !signals.length) return;
  const rows = new Map(), approaches = [];
  const state = e => {
    if (!rows.has(e)) rows.set(e, {links:[], bars:[], crossings:[], zones:[]});
    return rows.get(e);
  };
  const grid = segments(graph,x,z,signals.length && state);
  lanes(grid,links,state);
  for (const [x,z,X,Z] of stops) {
    const len = hypot(X-x,Z-z);
    if (len < 1) continue;
    project(grid,(x+X)/2,(z+Z)/2,(Z-z)/len,(x-X)/len,len/2,0,
      (e,s,d) => state(e).bars.push([s,d]));
  }
  for (const [x,z,u,v,w,d] of crossings) project(grid,x,z,u,v,w,d,(e,s,_,r) => {
    state(e).crossings.push([s,r]);
    state(e).zones.push([s-r,s+r,30/3.6]);
  });
  for (const [x,z,u,v,w,d] of bumps) project(grid,x,z,u,v,w,d,
    (e,s,_,r) => state(e).zones.push([s-r,s+r,15/3.6]));
  for (const [e,row] of rows) {
    const L = graph.lights[e.el], hd = { zones:row.zones };
    if (L && !(L.dup >= 0)) {
      const station = hold(row,e.L,min(40,(L[7] || 12)+18));
      // stopRem also identifies sharp forks. Preserve their extra queue
      // setback so a waiting vehicle cannot obstruct the opposing exit.
      if (station != null) {
        const fallback = stopRem(e);
        if (e.forkExit == null) { hd.fallback = fallback; e.sr = e.L-station; }
      }
      let ux = e.dx1, uz = e.dz1, dist = 25;
      for (const [s,r,u,v] of row.links) {
        const d = abs(s-(station ?? e.L))-r;
        if (d < dist && u*e.dx1+v*e.dz1 > .9) { ux = u; uz = v; dist = d; }
      }
      // Some regional tiles contain C1 alone. Match only close to an
      // existing signal approach if no bar, crossing or directed lane
      // supports the heading. Never create a control from a lamp.
      const penalty = station != null || dist < 25 ? 0 : 11;
      approaches.push({L,ax:e.ea,ux,uz,span:L[7] || 12,penalty});
    }
    if (e.ms) for (const q of e.ms) {
      const s = hold(row,q[0]+3,22);
      if (s != null) (hd.mid ||= new Map()).set(q,s);
    }
    if (hd.fallback != null || hd.mid || hd.zones.length) { touched.add(e); e.hd = hd; }
  }
  anchorHeads(approaches,signals,touched);
}

// Estimated 2.5 m/s² approach braking, held until the rear axle clears.
function limit(e, s, half, speed) {
  const zones = e?.hd?.zones;
  if (zones) for (let i=0; i<zones.length; i++) {
    const q = zones[i];
    if (s-half <= q[1] && speed > q[2]) speed = min(speed, Math.sqrt(q[2]*q[2]+5*max(0,q[0]-s-half)));
  }
  return speed;
}

export function hdTraffic(graph, stopRem, refresh, near = hdNear) {
  let generation, lastX, lastZ, request = 0, disposed = false;
  const touched = new Set();
  function clear() {
    for (const o of touched) {
      if (o.hd?.fallback != null) o.sr = o.hd.fallback;
      o.hd = null;
    }
    touched.clear();
  }
  return {
    async update(x,z,version) {
      if (disposed || generation === version && hypot(x-lastX,z-lastZ) < 160) return;
      const id = ++request;
      if (generation !== version || hypot(x-lastX,z-lastZ) > radius) clear();
      const hadData = touched.size;
      lastX = x; lastZ = z; generation = version;
      try {
        const data = await near(x,z,radius);
        if (id !== request) return;
        clear();
        if (data) bind(graph,x,z,data,touched,stopRem);
      } catch {
        if (id !== request) return;
        clear();
      }
      if (hadData || touched.size) refresh();
    },
    speed(ag,e,sp) {
      const s = ag.motion[0], half = ag.len*.5;
      sp = limit(e,s,half,sp);
      return ag.nf === e && e.L-s < 80 ? limit(ag.nx,s-e.L,half,sp) : sp;
    },
    dispose() { disposed = true; request++; clear(); }
  };
}
