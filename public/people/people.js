// Builds realistic people from the shared packs (scripts/people): citizens and the player's own avatar alike.
// Nothing loads this module yet. It replaces today's characters once it can do everything they do.
import { createSwing } from './swing.js';
import { createStore } from './pack.js';
import { createMaterials } from './materials.js';
import { createMoves, eyeShade, browCell, molesOf } from './faces.js';
import { createHands } from './hands.js';
import { createGround } from './ground.js';
import { shapeBody, follow, normals, fitBones, bareSkin, bareCloth, shadeOf, conj, turn, mulQ } from './shape.js';

const hexLin = c => (typeof c === 'number' ? [c >> 16 & 255, c >> 8 & 255, c & 255].map(x => (x / 255 <= .04045 ? x / 255 / 12.92 : ((x / 255 + .055) / 1.055) ** 2.4)) : c);

// pictures: the shared pictures of the game (pictures.js). image: a loader of one's own, for the worker and the tests
// lets a frame be drawn between two pieces of work
const breathe = () => (globalThis.scheduler?.yield ? scheduler.yield() : new Promise(ok => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); ok(); }; c.port2.postMessage(0); }));

export function createPeople({ THREE, base, image, pictures = null, pack = createStore(base), shade = true }) {
  const mats = createMaterials(THREE), ground = shade ? createGround(THREE) : null, textures = new Map(); let moves = null;
  const load = image || (async u => { const r = await fetch(u); if (!r.ok) throw new Error(`${u} ${r.status}`); return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); });
  const texture = (name, { colour = false, repeat = false } = {}) => {
    if (pictures) return pictures.get(name, { colour, repeat }).ready;
    if (!textures.has(name)) textures.set(name, load(`${base}${name}.webp`).then(img => {
      const t = new THREE.CanvasTexture(img); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; if (colour) t.colorSpace = THREE.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
    }).catch(e => { textures.delete(name); throw e; }));
    return textures.get(name);
  };
  const open = texture, attr = (a, n, norm = false) => new THREE.BufferAttribute(a, n, norm);
  const pick = (a, from, n) => { const o = new a.constructor(from.length * n); for (let i = 0; i < from.length; i++) for (let c = 0; c < n; c++) o[i * n + c] = a[from[i] * n + c]; return o; };

  // look: { sex, shape, face, form, skin, hair: { style, colour }, wear: [{ name, tint }], shoes: { name, tint } }
  // Nobody is ever drawn undressed: a missing top or bottom is filled in.
  const BOTTOM = /jeans|chinos|cargo|joggers|slacks|skirt|shorts|leggings|dress|uniform/, TOP = /sweater|shirt|hoodie|blouse|tee|dress|uniform/;
  const dressed = w => [...(w.some(x => BOTTOM.test(x.name)) ? [] : [{ name: 'jeans' }]), ...(w.some(x => TOP.test(x.name)) ? [] : [{ name: w.some(x => /cardigan|blazer/.test(x.name)) ? 'shirt' : 'sweater' }]), ...w];

  async function make(look) {
    const rest = pictures ? breathe : () => {}, used = [], texture = (n, o) => { used.push(n); return open(n, o); };
    const s = look.sex === 'm' ? 'm' : 'f', wear = [...dressed(look.wear || []), look.shoes || { name: 'sneakers' }], colour = hexLin(look.hair?.colour ?? 0x1c1613);
    const [body, faces, hair, ...pieces] = await Promise.all([pack(`body-${s}`), pack('faces'), look.hair?.style ? pack(`hair-${look.hair.style}`) : null, ...wear.map(w => pack(`${w.name}-${s}`))]);
    const [skinMap, oldMap, eyeMap, lineMap, strand, pores, marks, close] = await Promise.all([texture(`skin-${look.skinSmooth ? 'f' : s}`, { colour: true }), look.skinAge > .02 ? texture(`skin-${s}-old`, { colour: true }) : null, texture('eye', { colour: true }), texture('hairline'), texture('strand'), texture('weave-pores', { repeat: true }), texture('marks'), texture('close')]);
    const cloths = await Promise.all(pieces.map(async (p, i) => { const t = `${wear[i].name}-${s}`; const [map, normalMap, fine] = await Promise.all([texture(`${t}-c`, { colour: true }), texture(`${t}-n`), texture(`weave-${p.fx.weave}`, { repeat: true })]); return mats.cloth({ map, normalMap, fine, tile: p.fx.tile, amount: p.fx.amt, fuzz: p.fx.fuzz, rough: p.fx.rough, lift: Math.max(0, p.layer - 1) * .006, tint: hexLin(wear[i].tint ?? [1, 1, 1]) }); }));

    await rest(); const { v, joint, moved } = shapeBody(body, faces, look), list = fitBones(body, joint), group = new THREE.Group(), bones = {}, disposables = [];
    for (const b of list) { const o = new (THREE.Bone || THREE.Group)(); o.name = b.name; o.position.fromArray(b.offset); o.quaternion.fromArray(b.rest); bones[b.name] = o; (b.parent ? bones[b.parent] : group).add(o); }
    const one = new THREE.Vector3(1, 1, 1), inverse = list.map(b => new THREE.Matrix4().compose(new THREE.Vector3(...b.bindP), new THREE.Quaternion(...b.bindQ), one).invert());
    const skeleton = new THREE.Skeleton(list.map(b => bones[b.name]), inverse), still = new THREE.Matrix4();
    const add = (name, geo, mat, { cast = true, order = 0 } = {}) => {
      const m = new THREE.SkinnedMesh(geo, mat); m.name = name; m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; m.renderOrder = order; m.bind(skeleton, still); group.add(m); disposables.push(geo, mat); return m;
    };

    // skin and the small parts of the face share the body points
    await rest();
    const bn = normals(v, wholeSkin(body)); await rest(); // skin shows more between light hair
    const shade = shadeOf(body, hair ? [...pieces, hair] : pieces), scalp = hair?.a.scalp, thinly = 1 - .5 * Math.min(1, colour[1] * 5),
      flat = t => normals(v, t.t.map(i => t.from[i]));
    await rest(); const part = n => ({ t: body.a[`${n}.t`], from: body.a[`${n}.from`], uv: body.a[`${n}.uv`] });
    const geometry = (p, n, index) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', attr(pick(v, p.from, 3), 3)); g.setAttribute('normal', attr(pick(n, p.from, 3), 3)); g.setAttribute('uv', attr(p.uv, 2)); g.setAttribute('skinIndex', attr(new Uint16Array(pick(body.a.joints, p.from, 4)), 4)); g.setAttribute('skinWeight', attr(pick(body.a.weights, p.from, 4), 4, true)); g.setIndex(index.length ? Array.from(index) : [...p.t]); return g; };
    await rest(); moves ||= createMoves(THREE, faces, body); const face = moves.face(body, v, { seed: look.seed, mood: look.mood }), live = face.uniforms;
    const sk = part('skin'), gs = geometry(sk, bn, bareSkin(sk.t, sk.from, pieces)); await rest(); const col = new Float32Array(sk.from.length * 3);
    sk.from.forEach((b, i) => { col[i * 3] = scalp ? (scalp[b] || 0) * thinly : 0; col[i * 3 + 1] = body.a.red[b]; col[i * 3 + 2] = shade[b]; });
    gs.setAttribute('color', attr(col, 3)); gs.setAttribute('lid', attr(pick(body.a.lid, sk.from, 4), 4, true)); moves.tag(gs, sk.from);
    add('skin', gs, mats.skin({ map: skinMap, old: oldMap, fine: pores, tile: body.tile, hair: colour, tone: look.skin, age: look.skinAge, crease: look.crease, lips: look.lips, marks, close, cheek: look.cheek, moles: molesOf(look), stubble: look.stubble, nails: look.nails, face: live }));
    await rest(); const ey = part('eyes'), ge = moves.tag(geometry(ey, flat(ey), []), ey.from); ge.setAttribute('color', attr(eyeShade(body, v, ey.from), 3)); add('eyes', ge, mats.eyes({ map: eyeMap, colour: look.iris, size: look.irisSize, face: live }), { cast: false });
    const te = part('teeth'); add('teeth', moves.tag(geometry(te, flat(te), []), te.from), mats.teeth({ age: look.skinAge, face: live }), { cast: false });
    const la = part('lashes'), br = part('brows'), bs = look.brows || {}, ink = bs.colour ? hexLin(bs.colour) : colour.map((x, i) => x * .3 + [.003, .0022, .0016][i]);
    add('lashes', moves.tag(geometry(la, flat(la), []), la.from), mats.lash({ map: lineMap, colour: [.006, .0045, .004], powder: 1, opacity: look.lashes ?? 1, face: live }), { cast: false, order: 1 });
    add('brows', moves.tag(geometry(br, flat(br), []), br.from), mats.lash({ map: lineMap, colour: ink, opacity: bs.density ?? .9, powder: (bs.powder ?? .5), cell: browCell(bs.style, bs.up), near: .004, face: live }), { cast: false, order: 1 });

    // clothes, each cut where something above it covers it
    for (const [i, p] of pieces.entries()) {
      await rest(); const q = follow(p, moved), g = new THREE.BufferGeometry(), f = new Float32Array(p.a.fold);
      g.setAttribute('position', attr(q, 3)); g.setAttribute('normal', attr(normals(q, p.a.lod0, p.a.weld), 3)); await rest(); g.setAttribute('uv', attr(p.a.uv, 2)); g.setAttribute('color', attr(f, 3)); g.setAttribute('skinIndex', attr(new Uint16Array(p.a.joints), 4)); g.setAttribute('skinWeight', attr(p.a.weights, 4, true));
      g.setIndex(Array.from(bareCloth(p.a.lod0, p, pieces.filter(o => o.layer > p.layer && p.layer)))); add('cloth-' + p.name, g, cloths[i]);
    }
    await rest();
    const sway = { value: [0, 0, 0, 0] }, swing = hair?.a.sway ? createSwing((look.seed || 0) % 97) : null;
    if (hair) {
      const g = new THREE.BufferGeometry(), d = hair.a.depth; let to = moved;
      if (hair.sex !== s) { to = moved.slice(); hair.a.swapAt.forEach((b, i) => { for (let c = 0; c < 3; c++) to[b * 3 + c] += hair.a.swap[i * 3 + c]; }); } // grown on the other body
      g.setAttribute('position', attr(follow(hair, to), 3)); await rest(); g.setAttribute('normal', attr(unpack(hair.a.normal), 3)); await rest(); g.setAttribute('strand', attr(withSway(unpack(hair.a.tangent), hair.a.sway), 4)); await rest(); g.setAttribute('uv', attr(hair.a.uv, 2)); g.setAttribute('color', attr(d, 3));
      g.setAttribute('skinIndex', attr(new Uint16Array(hair.a.joints), 4)); g.setAttribute('skinWeight', attr(hair.a.weights, 4, true)); g.setIndex(attr(hair.a.lod0, 1)); if (hair.a.shell0) g.ready = { whole: hair.whole, shells: [hair.a.shell0, hair.a.shell1] }; // light packs, for parts.js
      add('hair', g, mats.hair({ map: strand, colour, swing: sway })); const fine = new THREE.BufferGeometry(); for (const k in g.attributes) fine.setAttribute(k, g.attributes[k]); fine.setIndex(attr(hair.a.soft || hair.a.lod0, 1)); // tips and single hairs only
      add('hair-soft', fine, mats.hair({ map: strand, colour, soft: true, swing: sway }), { cast: false, order: 3 });
    }

    const P = Object.fromEntries(list.map(b => [b.name, b.bindP])), far = (a, b) => Math.hypot(...P[a].map((x, i) => x - P[b][i])), sole = pieces.at(-1).sole ?? -Math.min(...Array.from({ length: pieces.at(-1).a.position.length / 3 }, (_, i) => pieces.at(-1).a.position[i * 3 + 1]));
    const person = { group, bones, skeleton, skirted: pieces.some(p => p.skirt), slack: Math.max(0, ...pieces.map(p => p.slack || 0)), leg: far('UpperLeg.L', 'LowerLeg.L') + far('LowerLeg.L', 'Foot.L'), bodyY: P.Body[1] + sole, look, face, hands: createHands(list, bones, { seed: look.seed, age: look.shape?.old || 0 }), dispose() { disposables.forEach(d => d.dispose()); if (pictures) used.splice(0).forEach(pictures.drop); skeleton.dispose(); group.removeFromParent(); } };
    const hang = skirts(THREE, bones, list, Math.max(0, ...pieces.map(p => p.slack || 0))); const under = ground?.make(person); if (under) disposables.push(under); 
    // call after every change of the pose, with the seconds since the last one if hair should move
    person.settle = dt => {
      if (pieces.some(p => p.skirt)) hang(); under?.settle(); if (!swing || !dt) return;
      bones.Head.updateWorldMatrix(true, false); const e = bones.Head.matrixWorld.elements, o = swing.step(dt, e[12], e[14], Math.atan2(e[8], e[10])), g = group.matrixWorld.elements, k = 1 / (g[0] * g[0] + g[2] * g[2] || 1); // back into the person's own axes
      sway.value = [(o[0] * g[0] + o[2] * g[2]) * k, 0, (o[0] * g[8] + o[2] * g[10]) * k, o[3]];
    };
    return person;
  }
  return { make, pack, texture, clock: mats.clock };
}

const wholeSkin = body => body.a.whole ||= body.a['skin.t'].map(i => body.a['skin.from'][i]);
const withSway = (t, s) => { const n = t.length / 3, o = new Float32Array(n * 4); for (let i = 0; i < n; i++) { o[i * 4] = t[i * 3]; o[i * 4 + 1] = t[i * 3 + 1]; o[i * 4 + 2] = t[i * 3 + 2]; o[i * 4 + 3] = s ? s[i] / 255 : 0; } return o; };
export function unpack(o) { // two bytes to a unit vector
  const n = o.length / 2, out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { let x = o[i * 2] / 127, y = o[i * 2 + 1] / 127; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const a = x; x = (1 - Math.abs(y)) * (a < 0 ? -1 : 1); y = (1 - Math.abs(a)) * (y < 0 ? -1 : 1); } const l = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); out[i * 3] = x * l; out[i * 3 + 1] = y * l; out[i * 3 + 2] = z * l; }
  return out;
}

// Coat and skirt fronts hang from the leg that is ahead, backs from the leg behind, each pulling the other side along.
export function skirts(THREE, bones, list, slack = 0) {
  const at = Object.fromEntries(list.map(b => [b.name, b])), rest = {}; for (const s of 'LR') rest[s] = turn(conj(at[`UpperLeg.${s}`].bindQ), at[`LowerLeg.${s}`].bindP.map((x, i) => x - at[`UpperLeg.${s}`].bindP[i]));
  const shin = {}; for (const s of 'LR') shin[s] = turn(conj(at[`LowerLeg.${s}`].bindQ), at[`Foot.${s}`].bindP.map((x, i) => x - at[`LowerLeg.${s}`].bindP[i]));
  const lean = {}, out = {}, m = new THREE.Matrix4(), level = new THREE.Quaternion(...conj(at.Hips.bindQ));
  return () => {
    for (const s of 'LR') { // how far each leg has turned forwards and outwards since the bind pose
      const leg = at[`UpperLeg.${s}`], now = turn(mulQ(at.Hips.bindQ, mulQ(conj(bones.Hips.quaternion.toArray()), bones[leg.name].quaternion.toArray())), rest[s]), was = turn(leg.bindQ, rest[s]);
      lean[s] = Math.atan2(now[2], -now[1]) - Math.atan2(was[2], -was[1]); out[s] = Math.atan2(now[0], Math.hypot(now[1], now[2])) - Math.atan2(was[0], Math.hypot(was[1], was[2]));
    }
    const near = {}; for (const s of 'LR') { // how far the calf is behind the hip, seen from knee height: it pushes the back of a skirt
      const q = mulQ(at.Hips.bindQ, mulQ(conj(bones.Hips.quaternion.toArray()), bones[`UpperLeg.${s}`].quaternion.toArray())), t = turn(q, rest[s]), c = turn(mulQ(q, bones[`LowerLeg.${s}`].quaternion.toArray()), shin[s]);
      near[s] = Math.atan((t[2] + c[2] * .6) / Math.hypot(...t));
    }
    const front = Math.max(lean.L, lean.R, 0), back = Math.min(lean.L, lean.R), sit = Math.min(1, Math.max(0, (back - .45) / .5));
    for (const s of 'LR') for (const f of 'FB') {
      // While walking the cloth leans with the leg but keeps its height: a hem swings forwards, it does not flip up. A wide
      // skirt waits until the thigh has crossed the gap. Sitting, both thighs are up and the cloth turns with them.
      const a = f === 'F' ? Math.max(0, Math.min(.9, Math.max(lean[s], front * .55) * 1.05 + .02 - slack)) : Math.min(0, Math.min(lean[s], near[s], Math.min(back, 0) * .55) * 1.05 - .02 + slack * .7);
      const c = 1 - sit + sit * Math.cos(lean[s]), n = sit * Math.sin(lean[s]), flat = f === 'F' ? .85 : .5, bone = bones[`Skirt.${f}${s}`];
      m.set(1, -Math.tan(out[s] * .6), 0, 0, 0, c, n * flat, 0, 0, -Math.tan(a) * (1 - sit) - n, c, 0, 0, 0, 0, 1); bone.matrixAutoUpdate = false; bone.matrix.makeRotationFromQuaternion(level).multiply(m).setPosition(bone.position); bone.matrixWorldNeedsUpdate = true;
    }
  };
}
