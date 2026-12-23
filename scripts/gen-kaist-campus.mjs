#!/usr/bin/env node
// KAIST main campus (Daejeon) from the building code of yj-yu/kaist-rpg.
//
//   git clone https://github.com/yj-yu/kaist-rpg ../kaist-rpg
//   node scripts/gen-kaist-campus.mjs ../kaist-rpg
//   node scripts/regional-landmarks/register-reusable.mjs scripts/regional-landmarks/reusable/kaist-campus.json
//
// Runs the original facade scripts without a browser, one building at a time, and writes
// one GLB per building with one draw and shared textures. A third of the rooms light up at
// night. Lettering is left out.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { Document, NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization, KHRTextureTransform } from '@gltf-transform/extensions';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.resolve(process.argv[2] || '../kaist-rpg');
const HEROES = path.join(ROOT, 'public/models/heroes');
const SKIRT = 1.5;             // metres of plinth below the lowest ground at the walls
const TILE = {                // metres covered by one repeat of the shared textures
  brick: [2.04, 1.44], stone: [4.6, 2.64], panel: [4.8, 2.4],
};

// ---------- the original campus code ----------
function loadCampus() {
  const read = f => fs.readFileSync(path.join(SRC, f), 'utf8');
  const pen = new Proxy({}, { get: (_, k) => k === 'measureText' ? () => ({ width: 10 }) : () => {}, set: () => true });
  const win = {
    console, URL, URLSearchParams, performance,
    location: { search: '', href: 'file:///' }, navigator: { userAgent: '' },
    addEventListener() {}, innerWidth: 1200, innerHeight: 800,
    document: { baseURI: 'file:///', addEventListener() {}, createElement: () => ({ getContext: () => pen, style: {} }) },
  };
  win.window = win.self = win.globalThis = win;
  vm.createContext(win);
  const index = read('index.html');
  const order = [...index.matchAll(/<script[^>]*src="([^"?]+)/g)].map(m => m[1]);
  const wanted = /^(three\.min|campus-water|campus-road-data|campus-grades|realism-(east|north|west|annex)|facade-observations|street-elevations|campus-realism)\.js$/;
  for (const f of order.filter(f => wanted.test(f))) vm.runInContext(read(f), win, { filename: f });
  return { win, data: JSON.parse(read('campus.json')) };
}

// ---------- shared textures ----------
async function writeTextures() {
  const hash = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
  const specs = {
    brick: { tile: [.255, .09], joint: [.011, .009], depth: .42, vary: .16, bond: true },
    stone: { tile: [1.15, .66], joint: [.012, .012], depth: .30, vary: .045 },
    panel: { tile: [2.4, 1.2], joint: [.016, .016], depth: .40, vary: .035 },
  };
  const S = 512;
  for (const [name, s] of Object.entries(specs)) {
    const px = Buffer.alloc(S * S), [W, H] = TILE[name];
    const cols = Math.round(W / s.tile[0]), rows = Math.round(H / s.tile[1]);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const v = y / S * rows, r = Math.floor(v), u = x / S * cols + (s.bond ? .5 * (r % 2) : 0), c = Math.floor(u) % cols;
      const du = Math.min(u % 1, 1 - u % 1) * s.tile[0], dv = Math.min(v % 1, 1 - v % 1) * s.tile[1];
      let k = 1 - s.vary * hash(c, r) - .035 * hash(x, y);
      if (du < s.joint[0] / 2 || dv < s.joint[1] / 2) k *= 1 - s.depth;
      px[y * S + x] = Math.round(255 * k);
    }
    // One white texel block at the origin: plain faces sample it with a constant UV.
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) px[y * S + x] = 255;
    await sharp(px, { raw: { width: S, height: S, channels: 1 } }).jpeg({ quality: 82 }).toFile(path.join(HEROES, `tex/campus-${name}.jpg`));
  }
  // Four texels: wall, wall, dark room, lit room.
  const strip = (name, px) => sharp(Buffer.from(px), { raw: { width: 4, height: 1, channels: 3 } }).png().toFile(path.join(HEROES, `tex/${name}.png`));
  await strip('campus-rooms', [0, 0, 0, 0, 0, 0, 0, 0, 0, 255, 214, 150]);
  await strip('campus-gloss', [0, 219, 0, 0, 219, 0, 0, 56, 89, 0, 56, 89]);   // green roughness, blue metalness
}

// ---------- one building ----------
const KIND = k => k === 1 ? 'brick' : k === 2 ? 'stone' : k === 3 ? 'panel' : k >= 4 && k < 4.5 ? 'glass' : 'plain';

// A third of the rooms, the same share as the source.
const lit = c => {
  const s = Math.sin(Math.floor(c[0] / 3.2) * 12.9898 + Math.floor(c[1] / 3.6) * 78.233 + Math.floor(c[2] / 3.2) * 37.719) * 43758.5453;
  return s - Math.floor(s) > .66;
};

function collect(meshes, T) {
  const quads = [];     // { p: [[x,y,z] x3], n, c, kind, uv }
  const v = new T.Vector3(), n = new T.Vector3(), m = new T.Matrix4(), rgb = new T.Color();
  let panes = 0;
  for (const mesh of meshes) {
    const g = mesh.geometry, a = g.attributes, ix = g.index.array;
    if (mesh.name.startsWith('campus-walls')) {
      const pt = (A, k) => [A.getX(k), A.getY(k), A.getZ(k)];
      for (let i = 0; i < ix.length; i += 3) {
        const kind = KIND(a.surfaceKind.getX(ix[i])), start = ix[i];
        // A sheet of glass is one fan of two triangles. Cut it into rooms, so each is lit or dark as a whole.
        if (kind === 'glass' && ix[i + 3] === start && ix[i + 6] !== start) {
          const q = [ix[i], ix[i + 1], ix[i + 2], ix[i + 5]].map(k => pt(a.position, k)), len = (A, B) => Math.hypot(...A.map((x, k) => x - B[k]));
          const steep = (A, B) => Math.abs(A[1] - B[1]) > .7 * len(A, B), size = (A, B) => Math.max(1, Math.round(len(A, B) / (steep(A, B) ? 3.8 : 3.2)));
          const nu = size(q[0], q[1]), nv = size(q[1], q[2]), N = pt(a.normal, start), C = pt(a.color, start);
          const at = (u, w) => q[0].map((_, k) => (q[0][k] * (1 - u) + q[1][k] * u) * (1 - w) + (q[3][k] * (1 - u) + q[2][k] * u) * w);
          for (let u = 0; u < nu; u++) for (let w = 0; w < nv; w++) {
            const c = [at(u / nu, w / nv), at((u + 1) / nu, w / nv), at((u + 1) / nu, (w + 1) / nv), at(u / nu, (w + 1) / nv)], on = lit(at((u + .5) / nu, (w + .5) / nv));
            for (const t of [[0, 1, 2], [0, 2, 3]]) quads.push({ p: t.map(k => c[k]), n: [N, N, N], c: [C, C, C], uv: [[0, 0], [0, 0], [0, 0]], kind, on });
          }
          i += 3; continue;
        }
        const k = [ix[i], ix[i + 1], ix[i + 2]];
        quads.push({ p: k.map(j => pt(a.position, j)), n: k.map(j => pt(a.normal, j)), c: k.map(j => pt(a.color, j)), uv: k.map(j => [a.uv.getX(j), a.uv.getY(j)]), kind, on: false });
      }
    } else if (mesh.name.startsWith('campus-windows')) {
      const { glassStart, revealStart } = g.userData, sash = a.sash;
      for (let w = 0; w < mesh.count; w++) {
        mesh.getMatrixAt(w, m); mesh.getColorAt(w, rgb); panes++;
        const e = m.elements, width = Math.hypot(e[0], e[1], e[2]), height = e[5];
        const put = (pts, tint, kind) => {
          const q = pts.map(([x, y, z]) => v.set(x, y, z).applyMatrix4(m).toArray()), on = kind === 'glass' && lit([e[12], e[13], e[14]]);
          n.set(0, 0, 1).transformDirection(m);
          for (const tri of [[0, 1, 2], [0, 2, 3]]) quads.push({ p: tri.map(k => q[k]), n: tri.map(() => n.toArray()), c: tri.map(() => tint), uv: tri.map(() => [0, 0]), kind, on });
        };
        // The recess and sill of the original sash.
        for (let i = revealStart; i < glassStart; i += 3) {
          if (mesh.count > 1000 && a.surfaceKind.getX(ix[i]) === 5) continue;   // the 3 cm sill edge, on the largest dormitories
          const p = [], c = [];
          for (let j = 0; j < 3; j++) {
            const k = ix[i + j];
            let y = a.position.getY(k);
            if (a.surfaceKind.getX(k) === 5) y = -.5 + y / height;
            p.push(v.set(a.position.getX(k), y, a.position.getZ(k)).applyMatrix4(m).toArray());
            c.push([a.color.getX(k), a.color.getY(k), a.color.getZ(k)]);
          }
          const [A, B, C] = p.map(q => new T.Vector3(...q)), nn = B.sub(A).cross(C.sub(A)).normalize().toArray();
          quads.push({ p, n: [nn, nn, nn], c, uv: [[0, 0], [0, 0], [0, 0]], kind: 'plain' });
        }
        put([[-.5, -.5, -.146], [.5, -.5, -.146], [.5, .5, -.146], [-.5, .5, -.146]], [rgb.r, rgb.g, rgb.b], 'glass');
        // Uprights and toplight rail, 46 mm wide at any opening size.
        const bar = .035 / width, rail = .035 / height, z = -.10, metal = [.42, .46, .46], s = sash.getX(w);
        const ups = s === 3 ? [-1 / 6, 1 / 6] : s === 2 ? [] : [0];
        for (const x of ups) put([[x - bar, -.5, z], [x + bar, -.5, z], [x + bar, .5, z], [x - bar, .5, z]], metal, 'plain');
        if (s === 1) put([[-.5, .214 - rail, z], [.5, .214 - rail, z], [.5, .214 + rail, z], [-.5, .214 + rail, z]], metal, 'plain');
      }
    }
  }
  return { tris: quads, panes };
}

async function writeGlb(file, name, tris, skin) {
  const doc = new Document(); doc.createBuffer();
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  const buffer = doc.getRoot().listBuffers()[0], scene = doc.createScene(name);
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const t of tris) for (const p of t.p) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[i]); hi[i] = Math.max(hi[i], p[i]); }
  const mid = lo.map((a, i) => (a + hi[i]) / 2), half = Math.max(...lo.map((a, i) => (hi[i] - a) / 2)) * 1.0001;
  // One draw for the whole building. The first UV set tiles the wall finish, the second picks
  // wall, dark room or lit room from two tiny shared textures (gloss and night light).
  const wall = t => t.kind === skin ? t.uv.map(([u, v]) => [u / TILE[skin][0], v / TILE[skin][1]]) : t.uv.map(() => [.004, .004]);
  const pos = [], nor = [], col = [], uv = [], room = [], idx = [], seen = new Map();
  for (const t of tris) {
    const q = wall(t), du = Math.floor(Math.min(...q.map(a => a[0]))), dv = Math.floor(Math.min(...q.map(a => a[1])));
    const R = t.kind !== 'glass' ? 32 : t.on ? 223 : 128;
    const tri = t.p.map((p, j) => {
      const P = p.map((x, i) => Math.round((x - mid[i]) / half * 32767)), N = t.n[j].map(x => Math.round(x * 127));
      const C = t.c[j].map(x => Math.round(255 * Math.min(1, Math.max(0, x)))), U = [q[j][0] - du, q[j][1] - dv];
      const key = P + '|' + N + '|' + C + '|' + R + '|' + U.map(x => x.toFixed(4));
      let k = seen.get(key);
      if (k == null) { k = pos.length / 3; seen.set(key, k); pos.push(...P); nor.push(...N); col.push(...C); uv.push(...U); room.push(R, 128); }
      return k;
    });
    if (new Set(tri).size === 3) idx.push(...tri);
  }
  const acc = (type, array, norm = false) => doc.createAccessor().setType(type).setArray(array).setNormalized(norm).setBuffer(buffer);
  const shared = f => doc.createTexture(f).setURI('tex/' + f).setMimeType(f.endsWith('png') ? 'image/png' : 'image/jpeg').setImage(fs.readFileSync(path.join(HEROES, 'tex', f)));
  // Lit windows make the game treat a mesh as a lamp. The extra keeps its sun shadow.
  const mat = doc.createMaterial('Campus').setDoubleSided(true).setExtras({ receiveShadow: true })
    .setEmissiveFactor([1, 1, 1]).setEmissiveTexture(shared('campus-rooms.png')).setMetallicRoughnessTexture(shared('campus-gloss.png'));
  for (const i of [mat.getEmissiveTextureInfo(), mat.getMetallicRoughnessTextureInfo()]) i.setTexCoord(1).setMagFilter(9728).setMinFilter(9728).setWrapS(33071).setWrapT(33071);
  const prim = doc.createPrimitive().setMaterial(mat)
    .setAttribute('POSITION', acc('VEC3', new Int16Array(pos), true)).setAttribute('NORMAL', acc('VEC3', new Int8Array(nor), true))
    .setAttribute('COLOR_0', acc('VEC3', new Uint8Array(col), true)).setAttribute('TEXCOORD_1', acc('VEC2', new Uint8Array(room), true))
    .setIndices(acc('SCALAR', pos.length / 3 > 65535 ? new Uint32Array(idx) : new Uint16Array(idx)));
  // 16 bit UVs, scaled back by the texture transform.
  const span = uv.reduce((a, x) => Math.max(a, x), 1);
  prim.setAttribute('TEXCOORD_0', acc('VEC2', new Uint16Array(skin ? uv.map(x => Math.round(x / span * 65535)) : uv.length), true));
  if (skin) {
    mat.setBaseColorTexture(shared(`campus-${skin}.jpg`));
    if (span > 1) mat.getBaseColorTextureInfo().setExtension('KHR_texture_transform', doc.createExtension(KHRTextureTransform).createTransform().setScale([span, span]));
  }
  scene.addChild(doc.createNode('Shell').setMesh(doc.createMesh('Shell').addPrimitive(prim)).setTranslation(mid).setScale([half, half, half]));
  const draws = 1, count = idx.length / 3;
  // GLB with the shared texture left as an external file.
  const io = new NodeIO().registerExtensions([KHRMeshQuantization, KHRTextureTransform]);
  const glb = Buffer.from(await io.writeBinary(doc));
  fs.writeFileSync(file, externalise(glb));
  return { triangles: count, draws, bytes: fs.statSync(file).size, minY: lo[1], maxY: hi[1] };
}

// Drop the embedded copies of the shared textures and point at tex/ instead.
function externalise(glb) {
  const n = glb.readUInt32LE(12), json = JSON.parse(glb.toString('utf8', 20, 20 + n)), bin = glb.subarray(28 + n);
  const views = new Set(json.images.map(i => i.bufferView)), moved = new Map();
  json.images = json.images.map(i => ({ uri: 'tex/' + (i.name || json.textures.find(t => json.images[t.source] === i)?.name) }));
  const parts = []; let at = 0;
  json.bufferViews = json.bufferViews.filter((b, i) => {
    if (views.has(i)) return false;
    moved.set(i, moved.size);
    const data = bin.subarray(b.byteOffset || 0, (b.byteOffset || 0) + b.byteLength), pad = (4 - data.length % 4) % 4;
    b.byteOffset = at; parts.push(data, Buffer.alloc(pad)); at += data.length + pad; return true;
  });
  for (const a of json.accessors) a.bufferView = moved.get(a.bufferView);
  json.buffers = [{ byteLength: at }];
  let text = Buffer.from(JSON.stringify(json)); text = Buffer.concat([text, Buffer.alloc((4 - text.length % 4) % 4, 32)]);
  const head = Buffer.alloc(20), mark = Buffer.alloc(8);
  head.write('glTF', 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + text.length + at, 8); head.writeUInt32LE(text.length, 12); head.write('JSON', 16);
  mark.writeUInt32LE(at, 0); mark.write('BIN\0', 4);
  return Buffer.concat([head, text, mark, ...parts]);
}

// ---------- names ----------
const slug = s => s.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// Company names on buildings stay out of the asset files. The map keeps a plain description.
const PLAIN = { '김병호\u00b7김삼열 IT융합 빌딩': ['김병호 김삼열 IT융합 빌딩', 'Kim Beang-Ho and Kim Sam-Youl ITC Building'],
  'LG세미콘홀': ['반도체동', 'Semiconductor Hall'], 'LOTTE-KAIST 디자인센터': ['디자인센터', 'Design Center'],
  '롯데-카이스트 R&D 센터': ['연구개발센터', 'R&D Center'], '크래프톤SoC빌딩': ['SoC빌딩', 'SoC Building'], '캘리포니아 베이커리&카페': ['베이커리 카페', 'Bakery Cafe'] };
const EN = { E2: 'Industrial Management Building', 'E2-1': 'Knowledge Service Engineering', '폐기물 처리장 및 냉각가스 보관소': 'Waste and Coolant Gas Storage' };

// The levelled ground on the 10 m terrain grid: [tile x, tile z, anchor cell, [[offset, rise in dm]], needs DEM].
function terrainPads(data, terrain, plans, KX, KZ) {
  const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin, N = 105, EDGE = 13;
  const { n, v } = data.hm, [x0, z0, x1, z1] = data.bounds;
  const raw = (x, z) => {
    const c = (x - x0) / (x1 - x0) * (n - 1), r = (z - z0) / (z1 - z0) * (n - 1), i = Math.floor(c), j = Math.floor(r), a = c - i, b = r - j, k = j * n + i;
    return (v[k] * (1 - a) + v[k + 1] * a) * (1 - b) + (v[k + n] * (1 - a) + v[k + n + 1] * a) * b;
  };
  const near = (x, z) => plans.some(p => {
    let inside = false, best = 1e9;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [ax, az] = p[j], [bx, bz] = p[i], dx = bx - ax, dz = bz - az;
      if (bz > z !== az > z && x < (ax - bx) * (z - bz) / (az - bz) + bx) inside = !inside;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz));
    }
    return inside || best < EDGE;
  });
  const local = (wx, wz) => [(O.lon + wx / O.kx - data.origin[0]) * KX, (data.origin[1] - O.lat + wz / O.kz) * KZ];
  const world = (x, z) => [(data.origin[0] + x / KX - O.lon) * O.kx, (O.lat - data.origin[1] + z / KZ) * O.kz];
  const [wx0, wz0] = world(x0, z0), [wx1, wz1] = world(x1, z1), out = [];
  for (let tz = Math.floor((wz0 - 20) / 1000); tz <= Math.floor((wz1 + 20) / 1000); tz++) for (let tx = Math.floor((wx0 - 20) / 1000); tx <= Math.floor((wx1 + 20) / 1000); tx++) {
    const cells = [], free = [];
    for (let q = 0; q < N * N; q++) {
      const [x, z] = local(tx * 1000 - 20 + q % N * 10, tz * 1000 - 20 + Math.floor(q / N) * 10);
      if (x < x0 + 1 || x > x1 - 1 || z < z0 + 1 || z > z1 - 1) continue;
      const h = raw(x, z), want = terrain.hAt(x, z) + terrain.base;
      if (near(x, z)) cells.push([q, want]);
      else free.push([q, h, Math.abs(raw(x + 9, z) - raw(x - 9, z)) + Math.abs(raw(x, z + 9) - raw(x, z - 9)) + Math.abs(h - want)]);
    }
    if (!cells.length || !free.length) continue;
    const [anchor, y] = free.sort((a, b) => a[2] - b[2])[0];   // open, level and untouched ground
    out.push([tx, tz, anchor, cells.map(([q, h]) => [q - anchor, Math.round((h - y) * 10)]), 1]);
  }
  return out;
}

async function main() {
  const { win, data } = loadCampus(), T = win.THREE;
  // kaist-rpg levels the ground under each building. Its models are cut to that ground, so the same
  // levelling goes into the terrain pads of this map (cfg.pads in korea-atlas.json).
  const terrain = win.KaistTerrainGrades(data), BASE = terrain.base, hAt = terrain.hAt;
  const sha = execFileSync('git', ['-C', SRC, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  await writeTextures();
  const [lon0, lat0] = data.origin, KX = 111320 * Math.cos(lat0 * Math.PI / 180), KZ = 110574;
  const lonlat = (x, z) => [lon0 + x / KX, lat0 - z / KZ];
  const used = new Map(), ids = new Set(), landmarks = [], archetypes = [], skipped = [];
  const plans = []; let total = 0, bytes = 0;
  for (const b of data.b) {
    if (!b.in) continue;
    if (!b.n) { skipped.push(b.osm); continue; }
    const K = { hAt, tier: 'mid', scene: { background: new T.Color('#bcd7ee'), add() {} }, renderer: { shadowMap: { enabled: false } }, onFrame() {}, buildings: [] };
    const F = win.KaistCampusFacades(K), fp = F.footprint(b);
    const p = (fp?.outer || b.p).slice(), holes = (fp?.holes || b.holes || []).map(h => h.slice());
    const area = r => T.ShapeUtils.area(r.map(q => new T.Vector2(...q)));
    if (area(p) < 0) p.reverse();
    for (const h of holes) if (area(h) > 0) h.reverse();
    const grades = p.flatMap((a, i) => {
      const c = p[(i + 1) % p.length], m = Math.max(1, Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / 4));
      return Array.from({ length: m }, (_, j) => hAt(a[0] + (c[0] - a[0]) * j / m, a[1] + (c[1] - a[1]) * j / m));
    }), low = Math.min(...grades), y0 = low - .5;
    plans.push(p);
    const top = F.add(b, p, y0, holes), { tris, panes } = collect(F.finish(), T);
    const xs = p.map(q => q[0]), zs = p.map(q => q[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2, g0 = hAt(cx, cz);
    // Plinth, so a wall never floats where the streamed terrain is lower than the survey.
    const tint = [.36, .35, .32];
    for (let i = 0; i < p.length; i++) {
      const a = p[i], c = p[(i + 1) % p.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < .05) continue;
      const nn = [(c[1] - a[1]) / L, 0, -(c[0] - a[0]) / L], q = [[a[0], low - SKIRT, a[1]], [c[0], low - SKIRT, c[1]], [c[0], y0 + .02, c[1]], [a[0], y0 + .02, a[1]]];
      for (const t of [[0, 1, 2], [0, 2, 3]]) tris.push({ p: t.map(k => q[k]), n: [nn, nn, nn], c: [tint, tint, tint], uv: [[0, 0], [0, 0], [0, 0]], kind: 'plain' });
    }
    for (const t of tris) t.p = t.p.map(([x, y, z]) => [x - cx, y - g0, z - cz]);
    // The finish that covers most wall area gets the texture.
    const cover = {};
    for (const t of tris) if (TILE[t.kind]) {
      const [A, B, C] = t.p.map(q => new T.Vector3(...q)); cover[t.kind] = (cover[t.kind] || 0) + B.sub(A).cross(C.sub(A)).length() / 2;
    }
    const skin = Object.entries(cover).sort((a, c) => c[1] - a[1])[0]?.[0] || null;
    const [plainKo, plainEn] = PLAIN[b.n] || [b.n, EN[b.d] || EN[b.n] || b.en || b.d];
    const code = b.d ? ` (${b.d})` : '';
    let ko = '카이스트 ' + plainKo.replace(/^KAIST /, '') + code;
    let en = 'KAIST ' + String(plainEn).replace(/Matarials/, 'Materials').replace(/ELECTRINICS B\/D/, 'Electronics Building').replace(/Energe/, 'Energy').replace(/^KAIST /, '').replace(/\s*\((E3|W13|N29)\)/, '') + code;
    const nth = (used.get(ko) || 0) + 1; used.set(ko, nth);
    if (nth > 1) { ko += ` ${nth}동`; en += `, Block ${nth}`; }
    let id = 'kaist-' + slug(b.d ? b.d : String(plainEn).replace(/KAIST/g, '').replace(/\(E3\)/, 'e3'));
    if (ids.has(id)) { let k = 2; while (ids.has(`${id}-b${k}`)) k++; id += `-b${k}`; }
    ids.add(id);
    const stat = await writeGlb(path.join(HEROES, id + '.glb'), id, tris, skin);
    total += stat.triangles; bytes += stat.bytes;
    const h = +(top - g0).toFixed(1), r = Math.ceil(Math.max(...p.map(q => Math.hypot(q[0] - cx, q[1] - cz)))) + 1;
    const [lon, lat] = lonlat(cx, cz), at = q => { const [lo, la] = lonlat(...q); return [+la.toFixed(7), +lo.toFixed(7)]; };
    const open = tris.length && !F.blocksWalk(b, cx, cz);
    const big = h > 18 || r > 45;
    const site = { lat: +lat.toFixed(7), lon: +lon.toFixed(7) };
    landmarks.push({
      hero: { id, name: ko, gu: '대전 유성구', ...site, h, exclusionRadius: r, exclusionPoly: p.map(at), kr: 1, est: 1 },
      demY: +(g0 + BASE).toFixed(2),
      meta: { id, r, far: false, near: big ? 1100 : 650, pre: 200, ev: 400, approxFacade: true, approxDims: true, emissiveNight: .9,
        glb: `models/heroes/${id}.glb`, ry: 0, coll: open ? [] : [{ pts: p.map(q => [+(q[0] - cx).toFixed(2), +(q[1] - cz).toFixed(2)]), h }] },
      // Only the middle of the plan: street trees beside a long wing stay.
      treeClear: [site.lat, site.lon, Math.max(3, Math.round(Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) / 2)), ko],
      i18n: { [ko]: en, '대전 유성구': 'Yuseong-gu, Daejeon' },
    });
    archetypes.push({ id, osm: b.osm, ...stat, panes, skin });
    fs.writeFileSync(path.join(ROOT, `contributions/assets/${id}.json`), JSON.stringify({
      id, kind: 'landmark', name: `${en} (${ko})`, files: [`models/heroes/${id}.glb`], license: 'CC-BY-SA-4.0',
      attribution: 'KAIST RPG (yj-yu/kaist-rpg) and KO-OP (yj-yu/koreaworld-rpg)', author: 'yj-yu', ownWork: true, noBrands: true, aiAssisted: true,
      origin: [site.lon, site.lat],
      notes: `Exterior converted by scripts/gen-kaist-campus.mjs from the procedural building code of https://github.com/yj-yu/kaist-rpg at ${sha.slice(0, 12)}. Outline: OpenStreetMap way ${b.osm} (OpenStreetMap contributors, ODbL). Heights, facade depths and colours are estimates read by eye. No photographs, lettering or logos are embedded.`,
    }, null, 2) + '\n');
  }
  const pads = terrainPads(data, terrain, plans, KX, KZ);
  const atlasFile = path.join(ROOT, 'public/data/korea-atlas.json'), atlas = JSON.parse(fs.readFileSync(atlasFile, 'utf8'));
  const mine = new Set(pads.map(q => q[0] + ',' + q[1]));
  atlas.cfg.pads = [...atlas.cfg.pads.filter(q => !mine.has(q[0] + ',' + q[1])), ...pads];
  fs.writeFileSync(atlasFile, JSON.stringify(atlas) + (fs.readFileSync(atlasFile, 'utf8').endsWith('\n') ? '\n' : ''));
  console.log(`${pads.length} terrain tiles levelled, ${pads.reduce((k, q) => k + q[3].length, 0)} cells`);
  fs.writeFileSync(path.join(ROOT, 'scripts/regional-landmarks/reusable/kaist-campus.json'), JSON.stringify({
    catalog: 'kaist-campus', batch: 'kaist-campus', source: { repo: 'https://github.com/yj-yu/kaist-rpg', commit: sha },
    testFile: 'tests/kaist-campus.mjs', archetypes, landmarks }, null, 1) + '\n');
  console.log(`${landmarks.length} buildings, ${total} triangles, ${(bytes / 1048576).toFixed(1)} MB, ${skipped.length} unnamed left as map blocks`);
  console.table(archetypes.sort((a, b) => b.triangles - a.triangles).slice(0, 12).map(a => ({ id: a.id, tris: a.triangles, kb: a.bytes >> 10, draws: a.draws, panes: a.panes, skin: a.skin })));
}
main().catch(e => { console.error(e); process.exit(1); });
