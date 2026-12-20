// Same sampled FNV signature as public/carjack/street-traffic.js.
// It is a version hint. On its own it cannot prove two roads are the same.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';

export const roadSig = rs => { let h = 2166136261; for (const r of rs) for (let i = 0; i < r.length; i += 7) h = Math.imul(h ^ Math.round(r[i] * 10), 16777619); return (h >>> 0).toString(36) + ':' + rs.length; };

// OA-22396 segment index. Keep in sync with the builder's documented thresholds.
export function busLaneRoads(roads, b) {
  let o = 0;
  const vr = () => { let r = 0, s = 0, c; do { c = b[o++]; r += (c & 127) * 2 ** s; s += 7; } while (c & 128); return r; };
  const zz = v => (v % 2 ? -(v + 1) / 2 : v / 2);
  const G = 40, grid = new Map(), gk = (i, j) => i * 100003 + j;
  for (let lx = 0, lz = 0; o < b.length;) {
    const code = vr(), n = vr(), pts = [];
    for (let i = 0; i < n; i++) { lx += zz(vr()); lz += zz(vr()); pts.push(lx, lz); }
    for (let i = 2; i < pts.length; i += 2) {
      const s = [pts[i - 2], pts[i - 1], pts[i], pts[i + 1], code & 1];
      for (let a = Math.floor(Math.min(s[0], s[2]) / G); a <= Math.floor(Math.max(s[0], s[2]) / G); a++)
        for (let c = Math.floor(Math.min(s[1], s[3]) / G); c <= Math.floor(Math.max(s[1], s[3]) / G); c++) { const k = gk(a, c); let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(s); }
    }
  }
  // 점 근처(lim 안) 나란한 버스차로 선 종류: bit0 중앙, bit1 가로변
  function kinds(x, z, ux, uz, lim) {
    let f = 0;
    for (let a = Math.floor((x - lim) / G); a <= Math.floor((x + lim) / G); a++) for (let c = Math.floor((z - lim) / G); c <= Math.floor((z + lim) / G); c++) for (const s of grid.get(gk(a, c)) || []) {
      const dx = s[2] - s[0], dz = s[3] - s[1], L = Math.hypot(dx, dz); if (L < 0.5) continue;
      if (Math.abs((dx * ux + dz * uz) / L) < 0.9) continue;
      const t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (L * L)));
      if (Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t) <= lim) f |= s[4] ? 1 : 2;
    }
    return f;
  }
  const v = roads.map(r => {
    if (r[0] > 3 || r.length < 6) return '0';
    const lim = (r[1] || 14) / 2 + 4;
    let n = 0, c = 0, k = 0;
    for (let i = 2; i + 3 < r.length; i += 2) {
      const ax = r[i], az = r[i + 1], L = Math.hypot(r[i + 2] - ax, r[i + 3] - az); if (L < 1) continue;
      const ux = (r[i + 2] - ax) / L, uz = (r[i + 3] - az) / L;
      for (let s = Math.min(5, L / 2); s < L; s += 10) { const f = kinds(ax + ux * s, az + uz * s, ux, uz, lim); n++; if (f & 1) c++; if (f & 2) k++; }
    }
    const t = (n && c / n >= 0.4 ? 1 : 0) | (n && k / n >= 0.4 ? 2 : 0);
    return String(t);
  }).join('');
  return { n: roads.length, sig: roadSig(roads), v };
}

// An alignment can refine intermediate control points and effective widths.
// Never reassign a string position to another street, to a reversed edge,
// or to an inserted road on the strength of an unchanged array length.
export function alignTables(before, after, lanes, speed, busBytes) {
  const count = after.mapRoads.length, prior = roadSig(before.mapRoads);
  assert.equal(before.mapRoads.length, count, 'road count changed, rebuild the tables');
  assert.equal(before.worldId, after.worldId, 'another map');
  assert.equal(before.mapOW, after.mapOW, 'road directions changed');
  assert.equal(lanes.sig, prior, 'lane data is for another map');
  assert.equal(speed.sig, prior, 'speed data is for another map');
  assert.equal(lanes.v.length, count * 2, 'lane columns');
  assert.equal(speed.n, count, 'speed count');
  assert.equal(speed.v.length, count, 'speed column');
  assert.equal(speed.s.length, count, 'speed provenance');
  const changed = [];
  for (let i=0; i<count; i++) {
    const a = before.mapRoads[i], b = after.mapRoads[i];
    if (a.length === b.length && a.every((p,k) => p === b[k])) continue;
    assert.ok(b.length >= 6 && !(b.length%2) && b.every(Number.isFinite), 'invalid road ' + i);
    // --max-move=m (resign-road-data): ends may move up to m metres (scripts/realign-roads-to-hd.mjs shifts whole roads).
    const mv = globalThis.__resignMaxMove || 0, near = (p, q) => Math.hypot(p[0]-q[0], p[1]-q[1]) <= mv;
    if (mv) {
      assert.deepEqual(b.slice(0,2), a.slice(0,2), 'class or width changed for ' + i);
      assert.ok(near(b.slice(2,4), a.slice(2,4)) && near(b.slice(-2), a.slice(-2)), 'end moved more than ' + mv + ' m for ' + i);
    } else {
      assert.deepEqual(b.slice(0,4), a.slice(0,4), 'class, width or start changed for ' + i);
      assert.deepEqual(b.slice(-2), a.slice(-2), 'end changed for ' + i);
    }
    changed.push(i);
  }
  const bus = busLaneRoads(after.mapRoads, busBytes);
  return { changed, tables: [{...lanes, sig:bus.sig}, {...speed, sig:bus.sig}, bus] };
}

// Calculate and validate all three files before writing any of them.
export function prepareRoadData(before, after) {
  const files = ['road-lanes', 'speed-limits', 'bus-lane-roads'].map(f => new URL('../../public/data/' + f + '.json', import.meta.url));
  const old = files.map(f => readFileSync(f, 'utf8'));
  const bytes = readFileSync(new URL('../../data/roads/seoul-bus-lanes-oa22396.bin', import.meta.url));
  const { changed, tables } = alignTables(before, after, JSON.parse(old[0]), JSON.parse(old[1]), bytes);
  const next = tables.map((v,i) => JSON.stringify(v) + (old[i].endsWith('\n') ? '\n' : ''));
  const stale = files.filter((_,i) => old[i] !== next[i]);
  return { changed, tables, stale, write() {
    files.forEach((file,i) => assert.equal(readFileSync(file, 'utf8'), old[i], 'another edit to ' + file.pathname));
    files.forEach((file,i) => { if (old[i] !== next[i]) writeFileSync(file, next[i]); });
  } };
}
