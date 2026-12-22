// Faces of invented people: who looks how, and how a face moves.
import { normals } from './shape.js';

const c01 = x => Math.min(1, Math.max(0, x)), lerp = (a, b, k) => a + (b - a) * k;

// ---- movement: one small texture for everybody with the way every head point goes for each expression
const KINDS = ['blink', 'smile', 'open', 'round', 'brows', 'frown', 'sad'], POINTS = 4096;
export const MOODS = ['smile', 'open', 'round', 'frown', 'sad', 'brows', 'blink', 'talk'];

export function createMoves(THREE, faces, body) {
  const index = new Uint16Array(body.a.position.length / 3).fill(65535), was = body.a.position, tris = body.a['skin.t'].map(i => body.a['skin.from'][i]), flat = normals(was, tris), half = toHalf;
  const data = new Uint16Array(256 * (POINTS * KINDS.length * 2 / 256) * 4); let count = 0;
  for (const k of KINDS) for (const i of faces.a[`expression.${k}.i`]) if (index[i] === 65535) index[i] = count++;
  if (count > POINTS) throw new Error('too many moving points in the face');
  KINDS.forEach((k, n) => {
    const at = faces.a[`expression.${k}.i`], d = faces.a[`expression.${k}`], v = was.slice(); at.forEach((b, j) => { for (let c = 0; c < 3; c++) v[b * 3 + c] += d[j * 3 + c]; });
    const nn = normals(v, tris); at.forEach((b, j) => { const o = (n * POINTS + index[b]) * 4, q = o + KINDS.length * POINTS * 4; for (let c = 0; c < 3; c++) { data[o + c] = half(d[j * 3 + c]); data[q + c] = half(c01((nn[b * 3 + c] - flat[b * 3 + c] + 2) / 4) * 4 - 2); } });
  });
  const uMoves = { value: new THREE.DataTexture(data, 256, data.length / 1024, THREE.RGBAFormat, THREE.HalfFloatType) }; uMoves.value.needsUpdate = true;
  const gap = opening(body, was);
  return {
    // marks which points of a part of the body can move
    tag(geometry, from) { geometry.setAttribute('point', new THREE.BufferAttribute(from.map ? Uint16Array.from(from, i => index[i]) : from, 1)); return geometry; },
    // plain arrays, because the game's trimmed THREE has no Vector4
    // the numbers of one face, shared by its skin, eyes, lashes and brows
    face(body, v, { seed = Math.random(), mood = {} } = {}) {
      const u = { uMoves, uMood: { value: [0, 0, 0, 0] }, uMood2: { value: [0, 0, 0, 0] }, uLife: { value: [0, 0, seed % 1, 1] }, uFit: { value: Math.min(1.45, Math.max(.6, opening(body, v) / gap)) } };
      const all = [u.uMood, u.uMood2].flatMap(m => [0, 1, 2, 3].map(i => [m.value, i]));
      const set = m => { for (const k in m) { const a = all[MOODS.indexOf(k)]; if (a) a[0][a[1]] = m[k]; } };
      set(mood); return { uniforms: u, set, look(x = 0, y = 0) { u.uLife.value[0] = Math.max(-.35, Math.min(.35, x)); u.uLife.value[1] = Math.max(-.2, Math.min(.2, y)); }, lively(k) { u.uLife.value[3] = k; } };
    },
  };
}

// 32 to 16 bit float. The values are centimetres at most, so there is no overflow to handle.
const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);
export function toHalf(x) {
  f32[0] = x; const u = u32[0], sign = u >>> 16 & 0x8000, e = (u >>> 23 & 255) - 112, m = u & 0x7fffff;
  return e < -10 ? sign : e < 1 ? sign | (m | 0x800000) >> 14 - e : sign | e << 10 | m >> 13;
}

// Edges of both eyes: the first rows of the lash sheets run along the lids.
function edges(body, v) {
  const first = body.a.position.length / 3 - body.brows - body.lashes - (body.teeth || 0), half = body.lashes / 2, cols = half / 6, row = at => Array.from({ length: cols }, (_, i) => [v[(at + i) * 3], v[(at + i) * 3 + 1], v[(at + i) * 3 + 2]]);
  return [0, 1].map(s => ({ up: row(first + s * half), low: row(first + s * half + 3 * cols) }));
}
function opening(body, v) { const { up, low } = edges(body, v)[0], m = up.length >> 1; return Math.max(.001, up[m][1] - low[m][1]); }

// How much light each point of the eyeball gets under the lids: dark below the upper lid, a little at the lower one and in the corners.
export function eyeShade(body, v, from) {
  const e = edges(body, v), out = new Float32Array(from.length * 3), near = (a, x) => { let i = 0; const s = Math.sign(a.at(-1)[0] - a[0][0]); while (i < a.length - 2 && (a[i + 1][0] - x) * s < 0) i++; const k = c01((x - a[i][0]) / (a[i + 1][0] - a[i][0] || 1)); return a[i][1] + (a[i + 1][1] - a[i][1]) * k; };
  from.forEach((b, i) => {
    const x = v[b * 3], y = v[b * 3 + 1], { up, low } = e[x > 0 ? 0 : 1], q = Math.abs(x), a = Math.abs(up[0][0]), z = Math.abs(up.at(-1)[0]), top = near(up, x) - y, bottom = y - near(low, x), side = Math.min((q - a) / .004, (z - q) / .005);
    const k = lerp(.30, 1, c01((top + .0004) / .0042) ** .8) * lerp(.72, 1, c01((bottom + .0002) / .0016)) * lerp(.55, 1, c01(side + .2)); out.set([k, k * .96, k * .93], i * 3);
  });
  return out;
}

// ---- brows: ten drawn styles, two a row in the sheet
export const BROWS = ['straight', 'soft', 'arched', 'thin', 'natural', 'full', 'bold', 'sparse', 'bushy', 'low'];
export const browCell = (style = 'soft', up = 0) => { const i = Math.max(0, BROWS.indexOf(style)); return [i % 2 / 2, ((i >> 1) * 180 + up * 40) / 1024, .5, 180 / 1024]; };

// ---- who looks how
// Everything below is invented. Spread and shares are estimates, except skin: lightness and hue follow face measurements of
// 543 women in Seoul (Jung et al. 2017, Biomedical Dermatology 1:2), as in public/avatar/look.js; men 2 darker and 1 redder (estimate).
const hash = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const random = h => () => { h = (h + 0x6d2b79f5) >>> 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const curve = (x, p) => { if (x <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (x <= p[i][0]) return lerp(p[i - 1][1], p[i][1], (x - p[i - 1][0]) / (p[i][0] - p[i - 1][0])); return p.at(-1)[1]; };
const pick = (r, list) => { let q = r() * list.reduce((a, x) => a + x[1], 0); for (const [k, w] of list) if ((q -= w) <= 0) return k; return list.at(-1)[0]; };

// CIELAB to a tint of the skin texture, whose mean colour is MEAN (scripts/people/face.py)
const MEAN = [.475, .300, .205];
export function skinTone(L, a, b) {
  const y = (L + 16) / 116, f = t => (t ** 3 > .008856 ? t ** 3 : (t - 16 / 116) / 7.787), X = .95047 * f(y + a / 500), Y = f(y), Z = 1.08883 * f(y - b / 200);
  return [3.2406 * X - 1.5372 * Y - .4986 * Z, -.9689 * X + 1.8758 * Y + .0415 * Z, .0557 * X - .204 * Y + 1.057 * Z].map((c, i) => Math.round(Math.max(.02, c) / MEAN[i] * 1000) / 1000);
}
const irisOf = k => [lerp(.040, .150, k), lerp(.022, .078, k), lerp(.013, .040, k)];

// seed: anything that names the person. Returns the face part of a look, to be merged with hair, clothes and shoes.
export function faceFor(seed, { sex = 'f', age = 30, weight = 0 } = {}) {
  const r = random(hash(seed)), m = sex === 'm', g = (sd = 1, mean = 0) => mean + sd * Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.2832 * r()), kid = curve(age, [[9, 1], [18, 0]]), old = curve(age, [[38, 0], [85, 1]]);
  const wide = g(), long = g(), soft = g() + weight, fine = g(), face = {}, add = (k, own, mean = 0, ...ties) => { face[k] = ties.reduce((s, [x, w]) => s + x * w, g(own, mean)); };
  // eyes: single lids in about four of ten adults here, low folds most of the rest (estimate)
  const lid = pick(r, m ? [['single', 46], ['low', 40], ['double', 14]] : [['single', 34], ['low', 42], ['double', 24]]), crease = lid === 'single' ? r() * .08 : lid === 'low' ? .16 + r() * .24 : .45 + r() * .3, heavy = lid === 'single' ? 1 : 0;
  add('eyeSize', .28, kid * .35 - old * .15 - heavy * .12); add('eyeWide', .38); add('eyeOpen', .26, -.10 - heavy * .28 - old * .30 + kid * .25); add('eyeTilt', .42, .05 - old * .35); add('eyeFold', .28, heavy * -.35 + (lid === 'double') * .3 - old * .3);
  add('eyeApart', .38, 0, [wide, .12]); add('eyeInner', .40, heavy * -.15); add('eyeBag', .25, old * .55 - .15 - kid * .3, [soft, .06]);
  add('noseWidth', .34, old * .12, [wide, .16], [fine, -.14]); add('noseLength', .34, old * .30 - kid * .55, [long, .20]); add('noseBridge', .42, -kid * .55, [fine, .16]); add('noseTip', .38, kid * .25 - old * .30); add('noseVolume', .34, old * .15, [soft, .12], [fine, -.15]);
  add('mouthWidth', .38, old * .12, [wide, .12]); add('lipUpper', .38, -old * .55 + (m ? -.05 : 0)); add('lipLower', .38, -old * .45); add('mouthTilt', .34, -old * .35 + .05); add('mouthHeight', .34);
  add('jawWidth', .36, m ? .05 : -.05, [wide, .24], [soft, .12]); add('chinHeight', .34, -kid * .3, [long, .18]); add('chinForward', .38); add('cheekBone', .42, .05 + old * .15, [fine, .1], [soft, -.1]); add('cheekFull', .32, kid * .35 - old * .45, [soft, .2]);
  add('headWidth', .30, 0, [wide, .24], [long, -.08]); add('headLength', .32, 0, [long, .24]); add('faceFull', .22, kid * .15 - old * .1, [soft, .30]); add('browHeight', .40, -old * .1); add('browTilt', .38, m ? .05 : 0); add('forehead', .40); add('earSize', .42, old * .5);
  const small = { cheekFull: .4, eyeBag: -.45, browHeight: .25, jawWidth: -.3, faceFull: .2, chinForward: -.25, noseVolume: -.2, cheekBone: -.3 };          // children differ less from each other and have soft bones
  for (const k in face) face[k] = Math.round(Math.max(-.95, Math.min(.95, face[k] * (1 - kid * .35) + (small[k] || 0) * kid)) * 100) / 100;
  const form = {}, main = pick(r, [['round', 26], ['square', m ? 24 : 12], ['long', 20], ['heart', m ? 8 : 18], ['diamond', 14], ['', 14]]); if (main) form[main] = Math.round((.12 + r() * .42) * 100) / 100;
  const shape = {}, grown = curve(age, [[28, 0], [40, .16], [50, .36], [60, .57], [70, .78], [80, .95], [86, 1.05]]), young = curve(age, [[5, 1.22], [9, 1.06], [12, .80], [15, .42], [18, .12], [21, 0]]); if (grown > .01) shape.old = grown; if (young > .01) shape.child = young; if (age < 9) shape.short = (9 - age) * .22;
  if (weight) shape[weight > 0 ? 'heavy' : 'light'] = Math.min(1, Math.abs(weight));
  const tan = Math.max(0, (age - 40) / 40), L = Math.max(55, Math.min(71, 63.7 - (m ? 2 : 0) - tan * 1.5 + kid * 1.2 + g(2.9))), skin = skinTone(L, Math.max(7, Math.min(15.5, 11.1 - tan * 1.2 + (m ? 1 : 0) + g(1.6))), Math.max(14, Math.min(21, 17.8 + tan * .9 + g(1.2))));
  const style = pick(r, age > 62 ? [['sparse', m ? 25 : 45], ['natural', 30], ['bushy', m ? 35 : 0], ['thin', m ? 0 : 25]] : age < 13 ? [['sparse', 40], ['natural', 35], ['soft', 25]] : m ? [['natural', 18], ['full', 24], ['bold', 16], ['low', 20], ['straight', 14], ['bushy', 8]] : [['straight', 28], ['soft', 30], ['natural', 16], ['arched', 12], ['thin', age > 45 ? 16 : 5], ['low', 7]]);
  const made = !m && age > 18 ? r() * (age > 65 ? .4 : .8) : 0, pale = old * .5, warm = r();          // a little lip colour on many women
  return { shape, face, form, skin, skinSmooth: age < 15, skinAge: curve(age, [[30, 0], [40, .26], [50, .56], [60, .8], [70, .95], [78, 1]]), crease: old > .3 && lid !== 'single' ? crease * .7 : crease, iris: irisOf(r() ** 2 * .8), seed: r(), mood: { smile: Math.round(r() * (m ? 16 : 24)) / 100 },          // hardly anyone rests with a blank face
   
    lips: [lerp(1, 1.06, made) * (1 + pale * .15), lerp(1.05, lerp(.60, .78, warm), made) * (1 + pale * .5), lerp(1.05, lerp(.66, .62, warm), made) * (1 + pale * .5)],
    brows: { style, density: Math.round((age < 13 ? .55 : lerp(.72, 1, r())) * 100) / 100, powder: Math.round((m ? .35 : .35 + .35 * made) * 100) / 100, up: Math.round((r() - .5) * 60) / 100 }, lashes: m || age < 13 ? .75 : lerp(.8, 1.1, made) };
}

// Hand tuned faces for the avatar maker. L, a, b: skin; the rest as in a look. Names are only keys.
const look = (sex, [L, a, b], crease, face, form, brow, extra = {}) => ({ sex, shape: {}, face, form, skin: skinTone(L, a, b), skinAge: 0, crease, iris: irisOf(extra.iris ?? .15), seed: .37, mood: { smile: .18 }, lips: extra.lips || (sex === 'f' ? [1.05, .74, .74] : [1, 1, 1]), brows: { style: brow, density: sex === 'f' ? .85 : .95, powder: sex === 'f' ? .55 : .4, up: extra.up || 0 }, lashes: sex === 'f' ? 1.05 : .75 });
export const PRESETS = {
  f: [
    look('f', [67, 10.2, 17.2], .42, { eyeSize: .47, eyeOpen: .19, cheekFull: .28, jawWidth: -.38, mouthTilt: .38 }, { heart: .28 }, 'straight'),
    look('f', [65.5, 10.5, 17.4], .04, { eyeWide: .66, eyeOpen: -.28, eyeTilt: .66, eyeFold: -.38, noseBridge: .28, cheekBone: .47, jawWidth: -.19, lipLower: .28 }, { long: .28 }, 'low', { lips: [1.03, .82, .80] }),
    look('f', [68, 9.8, 16.8], .62, { eyeSize: .76, eyeOpen: .38, eyeTilt: -.19, noseWidth: -.38, noseTip: .47, faceFull: .19, cheekFull: .57, chinHeight: -.38 }, { round: .57 }, 'soft', { iris: .5, lips: [1.06, .70, .70] }),
    look('f', [63.5, 11.4, 18.2], .28, { eyeTilt: .28, cheekBone: .76, jawWidth: .47, mouthWidth: .57, lipUpper: .38, lipLower: .47, chinForward: .38 }, { square: .38 }, 'natural', { lips: [1.02, .72, .66] }),
    look('f', [66.5, 10.6, 17], .55, { eyeWide: .57, eyeTilt: .57, noseLength: .28, noseBridge: .57, noseWidth: -.57, cheekFull: -.57, jawWidth: -.66, headLength: .38 }, { heart: .57 }, 'arched', { lips: [1, .56, .58] }),
    look('f', [64.8, 11, 17.9], .10, { eyeSize: -.1, eyeApart: .38, noseWidth: .28, noseLength: -.38, noseTip: .38, cheekFull: .66, mouthTilt: .57, mouthWidth: .19 }, { round: .66 }, 'natural', { iris: .3, lips: [1.03, .85, .82] }),
    look('f', [66, 10, 17.8], .35, { headLength: .47, noseLength: .38, mouthWidth: -.28, lipLower: .47, eyeInner: .38, browHeight: .38, forehead: .19 }, { long: .57 }, 'soft', { lips: [1.04, .78, .74] }),
    look('f', [61.5, 12, 18.6], .5, { eyeOpen: .1, cheekBone: .95, cheekFull: -.28, noseWidth: .19, noseVolume: .19, lipUpper: .57, lipLower: .57, jawWidth: .1 }, { diamond: .66 }, 'full', { iris: .35, lips: [.98, .72, .68] }),
    look('f', [67.5, 10.8, 16.9], .22, { eyeSize: .28, eyeTilt: -.47, eyeBag: .28, noseTip: .28, noseVolume: -.38, chinHeight: -.28, mouthWidth: -.38, lipLower: .19 }, { heart: .47, round: .28 }, 'straight', { lips: [1.06, .80, .82] }),
    look('f', [64, 10.4, 18], .02, { eyeWide: .28, eyeOpen: -.47, eyeFold: -.66, eyeApart: -.19, noseBridge: -.28, cheekFull: .19, chinForward: .28, mouthTilt: .28, faceFull: -.38 }, { diamond: .38 }, 'thin', { lips: [1.02, .70, .72] }),
    look('f', [65, 11.6, 17.5], .7, { eyeSize: .57, eyeOpen: .28, eyeWide: .38, noseLength: -.19, noseBridge: .38, mouthWidth: .47, lipUpper: .28, jawWidth: -.1, headWidth: -.38 }, { long: .19, heart: .28 }, 'bold', { iris: .6, lips: [1.02, .60, .60] }),
    look('f', [62.8, 11.2, 18.8], .30, { faceFull: .57, cheekFull: .57, eyeSize: .19, noseWidth: .38, noseVolume: .28, mouthTilt: .66, chinHeight: -.19, headWidth: .28 }, { round: .76 }, 'soft', { lips: [1.03, .84, .78] })],
  m: [
    look('m', [62.5, 12, 17.8], .25, { eyeOpen: .1, noseBridge: .47, jawWidth: -.19, chinForward: .28, cheekFull: -.19 }, { long: .28 }, 'full'),
    look('m', [63.5, 11.6, 17.4], .04, { eyeWide: .57, eyeTilt: .57, eyeFold: -.38, noseWidth: -.38, noseBridge: .38, jawWidth: -.47, faceFull: -.38 }, { heart: .38 }, 'straight'),
    look('m', [60, 12.8, 18.4], .15, { jawWidth: .76, cheekBone: .57, noseWidth: .28, mouthWidth: .47, chinForward: .57, eyeSize: -.19 }, { square: .66 }, 'bold'),
    look('m', [64.5, 11.4, 17], .5, { eyeSize: .57, eyeOpen: .28, noseTip: .28, noseWidth: -.28, jawWidth: -.57, chinHeight: -.19, lipLower: .28 }, { heart: .28 }, 'soft', { iris: .4 }),
    look('m', [61.5, 12.2, 18.6], .06, { faceFull: .47, cheekFull: .57, eyeOpen: -.28, noseWidth: .47, noseLength: -.28, mouthTilt: .66 }, { round: .76 }, 'natural'),
    look('m', [59, 13, 18.8], .38, { cheekBone: .95, cheekFull: -.66, noseLength: .38, noseBridge: .66, eyeInner: .28, browHeight: -.57, jawWidth: .19 }, { diamond: .66 }, 'low', { iris: .3 }),
    look('m', [63, 11.8, 17.6], .30, { headLength: .47, noseLength: .28, noseWidth: -.28, chinHeight: .47, mouthWidth: .19, eyeApart: .19 }, { long: .66 }, 'natural'),
    look('m', [62, 12.4, 18], .02, { eyeWide: .28, eyeOpen: -.57, eyeFold: -.76, eyeTilt: .28, noseVolume: .19, lipUpper: .28, lipLower: .38, jawWidth: .28 }, { square: .28, long: .19 }, 'full'),
    look('m', [65, 11, 17.2], .18, { eyeSize: .19, eyeTilt: -.38, noseBridge: -.19, noseTip: .38, cheekFull: .38, jawWidth: -.28, chinHeight: -.38, mouthTilt: .38 }, { round: .38 }, 'straight', { iris: .35 }),
    look('m', [60.8, 12.6, 18.2], .55, { eyeSize: .38, eyeWide: .38, noseBridge: .76, noseWidth: -.19, jawWidth: .47, cheekBone: .28, chinForward: .47, browHeight: -.38 }, { square: .38 }, 'bold', { iris: .25 }),
    look('m', [61, 12, 19], .10, { headWidth: .38, faceFull: .19, cheekBone: .66, eyeApart: .38, noseWidth: .57, noseVolume: .28, mouthWidth: .57, lipLower: .28 }, { diamond: .28, square: .28 }, 'bushy'),
    look('m', [63.8, 11.2, 17.5], .34, { eyeOpen: -.1, eyeTilt: .19, noseLength: .19, noseTip: -.19, jawWidth: -.1, cheekFull: -.38, headWidth: -.47, lipUpper: -.19 }, { long: .38 }, 'low', { iris: .5 })],
};
