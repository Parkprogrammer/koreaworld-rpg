#!/usr/bin/env node
/**
 * paint-palace-grounds.mjs, the ground inside the walls of the royal palaces and Jongmyo (data only, no draw call, no download of its own).
 *   The city rules gave them asphalt footways with tar cracks, service roads with parked cars, and concrete lots. Really the courts are pale
 *   sandy earth, the throne hall courts rough granite, and the king's way is laid with granite slabs. Nobody drives or parks there.
 *   Input: data/palaces/regions.json (outlines, OSM via Overture, ODbL). Paths, widths and cover limits are estimates.
 *   terrain cover: urban, bare, car park and paved points -> 34 earth, stray fields -> 2 lawn. Courts of the throne halls and forecourts of
 *                  the museums -> 6 paving. Wood, lawn, water and playing fields stay.
 *   chunk roads:   footways and service roads -> class 7 with flag 4, which the chunk worker leaves to the ground. People still walk along them.
 *                  One that crosses the wall is cut there, the part outside goes to the end of the list, so other roads keep their number.
 *                  The king's ways are added as class 7 with flag 8 (stone).
 *   parked cars:   taken out inside the walls.
 *   Kept: the car park at the south-east corner of Gyeongbokgung, which is really there.
 *   Idempotent. Usage: node scripts/paint-palace-grounds.mjs [--check]
 *   Afterwards: node scripts/build-playgrounds.mjs, node scripts/sync-chunk-index.mjs --write
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { decodeChunk, encodeChunk } from '../src/chunk-format.js';

const ROOT = path.resolve(import.meta.dirname, '..'), PUB = path.join(ROOT, 'public'), CHECK = process.argv.includes('--check');
const read = f => fs.readFileSync(path.join(ROOT, f)), json = f => JSON.parse(read(f));
const MAN = path.join(PUB, 'chunks/manifest.json'), manText = fs.readFileSync(MAN, 'utf8'), man = JSON.parse(manText), O = man.origin;
const inside = (p, x, z) => {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, az] = p[i], [bx, bz] = p[j];
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c;
  }
  return c;
};
const regions = json('data/palaces/regions.json');
const walls = ['gyeongbokgung', 'changdeokgung', 'huwon', 'changgyeonggung', 'deoksugung', 'jongmyo']
  .map(id => regions[id].map(([lat, lon]) => [(lon - O.lon) * O.kx, (O.lat - lat) * O.kz]));
const box = (x, z, [x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1;
const CARPARK = [60, 200, -1168, -1040]; // coaches and cars of visitors, entered from Samcheong-ro
export const within = (x, z) => walls.some(p => inside(p, x, z)) && !box(x, z, CARPARK);

// Courts between the galleries (centre of the outline in OSM), then the paved fronts of the palace museum and the folk museum
const PAVED = [
  [[-136, -1372], [-40, -1372], [-38, -1250], [-138, -1250]],
  [[1134, -1446], [1186, -1440], [1191, -1371], [1140, -1376]],
  [[1507, -1396], [1562, -1396], [1562, -1334], [1507, -1334]],
  [[-324, 86], [-274, 86], [-274, 140], [-324, 140]],
  [[-345, -1172], [-240, -1172], [-240, -1100], [-345, -1100]],
  [[60, -1735], [176, -1735], [176, -1650], [60, -1650]],
];
// Gate to gate, [width, x, z, ...]. Gaps where a measured bridge or terrace carries its own stone.
const WAYS = [
  [6, -102.4, -1064, -97.4, -1149],
  [6, -96.6, -1168, -93.5, -1238],
  [5, -92.9, -1254, -90.4, -1306],
  [4, 1053, -1260, 1055.5, -1322, 1057, -1327],
  [4, 1076, -1330, 1166, -1338, 1163.5, -1359],
  [4.4, 1628, -1371.4, 1605, -1369.7],
  [4.4, 1583, -1368.3, 1571, -1367.4],
  [4.4, 1554, -1364.8, 1524, -1362.8],
  // Jongmyo: the way of the spirits from the front gate to the two shrines
  [4.2, 1469, -632, 1473, -660, 1477, -692, 1473, -728, 1477, -756, 1486, -800, 1484, -845, 1452, -866],
];
let points = 0, retired = 0, added = 0, cars = 0, dirty = false;
const put = (file, bytes) => { dirty = true; if (!CHECK) fs.writeFileSync(file, bytes); };

for (const key of man.terrain.tiles) {
  const [tx, tz] = key.split(',').map(Number);
  if (tx < -2 || tx > 2 || tz < -4 || tz > 1) continue;
  const file = path.join(PUB, man.terrain.template.replace('{tx}', tx).replace('{tz}', tz)), b = fs.readFileSync(file);
  const step = b.readUInt16LE(10), n = b.readUInt16LE(12), halo = b.readUInt16LE(14), at = 16 + n * n * 2;
  let changed = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = tx * 1000 + (i - halo) * step, z = tz * 1000 + (j - halo) * step, was = b[at + j * n + i];
    if (!within(x, z)) continue;
    const bare = !was || was === 6 || was === 12 || was === 34 || was >= 14 && was < 32 && was !== 15;
    const now = was === 11 ? 2 : !bare ? was : PAVED.some(p => inside(p, x, z)) ? 6 : 34;
    if (now !== was) { b[at + j * n + i] = now; changed++; }
  }
  if (changed) { points += changed; put(file, b); }
}

const ARCH = path.join(PUB, 'data/arch-map/index.json'), archText = fs.readFileSync(ARCH, 'utf8'), arch = JSON.parse(archText);
const EARTH = 4, STONE = 8;
const long = p => { let l = 0; for (let i = 2; i < p.length; i += 2) l += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); return l; };
for (const [key, meta] of Object.entries(man.chunks)) {
  const [tx, tz] = key.split(',').map(Number);
  if (tx < -2 || tx > 4 || tz < -5 || tz > 1) continue;
  const file = path.join(PUB, 'chunks', meta.file), raw = fs.readFileSync(file), ch = decodeChunk(Uint8Array.from(raw).buffer), extra = [];
  const roads = ch.roads.map(r => {
    // Yulgok-ro runs through a tunnel under the wooded bridge between two of the sites, so real streets stay.
    if (r.c < 5 || r.c > 7 || r.c === 7 && r.flags & (EARTH | STONE)) return r;
    const parts = [];
    let cur = null;
    for (let i = 2; i < r.pts.length; i += 2) {
      const [ax, az, bx, bz] = r.pts.slice(i - 2, i + 2), k = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 2));
      for (let s = 0; s < k; s++) {
        const p = t => [ax + (bx - ax) * t / k, az + (bz - az) * t / k], own = within(...p(s + .5));
        if (cur?.own !== own) { cur?.pts.push(...p(s)); parts.push(cur = { own, pts: [...p(s)] }); }
        else if (!s) cur.pts.push(ax, az);
      }
    }
    cur?.pts.push(...r.pts.slice(-2));
    const mine = parts.filter(p => p.own), rest = parts.filter(p => !p.own && long(p.pts) > 4);
    if (!mine.length || Math.max(...mine.map(p => long(p.pts))) < 4) return r;
    const earth = p => ({ ...r, c: 7, flags: r.flags & 1 | EARTH, pts: Float32Array.from(p.pts) });
    retired++;
    extra.push(...mine.slice(1).filter(p => long(p.pts) > 1).map(earth), ...rest.map(p => ({ ...r, pts: Float32Array.from(p.pts) })));
    return earth(mine[0]);
  });
  roads.push(...extra);
  for (const [w, ...pts] of WAYS) {
    if (Math.floor(pts[0] / 500) !== tx || Math.floor(pts[1] / 500) !== tz) continue;
    const same = roads.find(r => r.c === 7 && r.flags === STONE && Math.hypot(r.pts[0] - pts[0], r.pts[1] - pts[1]) < 1);
    if (!same) { roads.push({ c: 7, flags: STONE, w, pts: Float32Array.from(pts) }); added++; }
  }
  const out = Buffer.from(encodeChunk(tx, tz, ch.buildings, roads));
  if (out.equals(raw)) continue;
  put(file, out);
  const digest = createHash('sha256').update(out).digest(), inst = path.join(PUB, `data/arch-inst/${tx}_${tz}.bin`);
  if (fs.existsSync(inst)) { const a = fs.readFileSync(inst); digest.copy(a, 16); put(inst, a); }
  if (arch.chunks[meta.file]) arch.chunks[meta.file].chunkSha256 = digest.toString('hex');
  meta.r = roads.length;
  meta.bytes = out.length;
}

const LOT = path.join(PUB, 'data/parking');
for (const f of fs.readdirSync(LOT)) {
  const [, X, Z] = f.match(/^p_(-?\d+)_(-?\d+)\.bin$/)?.map(Number) || [];
  if (X === undefined || Math.abs(X) > 1 || Z < -2 || Z > 0) continue;
  const file = path.join(LOT, f), b = fs.readFileSync(file), n = b.readUInt32LE(4), keep = [];
  for (let i = 0; i < n; i++) {
    const o = 8 + i * 6;
    if (!within(X * 2000 + b.readUInt16LE(o) * .05, Z * 2000 + b.readUInt16LE(o + 2) * .05)) keep.push(b.subarray(o, o + 6));
  }
  if (keep.length === n) continue;
  cars += n - keep.length;
  const head = Buffer.from(b.subarray(0, 8));
  head.writeUInt32LE(keep.length, 4);
  put(file, Buffer.concat([head, ...keep]));
}
const save = (file, was, value) => {
  const now = was.startsWith('{\n') ? JSON.stringify(value, null, 2) + '\n' : JSON.stringify(value);
  if (now !== was) put(file, now);
};
save(ARCH, archText, arch);
save(MAN, manText, man);
console.log(`[paint-palace-grounds] ${points} terrain points, ${retired} paths, ${added} stone ways, ${cars} parked cars${CHECK && dirty ? ' DIFFER' : ''}`);
if (CHECK && dirty) process.exit(1);
