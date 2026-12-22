// Builds realistic people from the shared packs (scripts/people): citizens and the player's own avatar alike.
// Nothing loads this module yet. It replaces today's characters once it can do everything they do.
import { createStore } from './pack.js';
import { createMaterials } from './materials.js';
import { shapeBody, follow, normals, fitBones, bareSkin, bareCloth, shadeOf, conj, turn, mulQ } from './shape.js';

const hexLin = c => (typeof c === 'number' ? [c >> 16 & 255, c >> 8 & 255, c & 255].map(x => (x / 255 <= .04045 ? x / 255 / 12.92 : ((x / 255 + .055) / 1.055) ** 2.4)) : c);

export function createPeople({ THREE, base, image }) {
  const pack = createStore(base), mats = createMaterials(THREE), textures = new Map();
  const load = image || (async u => { const r = await fetch(u); if (!r.ok) throw new Error(`${u} ${r.status}`); return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); });
  const texture = (name, { colour = false, repeat = false } = {}) => {
    if (!textures.has(name)) textures.set(name, load(`${base}${name}.webp`).then(img => {
      const t = new THREE.CanvasTexture(img); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; if (colour) t.colorSpace = THREE.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
    }).catch(e => { textures.delete(name); throw e; }));
    return textures.get(name);
  };
  const attr = (a, n, norm = false) => new THREE.BufferAttribute(a, n, norm);
  const pick = (a, from, n) => { const o = new a.constructor(from.length * n); for (let i = 0; i < from.length; i++) for (let c = 0; c < n; c++) o[i * n + c] = a[from[i] * n + c]; return o; };

  // look: { sex, shape, face, form, skin, hair: { style, colour }, wear: [{ name, tint }], shoes: { name, tint } }
  // Nobody is ever drawn undressed: a missing top or bottom is filled in.
  const BOTTOM = /jeans|slacks|skirt|shorts|leggings|dress|uniform/, TOP = /sweater|shirt|hoodie|blouse|tee|dress|uniform/;
  const dressed = w => [...(w.some(x => BOTTOM.test(x.name)) ? [] : [{ name: 'jeans' }]), ...(w.some(x => TOP.test(x.name)) ? [] : [{ name: 'sweater' }]), ...w];

  async function make(look) {
    const s = look.sex === 'm' ? 'm' : 'f', wear = [...dressed(look.wear || []), look.shoes || { name: 'sneakers' }], colour = hexLin(look.hair?.colour ?? 0x1c1613);
    const [body, faces, hair, ...pieces] = await Promise.all([pack(`body-${s}`), pack('faces'), look.hair?.style ? pack(`hair-${look.hair.style}`) : null, ...wear.map(w => pack(`${w.name}-${s}`))]);
    const [skinMap, eyeMap, browMap, lashMap, strand, pores] = await Promise.all([texture(`skin-${s}`, { colour: true }), texture('eye', { colour: true }), texture(`brows-${s}`, { colour: true }), texture('lashes', { colour: true }), texture('strand'), texture('weave-pores', { repeat: true })]);
    const cloths = await Promise.all(pieces.map(async (p, i) => { const t = `${wear[i].name}-${s}`; const [map, normalMap, fine] = await Promise.all([texture(`${t}-c`, { colour: true }), texture(`${t}-n`), texture(`weave-${p.fx.weave}`, { repeat: true })]); return mats.cloth({ map, normalMap, fine, tile: p.fx.tile, amount: p.fx.amt, fuzz: p.fx.fuzz, rough: p.fx.rough, lift: Math.max(0, p.layer - 1) * .006, tint: hexLin(wear[i].tint ?? [1, 1, 1]) }); }));

    const { v, joint, moved } = shapeBody(body, faces, look), list = fitBones(body, joint), group = new THREE.Group(), bones = {}, disposables = [];
    for (const b of list) { const o = new THREE.Bone(); o.name = b.name; o.position.fromArray(b.offset); o.quaternion.fromArray(b.rest); bones[b.name] = o; (b.parent ? bones[b.parent] : group).add(o); }
    const one = new THREE.Vector3(1, 1, 1), inverse = list.map(b => new THREE.Matrix4().compose(new THREE.Vector3(...b.bindP), new THREE.Quaternion(...b.bindQ), one).invert());
    const skeleton = new THREE.Skeleton(list.map(b => bones[b.name]), inverse), still = new THREE.Matrix4();
    const add = (name, geo, mat, { cast = true, order = 0 } = {}) => {
      const m = new THREE.SkinnedMesh(geo, mat); m.name = name; m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; m.renderOrder = order; m.bind(skeleton, still); group.add(m); disposables.push(geo, mat); return m;
    };

    // skin and the small parts of the face share the body points
    const shade = shadeOf(body, hair ? [...pieces, hair] : pieces), scalp = hair?.a.scalp, bn = normals(v, wholeSkin(body)), flat = t => normals(v, t.t.map(i => t.from[i]));
    const part = n => ({ t: body.a[`${n}.t`], from: body.a[`${n}.from`], uv: body.a[`${n}.uv`] });
    const geometry = (p, n, index) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', attr(pick(v, p.from, 3), 3)); g.setAttribute('normal', attr(pick(n, p.from, 3), 3)); g.setAttribute('uv', attr(p.uv, 2)); g.setAttribute('skinIndex', attr(new Uint16Array(pick(body.a.joints, p.from, 4)), 4)); g.setAttribute('skinWeight', attr(pick(body.a.weights, p.from, 4), 4, true)); g.setIndex(index.length ? Array.from(index) : [...p.t]); return g; };
    const sk = part('skin'), gs = geometry(sk, bn, bareSkin(sk.t, sk.from, pieces)), col = new Float32Array(sk.from.length * 3);
    sk.from.forEach((b, i) => { col[i * 3] = scalp ? scalp[b] || 0 : 0; col[i * 3 + 1] = body.a.red[b]; col[i * 3 + 2] = shade[b]; });
    gs.setAttribute('color', attr(col, 3)); add('skin', gs, mats.skin({ map: skinMap, fine: pores, tile: body.tile, hair: colour, tone: look.skin || [1, 1, 1] }));
    const ey = part('eyes'), ge = geometry(ey, flat(ey), []), lid = new Float32Array(ey.from.length * 3); // the lids shade the top and the corners of the eye
    const near = [centre(v, ey, 1), centre(v, ey, -1)];
    ey.from.forEach((b, i) => { const x = v[b * 3], e = near[x > 0 ? 0 : 1], y = v[b * 3 + 1] - e[1], c = c01((Math.abs(x - e[0]) - .006) / .007), k = (1 - .62 * c01((y - .0005) / .0055) ** 1.2 - .18 * c01((-y - .003) / .004)) * (1 - .45 * c); lid.set([k, k * .97, k * .95], i * 3); });
    ge.setAttribute('color', attr(lid, 3)); add('eyes', ge, mats.eyes({ map: eyeMap }), { cast: false });
    const la = part('lashes'), gl = geometry(la, flat(la), la.t.reduce((o, _, i) => { if (i % 3) return o; const y = (v[la.from[la.t[i]] * 3 + 1] + v[la.from[la.t[i + 1]] * 3 + 1] + v[la.from[la.t[i + 2]] * 3 + 1]) / 3; if (y > near[0][1] - .0015) o.push(la.t[i], la.t[i + 1], la.t[i + 2]); return o; }, [])); // upper lashes only
    add('lashes', gl, mats.lash({ map: lashMap, colour: [.0089, .0056, .004] }), { cast: false, order: 1 });
    const br = part('brows'); add('brows', geometry(br, flat(br), []), mats.lash({ map: browMap, colour: colour.map(x => x * .55 + .003), opacity: .85 }), { cast: false, order: 1 });

    // clothes, each cut where something above it covers it
    pieces.forEach((p, i) => {
      const q = follow(p, moved), g = new THREE.BufferGeometry(), f = new Float32Array(p.a.fold);
      g.setAttribute('position', attr(q, 3)); g.setAttribute('normal', attr(normals(q, p.a.lod0, p.a.weld), 3)); g.setAttribute('uv', attr(p.a.uv, 2)); g.setAttribute('color', attr(f, 3)); g.setAttribute('skinIndex', attr(new Uint16Array(p.a.joints), 4)); g.setAttribute('skinWeight', attr(p.a.weights, 4, true));
      g.setIndex(Array.from(bareCloth(p.a.lod0, p, pieces.filter(o => o.layer > p.layer && p.layer)))); add('cloth-' + p.name, g, cloths[i]);
    });
    if (hair) {
      const g = new THREE.BufferGeometry(), d = hair.a.depth;
      g.setAttribute('position', attr(follow(hair, moved), 3)); g.setAttribute('normal', attr(unpack(hair.a.normal), 3)); g.setAttribute('strand', attr(unpack(hair.a.tangent), 3)); g.setAttribute('uv', attr(hair.a.uv, 2)); g.setAttribute('color', attr(d, 3));
      g.setAttribute('skinIndex', attr(new Uint16Array(hair.a.joints), 4)); g.setAttribute('skinWeight', attr(hair.a.weights, 4, true)); g.setIndex(attr(hair.a.lod0, 1));
      add('hair', g, mats.hair({ map: strand, colour })); add('hair-soft', g, mats.hair({ map: strand, colour, soft: true }), { cast: false, order: 3 });
    }

    const P = Object.fromEntries(list.map(b => [b.name, b.bindP])), far = (a, b) => Math.hypot(...P[a].map((x, i) => x - P[b][i])), sole = -Math.min(...Array.from({ length: pieces.at(-1).a.position.length / 3 }, (_, i) => pieces.at(-1).a.position[i * 3 + 1]));
    const person = { group, bones, skeleton, leg: far('UpperLeg.L', 'LowerLeg.L') + far('LowerLeg.L', 'Foot.L'), bodyY: P.Body[1] + sole, look, dispose() { disposables.forEach(d => d.dispose()); skeleton.dispose(); group.removeFromParent(); } };
    const hang = skirts(THREE, bones, list); person.settle = () => { if (pieces.some(p => p.skirt)) hang(); };
    return person;
  }
  return { make, pack, texture };
}

const c01 = x => Math.min(1, Math.max(0, x));
const centre = (v, p, side) => { const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const b of p.from) if (Math.sign(v[b * 3]) === side) for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], v[b * 3 + c]); hi[c] = Math.max(hi[c], v[b * 3 + c]); } return lo.map((x, c) => (x + hi[c]) / 2); };
const wholeSkin = body => body.a.whole ||= body.a['skin.t'].map(i => body.a['skin.from'][i]);
function unpack(o) { // two bytes to a unit vector
  const n = o.length / 2, out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { let x = o[i * 2] / 127, y = o[i * 2 + 1] / 127; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const a = x; x = (1 - Math.abs(y)) * (a < 0 ? -1 : 1); y = (1 - Math.abs(a)) * (y < 0 ? -1 : 1); } const l = 1 / (Math.hypot(x, y, z) || 1); out[i * 3] = x * l; out[i * 3 + 1] = y * l; out[i * 3 + 2] = z * l; }
  return out;
}

// Coat and skirt fronts hang from the leg that is ahead, backs from the leg behind, each pulling the other side along.
function skirts(THREE, bones, list) {
  const at = Object.fromEntries(list.map(b => [b.name, b])), rest = {}; for (const s of 'LR') rest[s] = turn(conj(at[`UpperLeg.${s}`].bindQ), at[`LowerLeg.${s}`].bindP.map((x, i) => x - at[`UpperLeg.${s}`].bindP[i]));
  const lean = {}, out = {}, m = new THREE.Matrix4(), level = new THREE.Quaternion(...conj(at.Hips.bindQ));
  return () => {
    for (const s of 'LR') { // how far each leg has turned forwards and outwards since the bind pose
      const leg = at[`UpperLeg.${s}`], now = turn(mulQ(at.Hips.bindQ, bones[leg.name].quaternion.toArray()), rest[s]), was = turn(leg.bindQ, rest[s]);
      lean[s] = Math.atan2(now[2], -now[1]) - Math.atan2(was[2], -was[1]); out[s] = Math.atan2(now[0], -now[1]) - Math.atan2(was[0], -was[1]);
    }
    const front = Math.max(lean.L, lean.R, 0), back = Math.min(lean.L, lean.R, 0);
    for (const s of 'LR') for (const f of 'FB') {
      // The cloth leans with the leg but keeps its height: a hem swings forwards, it does not flip up.
      const a = f === 'F' ? Math.max(lean[s], front * .55) * 1.05 + .07 : Math.min(lean[s], back * .55) * 1.05 - .02, bone = bones[`Skirt.${f}${s}`];
      m.set(1, -Math.tan(out[s] * .6), 0, 0, 0, 1, 0, 0, 0, -Math.tan(a), 1, 0, 0, 0, 0, 1); bone.matrixAutoUpdate = false; bone.matrix.makeRotationFromQuaternion(level).multiply(m).setPosition(bone.position); bone.matrixWorldNeedsUpdate = true;
    }
  };
}
