// Tongin Market in Seochon (Jahamun-ro 15-gil): the pointed vault of milky sheets on brown ribs, the unbroken rows of ribbed boards with the
// three winding squares, zinc lamp shades, painted hemp cloths, open shop fronts, both gates. 65 shops in the order of the street.
//   Looked at, nothing stored: Kakao Map road view (gates 17 and 24 July 2026, the whole street inside 5 and 6 November 2013), photographs of
//   Seoul's city magazine (mediahub.seoul.go.kr 1289607, 2004101, 2008037, 2014553; 2020 to 2025).
//   Which trade stands where follows the road view of 2013, so today's order, every size, price and hour is an estimate (추정). The boards
//   carry general words, never the name of a real shop.
//   Made by scripts/markets/tongin/ (layout.py what stands where, art.py the pictures, mesh.py the shapes with daylight and lamp light worked out
//   beforehand). One mesh, one draw. The roof sheets above it and the paving below: ../props-ext/market-lanes.js ('tongin').
//   The lunch box paid with brass coins is ../visit/seochon.js.
import { merchants } from './merchants.js';
import { LINE } from './tongin-line.js';
import { block, nightOf, solids, underRoof } from '../visit/market-table.js';
import { material } from './tongin-look.js';
import { goods } from './tongin-goods.js';
import { holdFloor, ownRoof, strip } from './floor.js';
const HERE = new URL('./tongin/', import.meta.url).href, { floor, hypot } = Math;
/** 7 to 21 h (the city magazine, May 2025), closed on the third Sunday of the month */
export const openAt = (h, day) => h >= 7 && h < 21 && !(day.getUTCDay() === 0 && floor((day.getUTCDate() - 1) / 7) === 2);

export function create(K) {
  const { THREE } = K, U = { night: { value: 0 }, open: { value: 1 }, map: { value: null } }, men = merchants(K, { prefix: 'tongin', most: 12 });
  let dead = false, data = null, mesh = null, ranges = null, shown = null, wait = 0, free = null, food = null, hold = null; const roof = underRoof(K.scene, LINE);
  const chunksIn = () => { const S = K.G().streamer; return [-2, -1].every(x => S?.isChunkLoaded(x, -4)); };
  async function load() {
    const [d, b, image] = await Promise.all([fetch(HERE + 'tongin.json', { signal: K.signal }).then(r => r.json()), fetch(HERE + 'tongin.bin', { signal: K.signal }).then(r => r.arrayBuffer()), fetch(HERE + 'tongin.webp', { signal: K.signal }).then(r => r.blob()).then(b => createImageBitmap(b, { imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }))]);
    if (dead) { image.close(); return; }
    const picture = new THREE.Texture(image); picture.generateMipmaps = true; picture.minFilter = 1008; picture.colorSpace = THREE.SRGBColorSpace; picture.anisotropy = 8; picture.flipY = false; picture.needsUpdate = true; U.map.value = picture;
    const n = d.n, [a, o, s] = d.idx, m = a + o + s + d.idx[3], all = new Uint32Array(b, 0, m), g = new THREE.BufferGeometry(); let at = m * 4;
    const take = (name, T, size, norm) => { g.setAttribute(name, new THREE.BufferAttribute(new T(b, at, n * size), size, norm)); at += n * size * T.BYTES_PER_ELEMENT; };
    take('position', Int16Array, 3); take('uv', Uint16Array, 2, true); take('aA', Uint8Array, 4); take('normal', Int8Array, 3, true); take('aC', Uint8Array, 3, true);
    const both = (x, y) => { const r = new Uint32Array(a + y - x + d.idx[3]); r.set(all.subarray(0, a)); r.set(all.subarray(x, y), a); r.set(all.subarray(a + o + s), a + y - x); return new THREE.BufferAttribute(r, 1); };
    ranges = [both(a + o, a + o + s), both(a, a + o)]; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 130 / d.step); g.setIndex(ranges[1]);
    mesh = new THREE.Mesh(g, material(THREE, U, d)); mesh.name = 'market-tongin'; mesh.position.set(...d.o); mesh.scale.setScalar(d.step); mesh.receiveShadow = true; data = d; K.show(mesh);
    { const a = holdFloor(K.scene, strip(LINE, 5.5, 5.2)), b = ownRoof(K.scene, ['tongin']); hold = () => { a(); b(); }; } men.set(d.people); free = solids(d.solid.map(([k, ...q]) => k === 'box' ? block([[q[0], q[1]], [q[2], q[3]], [q[4], q[5]], [q[6], q[7]]], K.ground(q[0], q[1]) + q[8]) : block([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [q[0] + a * q[2], q[1] + b * q[2]]), K.ground(q[0], q[1]) + 4)));
    const f = await goods(K, d.goods, { x: d.o[0], y: d.o[1], z: d.o[2] }); if (dead) { f?.geometry.dispose(); f?.material.release(); return; } food = f; if (f) K.scene.add(f);
  }
  return {
    men, get mesh() { return mesh; },
    step(dt) {
      roof.step();
      if (!data) { if (data === null && (wait -= dt) < 0) { wait = 1; if (chunksIn()) { data = false; load().catch(e => { if (!dead) { console.warn('[tongin]', e); data = null; wait = 8; } }); } } return; }
      const open = openAt(K.hour(), K.kst()), night = nightOf(); U.night.value += (night - U.night.value) * Math.min(1, dt * 2 + (shown === null)); U.open.value = open ? 1 : 0;
      if (open !== shown) { shown = open; mesh.geometry.setIndex(ranges[+open]); }
      if (food) { food.visible = open; food.material.userData.shop.value = .5 + 1.6 * U.night.value; }
      men.step(dt, open);
    },
    dispose() { dead = true; men.clear(); roof.clear(); free?.(); hold?.(); if (food) { food.removeFromParent(); food.geometry.dispose(); food.material.release(); food = null; } if (mesh) { U.map.value?.dispose(); K.drop(mesh); mesh = null; } },
  };
}
