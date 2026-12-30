// Dongdaemun markets: one picture sheet for everything (words of boards in white, tinted by the board they stand on; pictures of goods), one material,
// and a builder of flat shapes. The toy street, the fabric market and the shoe arcade are one mesh each, so one draw call each.
// The sheet is 1024 x 416 at 16 bits a texel (1.1 MB with its smaller copies). No picture is a photo and no word is the name of a real shop.
const { sin, cos, PI, floor, min, max } = Math, W = 1024, H = 416, TAU = PI * 2;
const F = px => `800 ${px}px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif`;

// ---- words: five rows of 32 texels under the pictures
const WORDS = ['장난감', '완구 도매', '완구 나라', '어린이 선물', '문구 도매', '사무용품', '문구 완구', '체육사', '파티용품', '가방', '캠핑 등산', '캐릭터 인형', '열쇠고리', '교재 교구',
  '원단', '면 원단', '린넨', '모직 원단', '커튼 이불', '털실', '수예', '단추 부자재', '레이스', '리본 끈', '지퍼', '비즈', '액세서리', '구슬 참', '동대문종합시장', '동대문 신발도매상가', 'A동', 'B동', 'C동', 'D동', '신발 도매', '운동화', '구두', '아동화', '등산화', '부츠',
  '문구 완구', '도매', '종합시장', '동대문 문구 완구 시장 상인회', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '층', '지하'];
const SPOT = new Map(); // word -> [x, y, w, h] in texels
function words(c) {
  c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillStyle = '#fff';
  // fonts differ in width between devices: smaller letters until all words stand in the five rows
  const lay = px => { SPOT.clear(); c.font = F(px); let x = 2, y = 256; for (const t of WORDS) { if (SPOT.has(t)) continue; const w = Math.ceil(c.measureText(t).width || t.length * px * .9) + 4; if (x + w > W - 14) { x = 2; y += 32; } SPOT.set(t, [x, y, w, 31]); x += w + 2; } return y + 32 <= H; };
  for (let px = 27; !lay(px) && px > 16; px--); for (const [t, [x, y, w]] of SPOT) c.fillText(t, x + w / 2, y + 16.5);
}

// ---- pictures of 128 x 128: two rows of eight
export const P = { shelf: 0, pile: 1, hang: 2, balls: 3, bins: 4, cloth: 5, ribbon: 6, tray: 7, swatch: 8, tarp: 9, shutter: 10, lane: 11, shoebox: 12, shoes: 13, floor: 14, wool: 15 };
const TOY = ['#e8453c', '#f2b51f', '#2f86d0', '#35a861', '#f07fa8', '#f4f1e8', '#7a57b8', '#f28a2a', '#58c2d8', '#d7dbe0'];
const SOFT = ['#c7a58a', '#7d8a5c', '#27324f', '#a2513a', '#e9e0c9', '#7c3a3e', '#93a7b8', '#d9c9a4', '#5a5148', '#c98f9a', '#4f6f6a', '#efece2', '#34373d', '#b9a13f'];
function pictures(c) {
  let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647, of = a => a[r() * a.length | 0];
  const cell = (i, bg, f) => { const X = i % 8 * 128, Y = (i / 8 | 0) * 128; c.save(); c.beginPath(); c.rect(X, Y, 128, 128); c.clip(); c.translate(X, Y); if (bg) { c.fillStyle = bg; c.fillRect(0, 0, 128, 128); } f(); c.restore(); };
  const box = (x, y, w, h, q) => { c.fillStyle = q; c.fillRect(x, y, w, h); c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(x, y + h - 1, w, 1); c.fillRect(x + w - 1, y, 1, h); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x, y, w, 1); };
  const pack = (x, y, w, h) => { box(x, y, w, h, of(TOY)); c.fillStyle = of(TOY); c.beginPath(); c.arc(x + w * .5, y + h * .58, min(w, h) * .3, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(x + w * .15, y + h * .12, w * .7, max(1.5, h * .14)); };
  cell(P.shelf, '#2a241f', () => { for (let y = 0; y < 5; y++) { for (let x = 1; x < 126;) { const w = 9 + r() * 13, h = 14 + r() * 8; pack(x, y * 25.6 + 23 - h, min(w, 127 - x), h); x += w + 1; } c.fillStyle = '#c9c3b4'; c.fillRect(0, y * 25.6 + 23, 128, 2.6); } });
  cell(P.pile, '#4a4038', () => { for (let i = 0; i < 230; i++) { c.save(); c.translate(r() * 128, i / 230 * 134 - 3); c.rotate(r() * .8 - .4); const w = 9 + r() * 7, h = 8 + r() * 7; c.fillStyle = 'rgba(235,240,245,.9)'; c.fillRect(-w / 2 - 1, -h / 2 - 1, w + 2, h + 2); pack(-w / 2, -h / 2, w, h); c.restore(); } });
  cell(P.hang, null, () => { for (let y = 0; y < 3; y++) for (let x = 0; x < 9; x++) { const X = x * 14.2 + 1 + r() * 2, Y = y * 42 + r() * 4; c.fillStyle = '#d8d8d8'; c.fillRect(X + 5, Y, 1.6, 5); pack(X, Y + 4, 12, 30 + r() * 6); } });
  cell(P.balls, '#33302c', () => { for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { const X = x * 26 + 12 + (y & 1) * 12, Y = y * 26 + 12, q = of(TOY); const g = c.createRadialGradient(X - 4, Y - 5, 1, X, Y, 14); g.addColorStop(0, '#ffffff'); g.addColorStop(.35, q); g.addColorStop(1, '#2a2622'); c.fillStyle = g; c.beginPath(); c.arc(X, Y, 13, 0, TAU); c.fill(); } c.strokeStyle = 'rgba(230,230,220,.55)'; c.lineWidth = 1; for (let k = -128; k < 256; k += 10) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + 128, 128); c.moveTo(k + 128, 0); c.lineTo(k, 128); c.stroke(); } });
  cell(P.bins, '#cfcabd', () => { for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) { const X = x * 21.3, Y = y * 25.6; box(X + .5, Y + 1, 20, 24, '#e9e6dc'); const q = of(TOY); for (let k = 0; k < 7; k++) { c.fillStyle = k % 3 ? q : of(TOY); c.fillRect(X + 2 + k * 2.6, Y + 4 + r() * 5, 1.9, 17); } } });
  cell(P.cloth, '#4d453c', () => { for (let x = 0; x < 4; x++) for (let y = 0; y < 26; y++) { const q = of(SOFT), Y = y * 4.95, i = r() * 2; c.fillStyle = q; c.fillRect(x * 32 + 1 + i, Y, 29 - i, 4.4); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x * 32 + 1, Y + 3.6, 30, 1.2); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(x * 32 + 2, Y, 27, 1); if (r() < .2) { c.fillStyle = '#f5f2e8'; c.fillRect(x * 32 + 11, Y + 1, 7, 2.4); } } });
  cell(P.ribbon, '#efebe2', () => { for (let y = 0; y < 8; y++) { for (let x = 0; x < 9; x++) { const q = of([...TOY, ...SOFT]); c.fillStyle = q; c.fillRect(x * 14.2 + 1, y * 16 + 2, 12, 12); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x * 14.2 + 3, y * 16 + 2, 2, 12); c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(x * 14.2 + 11, y * 16 + 2, 2, 12); } c.fillStyle = '#b8b2a4'; c.fillRect(0, y * 16 + 14, 128, 2); } });
  cell(P.tray, '#f3f0e8', () => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { c.fillStyle = '#d9d4c6'; c.fillRect(x * 16, y * 16, 15, 15); const q = of([...TOY, ...SOFT, '#d9b45a', '#e9e9ee']); for (let k = 0; k < 14; k++) { c.fillStyle = k % 4 ? q : 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(x * 16 + 2 + r() * 11, y * 16 + 2 + r() * 11, 1.5, 0, TAU); c.fill(); } } });
  cell(P.swatch, null, () => { for (let y = 0; y < 3; y++) for (let x = 0; x < 8; x++) { const q = of(SOFT), X = x * 16 + 1, Y = y * 43 + r() * 3; c.fillStyle = q; c.fillRect(X, Y, 14, 37 + r() * 4); c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(X + 3, Y, 2, 36); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(X + 9, Y, 2, 36); c.fillStyle = '#f5f2e8'; c.fillRect(X + 2, Y + 2, 10, 6); } });
  cell(P.tarp, '#f0f0f0', () => { for (let x = 0; x < 128; x++) { const v = .62 + .2 * sin(x * .21) + .13 * sin(x * .67 + 2) + .06 * r(); c.fillStyle = `rgba(0,0,0,${1 - min(1, v)})`; c.fillRect(x, 0, 1, 128); } });
  cell(P.shutter, '#ececec', () => { for (let y = 0; y < 128; y += 6) { c.fillStyle = 'rgba(0,0,0,.34)'; c.fillRect(0, y, 128, 1.4); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(0, y + 1.6, 128, 1.2); } });
  cell(P.lane, '#ffffff', () => { c.fillStyle = 'rgba(0,0,0,.07)'; for (let i = 0; i < 260; i++) c.fillRect(r() * 128, r() * 128, 3, 2); c.strokeStyle = 'rgba(20,60,50,.42)'; c.lineWidth = 1.5; for (let k = -128; k <= 256; k += 16) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + 128, 128); c.moveTo(k + 128, 0); c.lineTo(k, 128); c.stroke(); } });
  cell(P.shoebox, '#3a332c', () => { const Q = ['#e9e4d8', '#c9b79a', '#2f4f7f', '#b23a34', '#e2dfe0', '#5a5a5e', '#d9a441', '#f3f1ea']; for (let y = 0; y < 12; y++) for (let x = 0; x < 6; x++) { box(x * 21.3 + .5, y * 10.7 + .5, 20.4, 9.8, of(Q)); c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(x * 21.3 + 13, y * 10.7 + 3, 5.5, 4); } });
  cell(P.shoes, '#5b5248', () => { for (let y = 0; y < 5; y++) { c.fillStyle = '#e7e2d6'; c.fillRect(0, y * 25.6 + 22, 128, 3.4); for (let x = 0; x < 6; x++) { const X = x * 21.3 + 2, Y = y * 25.6 + 21, q = of(['#1f2126', '#f3f1ea', '#6a4630', '#d8d9dc', '#b23a34', '#2f4f7f', '#9a7a55', '#e79ab0']); c.fillStyle = q; c.beginPath(); c.moveTo(X, Y - 11); c.lineTo(X + 6, Y - 11); c.quadraticCurveTo(X + 8, Y - 6, X + 17, Y - 4); c.lineTo(X + 17.5, Y); c.lineTo(X, Y); c.fill(); c.fillStyle = q === '#f3f1ea' ? '#9aa0a8' : '#f3f1ea'; c.fillRect(X, Y - 1.8, 18, 2); c.fillRect(X + 7, Y - 7, 4, 1.2); } } });
  cell(P.floor, '#c9c3b6', () => { for (let i = 0; i < 1500; i++) { c.fillStyle = of(['#b3ab9b', '#ddd8cc', '#a49a88', '#e8e4da', '#8f8677', '#c0b5a0']); c.fillRect(r() * 128, r() * 128, 1 + r() * 2, 1 + r() * 1.6); } c.strokeStyle = 'rgba(90,80,66,.5)'; c.lineWidth = 1; c.strokeRect(.5, .5, 127, 127); });
  cell(P.wool, '#6b5d4c', () => { for (let y = 0; y < 6; y++) for (let x = 0; x < 7; x++) { const q = of([...SOFT, ...TOY]), X = x * 18.3 + 9, Y = y * 21.3 + 11; c.fillStyle = q; c.beginPath(); c.ellipse(X, Y, 9, 9.6, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1; for (let k = -2; k < 3; k++) { c.beginPath(); c.arc(X + k * 3, Y + 5, 8, 3.6, 5.6); c.stroke(); } c.fillStyle = '#f2efe6'; c.fillRect(X - 5, Y - 2, 10, 4); } });
}
let shared = null; // { t, n }: the hall and the streets use the same one
export function sheet(THREE) {
  if (shared) { shared.n++; return shared.t; }
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true });
  const D = new Uint16Array(W * H);
  if (x?.getImageData) {
    words(x); pictures(x); x.fillStyle = '#fff'; x.fillRect(W - 10, H - 10, 10, 10); const a = x.getImageData(0, 0, W, H).data;
    // 5 bits a colour, with a small pattern so that soft shades do not step; the last bit cuts the shape out
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = (j * W + i) * 4, d = ((i ^ j) & 1) * 4 + (j & 1) * 2 - 3, q = v => min(31, max(0, (v + d + 4) >> 3)), o = a[k + 3] > 90; D[(H - 1 - j) * W + i] = o ? q(a[k]) << 11 | q(a[k + 1]) << 6 | q(a[k + 2]) << 1 | 1 : j >= 256 ? 0xfffe : 0x8420; }
  }
  // 1018: UnsignedShort5551Type, which the game's own copy of three does not name
  const t = new THREE.DataTexture(D, W, H, THREE.RGBAFormat, 1018); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true;
  t.name = 'dongdaemun-sheet'; shared = { t, n: 1 }; return t;
}
export function letGo() { if (shared && --shared.n <= 0) { shared.t.dispose(); shared = null; } }

/** U.glow { value }: how much lamps and lit boards shine (night). Colours come in as they look (sRGB) and are turned here */
export function paint(THREE, U, more = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .8, metalness: 0, envMapIntensity: .6, map: sheet(THREE), alphaTest: .5, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -12, ...more });
  m.onBeforeCompile = s => {
    s.uniforms.uGlow = U.glow; s.fragmentShader = 'uniform float uGlow;\n' + s.fragmentShader
      .replace('#include <map_fragment>', 'if(vColor.a<.6){vec4 tx=texture2D(map,vMapUv);diffuseColor.rgb*=pow(tx.rgb,vec3(2.2));diffuseColor.a=tx.a;}')
      .replace('#include <color_fragment>', '{vec3 k=pow(vColor.rgb,vec3(2.2));diffuseColor.rgb*=mix(vec3(dot(k,vec3(.3,.59,.11))),k,.86);}')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(vColor.a>.2&&vColor.a<.9)totalEmissiveRadiance+=diffuseColor.rgb*(vColor.a>.6?.25+3.2*uGlow:.9*uGlow);');
  };
  m.customProgramCacheKey = () => 'dongdaemun-2'; return m;
}

const rgb = h => { const v = typeof h === 'string' ? parseInt(h.slice(1), 16) : h; return [v >> 16 & 255, v >> 8 & 255, v & 255]; };
/** a colour made lighter or darker */
export const shade = (h, k) => '#' + rgb(h).map(v => max(0, min(255, Math.round(v * k))).toString(16).padStart(2, '0')).join('');
/** cell(P.x, a, b, c, d): a part of a picture, in shares of it from the lower left */
export const cell = (i, a = 0, b = 0, c = 1, d = 1) => { const X = i % 8 * 128, Y = (i / 8 | 0) * 128, e = 1.5, s = 125; return [(X + e + s * a) / W, 1 - (Y + 126.5 - s * b) / H, (X + e + s * c) / W, 1 - (Y + 126.5 - s * d) / H]; };
export const word = t => { const q = SPOT.get(t); return q ? [q[0] / W, 1 - (q[1] + q[3]) / H, (q[0] + q[2]) / W, 1 - q[1] / H] : null; };
/** width of a word for one metre of height */
export const wide = t => { const q = SPOT.get(t); return q ? q[2] / q[3] : 1; };
const OPAQUE = [(W - 5) / W, 5 / H];

/** Flat shapes in the frame of the last at(): x along the wall, z out of it, y up. part('open' | 'both' | 'shut') sorts them, so that opening hours only change what is drawn. */
export function builder(THREE) {
  const V = [], C = [], U = [], I = { open: [], both: [], shut: [] }; let I0 = I.both, o = [0, 0, 0], cs = 1, sn = 0, tone = 255;
  const B = {
    get triangles() { return (I.open.length + I.both.length + I.shut.length) / 3; },
    at(x, y, z, yaw = 0) { o = [x, y, z]; cs = cos(yaw); sn = sin(yaw); return B; },
    to: (x, y, z) => [o[0] + cs * x + sn * z, o[1] + y, o[2] - sn * x + cs * z],
    part(k) { I0 = I[k]; return B; },
    /** four corners, counter-clockwise as seen. uv [u0, v0, u1, v1]; glow: lit at night (a lamp when it has no picture) */
    quad(a, b, c, d, hex, uv = null, glow = false) {
      const n = V.length / 3, k = rgb(hex), al = uv ? glow ? 128 : 0 : glow ? 192 : 255;
      for (const p of [a, b, c, d]) { V.push(o[0] + cs * p[0] + sn * p[2], o[1] + p[1], o[2] - sn * p[0] + cs * p[2]); C.push(...k, al); }
      if (uv) U.push(uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]); else for (let i = 0; i < 4; i++) U.push(...OPAQUE);
      I0.push(n, n + 1, n + 2, n, n + 2, n + 3); return B;
    },
    /** upright picture or board facing out of the wall, middle of its lower edge at x, y, z. turn: other side */
    face(x, y, z, w, h, hex = '#ffffff', uv, glow) { return B.quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], hex, uv, glow); },
    /** the same, facing along the wall: s 1 towards +x, -1 towards -x */
    side(x, y, z, w, h, s, hex = '#ffffff', uv, glow) { return B.quad([x, y, z + s * w / 2], [x, y, z - s * w / 2], [x, y + h, z - s * w / 2], [x, y + h, z + s * w / 2], hex, uv, glow); },
    /** lying picture seen from above */
    flat(x, y, z, w, d, hex = '#ffffff', uv, glow) { return B.quad([x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2], hex, uv, glow); },
    /** box on its foot; top and front may have a picture; sides 'flrtbu' to draw: front, left, right, top, back, under */
    box(x, y, z, w, h, d, hex, { top, front, sides = 'flrt', topHex, glow } = {}) {
      const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, y1 = y + h;
      for (const s of sides) if (s === 'f') B.quad([x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1], hex, front, glow); else if (s === 'b') B.quad([x1, y, z0], [x0, y, z0], [x0, y1, z0], [x1, y1, z0], hex, front, glow); else if (s === 'l') B.quad([x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0], hex); else if (s === 'r') B.quad([x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1], hex); else if (s === 't') B.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], topHex || (top ? '#ffffff' : hex), top, glow); else B.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], hex, null, glow);
      return B;
    },
    /** round thing from a to b (three numbers each), radii ra and rb, n sides; ends closed with `cap` */
    rod(a, b, ra, rb, n, hex, cap, uv, glow) {
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), q = Math.abs(d[1]) > l * .9 ? [1, 0, 0] : [0, 1, 0], X = (p, r) => [p[1] * r[2] - p[2] * r[1], p[2] * r[0] - p[0] * r[2], p[0] * r[1] - p[1] * r[0]], u = X(d, q), ul = Math.hypot(...u), e = u.map(v => v / ul), f = X(d, e).map(v => v / l);
      const P = (c, r, k) => { const t = k / n * TAU, A = cos(t) * r, D = sin(t) * r; return [c[0] + e[0] * A + f[0] * D, c[1] + e[1] * A + f[1] * D, c[2] + e[2] * A + f[2] * D]; };
      for (let k = 0; k < n; k++) B.quad(P(a, ra, k + 1), P(a, ra, k), P(b, rb, k), P(b, rb, k + 1), hex, uv, glow);
      if (cap) for (const [c, r, s] of [[a, ra, 1], [b, rb, -1]]) for (let k = 0; k < n; k += 2) B.quad(c, P(c, r, s > 0 ? k : k + 2), P(c, r, k + 1), P(c, r, s > 0 ? k + 2 : k), cap);
      return B;
    },
    /** a word on a board: middle of its lower edge, height h, not wider than most */
    word(t, x, y, z, h, most, hex, glow = true) { const uv = word(t); if (!uv) return B; let w = wide(t) * h; if (w > most) { h *= most / w; w = most; } return B.face(x, y, z, w, h, hex, uv, glow); },
    /** One mesh. Corners alike are kept once and there are no normals (the material shades every face flat), places are whole numbers of 16 bits: about a third of the memory */
    mesh(name, material) {
      const n = V.length / 3, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < V.length; i++) { const a = i % 3; lo[a] = min(lo[a], V[i]); hi[a] = max(hi[a], V[i]); }
      const m = lo.map((v, a) => (v + hi[a]) / 2), k = max(.01, ...hi.map((v, a) => (v - lo[a]) / 2)) / 32767, once = new Map(), put = new Uint32Array(n), P = [], D = [], T = [];
      for (let i = 0; i < n; i++) { const p = [0, 1, 2].map(a => Math.round((V[i * 3 + a] - m[a]) / k)), c = C.slice(i * 4, i * 4 + 4), t = [0, 1].map(a => Math.round(max(0, min(1, U[i * 2 + a])) * 65535)), key = p + '/' + c + '/' + t; let q = once.get(key); if (q === undefined) { once.set(key, q = P.length / 4); P.push(...p, 0); D.push(...c); T.push(...t); } put[i] = q; }
      const g = new THREE.BufferGeometry(), all = [...I.open, ...I.both, ...I.shut].map(i => put[i]), big = P.length / 4 > 65535;
      g.setAttribute('position', new THREE.BufferAttribute(new Int16Array(P), 4)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(D), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(T), 2, true));
      g.setIndex(new THREE.BufferAttribute(big ? new Uint32Array(all) : new Uint16Array(all), 1)); g.computeBoundingSphere();
      const q = new THREE.Mesh(g, material); q.name = name; q.position.set(...m); q.scale.setScalar(k); q.castShadow = q.receiveShadow = true;
      const a = I.open.length, b = a + I.both.length; q.userData.open = on => on ? g.setDrawRange(0, b) : g.setDrawRange(a, all.length - a); q.userData.open(true); return q;
    },
  };
  return B;
}
