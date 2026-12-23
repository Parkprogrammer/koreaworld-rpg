// Southern Chungnam: Seocheon, Boryeong, Cheongyang, Nonsan. Models of the actual places instead of shared archetypes.
// Run: node scripts/regional-landmarks/chungcheong/south-chungnam.mjs [id ...]
import { createHeritageBuilder, addStoneWall, addPaljakRoof, addMatbaeRoof, addBox, addPolyFrustum, addStrut, addZelkovaTree, addKoreanPine, addStonePodium, mulberry32, latLonToXZ, xzToLatLon } from '../../lib/heritage-park-kit.mjs';
import { WALL, GLASS, LIT, rect, ellipse, inset, outward, flat, prism, parapet, wallFrame, pane, rib, windows, windowsAll, lathe, dome, tube, sheet, stairs, flagpole, letters, toWorld, groundAt, finishSite } from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {}, group = 'south-chungnam';
const { sin, cos, PI, abs, min, max, hypot, sqrt, exp, pow, round, floor, sign } = Math;
const g = (x, m, s) => exp(-(((x - m) / s) ** 2));
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => max(a, min(b, v)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// Value of a table [[x, value], ...] at x, smooth between the rows.
const table = (T, x) => { if (x <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (x <= T[i][0]) return lerp(T[i - 1][1], T[i][1], smooth(T[i - 1][0], T[i][0], x)); return T.at(-1)[1]; };
const mix = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), [x, y] = [p(a), p(b)]; return '#' + x.map((v, i) => round(lerp(v, y[i], clamp(t, 0, 1))).toString(16).padStart(2, '0')).join(''); };
const box = (b, x0, x1, y0, y1, z0, z1, hex, bucket) => addBox(b, x0, x1, y0, y1, z0, z1, hex, bucket);

// ---- Gwanchoksa: the standing stone Maitreya of Nonsan, 18.12 m ------------------------------------------------------
sites['nonsan-gwanchoksa-buddha'] = async () => {
  const b = createHeritageBuilder({ seed: 5, matteOpts: { rough: .9, metal: 0 } });
  const stone = '#97938a', pale = '#aba698', dark = '#66645d', noise = (x, y, z) => .5 + .22 * sin(x * 3.1 + 1) * cos(z * 2.7 + y * .5) + .16 * sin(y * 1.7 + 2 * sin(x * 2)) + .12 * sin(x * 9.3 + y * .8) * cos(z * 8.1);
  const Y0 = .9; // top of the rock it stands on
  // Body: a slender column in a robe that hangs from both shoulders, narrower than the head seems to need.
  const W = [[0, 1.72], [1.2, 1.7], [4, 1.72], [6.2, 1.9], [7.4, 2.12], [8.2, 2.1], [8.75, 1.72], [9.1, 1.05], [9.5, .98]];
  const D = [[0, 1.3], [1.2, 1.28], [4, 1.34], [6.5, 1.45], [7.8, 1.35], [8.6, 1.15], [9.1, .95], [9.5, .95]];
  const body = (u, v) => {
    const y = v * 9.5, a = -PI / 2 + u * 2 * PI, w = table(W, y), d = table(D, y), c = cos(a), s = sin(a), p = 2.5;
    const r = 1 / pow(pow(abs(c), p) + pow(abs(s), p), 1 / p); let x = c * r * w, z = s * r * d;
    const front = smooth(.1, .7, s), leg = 1 - smooth(3.9, 4.6, y);
    // U folds over the belly, one set over each leg below, long vertical pleats at the sides
    const bowl = y - .5 * x * x, lx = abs(x) - .78, bl = y - 1.2 * lx * lx;
    const f = front * ((1 - leg) * smooth(3.9, 4.6, y) * (1 - smooth(6.1, 6.6, y)) * .075 * sin(bowl * 8.4) + leg * .032 * sin(bl * 6) - leg * .13 * g(x, 0, .16))
      + (1 - front) * .05 * sin(a * 26) * (1 - smooth(6.5, 7.6, y));
    // sleeves falling from the forearms
    const sl = smooth(2.3, 2.9, y) * (1 - smooth(5.9, 6.5, y)) * g(abs(c), .8, .24) * (.3 + .07 * sin(a * 30));
    return [x + c * (f + sl), Y0 + y, z + s * (f + sl)];
  };
  const tone = (x, y, z, k = 0) => mix(mix(stone, pale, noise(x, y, z)), dark, k + .35 * smooth(.62, .95, noise(x * 2.3 + 4, y * .5, z * 2.1)));
  const joint = y => .5 * g(y, 4.35, .05) + .5 * g(y, 8.95, .06);
  sheet(b, body, 44, 60, (u, v) => { const [x, y, z] = body(u, v); return tone(x, y, z, joint(y - Y0) + .25 * (1 - smooth(0, 1.6, y))); });
  // Head: broad jaw, long eyes, wide nose, thick lips
  const HW = [[9.2, .62], [9.42, 1.12], [9.8, 1.5], [10.5, 1.68], [11.3, 1.64], [12, 1.52], [12.6, 1.4], [13.05, 1.2], [13.2, 1.1]];
  const HF = [[9.2, .62], [9.42, 1.2], [9.8, 1.42], [10.5, 1.5], [11.3, 1.44], [12, 1.36], [12.6, 1.3], [13.05, 1.18], [13.2, 1.08]];
  const headAt = (a, y) => {
    const c = cos(a), s = sin(a), w = table(HW, y), d = s > 0 ? table(HF, y) : table(HF, y) * .92, p = 2.35, r = 1 / pow(pow(abs(c), p) + pow(abs(s), p), 1 / p);
    const x = c * r * w, z = s * r * d; let f = 0;
    if (s > .15) {
      const ax = abs(x), k = smooth(.15, .4, s);
      const nose = smooth(10.38, 10.5, y) * (1 - smooth(11.35, 11.75, y));
      f += k * nose * (.27 - .13 * smooth(10.5, 11.6, y)) * g(ax, 0, .17 + .2 * (1 - smooth(10.42, 10.95, y)));
      f += k * .10 * g(y, 11.6 - .34 * (ax - .62) ** 2, .09) * smooth(.12, .3, ax) * (1 - smooth(1.15, 1.35, ax)); // brows
      f -= k * .14 * g(y, 11.24, .17) * g(ax, .66, .42);                                                // eye hollows
      f += k * .08 * g(y, 11.16, .085) * g(ax, .68, .36);                                                         // lids
      f += k * (.14 * g(y, 10.13, .075) * g(ax, 0, .4) + .13 * g(y, 9.95, .07) * g(ax, 0, .32) - .07 * g(y, 10.04, .03) * g(ax, 0, .5)); // lips
      f += k * (.07 * g(y, 10.55, .3) * g(ax, .85, .35) + .12 * g(y, 9.62, .16) * g(ax, 0, .42) - .05 * g(y, 10.3, .07) * g(ax, 0, .1)); // cheeks, chin
      f += k * .05 * smooth(12.05, 12.12, y) * (1 - smooth(12.5, 12.62, y));                                       // hair band
    }
    return [x + c * f, Y0 + y, z + s * f];
  };
  const uv = u => -PI / 2 + 2 * PI * (u + .62 * sin(2 * PI * u) / (2 * PI));
  const head = (u, v) => headAt(uv(u), 9.2 + v * 4);
  const hair = (a, y) => smooth(12.02, 12.12, y + .1 * (1 - sin(a)) * 4) ;
  sheet(b, head, 56, 52, (u, v) => { const [x, y, z] = head(u, v), a = uv(u), yy = y - Y0; return mix(tone(x, y, z, .12 * g(yy, 11.2, .2)), dark, .45 * hair(a, yy) + .5 * g(yy, 10.04, .03) * g(x, 0, .42) * (z > 0)); });
  // Eyes laid on the face: pale white and the dark slate pupil
  const patch = (cx, cy, rx, ry, out, hex, n = 12) => {
    const at = (x, y) => { let a = PI / 2, q; for (let i = 0; i < 9; i++) { q = headAt(a, y); a += clamp((q[0] - x) / 1.45, -.4, .4); } q = headAt(a, y); return [q[0], q[1], q[2] + out]; };
    const C = at(cx, cy), R = Array.from({ length: n }, (_, i) => { const t = i / n * 2 * PI, e = sin(t); return at(cx + rx * cos(t), cy + ry * e * (1 - .45 * cos(t) ** 2)); });
    for (let i = 0; i < n; i++) b.pushTri(WALL, C, R[i], R[(i + 1) % n], hex);
  };
  for (const s of [-1, 1]) {
    patch(s * .7, 11.17, .5, .15, .035, '#c9c5b8'); patch(s * .68, 11.18, .15, .13, .055, '#2a2927');
    
    // ears, almost as long as the face, lobes touching the shoulders
    const ear = (u, v) => { const t = v, y = lerp(9.12, 11.95, t), th = u * 2 * PI, w = .16 + .2 * smooth(.35, .8, t) * (1 - smooth(.93, 1, t)) + .06 * (1 - smooth(0, .2, t)), end = sqrt(clamp(1 - pow(abs(t - .5) * 2, 8), 0, 1)); return [s * (1.67 + .06 * sin(t * PI)) + cos(th) * .17 * end, Y0 + y, -.02 + sin(th) * w * 1.35 * end + .14 * (1 - t)]; };
    sheet(b, ear, 10, 18, (u, v) => { const [x, y, z] = ear(u, v); return tone(x, y, z, .1 + .35 * g(v, .62, .1) * (cos(u * 2 * PI) * s > .5)); });
    // hair drawn back over the ears
    tube(b, [[s * 1.3, Y0 + 12.05, .7], [s * 1.62, Y0 + 11.75, .4], [s * 1.8, Y0 + 11.4, .06], [s * 1.84, Y0 + 10.9, -.04]], .1, mix(stone, dark, .45), { sides: 6 });
  }
  patch(0, 11.86, .11, .11, .05, '#8f8b80', 10);
  for (const [y, r] of [[9.25, 1.06], [9.02, 1.16]]) lathe(b, 0, 0, [[r - .1, Y0 + y - .1], [r, Y0 + y], [r - .1, Y0 + y + .1]], mix(stone, dark, .2), { sides: 28, sz: .92 });
  // Tall drum of the crown, then two square canopies with bells
  const drum = (u, v) => { const a = -PI / 2 + u * 2 * PI, y = 13.1 + v * 2.55, r = 1.14 - .05 * v + .06 * g(v, .06, .05) + .06 * g(v, .95, .05) + .035 * pow(abs(sin(a * 6)), 6) * (v > .12 && v < .9); return [r * cos(a), Y0 + y, r * sin(a)]; };
  sheet(b, drum, 36, 8, (u, v) => { const [x, y, z] = drum(u, v); return tone(x, y, z, .1 + .3 * g(v, .5, .03)); });
  const canopy = (y, w, h, d) => {
    const lift = .14, n = 6, edge = i => (2 * i / n - 1), Y = t => y + lift * t * t; // corners turn up slightly
    for (let q = 0; q < 4; q++) { const R = (x, z) => [[x, z], [-z, x], [-x, -z], [z, -x]][q];
      for (let i = 0; i < n; i++) { const [t0, t1] = [edge(i), edge(i + 1)], P = (t, k, yy) => { const [x, z] = R(t * w * k, w * k); return [x, Y0 + yy, z]; };
        b.pushQuad(WALL, P(t0, 1, Y(t0)), P(t1, 1, Y(t1)), P(t1, 1, Y(t1) + h), P(t0, 1, Y(t0) + h), i % 2 ? stone : pale);
        b.pushQuad(WALL, P(t0, 1, Y(t0) + h), P(t1, 1, Y(t1) + h), P(t1, d, y + h + .22), P(t0, d, y + h + .22), stone);
        b.pushQuad(WALL, P(t1, 1, Y(t1)), P(t0, 1, Y(t0)), P(t0, .3, y - .03), P(t1, .3, y - .03), dark); }
      const [x, z] = R(w * .9, w * .9); tube(b, [[x, Y0 + y + .1, z], [x, Y0 + y - .3, z]], .018, '#3b3a35', { sides: 4 });
      lathe(b, x, z, [[.13, Y0 + y - .66], [.11, Y0 + y - .45], [.03, Y0 + y - .28]], '#4b5a4c', { sides: 8 }); }
  };
  canopy(15.6, 1.7, .26, .45); lathe(b, 0, 0, [[.8, Y0 + 16], [.74, Y0 + 16.72]], stone, { sides: 24 });
  canopy(16.62, 1.02, .22, .36); lathe(b, 0, 0, [[.36, Y0 + 17], [.42, Y0 + 17.1], [.26, Y0 + 17.2], [.3, Y0 + 17.3], [.02, Y0 + 17.45]], pale, { sides: 14 });
  // Hands in front of the chest, the right one with a metal lotus spray
  const hand = (s, x, y, z, up) => {
    tube(b, [[s * 1.3, Y0 + 7, .2], [s * 1.8, Y0 + 6.1, .55], [s * 1.55, Y0 + 5.7, 1.1], [x + s * .42, Y0 + y - (up ? .45 : .02), z - .1]], .4, mix(stone, pale, .4), { sides: 10 });
    sheet(b, (u, v) => { const a = u * 2 * PI, t = -PI / 2 + v * PI; return [x + .36 * cos(a) * cos(t), Y0 + y + .4 * sin(t), z - .2 * sin(a) * cos(t) * -1]; }, 12, 8, pale);
    for (let i = 0; i < 4; i++) { const k = (i - 1.5) * .17; const P = up ? [[x + k, Y0 + y + .2, z + .1], [x + k, Y0 + y + .62, z + .13], [x + k * .9, Y0 + y + .86 - abs(k) * .4, z + .04 + (i === 1) * .16]]
      : [[x - s * .2, Y0 + y + k, z + .12], [x - s * .6, Y0 + y + k, z + .13], [x - s * .85, Y0 + y + k * .9, z + .02]]; tube(b, P, .085, pale, { sides: 6 }); }
    tube(b, [[x - s * .22, Y0 + y - .05, z + .14], [x - s * .4, Y0 + y + .28, z + .24], [x - s * .22, Y0 + y + .5, z + .24]], .09, pale, { sides: 6 });
  };
  hand(-1, -.82, 7.02, 1.62, true); hand(1, .72, 6.1, 1.66, false);
  const iron = '#4a5a4a';
  tube(b, [[-.72, Y0 + 5.9, 1.95], [-.66, Y0 + 7.4, 1.98], [-.95, Y0 + 8.7, 1.92]], .05, iron, { sides: 6 }); tube(b, [[-.67, Y0 + 7.7, 1.98], [-.4, Y0 + 8.2, 1.98]], .03, iron, { sides: 5 });
  for (const [x, y, r] of [[-.95, 8.7, .26], [-.4, 8.2, .16]]) lathe(b, x, 1.95, [[.03, Y0 + y - .06], [r * .8, Y0 + y + .08], [r, Y0 + y + r], [r * .5, Y0 + y + r * 1.3], [.01, Y0 + y + r * 1.6]], iron, { sides: 8 });
  // Feet, natural rock, paving, stone rail
  for (const s of [-1, 1]) { sheet(b, (u, v) => { const a = -PI / 2 + u * 2 * PI, r = cos(v * PI / 2); return [s * .78 + .58 * cos(a) * r, Y0 + .5 * sin(v * PI / 2), 1.35 + .72 * sin(a) * r]; }, 14, 5, pale);
    for (let i = 0; i < 5; i++) sheet(b, (u, v) => { const a = -PI / 2 + u * 2 * PI, r = cos(v * PI / 2); return [s * .78 + (i - 2) * .21 + .11 * cos(a) * r, Y0 + .22 * sin(v * PI / 2), 1.98 - abs(i - 2) * .05 + .2 * sin(a) * r]; }, 8, 3, pale); }
  const rk = mulberry32(3), R = Array.from({ length: 22 }, () => .86 + rk() * .28);
  lathe(b, 0, .2, [[3.15, -4], [3.1, .15], [2.75, .55], [2.45, Y0], [.1, Y0 + .02]], (k, i) => mix('#8d897e', '#6d6a61', R[(i * 3 + k * 5) % 22] * 2 - 1.6), { sides: 22, smooth: false, sx: 1.05 });
  prism(b, rect(-5.2, 5.2, -5.2, 5.2), -5, .16, '#a29e93', { roofHex: '#aaa69a' });
  const post = (x, z) => { box(b, x - .13, x + .13, .1, 1.05, z - .13, z + .13, '#b8b4a8'); addPolyFrustum(b, { cx: x, cz: z, y0: 1.05, y1: 1.25, r0: .13, r1: 0, sides: 6, hex: '#c2beb1' }); };
  for (let q = 0; q < 4; q++) { const T = (x, z) => [[x, z], [-z, x], [-x, -z], [z, -x]][q];
    for (let i = 0; i < 5; i++) { post(...T(-4.9 + i * 1.96, 4.9)); for (const y of [.5, .85]) { const [x0, z0] = T(-4.9 + i * 1.96, 4.9), [x1, z1] = T(-4.9 + (i + 1) * 1.96, 4.9); addStrut(b, [x0, y, z0], [x1, y, z1], .07, '#b0aca0'); } } }
  prism(b, rect(-1, 1, 3.4, 4.3), 0, .75, '#bcb8ab', { roofHex: '#c8c4b7' }); lathe(b, 0, 3.85, [[.2, .75], [.26, 1], [.22, 1.05]], '#5d5648', { sides: 10 });
  await finishSite(b, { group, id: 'nonsan-gwanchoksa-buddha', name: '논산 관촉사 석조미륵보살입상', en: 'Stone Standing Maitreya of Gwanchoksa Temple, Nonsan', gu: '충남 논산시', enGu: 'Nonsan, Chungnam',
    lat: 36.18811, lon: 127.112876, ry: 2.64, town: false, near: 2200, night: .4, footprint: rect(-5.2, 5.2, -5.2, 5.2),
    coll: [[-3.1, 3.1, -3, 3.3, 18.4], [-5.05, 5.05, 4.8, 5, 1.1], [-5.05, 5.05, -5, -4.8, 1.1], [-5.05, -4.85, -5, 5, 1.1], [4.85, 5.05, -5, 5, 1.1]],
    notes: NOTE.buddha });
};

// Walkway hung from two cables along local x: deck, wire rail, hangers. deckY(x) and cableY(x) give the heights.
function hungDeck(b, { x0, x1, w, deckY, cableY, cz = w / 2, step = 4, hang = null, deck = '#8b8d8c', edge = '#5b6064', cable = '#d5d8da', rail = '#c9cdcf', wide = () => 0, lit = null, glass = null, cr = .11 }) {
  const n = round((x1 - x0) / step), X = i => lerp(x0, x1, i / n), half = x => w / 2 + wide(x);
  for (let i = 0; i < n; i++) {
    const a = X(i), c = X(i + 1), ya = deckY(a), yc = deckY(c), ha = half(a), hc = half(c);
    b.pushQuad(WALL, [a, ya, ha], [c, yc, hc], [c, yc, -hc], [a, ya, -ha], i % 2 ? deck : mix(deck, '#000000', .08));
    b.pushQuad(WALL, [a, ya - .3, -ha], [c, yc - .3, -hc], [c, yc - .3, hc], [a, ya - .3, ha], edge);
    if (glass && glass(X(i + .5))) b.pushQuad(GLASS, [a, ya + .03, .45], [c, yc + .03, .45], [c, yc + .03, -.45], [a, ya + .03, -.45], '#6f8f96');
    for (const s of [-1, 1]) {
      const q = [[a, ya - .3, s * ha], [c, yc - .3, s * hc], [c, yc + .06, s * hc], [a, ya + .06, s * ha]]; if (s < 0) q.reverse();
      b.pushQuad(lit ? LIT : WALL, ...q, lit || edge);
      for (const [h, r] of [[1.25, .045], [.82, .02], [.42, .02]]) addStrut(b, [a, ya + h, s * ha], [c, yc + h, s * hc], r, rail);
      addStrut(b, [a, ya, s * ha], [a, ya + 1.25, s * ha], .035, rail);
    }
  }
  const cab = (s, m = n) => tube(b, Array.from({ length: m + 1 }, (_, i) => { const x = lerp(hang?.[0] ?? x0, hang?.[1] ?? x1, i / m); return [x, cableY(x), s * cz]; }), cr, cable, { sides: 6 });
  for (const s of [-1, 1]) { cab(s, 48); for (let i = 0; i <= n; i++) { const x = X(i); if (hang && (x < hang[0] + 3 || x > hang[1] - 3)) continue; addStrut(b, [x, deckY(x), s * half(x)], [x, cableY(x), s * cz], .028, cable); } }
}

// ---- Tapjeong Lake: 600 m footbridge -------------------------------------------------------------------------------
sites['sky-nonsan-tapjeong-bridge'] = async () => {
  const b = createHeritageBuilder({ seed: 6, matteOpts: { rough: .5, metal: .15 }, emissive: [.55, .7, .95] });
  const S = 238, top = 46.5, white = '#d9dcdc', conc = '#a5a49d';
  const deckY = x => (abs(x) < S ? 8.6 + 1.8 * (1 - (x / S) ** 2) : lerp(8.6, 7, (abs(x) - S) / 50)), cableY = x => 12.6 + (top - 1.2 - 12.6) * (x / S) ** 2;
  const garden = x => max(...[-119, 0, 119].map(c => 1.9 * (1 - smooth(8, 14, abs(x - c)))));
  hungDeck(b, { x0: -288, x1: 288, w: 2.2, deckY, cableY, cz: 1.35, step: 4, hang: [-S, S], wide: garden, lit: '#c3ccd0', glass: x => garden(x) > 1.5, cable: '#e3e5e6' });
  for (const s of [-1, 1]) {
    // pylon: two box legs leaning together over the walkway, cross beams, light strips
    const leg = (y, k) => [s * S, y, k * lerp(6.4, 1.35, clamp(y / top, 0, 1))];
    for (const k of [-1, 1]) {
      const W = y => lerp(1.25, .72, clamp(y / top, 0, 1)), n = 8;
      for (let i = 0; i < n; i++) { const y0 = i ? top * i / n : -5, y1 = top * (i + 1) / n, c = (y, i2, j) => { const p = leg(y, k), w = W(y); return [p[0] + i2 * w, y, p[2] + j * w * .8]; };
        for (const [p, q, r2, t] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]]) b.pushQuad(WALL, c(y0, p, q), c(y0, r2, t), c(y1, r2, t), c(y1, p, q), i % 2 ? white : mix(white, '#aab0b4', .25));
        for (const f of [-1, 1]) { const z0 = leg(y0, k)[2], z1 = leg(y1, k)[2], q = [[s * S + f * (W(y0) + .04), max(y0, 9), z0 - .14], [s * S + f * (W(y0) + .04), max(y0, 9), z0 + .14], [s * S + f * (W(y1) + .04), y1, z1 + .14], [s * S + f * (W(y1) + .04), y1, z1 - .14]]; if (y1 > 9.5) b.pushQuad(LIT, ...(f > 0 ? q.reverse() : q), '#b9c6ce'); } }
      prism(b, rect(s * S - 3, s * S + 3, k * 6.4 - 2.6, k * 6.4 + 2.6), -9, 2.4, conc);
    }
    for (const [y, h] of [[6.6, 1.1], [27, .9], [44.6, 1.9]]) { const z = lerp(6.4, 1.35, y / top) + .3; box(b, s * S - .7, s * S + .7, y, y + h, -z, z, white); }
    for (const k of [-1, 1]) {
      addStrut(b, [s * S, top - 1.2, k * 1.35], [s * 287, 8.2, k * 2.6], .16, '#e3e5e6'); addStrut(b, [s * S, top - 1.2, k * 1.35], [s * 287, 8.2, k * 2.2], .1, '#e3e5e6');
      prism(b, rect(s * 288 - 5, s * 288 + 5, k * 4 - 1.9, k * 4 + 1.9), -8, 8.4, conc);
      // wind guys: bowed out below the walkway
      tube(b, Array.from({ length: 25 }, (_, i) => { const t = i / 12 - 1; return [s * S * .5 + t * S * .5, 5.2 + 3.6 * (1 - t * t), k * (1.3 + 5.5 * t * t)]; }), .05, '#c6cacc', { sides: 4 });
    }
    // landing: abutment, gate, ticket kiosk
    prism(b, rect(min(s * 287, s * 298), max(s * 287, s * 298), -6, 6), -10, 6.95, conc, { roofHex: '#b6b1a6' });
    for (const k of [-1, 1]) box(b, s * 296 - .3, s * 296 + .3, 6.9, 10.8, k * 2.6 - .3, k * 2.6 + .3, '#4c5a62');
    box(b, s * 296 - .4, s * 296 + .4, 10.6, 12.1, -3.6, 3.6, '#e2e4e2');
    letters(b, '탑정호 출렁다리', { x: s * 296 + s * .4, y: 10.95, z: 0, h: .82, dir: [0, -s], hex: '#35525f', bucket: LIT, depth: .05 });
    for (const k of [-1, 1]) for (let i = 0; i < 5; i++) addStrut(b, [s * (287.5 + i * 2.5), 6.9, k * 5.8], [s * (287.5 + i * 2.5), 8.1, k * 5.8], .05, white);
    for (const k of [-1, 1]) addStrut(b, [s * 287.5, 8.1, k * 5.8], [s * 297.5, 8.1, k * 5.8], .05, white);
  }
  await finishSite(b, { group, id: 'sky-nonsan-tapjeong-bridge', lines: true, name: '논산 탑정호 출렁다리', en: 'Nonsan Tapjeong Lake Suspension Bridge', gu: '충남 논산시', enGu: 'Nonsan, Chungnam',
    lat: 36.1817, lon: 127.1589, ry: -.899, town: false, near: 2600, night: 1.4, footprint: rect(-298, 298, -9, 9),
    coll: [-1, 1].flatMap(s => [[s * 238 - 3, s * 238 + 3, 3.8, 9, 46], [s * 238 - 3, s * 238 + 3, -9, -3.8, 46]]),
    notes: NOTE.tapjeong });
};

// ---- hanok kit: tiled roofs with real tile rows, timber bodies by the bay ---------------------------------------------
// A view of the builder turned by a (radians, like meta.ry) and moved to x, y, z.
function turned(b, x, z, a = 0, y = 0) {
  const c = cos(a), s = sin(a), P = p => [x + p[0] * c + p[2] * s, p[1] + y, z - p[0] * s + p[2] * c], N = n => n && [n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c];
  return { ...b, pushQuad: (k, p, q, r, t, h, n) => b.pushQuad(k, P(p), P(q), P(r), P(t), h, N(n)), pushTri: (k, p, q, r, h, n) => b.pushTri(k, P(p), P(q), P(r), h, N(n)),
    pushIndexedMesh: (k, v, n, col, i) => b.pushIndexedMesh(k, v.map(P), n.map(N), col, i) };
}
// Tiled roof, ridge along x. hx, hz = half size at the eaves, rx = half ridge (rx = hx gives a plain gable roof),
// y = eave height in the middle, h = rise. wx, wz = half size of the walls below, for the soffit.
function tileRoof(b, { cx = 0, cz = 0, hx, hz, rx = hx, y, h, lift = .5, gs = .42, wx = hx - 1, wz = hz - 1, rib = .62, segs = 3, tiles = ['#4a4e53', '#575b60'], ridge = '#3b3f44', timber = '#6b4d36', gable = '#c9bfae', rafter = .62, ceil = true, under = '#77604a' }) {
  const hip = rx < hx - .01, G = hip ? gs : 1, prof = t => h * pow(1 - t, 1.32), sOf = ax => (hip ? G + (1 - G) * (ax - rx) / (hx - rx) : 1);
  const yF = (x, z) => { const t = abs(z) / hz; return y + prof(t) + lift * t * t * (abs(x) / hx) ** 4 + (hip ? 0 : lift * .5 * (abs(x) / hx) ** 4); };
  const yS = (x, z) => { const t = max(1e-4, sOf(abs(x))); return y + prof(t) + lift * t * t * (abs(x) / hx) ** 4 * min(1, abs(z) / (hz * t)) ** 4; };
  const V = (x, yy, z) => [cx + x, yy, cz + z], q = (a, c, d, e, hex) => b.pushQuad(WALL, a, c, d, e, hex);
  // one tile row from (u, t0) to t1 on a face; f(u, t) gives the point, side = which way the face looks
  const rows = (W, f, start) => { const n = max(2, round(2 * W / rib)), w = 2 * W / n;
    for (let i = 0; i < n; i++) { const u0 = -W + i * w, u1 = u0 + w, um = u0 + w * .5, uk = u0 + w * .78;
      for (let k = 0; k < segs; k++) { const T = u => lerp(min(.995, start(u)), 1, k / segs), T1 = u => lerp(min(.995, start(u)), 1, (k + 1) / segs), up = (p, d) => [p[0], p[1] + d, p[2]];
        const a = f(u0, T1(u0)), c = f(um, T1(um)), d = f(um, T(um)), e = f(u0, T(u0)), r0 = up(f(uk, T(uk)), .09), r1 = up(f(uk, T1(uk)), .09), g0 = f(u1, T(u1)), g1 = f(u1, T1(u1));
        q(a, c, d, e, tiles[0]); q(c, r1, r0, d, tiles[1]); q(r1, g1, g0, r0, tiles[0]); } } };
  const F = x => (abs(x) <= rx ? 0 : sOf(abs(x))), S = z => max(G, abs(z) / hz);
  rows(hx, (x, t) => V(x, yF(x, t * hz), t * hz), F); rows(hx, (x, t) => V(-x, yF(x, t * hz), -t * hz), F);
  if (hip) for (const s of [1, -1]) rows(hz, (z, t) => { const x = rx + (t - G) / (1 - G) * (hx - rx); return V(s * x, yS(x, z), -s * z); }, S);
  const R = (p0, p1, r = .16) => addStrut(b, p0, p1, r, ridge), yG = y + prof(G);
  for (const s of [1, -1]) {
    const gx = hip ? rx - .12 : hx - .35, n = 6, zz = i => lerp(-G * hz, G * hz, i / n), top = z => yF(gx, z) - .04, foot = hip ? yG - .05 : y - .25;
    for (let i = 0; i < n; i++) { const [z0, z1] = [zz(i), zz(i + 1)], p = [V(s * gx, foot, z1), V(s * gx, foot, z0), V(s * gx, top(z0), z0), V(s * gx, top(z1), z1)]; q(...(s > 0 ? p : p.reverse()), gable);
      const o = s * (hip ? rx + .1 : hx), e = [V(o, yF(rx, z1) - .34, z1), V(o, yF(rx, z0) - .34, z0), V(o, yF(rx, z0), z0), V(o, yF(rx, z1), z1)]; q(...(s > 0 ? e : e.reverse()), timber);
      R(V(s * (rx - .2), yF(rx, z0) + .1, z0), V(s * (rx - .2), yF(rx, z1) + .1, z1), .13); }
    if (hip) for (const k of [1, -1]) for (let i = 0; i < 3; i++) { const P = t => { const T = lerp(G, 1, t); return V(s * (rx + t * (hx - rx)), yF(rx + t * (hx - rx), T * hz) + .12, k * T * hz); }; R(P(i / 3), P((i + 1) / 3), .14); }
  }
  // main ridge, its light mortar line, raised ends
  const nr = 6; for (let i = 0; i < nr; i++) { const x0 = lerp(-rx, rx, i / nr), x1 = lerp(-rx, rx, (i + 1) / nr), Y = x => yF(x, 0) + .28 * (abs(x) / rx) ** 3; for (const k of [1, -1]) { const p = (x, d, z) => V(x, Y(x) + d, k * z), e = (a, c) => { const m = [p(x0, a[0], a[1]), p(x1, a[0], a[1]), p(x1, c[0], c[1]), p(x0, c[0], c[1])]; q(...(k > 0 ? m : m.reverse()), a[2]); }; e([-.1, .2, ridge], [.16, .2]); e([.16, .2, '#a7a397'], [.22, .2]); e([.22, .2, ridge], [.46, .16]); e([.46, .16, ridge], [.52, 0]); } }
  for (const s of [1, -1]) box(b, cx + s * (rx - .02) - .1, cx + s * (rx - .02) + .1, yF(rx, 0) + .1, yF(rx, 0) + .98, cz - .22, cz + .22, ridge);
  // eaves: tile ends, soffit up to the walls, rafters
  const edge = (P0, Pi, L) => { const n = max(4, round(L / 1.6)); for (let i = 0; i < n; i++) { const a = P0(i / n), c = P0((i + 1) / n), d = Pi((i + 1) / n), e = Pi(i / n), dn = (p, v) => [p[0], p[1] - v, p[2]]; q(dn(a, .13), dn(c, .13), c, a, ridge); q(dn(a, .3), dn(c, .3), dn(c, .13), dn(a, .13), timber); q(dn(c, .3), dn(a, .3), e, d, under); }
    if (rafter) { const m = round(L / rafter); for (let i = 0; i <= m; i++) { const a = P0(i / m), c = Pi(i / m); addStrut(b, [lerp(a[0], c[0], .06), a[1] - .36, lerp(a[2], c[2], .06)], [c[0], c[1] - .07, c[2]], .06, timber); } } };
  const inner = y + min(.55, prof(1 - 1 / hz) * .6);
  for (const s of [1, -1]) { edge(t => { const x = lerp(-hx, hx, t) * s; return V(x, yF(x, hz), s * hz); }, t => V(lerp(-wx, wx, t) * s, inner, s * wz), 2 * hx);
    if (hip) edge(t => { const z = lerp(hz, -hz, t) * s; return V(s * hx, yS(hx, z), z); }, t => V(s * wx, inner, lerp(wz, -wz, t) * s), 2 * hz); }
  if (ceil) b.pushQuad(WALL, V(-wx, inner, -wz), V(wx, inner, -wz), V(wx, inner, wz), V(-wx, inner, wz), under);
  return inner;
}
// Timber body: posts, beams and one filling a bay on each side. Codes: d paper doors, w window over plaster, p plaster, k planks, o open, r open with a railing, s stone wall under a small window.
function timberHall(b, { cx = 0, cz = 0, X, Z, y, h, f = '', r = '', bk = '', l = '', wood = '#75563d', plaster = '#e3dccd', round = false, post = .13, paper = '#e6dfcb', beam = wood, lit = .5 }) {
  const x0 = X[0], x1 = X.at(-1), z0 = Z[0], z1 = Z.at(-1), V = (x, z) => [cx + x, cz + z];
  const side = (A, code) => { for (let i = 0; i + 1 < A.length; i++) {
    const F = wallFrame(A[i], A[i + 1]), c = code[i] || 'p', L = F.L, k = b.rng() < lit ? LIT : WALL, bar = (u0, u1, a, e, d = .03, hx = wood) => pane(b, F, u0, u1, a, e, d, hx);
    if (c === 'o') continue;
    if (c === 'r') { rib(b, F, 0, L, y + .62, y + .72, -.05, .05, wood); rib(b, F, 0, L, y, y + .14, -.05, .05, wood); for (let j = 1; j < 5; j++) rib(b, F, L * j / 5 - .035, L * j / 5 + .035, y + .14, y + .62, -.03, .03, wood, { under: false }); continue; }
    pane(b, F, 0, L, y, y + h, -.02, c === 'k' ? '#7d6046' : plaster);
    if (c === 'k') { for (let j = 1; j < 6; j++) bar(L * j / 6 - .015, L * j / 6 + .015, y, y + h, 0, '#5b4331'); bar(0, L, y + h * .45, y + h * .45 + .12); }
    if (c === 's') { pane(b, F, 0, L, y - .1, y + h * .5, .05, '#a29b8c'); bar(0, L, y + h * .5, y + h * .5 + .1, .06); bar(L * .3 - .06, L * .7 + .06, y + h * .56, y + h * .86, .02); pane(b, F, L * .3, L * .7, y + h * .58, y + h * .84, .04, paper, k); }
    if (c === 'p') { bar(0, L, y + h * .42, y + h * .42 + .11); bar(0, L, y, y + .13); }
    if (c === 'w' || c === 'd') { const a = c === 'd' ? y + .3 : y + .75, e = y + h - .42, m = L * (c === 'd' ? .1 : .24), n = c === 'd' ? 4 : 2, w = (L - 2 * m) / n; bar(m - .08, L - m + .08, a - .08, e + .08, .02); if (c === 'w') bar(0, L, a - .2, a - .08);
      for (let j = 0; j < n; j++) { const u = m + j * w; pane(b, F, u + .05, u + w - .05, a + .03, e - .03, .045, paper, k); for (const t of [.25, .5, .75]) bar(u + .05, u + w - .05, lerp(a, e, t) - .015, lerp(a, e, t) + .015, .06); bar(u + w / 2 - .015, u + w / 2 + .015, a, e, .06); } }
  } };
  const row = (P, Q, A) => A.map(P);
  side([...X].map(x => V(x, z1)).reverse(), [...f].reverse().join('')); side(X.map(x => V(x, z0)), bk);
  side(Z.map(z => V(x1, z)), [...r].reverse().join('')); side([...Z].reverse().map(z => V(x0, z)), [...l].reverse().join(''));
  const P = new Map(); for (const x of X) for (const z of [z0, z1]) P.set(x + ',' + z, [x, z]); for (const z of Z) for (const x of [x0, x1]) P.set(x + ',' + z, [x, z]);
  for (const [x, z] of P.values()) round ? lathe(b, cx + x, cz + z, [[post, y - .3], [post * .92, y + h]], wood, { sides: 8 }) : box(b, cx + x - post, cx + x + post, y - .3, y + h, cz + z - post, cz + z + post, wood);
  for (const z of [z0, z1]) box(b, cx + x0 - post, cx + x1 + post, y + h - .26, y + h + .04, cz + z - post - .02, cz + z + post + .02, beam); for (const x of [x0, x1]) box(b, cx + x - post - .02, cx + x + post + .02, y + h - .26, y + h + .04, cz + z0, cz + z1, beam);
}
const span = (a, c, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, c, i / n));

// ---- Chungcheong naval headquarters, Ocheon: Yeongbojeong pavilion on the harbour bluff ------------------------------
sites['boryeong-chungcheong-suyeongseong'] = async () => {
  const b = createHeritageBuilder({ seed: 8, matteOpts: { rough: .8, metal: 0 } });
  const X = span(-7.35, 7.35, 6), Z = span(-4.7, 4.7, 4), red = '#7d3a2b', green = '#3f6a58', fl = 1.55;
  addStonePodium(b, { halfX: 8.4, halfZ: 5.7, height: .8, skirtDepth: 9, stairs: [{ side: 'S', offset: 0, width: 3, steps: 5, run: 1.6 }, { side: 'N', offset: 0, width: 3, steps: 5, run: 1.6 }] });
  // raised plank floor on short posts, railing all round, open in the middle bays front and back
  box(b, -8, 8, fl - .2, fl, -5.35, 5.35, '#86684b', WALL); b.pushQuad(WALL, [-8, fl - .2, -5.35], [8, fl - .2, -5.35], [8, fl - .2, 5.35], [-8, fl - .2, 5.35], '#4c3a2b');
  for (const x of X) for (const z of Z) { box(b, x - .2, x + .2, .75, fl - .2, z - .2, z + .2, '#a9a397'); if (abs(x) > 7 || abs(z) > 4.5 || (abs(z) > 2 && abs(x) > 4.5)) lathe(b, x, z, [[.21, fl - .1], [.2, fl + 1.5], [.17, fl + 3.3]], red, { sides: 10 }); }
  const rail = (x0, z0, x1, z1) => { const F = wallFrame([x0, z0], [x1, z1]), n = round(F.L / .6); for (const [a, c, d] of [[.02, .16, .06], [.4, .46, .05], [.8, .9, .07]]) { rib(b, F, 0, F.L, fl + a, fl + c, -d, d, red); pane(b, wallFrame([x1, z1], [x0, z0]), 0, F.L, fl + a, fl + c, d, red); } for (let i = 0; i <= n; i++) { const u = F.L * i / n; addStrut(b, F.at(u, fl, 0), F.at(u, fl + .84, .12), .04, i % 2 ? green : red); } };
  for (const s of [-1, 1]) { rail(-1.4 * s, s * -5.2, -7.9 * s * -1, s * -5.2); rail(7.9 * s, s * 5.2, 1.4 * s, s * 5.2); rail(s * 7.9, -s * 5.2, s * 7.9, s * 5.2); }
  for (const s of [-1, 1]) box(b, s > 0 ? 5 : -7.9, s > 0 ? 7.9 : -5, fl, fl, 0, 0, red);
  // painted lintels and bracket band
  const yb = fl + 3.1; for (const [a, c, o, hex] of [[0, .32, .14, green], [.32, .44, .22, red], [.44, .8, .1, '#5a4a3a'], [.8, .95, .24, '#b98f4b']]) for (const s of [-1, 1]) { box(b, -7.35 - o, 7.35 + o, yb + a, yb + c, s * 4.7 - o, s * 4.7 + o, hex, WALL, { bottom: true }); box(b, s * 7.35 - o, s * 7.35 + o, yb + a, yb + c, -4.7, 4.7, hex); b.pushQuad(WALL, [-7.35 - o, yb + a, s * 4.7 - o], [7.35 + o, yb + a, s * 4.7 - o], [7.35 + o, yb + a, s * 4.7 + o], [-7.35 - o, yb + a, s * 4.7 + o], hex); }
  for (let i = 0; i <= 12; i++) for (const s of [-1, 1]) box(b, -7.35 + i * 1.225 - .13, -7.35 + i * 1.225 + .13, yb + .44, yb + .8, min(s * 4.75, s * 5.15), max(s * 4.75, s * 5.15), i % 2 ? '#8f4636' : '#4d7a66');
  for (let i = 0; i <= 8; i++) for (const s of [-1, 1]) box(b, min(s * 7.4, s * 7.8), max(s * 7.4, s * 7.8), yb + .44, yb + .8, -4.7 + i * 1.175 - .13, -4.7 + i * 1.175 + .13, i % 2 ? '#8f4636' : '#4d7a66');
  tileRoof(b, { hx: 9.15, hz: 6.5, rx: 5.5, y: yb + .95, h: 3.5, lift: .85, wx: 7.5, wz: 4.85, timber: '#5e7a68', under: '#6e5a45', gable: '#9d4b3a' });
  box(b, -1.5, 1.5, yb - .25, yb + .65, 5.2, 5.32, '#262421'); letters(b, '영보정', { y: yb - .1, z: 5.32, h: .6, hex: '#e6e0cc', depth: .03 });
  b.pushQuad(LIT, [-6.8, yb - .03, -.3], [6.8, yb - .03, -.3], [6.8, yb - .03, .3], [-6.8, yb - .03, .3], '#d9c79a');
  await finishSite(b, { group, id: 'boryeong-chungcheong-suyeongseong', name: '보령 충청수영성 영보정', en: 'Yeongbojeong Pavilion, Chungcheong Naval Fortress, Boryeong', gu: '충남 보령시', enGu: 'Boryeong, Chungnam',
    lat: 36.439866, lon: 126.523025, ry: -PI / 2, town: false, near: 2000, night: 1.1, footprint: rect(-9.4, 9.4, -6.8, 6.8), yOff: 0,
    coll: [[-8.4, 8.4, -5.7, 5.7, .8], ...[-1, 1].map(s => [s * 7.9 - .1, s * 7.9 + .1, -5.3, 5.3, 2.5]), ...[-1, 1].flatMap(s => [[-7.9, -1.4, s * 5.2 - .1, s * 5.2 + .1, 2.5], [1.4, 7.9, s * 5.2 - .1, s * 5.2 + .1, 2.5]])],
    notes: NOTE.yeongbo });
};

// ---- Cheonjang Lake, Cheongyang: 207 m footbridge that starts through a 16 m chilli pepper pylon ----------------------
sites['sky-cheongyang-cheonjang-bridge'] = async () => {
  const b = createHeritageBuilder({ seed: 9, matteOpts: { rough: .45, metal: .08 }, emissive: [.8, .5, .34] });
  const E = 103.5, W0 = -103.5, PX = 82, WX = -96, deckY = x => lerp(11, 3.2, (x - W0) / (E - W0)) - 1.6 * sin(PI * (x - W0) / (E - W0));
  const top = deckY(PX) + 13.2, wTop = deckY(WX) + 8, cableY = x => { const t = (x - WX) / (PX - WX); return lerp(wTop, top, t) - (14.6) * 4 * t * (1 - t) * .72; };
  hungDeck(b, { x0: W0, x1: E, w: 1.5, deckY, cableY: x => max(cableY(x), deckY(x) + 1.5), cz: 1.05, step: 3, hang: [WX, PX], deck: '#8a8c86', cable: '#c9ccce', edge: '#7a4038', rail: '#b9bdbf', cr: .09, lit: '#c9a890' });
  const conc = '#a3a198', red = '#b3281f', deep = '#8e1b17', green = '#4c7a37';
  // Peppers: fat shoulder under a green cap, tapering to a bent tip that touches the pier
  const y0 = deckY(PX);
  for (const k of [-1, 1]) {
    const spine = v => { const y = lerp(y0 - 3.6, y0 + 12.3, v); return [PX + .35 * sin(v * 5), y, k * (3.7 - 2.1 * v ** 1.6 + .9 * (1 - v) ** 3)]; }, R = v => 1.28 * pow(sin(PI * min(1, .06 + v * .62)), .75) * (v > .9 ? sqrt(max(0, 1 - ((v - .9) / .12) ** 2)) : 1);
    sheet(b, (u, v) => { const a = -u * 2 * PI, c = spine(v), r = R(v) * (1 + .05 * cos(a * 4 + v * 5)); return [c[0] - r * cos(a), c[1], c[2] - r * sin(a) * 1]; }, 20, 28, (u, v) => mix(red, deep, .35 + .35 * cos(u * 2 * PI * 4 + v * 5)));
    const T = spine(1); lathe(b, T[0], T[2], [[1.12, T[1] - .75], [1.24, T[1] - .3], [.95, T[1] + .12], [.4, T[1] + .4], [.28, T[1] + .7]], green, { sides: 14 });
    tube(b, [[T[0], T[1] + .5, T[2]], [T[0], T[1] + 1.5, T[2] - k * .05], [T[0] + .1, T[1] + 2.5, T[2] - k * .5], [T[0] + .3, T[1] + 2.9, T[2] - k * 1.1]], .24, '#5b8240', { sides: 8 });
    prism(b, rect(PX - 1.9, PX + 1.9, k * 4.4 - 1.6, k * 4.4 + 1.6), -11, y0 - 2.6, conc);
    for (const [dy, r] of [[-1.2, 1.3]]) addStrut(b, [PX, top, k * 1.05], [E + 5, 2.6, k * 2.2], .1, '#c9ccce');
    // goji berries on leafy stalks between the peppers
    for (const [dy, dz, r] of [[10.3, .55, .42], [9.5, 1.05, .36], [11.1, .95, .34]]) { lathe(b, PX, k * dz, [[.02, y0 + dy - r * 1.5], [r * .75, y0 + dy - r * .9], [r, y0 + dy], [r * .7, y0 + dy + r * .95], [.05, y0 + dy + r * 1.3]], '#d2472c', { sides: 10 }); tube(b, [[PX, y0 + dy + r * 1.2, k * dz], [PX, y0 + 12.4, k * .5]], .05, green, { sides: 5 }); }
    for (const sx of [-1, 1]) sheet(b, (u, v) => [PX + sx * (.2 + 1.3 * v), y0 + 12.4 + .9 * v - .7 * v * v, k * .5 + (u - .5) * 1.1 * sin(PI * min(1, v + .08)) * 1], 3, 4, green, { thick: .04 });
  }
  box(b, PX - .3, PX + .3, y0 + 7.6, y0 + 8.2, -2.8, 2.8, '#8d9294'); box(b, PX - .5, PX + .5, y0 - 1.1, y0 - .35, -3.9, 3.9, '#8d9294');
  box(b, PX + .9, PX + 1.08, y0 + 4.5, y0 + 5.4, -2.2, 2.2, '#e6e1d3'); letters(b, '천장호 출렁다리', { x: PX + 1.08, y: y0 + 4.74, z: 0, h: .42, dir: [0, -1], hex: '#8e1b17', bucket: LIT, depth: .04 });
  // far pylon: plain steel portal, anchor block
  const yw = deckY(WX); for (const k of [-1, 1]) { box(b, WX - .3, WX + .3, yw - 12, yw + 8.2, k * 1.45 - .28, k * 1.45 + .28, red); prism(b, rect(WX - 1.2, WX + 1.2, k * 1.9 - .9, k * 1.9 + .9), -10, yw - 1, conc); addStrut(b, [WX, wTop, k * 1.05], [W0 - 6, 10.6, k * 2], .09, '#c9ccce'); }
  for (const y of [4.2, 7.6]) box(b, WX - .28, WX + .28, yw + y, yw + y + .5, -1.6, 1.6, red);
  prism(b, rect(W0 - 8, W0, -3, 3), -6, 10.98, conc, { roofHex: '#b3ad9f' });
  // near landing: abutment with steps down to the lakeside path
  prism(b, rect(E, E + 8, -3.2, 3.2), -12, 3.18, conc, { roofHex: '#b3ad9f' });
  stairs(turned(b, E + 8, 0, PI / 2), -2.2, 2.2, 0, -4.6, 3.18, '#aaa69b', { n: 44, tread: .3 }); for (const k of [-1, 1]) { prism(b, rect(E + 8, E + 21.4, k * 2.4 - .2, k * 2.4 + .2), -12, (x, z) => lerp(4.1, -3.6, (x - E - 8) / 13.4), conc); b.pushQuad(WALL, [E + 8, 4.1, k * 2.4 + .2], [E + 21.4, -3.6, k * 2.4 + .2], [E + 21.4, -3.6, k * 2.4 - .2], [E + 8, 4.1, k * 2.4 - .2], '#bdb9ad');
    addStrut(b, [E, 4.4, k * 3], [E + 8, 4.4, k * 3], .05, '#b9bdbf'); for (let i = 0; i < 5; i++) addStrut(b, [E + i * 2, 3.1, k * 3], [E + i * 2, 4.4, k * 3], .04, '#b9bdbf'); }
  prism(b, rect(E + 8, E + 21.2, -2.2, 2.2), -12, -4.62, conc);
  await finishSite(b, { group, id: 'sky-cheongyang-cheonjang-bridge', lines: true, name: '청양 천장호 출렁다리', en: 'Cheongyang Cheonjang Lake Suspension Bridge', gu: '충남 청양군', enGu: 'Cheongyang, Chungnam',
    lat: 36.414625, lon: 126.915965, ry: -.5567, town: false, near: 2200, night: .9, footprint: rect(-112, 125, -6, 6), coll: [[80.2, 83.8, 2.4, 6, 20], [80.2, 83.8, -6, -2.4, 20], [-97.2, -94.8, 1, 2.8, 18], [-97.2, -94.8, -2.8, -1, 18]], notes: NOTE.cheonjang });
};

// Raw ground at local x, z relative to the origin of a site, for parts that stand on a slope.
function slopeOf(lat, lon, ry) { const [X, Z] = latLonToXZ(lat, lon), h0 = groundAt([[X, Z]], false)[0]; return (x, z) => { const [a, c] = toWorld(x, z, ry); return groundAt([[X + a, Z + c]], false)[0] - h0; }; }

// ---- Myeongjae old house, Nonsan -----------------------------------------------------------------------------------
sites['folk-nonsan-myeongjae-gotaek'] = async () => {
  const b = createHeritageBuilder({ seed: 10, matteOpts: { rough: .88, metal: 0 }, emissive: [.8, .55, .28] }), lat = 36.282198, lon = 127.131195, ry = -.1227, G = slopeOf(lat, lon, ry);
  const stone = '#a59f92', cap = '#b8b2a5', R = { rib: 1, segs: 2, rafter: 1.4 };
  const plinth = (B, x0, x1, z0, z1, y, d = 5) => { prism(B, rect(x0, x1, z0, z1), y - d, y - .16, stone, { top: false }); prism(B, rect(x0 - .08, x1 + .08, z0 - .08, z1 + .08), y - .16, y, cap); };
  // Inner house: U round a court, closed by the gate wing
  plinth(b, -10.2, 10.2, -7, -2.2, .7); for (const s of [-1, 1]) plinth(b, s > 0 ? 6.1 : -10.2, s > 0 ? 10.2 : -6.1, -2.2, 3.1, .55); plinth(b, -10.4, 10.4, 3.9, 7.2, .35);
  timberHall(b, { X: span(-9.6, 9.6, 8), Z: span(-6.3, -2.9, 2), y: .75, h: 2.55, f: 'dpoooopd', bk: 'swkkkkws', l: 'pw', r: 'wp' });
  tileRoof(b, { cz: -4.6, hx: 10.75, hz: 2.95, rx: 9.2, y: 3.3, h: 2.1, lift: .3, wx: 9.6, wz: 1.7, ...R });
  for (const s of [-1, 1]) { const B = turned(b, s * 8.2, .4, PI / 2); timberHall(B, { X: span(-2.4, 2.9, 2), Z: [-1.5, 1.5], y: .6, h: 2.25, f: s > 0 ? 'pw' : 'dd', bk: s > 0 ? 'dd' : 'wp', l: 'p', r: 'p' }); tileRoof(B, { cx: .3, hx: 3.5, hz: 2.3, y: 2.95, h: 1.6, lift: .15, wx: 2.9, wz: 1.5, ...R }); }
  timberHall(b, { X: [-9.8, -7.5, -5.2, -2.9, -.6, 1.9, 4.5, 7.1, 9.8], Z: [4.4, 6.6], y: .4, h: 2.3, f: 'swpp', bk: 'pwppoppw' });
  for (const [x0, x1, c] of [[2.05, 4.35, 'x'], [4.6, 7, 'w'], [7.2, 9.7, 's']]) if (c !== 'x') { box(b, x0, x1, .4, 1.5, 6.5, 6.68, '#a29b8c'); }
  tileRoof(b, { cz: 5.5, hx: 10.6, hz: 2.1, y: 2.75, h: 1.45, lift: .18, wx: 9.8, wz: 1.1, ...R });
  // the gate, two plank leaves standing open, and a screen wall behind it
  for (const x of [-2.85, -.65]) box(b, x < -2 ? -2.95 : -.72, x < -2 ? -2.85 : -.6, .4, 2.5, 5, 6.5, '#6a4c35'); box(b, -2.9, -.6, .35, .5, 6.4, 6.7, '#5e432f');
  // Men's hall on its own high base to the south-east, raised open room at the west corner
  const B = turned(b, 7.2, 14.4), gy = .1; plinth(B, -6.4, 6.2, -3.3, 3.2, gy + .55, 6); plinth(B, -5.9, 5.8, -2.9, 2.75, gy + 1.15);
  stairs(B, -.6, 1.4, 3.2, gy - .3, gy + 1.15, cap, { n: 6, tread: .3 });
  const X = [-5.3, -2.7, -.5, 1.7, 3.9, 5.2];
  timberHall(B, { X, Z: [-2.3, .1, 2.2], y: gy + 1.4, h: 2.65, f: 'dodop', bk: 'wdkkp', l: 'dd', r: 'wo', wood: '#6d5039' });
  for (const [x0, x1] of [[-2.7, -.5], [1.7, 3.9]]) { box(B, x0, x1, gy + 1.2, gy + 1.42, 0, 2.2, '#8b6a4b'); }
  box(B, -5.6, -2.7, gy + 1.15, gy + 1.4, 2.2, 3.1, '#8b6a4b'); { const f = wallFrame([-2.7, 3.1], [-5.6, 3.1]); rib(B, f, 0, 2.9, gy + 1.95, gy + 2.05, -.06, .06, '#6d5039'); for (let i = 0; i < 6; i++) rib(B, f, i * .57, i * .57 + .06, gy + 1.4, gy + 1.95, -.04, .04, '#6d5039'); }
  tileRoof(B, { hx: 6.8, hz: 3.75, rx: 4.5, y: gy + 4.1, h: 2.35, lift: .55, wx: 5.3, wz: 2.25, segs: 3, rib: .75, rafter: .7 });
  box(B, -.45, 1.65, gy + 3.62, gy + 4.05, 2.36, 2.44, '#2b2825');
  // Store house along the west side, not quite parallel, eaves almost touching the inner house
  { const C = turned(b, -15.3, 2.4, PI / 2 - .073); plinth(C, -6.6, 6.6, -1.9, 1.9, .3); timberHall(C, { X: span(-6.2, 6.2, 5), Z: [-1.5, 1.5], y: .35, h: 2.1, f: 'ppppp', bk: 'kkkks', l: 's', r: 's' }); tileRoof(C, { hx: 6.95, hz: 2.45, y: 2.55, h: 1.5, lift: .18, wx: 6.2, wz: 1.5, ...R }); }
  // Family shrine on the higher ground behind, inside its own wall
  { const y = G(18, -17) + .2, C = turned(b, 18, -17.5, 0, y); plinth(C, -3.6, 3.6, -2.3, 2.3, .6, 7); timberHall(C, { X: span(-3, 3, 3), Z: [-1.7, .6, 1.7], y: .6, h: 2.4, f: 'ddd', bk: 'ppp', l: 'pp', r: 'pp', wood: '#6e3b2b' }); tileRoof(C, { hx: 4, hz: 2.7, y: 3.05, h: 1.75, lift: .2, wx: 3, wz: 1.7, ...R });
    for (const [x0, z0, x1, z1] of [[-6, 4.6, -1.1, 4.6], [1.1, 4.6, 6, 4.6], [6, 4.6, 6, -4], [6, -4, -6, -4], [-6, -4, -6, 4.6]]) addStoneWall(C, { x0, z0, x1, z1, height: 1.7, thick: .4, skirtDepth: 6 });
    tileRoof(C, { cz: 4.6, hx: 1.6, hz: .95, y: 2.35, h: .75, lift: .12, wx: 1.1, wz: .3, rib: .9, segs: 1, rafter: 0 }); for (const s of [-1, 1]) box(C, s * 1.1 - .13, s * 1.1 + .13, -4, 2.45, 4.45, 4.75, '#6e3b2b'); }
  // Rows of sauce jars on terraces up the east slope, under old zelkovas
  const rj = mulberry32(12), tones = ['#4a372d', '#553d30', '#5d4537', '#43352f'];
  const nR = 8, nJ = 17; for (let i = 0; i < nR; i++) { const x = 21.5 + i * 1.5, z0 = -1.5, z1 = z0 + nJ * 1.16, g = max(G(x, z0), G(x, (z0 + z1) / 2), G(x, z1)) + .12;
    prism(b, rect(x - .74, x + .74, z0 - .7, z1 - .4), g - 5, g, '#968f80', { roofHex: '#aaa08c' });
    for (let j = 0; j < nJ; j++) { const k = .78 + .34 * rj(), R0 = .4 * k, H = .86 * k, z = z0 + j * 1.16, t = tones[floor(rj() * 4)]; lathe(b, x, z, [[R0 * .6, g], [R0 * 1.02, g + H * .62], [R0 * .72, g + H], [R0 * .84, g + H + .03], [.04, g + H + .15]], [t, t, '#3a2d27', '#5f4a3c'], { sides: 6 }); } }
  addZelkovaTree(b, { x: 36.5, z: 1, y: G(36.5, 1) - .3, scale: 2.1, seed: 4, detail: 'low' }); addZelkovaTree(b, { x: 36, z: 17, y: G(36, 17) - .3, scale: 1.7, seed: 7, detail: 'low' });
  await finishSite(b, { group, id: 'folk-nonsan-myeongjae-gotaek', name: '논산 명재고택', en: 'Nonsan Myeongjae Historic House', gu: '충남 논산시', enGu: 'Nonsan, Chungnam', lat, lon, ry, town: false, near: 1800, night: 1,
    footprint: [[-18.8, -8], [-12, -8], [11, -8], [11, -22], [25, -22], [25, -12.5], [40, -4], [40, 20], [20.5, 20], [15, 19.6], [0, 19.6], [-1, 10], [-18.9, 10]],
    coll: [[-10.2, 10.2, -7, -2.2, 5.6], [-10.2, -6.1, -2.2, 3.1, 4.6], [6.1, 10.2, -2.2, 3.1, 4.6], [-10.4, -3, 4.2, 6.8, 4.3], [-.5, 10.4, 4.2, 6.8, 4.3], [1.3, 13, 11.5, 17.2, 6.7], { pts: [-17.6, 8.8, -13.8, 9.1, -13, -4.1, -16.8, -4.4], h: 4.2 }, [12, 24, -21.6, -21.2, 5], [14.4, 21.6, -19.8, -15.2, 8], [20.7, 32.8, -2.2, 17.7, 1.6]], notes: NOTE.myeongjae });
};

// ---- The arched west gate of the same fortress: rubble wall with a dressed granite arch, no gatehouse on top ----------
sites['boryeong-suyeongseong-west-gate'] = async () => {
  const b = createHeritageBuilder({ seed: 14, matteOpts: { rough: .95, metal: 0 } }), lat = 36.43929, lon = 126.52205, ry = -PI / 2 + .3, G = slopeOf(lat, lon, ry);
  const r0 = mulberry32(21), L = 13, T = 1.9, aw = 1.5, spring = 1.75, ht = x => 4.7 - .9 * smooth(6, 13, abs(x)), y0 = -7, tones = ['#8f897c', '#a29b8d', '#7f796d', '#b0a999', '#989284', '#867e6e'];
  const arch = x => (abs(x) >= aw ? 0 : spring + sqrt(aw * aw - x * x)), in2 = (x, y, m = 0) => abs(x) < aw + m && y < spring + sqrt(max(0, (aw + m) ** 2 - x * x));
  for (const s of [1, -1]) {
    // backing wall with the opening cut out
    const N = 26, X = [...span(-L, -aw, 9), ...span(-aw, aw, 14).slice(1), ...span(aw, L, 9).slice(1)];
    for (let i = 0; i + 1 < X.length; i++) { const [a, c] = [X[i], X[i + 1]], hole = abs((a + c) / 2) < aw, bt = y => T + .32 * (1 - clamp(y / 4.7, 0, 1)), q = [[a, hole ? arch(a) : y0, 0], [c, hole ? arch(c) : y0, 0], [c, ht(c), 0], [a, ht(a), 0]].map(([x, y]) => [x, y, s * bt(y)]); b.pushQuad(WALL, ...(s > 0 ? q : q.reverse()), '#6c665b'); }
    // fitted stones, bigger below
    let y = -2.2; while (y < 4.5) { const hh = lerp(.62, .34, clamp((y + 1) / 5, 0, 1)) * (.9 + .2 * r0()); let x = -L; while (x < L - .15) { const w = min(L - x, hh * (1.1 + 1.1 * r0())), c = x + w / 2, top = min(y + hh, ht(c) - .12); if (top > y + .12 && !in2(c, y + hh * .3, .42 + w * .3) && !in2(c, y, .42 + w * .4)) { const d = T + .32 * (1 - clamp(y / 4.7, 0, 1)) + .05 + .07 * r0(), j = () => (r0() - .5) * .07, g0 = .035, q = [[x + g0 + j(), y + g0, s * d], [x + w - g0 + j(), y + g0 + j(), s * d], [x + w - g0 + j(), top - g0 + j(), s * (d - .03)], [x + g0, top - g0, s * (d - .03)]], hx = tones[floor(r0() * 6)]; b.pushQuad(WALL, ...(s > 0 ? q : q.reverse()), hx); const lip = [q[3], q[2], [q[2][0], q[2][1], s * (d - .14)], [q[3][0], q[3][1], s * (d - .14)]]; b.pushQuad(WALL, ...(s > 0 ? lip : lip.reverse()), hx); } x += w; } y += hh; }
    // dressed jambs and voussoirs
    const zf = s * (T + .42), zb = s * (T - .1), st = (p, i) => { const h = i % 2 ? '#bab3a4' : '#aca596', q = p.map(([x, y]) => [x, y, zf]); b.pushQuad(WALL, ...(s > 0 ? q : [...q].reverse()), h); p.forEach((a, k) => { const c = p[(k + 1) % 4], e = [[a[0], a[1], zf], [a[0], a[1], zb], [c[0], c[1], zb], [c[0], c[1], zf]]; b.pushQuad(WALL, ...(s > 0 ? e : e.reverse()), mix(h, '#6c665b', .25)); }); };
    for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { const x0 = k * aw, x1 = k * (aw + (i % 2 ? .75 : .52)), ya = i ? spring * i / 3 + .01 : -1.5, yb = spring * (i + 1) / 3 - .01; st(k > 0 ? [[x0, ya], [x1, ya], [x1, yb], [x0, yb]] : [[x1, ya], [x0, ya], [x0, yb], [x1, yb]], i); }
    for (let i = 0; i < 9; i++) { const a0 = PI * i / 9 + .012, a1 = PI * (i + 1) / 9 - .012, R = aw + (i === 4 ? .72 : .56); st([[aw * cos(a0), spring + aw * sin(a0)], [R * cos(a0), spring + R * sin(a0)], [R * cos(a1), spring + R * sin(a1)], [aw * cos(a1), spring + aw * sin(a1)]], i); }
  }
  // barrel, passage floor, grassy top, ends
  for (let i = 0; i < 12; i++) { const a = PI * i / 12, c = PI * (i + 1) / 12, P = t => [aw * cos(t), spring + aw * sin(t)], [p, q] = [P(a), P(c)]; for (let k = 0; k < 4; k++) { const z = [lerp(-T - .3, T + .3, k / 4), lerp(-T - .3, T + .3, (k + 1) / 4)]; b.pushQuad(WALL, [p[0], p[1], z[0]], [p[0], p[1], z[1]], [q[0], q[1], z[1]], [q[0], q[1], z[0]], (i + k) % 2 ? '#8d8678' : '#9b9485'); } }
  for (const k of [-1, 1]) for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const z = [lerp(-T - .3, T + .3, j / 4), lerp(-T - .3, T + .3, (j + 1) / 4)], y1 = i ? spring * i / 3 : -2, y2 = spring * (i + 1) / 3, q = [[k * aw, y1, z[1]], [k * aw, y1, z[0]], [k * aw, y2, z[0]], [k * aw, y2, z[1]]]; b.pushQuad(WALL, ...(k > 0 ? q.reverse() : q), (i + j) % 2 ? '#8d8678' : '#a09989'); }
  const top = span(-L, L, 16); for (let i = 0; i < 16; i++) { const [a, c] = [top[i], top[i + 1]]; b.pushQuad(WALL, [a, ht(a), T], [c, ht(c), T], [c, ht(c) + .35, 0], [a, ht(a) + .35, 0], '#6d7550'); b.pushQuad(WALL, [c, ht(c), -T], [a, ht(a), -T], [a, ht(a) + .35, 0], [c, ht(c) + .35, 0], '#626b48'); }
  for (const k of [-1, 1]) { const q = [[k * L, y0, T + .3], [k * L, y0, -T - .3], [k * L, ht(L), -T], [k * L, ht(L) + .35, 0], [k * L, ht(L), T]]; for (let i = 1; i < 4; i++) k > 0 ? b.pushTri(WALL, q[0], q[i], q[i + 1], '#7f796d') : b.pushTri(WALL, q[0], q[i + 1], q[i], '#7f796d'); }
  prism(b, rect(-aw, aw, -T - .4, T + .4), -6, .02, '#a59f90'); prism(b, rect(-2.2, 2.2, T + .3, T + 1.6), -6, .02, '#a59f90'); stairs(b, -2, 2, T + 1.6, -2.4, .02, '#a59f90', { n: 14, tread: .34 }); prism(b, rect(-2, 2, T + 1.6, T + 6.2), -7, -2.42, '#8d8678', { top: false });
  await finishSite(b, { group, id: 'boryeong-suyeongseong-west-gate', name: '보령 충청수영성 서문', en: 'West Gate of Chungcheong Naval Fortress, Boryeong', gu: '충남 보령시', enGu: 'Boryeong, Chungnam', lat, lon, ry, town: false, near: 1200, night: .3,
    footprint: rect(-13, 13, -2.3, 4), coll: [[-13, -1.5, -2.1, 2.1, 4.8], [1.5, 13, -2.1, 2.1, 4.8]], notes: NOTE.westgate });
};

// ---- Ecorium, National Institute of Ecology, Seocheon: five glass greenhouses in a curve ---------------------------------
sites['eco-seocheon-ecorium'] = async () => {
  const b = createHeritageBuilder({ seed: 21, matteOpts: { rough: .55, metal: .05 }, emissive: [.95, .8, .55] });
  // Mapped outlines, metres east and south of the origin, turned so that the open west side is the front (+z).
  const T = P => P.map(([x, z]) => [z + 30, -x]), white = '#e3e6e6', steel = '#c9ced0', conc = '#b9b7b0', F = 1; // F: floor
  const D = T([[-3, -83], [4.3, -90.5], [9.2, -100.4], [10.4, -111.3], [7.9, -122.1], [1.9, -131.3], [-6.8, -137.9], [-17.2, -141.1], [-28, -140.6], [-38, -136.3], [-45, -130.1], [-51, -119], [-52.4, -108.1]]), Dk = T([[-3, -83], [-17.7, -93.5], [-35, -102.4], [-52.4, -108.1]]);
  const Ca = T([[8.4, -71], [4.5, -69.4], [-3.2, -64], [-8.7, -56.3], [-11.3, -47.1], [-10.7, -37.6], [-6.2, -27.4], [-.6, -21.9], [7.7, -17.5], [17, -16.2], [25.1, -18.4], [30.7, -21.4]]), Ck = T([[8.4, -71], [10.3, -57.6], [14.3, -44.8], [21.6, -32.2], [30.7, -21.4]]);
  const Cb = T([[8.4, -71], [16.1, -71.3], [24.4, -70.2], [31.9, -66.6], [37.9, -60.7], [41.8, -53.3], [43.3, -45], [41.9, -35.8], [37.5, -27.7], [30.7, -21.4]]);
  const Ba = T([[26, 38], [19.5, 34.5], [11.5, 24.9], [10.2, 13.6], [12.1, 6.3], [20.2, -2.5]]), Bb = T([[26, 38], [32.7, 39.1], [45.6, 34.7], [50.3, 29.7], [54.1, 16.6], [49.5, 3.7], [38.2, -3.9], [20.2, -2.5]]), Bk = T([[26, 38], [28, 18], [20.2, -2.5]]);
  const A = T([[6.2, 49.1], [-1.1, 44.2], [-9.5, 42], [-18.9, 42.7], [-27.4, 46.6], [-34.2, 53.2], [-38.4, 61.8], [-39.5, 71.2], [-37.3, 80.5], [-32.2, 88.6], [-25.6, 95.6], [-20.2, 94]]), Ak = T([[6.2, 49.1], [-2.5, 59.4], [-10.1, 70.9], [-16.2, 83.4], [-20.2, 94]]);
  const along = P => { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const at = i => P[clamp(i, 0, P.length - 1)]; // round spline through the mapped corners
    return u => { const s = clamp(u, 0, 1) * L.at(-1); let i = 0; while (i < L.length - 2 && L[i + 1] < s) i++; const t = (s - L[i]) / (L[i + 1] - L[i]), [p, q, r, w] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      return [0, 1].map(k => .5 * (2 * q[k] + (r[k] - p[k]) * t + (2 * p[k] - 5 * q[k] + 4 * r[k] - w[k]) * t * t + (3 * q[k] - p[k] - 3 * r[k] + w[k]) * t ** 3)); }; };
  const archY = (H, u) => F + 1.1 + H * pow(max(0, sin(PI * u)), .62), rr = mulberry32(8);
  // Strip of flat steel lying on a glass surface
  const strip = (p, q, side, w, hex = white) => { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], c = [d[1] * side[2] - d[2] * side[1], d[2] * side[0] - d[0] * side[2], d[0] * side[1] - d[1] * side[0]], l = hypot(...c) || 1, o = c.map(v => v / l * w / 2), P = (a, k) => a.map((v, i) => v + side[i] * .1 + o[i] * k);
    b.pushQuad(WALL, P(p, -1), P(q, -1), P(q, 1), P(p, 1), hex); };
  const glassSkin = (f, nu, nv, seed) => {
    const P = (i, j) => f(i / nu, j / nv), N = (i, j) => { const u = clamp(i / nu, .02, .98), v = clamp(j / nv, .02, .97), e = .01, a = f(u - e, v), a2 = f(u + e, v), c = f(u, v - e), c2 = f(u, v + e), s = a2.map((x, k) => x - a[k]), t = c2.map((x, k) => x - c[k]); const n = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]], l = hypot(...n) || 1; return n.map(x => x / l); };
    const p0 = N(nu / 2, nv / 3), m = P(nu / 2, nv / 3), flip = p0[1] < -.02 ? -1 : 1;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const lit = j < 2 && rr() < .28, base = mix('#4f6a62', '#7f9ba6', clamp(j / nv * 1.35, 0, 1)), hex = mix(base, rr() < .5 ? '#93aab2' : '#3f565c', rr() * .28), q = [P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j)]; if (flip < 0) q.reverse();
      b.pushQuad(lit ? LIT : GLASS, ...q, hex);
    }
    for (let i = 0; i <= nu; i++) for (let j = 0; j < nv; j++) { const n = N(i, j + .5).map(x => x * flip); if (i < nu && j) strip(P(i, j), P(i + 1, j), N(i + .5, j).map(x => x * flip), .13); strip(P(i, j), P(i, j + 1), n, i % 2 ? .14 : .26); }
  };
  // Quarter shell from the outline up to the arch over the line K
  const shell = (O, K, H, nu, nv, rev = false) => { const o = along(O), k = along(K);
    glassSkin((u, v) => { const U = rev ? 1 - u : u, [x, z] = o(U), [X, Z] = k(U), t = 1 - cos(v * PI / 2), h = archY(H, U) - F - 1.1; return [lerp(x, X, t), F + 1.1 + h * pow(sin(v * PI / 2), .9), lerp(z, Z, t)]; }, nu, nv); };
  // Sloped curtain wall that closes the straight side; lean pushes its foot outward
  const front = (K, H, lean, nu, nv, rev) => { const k = along(K); glassSkin((u, v) => { const U = rev ? 1 - u : u, [x, z] = k(U), s = sin(PI * U); return [x + lean[0] * (1 - v) * s, F + 1.1 + (archY(H, U) - F - 1.1) * v, z + lean[1] * (1 - v) * s]; }, nu, nv); };
  // Ridge: triangular band truss standing on the glass
  const ridge = (K, H, n, w = .95) => { const k = along(K), p = i => { const u = i / n, [x, z] = k(u), [a, c] = k(min(1, u + .01)), [d, e] = k(max(0, u - .01)), l = hypot(a - d, c - e) || 1, nx = -(c - e) / l, nz = (a - d) / l, y = archY(H, u); return [[x + nx * w, y + .25, z + nz * w], [x - nx * w, y + .25, z - nz * w], [x, y + 1.55, z]]; };
    const Q = Array.from({ length: n + 1 }, (_, i) => p(i)); for (const c of [0, 1, 2]) tube(b, Q.map(q => q[c]), c === 2 ? .24 : .19, white, { sides: 5 });
    for (let i = 0; i < n; i++) { addStrut(b, Q[i][0], Q[i + 1][2], .08, white); addStrut(b, Q[i][1], Q[i + 1][2], .08, white); addStrut(b, Q[i][0], Q[i][1], .08, steel); } };
  const base = P => { const o = inset(P, .9); prism(b, o, -9, F, conc, { roofHex: '#c6c4bc' }); prism(b, inset(P, .25), F, F + 1.12, white, { roofHex: '#cfd3d3' }); return o; };
  const join = (O, K) => [...O, ...K.slice(1, -1).reverse()], dP = join(D, Dk), aP = join(A, Ak), cP = [...Ca, ...Cb.slice(1, -1).reverse()], bP = [...Ba, ...Bb.slice(1, -1).reverse()];
  const colls = [dP, cP, bP, aP].map(P => { base(P); return P; });
  shell(D, Dk, 27, 26, 9); front(Dk, 27, [3.2, 4.8], 14, 7); ridge(Dk, 27, 26);
  shell(Ca, Ck, 20, 20, 7, true); shell(Cb, Ck, 20, 20, 7); ridge(Ck, 20, 22);
  shell(Ba, Bk, 14, 14, 6, true); shell(Bb, Bk, 14, 16, 6); ridge(Bk, 14, 16);
  shell(A, Ak, 16, 20, 6, true); front(Ak, 16, [2.4, -2.8], 12, 5); ridge(Ak, 16, 20);
  // Lobby and links: a low white band with a glass front that follows the inside of the curve
  const lobby = T([[3, -62], [-11, -55], [-15, -44], [-15, -32], [-10, -18], [-6, -4], [-5, 12], [-7, 28], [-13, 43], [6, 50], [20, 34], [26, 18], [24, -4], [18, -18], [8, -30]]);
  const linkD = T([[-13, -88], [2, -90], [14, -70], [-1, -64]]);
  prism(b, inset(lobby, 1), -9, F, conc, { roofHex: '#c6c4bc' }); prism(b, linkD, -9, F, conc);
  for (const [P, h, id] of [[lobby, 7.2, 1], [linkD, 5.4, 0]]) { prism(b, P, F, F + h, '#8f979a', { roofHex: '#d5d8d7' }); windowsAll(b, P, { y0: F, floors: 1, fh: h - .4, bay: 2.4, style: 'curtain', sill: .15, head: .3, glass: '#4d656d', frame: white, lit: .45, margin: .1, minEdge: 3 });
    const r = inset(P, id ? 1.7 : .7); prism(b, r, F + h - .1, F + h + .75, white, { roofHex: '#dcdfde', bottom: true }); }
  flat(b, inset(lobby, -2.2), F + 7.98, '#7f9166'); // planted roof
  // Entrance in the middle of the west front: canopy, doors, sign, steps
  const ex = 34; let fz = 5.4;
  box(b, ex - 7, ex + 7, F + 4.2, F + 4.75, fz - .5, fz + 5.6, white, WALL, { bottom: true }); for (const s of [-1, 1]) tube(b, [[ex + s * 6, F, fz + 4.8], [ex + s * 6, F + 4.2, fz + 4.8]], .17, white, { sides: 8 });
  box(b, ex - 4.4, ex + 4.4, F, F + 3.5, fz - .4, fz + .45, '#7b8487'); for (let i = 0; i < 4; i++) box(b, ex - 4.1 + i * 2.08, ex - 2.15 + i * 2.08, F + .05, F + 3.1, fz + .4, fz + .5, '#5b7480', LIT);
  letters(b, '에코리움', { x: ex, y: F + 5, z: fz + 5.2, h: 1.7, hex: '#3f6b46', bucket: LIT, depth: .2 });
  prism(b, rect(ex - 12, ex + 12, 2, fz + 9), -9, F, conc, { roofHex: '#bfbcb3' }); stairs(b, ex - 12, ex + 12, fz + 9, -1.55, F, '#c9c6bd', { tread: .36 });
  for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) addStrut(b, [ex + s * 11.8, F, fz + 1.5 + i * 1.5], [ex + s * 11.8, F + 1.05, fz + 1.5 + i * 1.5], .04, steel); addStrut(b, [ex + s * 11.8, F + 1.05, fz + 1.5], [ex + s * 11.8, F + 1.05, fz + 9], .05, steel); }
  const flatP = P => P.flat().map(v => round(v * 10) / 10);
  await finishSite(b, { group, id: 'eco-seocheon-ecorium', lines: true, name: '서천 국립생태원 에코리움', en: 'National Institute of Ecology Ecorium, Seocheon', gu: '충남 서천군', enGu: 'Seocheon, Chungnam',
    ...ECO, ry: -PI / 2, near: 2600, night: .8, footprint: ECOFP,
    coll: [...colls.map((P, i) => ({ pts: flatP(P), h: [27, 20, 14, 16][i] })), { pts: flatP(linkD), h: 6 }, { pts: flatP(lobby), h: 8 }, [ex - 12, ex + 12, 5, fz + 9, F]],
    notes: NOTE.ecorium });
};
const ECO = (() => { const [X, Z] = latLonToXZ(36.037, 126.7201), [lat, lon] = xzToLatLon(X, Z - 30); return { lat, lon }; })();
const ECOFP = [[-59, 53], [-78, 56], [-92, 53], [-108, 43], [-114, 28], [-113, 14], [-108, 0], [-98, -9], [-84, -12.5], [-65, -11.5], [-56, -8], [-45, -20], [-42, -29.5], [-34, -41], [-12, -45], [6, -38], [12, -30], [26, -30], [28, -45], [36, -54], [48, -56], [62, -52], [70, -42], [72, -28], [82, -12], [98, 0], [127, 18], [128, 27], [112, 40], [98, 42], [82, 38], [71, 22], [60, 15], [48, 15], [48, 18.5], [20, 18.5], [20, 12], [4, 17], [-14, 17], [-28, 12]];

const NOTE = {
  ecorium: 'Own hand-made model of the Ecorium greenhouses. From the map: place, size and shape of the five greenhouse outlines (1,376, 1,450, 1,224, 1,111 and 2,370 m2) and how they follow each other in a curve. Documented: five climate zones (tropical, desert, Mediterranean, temperate, polar), continuous curved series on a linear podium, one steel ridge arch with a band truss for each greenhouse, sloped curtain wall glazing (https://e-architect.com/korea/ecorium-national-ecological-institute). Estimated: heights (14 to 27 m), which side of each house is the shell and which the straight curtain wall, pane pattern, the low lobby and links between the houses (not mapped), entrance side, canopy and sign. No imagery used.',
  westgate: 'Own hand-made model. Documented: only the stonework of the west gate stands, no gatehouse (https://m.seoul.co.kr/news/2026/02/26/20260226025001). Estimated: exact position on the west slope above the harbour lane, wall height and length, arch 3 m wide and 3.25 m high, steps, stone pattern. No imagery used.',
  myeongjae: 'Own hand-made model of the 18th century scholar house. From the map: outlines, place and headings of the inner house block and of the slightly oblique store house. General knowledge of the well known house, no single page could be read, not measured: U-shaped inner house closed by a gate wing, separate men\'s hall with a raised room, shrine behind, no outer wall, hundreds of sauce jars in rows on the east slope under zelkova trees. Estimated: place of the men\'s hall, shrine and jar rows, all bays, heights, doors, jar count (136) and trees. The square pond in front is left out because its place could not be confirmed. No imagery used.',
  cheonjang: 'Own hand-made model at full length. Documented: 207 m long, 1.5 m wide, 2009, place 36.4146, 126.9161, 16 m pylon shaped after goji berries and red chilli peppers (https://www.ktriptips.com/kor/tourspot/1937712), visitors walk through the pepper tower to reach the bridge (https://lib.cheongyang.go.kr/eng/sub02_01_03.do). Estimated: line between the mapped lakeside path end on the east and the mapped shore trail on the west, 211 m apart; two peppers side by side with berries between, far pylon, cables, landings, deck height (the elevation data under the lake is sloping). The dragon and tiger statues on the far bank are left out. No imagery used.',
  yeongbo: 'Own hand-made model. Documented: pavilion on the hill above Ocheon harbour, rebuilt in 2015 (https://m.seoul.co.kr/news/2026/02/26/20260226025001), fortress place (https://www.ktriptips.com/kor/tourspot/125923). Position, heading and roof size (18.3 x 13 m) from the mapped roof outline. Estimated: 6 by 4 bays read from that size, heights, floor, railing, painted colours, brackets, name board. The heading of the front to the harbour is an estimate. No imagery used.',
  tapjeong: 'Own hand-made model at full length. Documented: 600 m lake footbridge, midpoint 36.1817, 127.1589, media facade lights (https://www.ktriptips.com/kor/tourspot/2714510), glass floor parts (https://www.telltrip.com/domestic-travel/nonsan-tapjeongho-suspension-bridge/). The heading joins the mapped north shore road at Sinpung-ri and the tip of the south peninsula, 600 m apart on either side of that midpoint. Estimated: pylon height 46.5 m and form, 2.2 m width, three wider rest decks, cables, wind guys, landings. No imagery used.',
  buddha: 'Own hand-made model of the national treasure statue. Documented (https://encykorea.aks.ac.kr/Article/E0005026): body of stacked stones, 17.8 to 18.2 m tall, crown 8 cheok, canopies 11 and 6.5 cheok wide, ears about 9 cheok, thick lips, double chin, hair over the ears, large hands that probably held a lotus. Estimated: place and heading (behind the mapped stone lantern on the line to the mapped hall it faces), bells and lotus spray, face and folds, plinth, rail and offering table. No imagery used.',
};

for (const [id, f] of Object.entries(sites)) if (!only.length || only.includes(id)) await f();
