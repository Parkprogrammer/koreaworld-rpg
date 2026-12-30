// What lies on the tables and the asphalt of the two flea markets: heaps of clothes, racks, shoes, books, old radios, tarpaulins, parasols.
// All of one site goes into ONE mesh with one picture sheet: one draw (and one in the shadow map). Boxes and sheets of a few triangles with
// painted pictures, no copies of real goods. Shapes and colours were read from road view (2026-07) and the city's magazine; nothing of them is kept.
const { sin, cos, PI, min, max, abs, hypot, floor, round, atan2 } = Math;
const W = 1024, H = 512, B = 1.5;
export const rng = s => () => (s = (s * 16807 + 11) % 2147483647) / 2147483647;
const lin = h => [h >> 16 & 255, h >> 8 & 255, h & 255];

// ---- the picture sheet. x, y, width, height in dots
export const CELL = {
  heapA: [0, 0, 256, 256], heapB: [256, 0, 256, 256], stone: [512, 0, 256, 256], books: [768, 0, 128, 128], junk: [896, 0, 128, 128], fold: [768, 128, 128, 128], tarp: [896, 128, 128, 128],
  folk: [0, 256, 256, 56], only: [0, 312, 512, 56], when: [0, 368, 512, 56],
  c1000: [256, 256, 128, 56], c2000: [384, 256, 128, 56], c5000: [512, 256, 128, 56], toast: [640, 256, 128, 56], cart: [768, 256, 128, 56], old: [896, 256, 128, 56],
  shoes: [512, 312, 128, 112], cloth: [640, 312, 64, 112], denim: [704, 312, 64, 112], crate: [768, 312, 64, 56], rug: [832, 312, 64, 56], dial: [896, 312, 56, 56], lp: [952, 312, 56, 56], brass: [768, 368, 64, 56], tile: [832, 368, 128, 56],
  gate: [0, 424, 512, 56], shut: [512, 424, 256, 80], hours: [768, 424, 200, 80], glow: [984, 480, 16, 24], white: [1004, 480, 16, 24],
};
// inside the hall the same sheet carries other pictures in the places of the wall, the road and the parasols
const HALL = { shelfA: [512, 0, 256, 128], shelfB: [512, 128, 256, 128], board: [512, 424, 128, 80], poster: [640, 424, 128, 80], news: [0, 256, 256, 56] };
export const ZONES = [['red', '빨강동', '구제 의류', 0xb8322e], ['orange', '주황동', '신발, 가방', 0xd9772a], ['yellow', '노랑동', '전자, 카메라', 0xd9b02e], ['green', '초록동', '골동품, 만물', 0x3f8a4c], ['blue', '파랑동', '시계, 장신구', 0x2f6fb0], ['navy', '남색동', '음반, 서적', 0x27376b], ['purple', '보라동', '공예, 생활', 0x75488f]];
export const SHOPS = ['청춘1번가', '청춘다방', '레코드방', '청춘사진관', '문구점', '추억의 교실', '풍물복덕방', '전파사'], BOARDS = ['매표소', '국밥', '잔치국수', '빈대떡', '식당가', '1동', '출구', '우편함'];
ZONES.forEach((z, i) => { HALL['z' + i] = [i % 4 * 128, 312 + (i >> 2) * 28, 128, 28]; HALL['w' + i] = [i % 4 * 128, 368 + (i >> 2) * 28, 128, 28]; });
SHOPS.forEach((n, i) => { HALL['s' + i] = [i % 4 * 128, 424 + (i >> 2) * 28, 128, 28]; }); BOARDS.forEach((n, i) => { HALL['b' + i] = [256 + i % 5 * 128, 256 + (i / 5 | 0) * 28, 128, 28]; });
Object.assign(CELL, HALL);
function drawHall(x) {
  const r = rng(311), cell = (n, bg, f) => { const [a, b, w, h] = CELL[n]; x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip(); x.translate(a, b); x.fillStyle = bg; x.fillRect(0, 0, w, h); f?.(w, h); x.restore(); };
  const word = (n, bg, ink, t) => cell(n, bg, (w, h) => { x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 ${h * .74}${F}`; x.fillText(t, w / 2, h * .54, w * .92); });
  const hex = v => '#' + v.toString(16).padStart(6, '0');
  ZONES.forEach(([, a, b, c], i) => { word('z' + i, hex(c), '#fff', a); word('w' + i, '#f3efe4', hex(c), b); });
  SHOPS.forEach((n, i) => word('s' + i, ['#1f4f8f', '#6b2f1d', '#22242a', '#f0e6cf', '#d9a72e', '#2f5a3c', '#e9e2cf', '#a83a2c'][i], ['#fff', '#f3dfae', '#e8b94a', '#7a2a20', '#3a2412', '#f2efe2', '#26426b', '#fff'][i], n));
  BOARDS.forEach((n, i) => word('b' + i, ['#2f6fb0', '#8c1f1c', '#f4e9cf', '#c98a1e', '#2a2a2c', '#fff', '#1f7a45', '#b3261e'][i], ['#fff', '#fff3d6', '#8c1f1c', '#2a1508', '#f3cf62', '#333', '#fff', '#fff'][i], n));
  // shelves full of old things, and shelves and hangers full of clothes and bags
  cell('shelfA', '#2a211a', (w, h) => { for (let j = 0; j < 4; j++) { const y = j * 32; let a = 2; while (a < w) { const k = r() * 7 | 0, W = 9 + r() * 17, H = 12 + r() * 14, b = y + 29 - H; x.fillStyle = ['#b08a35', '#d9d6cc', '#5d3a22', '#2f4b6b', '#7a2f28', '#8d9298', '#3f5f4c'][r() * 7 | 0]; if (k < 2) { x.beginPath(); x.ellipse(a + W / 2, b + H * .6, W * .42, H * .42, 0, 0, 7); x.fill(); x.fillRect(a + W * .36, b, W * .28, H * .4); } else if (k === 2) { x.fillRect(a, b, W, H); x.fillStyle = '#efe8d2'; x.beginPath(); x.arc(a + W / 2, b + H / 2, min(W, H) * .34, 0, 7); x.fill(); x.fillStyle = '#222'; x.fillRect(a + W / 2, b + H * .3, 1.4, H * .22); } else { x.fillRect(a, b, W, H); x.fillStyle = 'rgba(255,240,200,.35)'; x.fillRect(a + 1.5, b + 2, W * .3, H * .7); } a += W + 1.5; } x.fillStyle = '#6b4a2c'; x.fillRect(0, y + 29, w, 3); } });
  cell('shelfB', '#1d1c20', (w, h) => { let a = 0; while (a < w) { const W = 6 + r() * 8; x.fillStyle = PALETTE[r() * 2 | 0][r() * 12 | 0]; x.beginPath(); x.moveTo(a + W * .3, 5); x.lineTo(a + W * .8, 5); x.lineTo(a + W * 1.2, 16); x.lineTo(a + W * 1.15, 74 + r() * 10); x.lineTo(a - 1, 76); x.lineTo(a, 14); x.fill(); x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(a + W * .8, 12, 1.5, 62); a += W * .8; } x.fillStyle = '#aaa'; x.fillRect(0, 4, w, 2); a = 1; while (a < w) { const W = 15 + r() * 12, H = 16 + r() * 16; x.fillStyle = PALETTE[r() * 2 | 0][r() * 12 | 0]; x.fillRect(a, 122 - H, W, H); x.strokeStyle = x.fillStyle; x.lineWidth = 2; x.beginPath(); x.arc(a + W / 2, 122 - H, W * .28, PI, 0); x.stroke(); a += W + 1; } x.fillStyle = '#6b4a2c'; x.fillRect(0, 123, w, 5); });
  cell('board', '#274a38', (w, h) => { x.strokeStyle = '#8a6a42'; x.lineWidth = 5; x.strokeRect(0, 0, w, h); x.fillStyle = '#f0f0e6'; x.font = `600 15${F}`; x.fillText('떠든 사람', 12, 24); x.fillText('오늘의 숙제', 12, 46); x.fillText('일기 쓰기', 12, 66); });
  cell('poster', '#d8c8a0', (w, h) => { for (let k = 0; k < 6; k++) { x.fillStyle = ['#b23a2c', '#2f5a86', '#d9a637', '#3e6b4a', '#e8dfc8', '#5a3b66'][k]; x.fillRect(4 + k % 3 * 41, 4 + (k / 3 | 0) * 37, 38, 34); x.fillStyle = 'rgba(255,250,230,.85)'; x.fillRect(8 + k % 3 * 41, 8 + (k / 3 | 0) * 37, 30, 5); x.beginPath(); x.arc(23 + k % 3 * 41, 25 + (k / 3 | 0) * 37, 8, 0, 7); x.fill(); } });
  cell('news', '#e6e2d6', (w, h) => { for (let i = 0; i < 24; i++) { const a = i / 24 * w; x.fillStyle = 'rgba(120,150,170,.55)'; x.fillRect(a, 3, w / 24 - 2, h - 6); } });
}
export const uv = n => { const [x, y, w, h] = CELL[n]; return [(x + B) / W, 1 - (y + h - B) / H, (x + w - B) / W, 1 - (y + B) / H]; };
const F = 'px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
const PALETTE = [['#1e2026', '#2b3246', '#4a4d55', '#3b3b3d', '#6a6256', '#7a2f2f', '#a59c8c', '#2f4a3e', '#c9c4b8', '#54658a', '#1c2430', '#8a7a5e'], ['#c14a3a', '#e2dccb', '#3c5f94', '#d9a637', '#6d8f5c', '#e6e3dc', '#d98a9a', '#5a3b66', '#1f2a44', '#b7c6d8', '#8c3040', '#f0ead8']];

function draw(x) {
  const r = rng(77), cell = (n, bg, f) => { const [a, b, w, h] = CELL[n]; x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip(); x.translate(a, b); x.fillStyle = bg; x.fillRect(0, 0, w, h); f?.(w, h); x.restore(); };
  // one garment thrown down: a body, two sleeves, a neck or a waist, folds
  const garment = (cx, cy, s, a, c) => {
    x.save(); x.translate(cx, cy); x.rotate(a); x.shadowColor = 'rgba(0,0,0,.75)'; x.shadowBlur = s * .16; x.shadowOffsetY = s * .05; x.fillStyle = c; const k = r();
    x.beginPath();
    if (k < .62) { const b = () => (r() - .5) * s * .22; x.moveTo(-s * .16, -s * .5); x.lineTo(s * .16, -s * .5); x.lineTo(s * .75 + b(), -s * .15 + b() * 2); x.lineTo(s * .62 + b(), s * .08); x.lineTo(s * .32, -s * .08); x.quadraticCurveTo(s * .38 + b(), s * .3, s * .3, s * .55 + b()); x.lineTo(-s * .3, s * .55 + b()); x.quadraticCurveTo(-s * .36, s * .2, -s * .32, -s * .08); x.lineTo(-s * .65 + b(), s * .1); x.lineTo(-s * .72 + b(), -s * .14); }
    else { const b = r() * .3; x.moveTo(-s * .28, -s * .6); x.lineTo(s * .28, -s * .6); x.lineTo(s * (.3 + b), s * .7); x.lineTo(s * (.08 + b), s * .72); x.lineTo(0, -s * .1); x.lineTo(-s * .12, s * .7); x.lineTo(-s * .36, s * .68); }
    x.closePath(); x.fill(); x.shadowColor = 'transparent'; x.clip();
    const p = r(); if (p < .25) { x.globalAlpha = .4; x.strokeStyle = r() < .5 ? '#e8e2d2' : '#101216'; x.lineWidth = s * .05; for (let i = -8; i < 9; i++) { x.beginPath(); x.moveTo(-s, i * s * .16); x.lineTo(s, i * s * .16); x.stroke(); if (p < .13) { x.beginPath(); x.moveTo(i * s * .16, -s); x.lineTo(i * s * .16, s); x.stroke(); } } }
    for (let i = 0; i < 9; i++) { x.globalAlpha = .12 + r() * .2; x.strokeStyle = r() < .6 ? '#000' : '#fff'; x.lineWidth = s * (.03 + r() * .07); const u = (r() - .5) * s, v = (r() - .5) * s; x.beginPath(); x.moveTo(u, v); x.quadraticCurveTo(u + (r() - .5) * s * .5, v + s * .25, u + (r() - .5) * s * .4, v + s * .6); x.stroke(); }
    x.restore();
  };
  ['heapA', 'heapB'].forEach((n, i) => cell(n, '#17181b', (w, h) => { for (let k = 0; k < 95; k++) garment(r() * w, r() * h, 30 + r() * 16, r() * 7, PALETTE[i][r() * 12 | 0]); }));
  cell('stone', '#aaa69c', (w, h) => { const n = 15, q = h / n; for (let j = 0; j < n; j++) { let a = j % 2 ? -14 : 0; while (a < w) { const l = 20 + r() * 17, t = 142 + r() * 46, warm = r() * 9; x.fillStyle = `rgb(${t + warm},${t + warm * .6},${t - 4})`; x.fillRect(a + 1.4, j * q + 1.4, l - 2.6, q - 2.8); for (let k = 0; k < 7; k++) { x.fillStyle = r() < .5 ? 'rgba(60,58,52,.10)' : 'rgba(235,230,220,.13)'; x.beginPath(); x.ellipse(a + 4 + r() * (l - 8), j * q + 4 + r() * (q - 8), 2 + r() * 5, 1 + r() * 2.5, r() * 3, 0, 7); x.fill(); } a += l; } } const g = x.createLinearGradient(0, h * .8, 0, h); g.addColorStop(0, 'rgba(40,46,36,0)'); g.addColorStop(1, 'rgba(40,46,36,.4)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  cell('books', '#2a2420', (w, h) => { for (let j = 0; j < 14; j++) { let a = 0; while (a < w) { const l = 26 + r() * 34; x.fillStyle = ['#e8e0cd', '#b8452f', '#2f5a86', '#d8c9a4', '#3e6b4a', '#f1efe6', '#6b4a36', '#c9a640', '#1f2b3e'][r() * 9 | 0]; x.fillRect(a, j * 9.2 + .6, l - 1, 8); x.fillStyle = r() < .5 ? 'rgba(20,20,20,.55)' : 'rgba(250,245,230,.7)'; x.fillRect(a + 4, j * 9.2 + 3, l * .5, 2.6); a += l; } } });
  cell('junk', '#3b3f4a', (w, h) => { for (let k = 0; k < 230; k++) { const c = ['#16171a', '#8d9298', '#c8b27a', '#b23a2c', '#2e5c93', '#e4e1d8', '#5d4a38', '#d0a53a', '#3f7a5a', '#a7a9ad'][r() * 10 | 0], a = r() * w, b = r() * h; x.save(); x.translate(a, b); x.rotate(r() * 6); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 2; x.shadowOffsetY = 1.5; x.fillStyle = c; if (k % 4 === 0) { x.beginPath(); x.arc(0, 0, 3 + r() * 4, 0, 7); x.fill(); x.fillStyle = '#eee'; x.beginPath(); x.arc(0, 0, 2, 0, 7); x.fill(); } else x.fillRect(-7, -2.5, 7 + r() * 9, 3 + r() * 6); x.restore(); } });
  cell('fold', '#555', (w, h) => { for (let i = 0; i < 26; i++) { const a = i / 26 * w, t = 150 + r() * 90; x.fillStyle = `rgb(${t},${t},${t})`; x.fillRect(a, 0, w / 26 - .8, h); } const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(0,0,0,.35)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  cell('tarp', '#c4c4c4', (w, h) => { for (let i = 0; i < 90; i++) { x.globalAlpha = .1 + r() * .16; x.strokeStyle = r() < .55 ? '#333' : '#fff'; x.lineWidth = 1 + r() * 5; const a = r() * w, b = r() * h; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + r() * 40 - 20, b + 20, a + r() * 60 - 30, b + 44); x.stroke(); } });
  const text = (n, bg, ink, t, weight = 800, k = .72) => cell(n, bg, (w, h) => { x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${weight} ${h * k}${F}`; const m = x.measureText(t).width; if (m > w * .93) x.font = `${weight} ${h * k * w * .93 / m}${F}`; x.fillText(t, w / 2, h * .54); });
  text('folk', '#8f86c4', '#f7f6ff', '서울풍물시장', 700);   for (const [n, t] of [['only', '보행자전용도로'], ['when', '토,일,공휴일 12~18시']]) { const [a, b, w, h] = CELL[n], q = [...t]; x.clearRect(a, b, w, h); x.fillStyle = '#dcae38'; x.textAlign = 'center'; x.textBaseline = 'middle'; if (n === 'only') { x.font = `800 ${h * .95}${F}`; q.forEach((c, i) => x.fillText(c, a + (i + .5) * w / 7, b + h * .54)); } else { x.font = `800 ${h * .8}${F}`; x.fillText(t, a + w / 2, b + h * .54, w * .96); } }
  const card = (n, t, bg = '#f4f1e6', ink = '#c0271c') => { text(n, bg, ink, t, 900, .62); const [a, b, w, h] = CELL[n]; x.strokeStyle = ink; x.lineWidth = 2; x.strokeRect(a + 3, b + 3, w - 6, h - 6); };
  card('c1000', '골라 1,000원'); card('c2000', '바지 2,000원', '#f7e04a', '#1b1b1b'); card('c5000', '신발 5,000원', '#fff', '#1d3f86'); card('toast', '토스트 천원', '#c8321f', '#fff6d8'); card('cart', '냉커피 식혜', '#1f6b45', '#fff'); card('old', '옛날 물건', '#3a2a1e', '#e8cf95');
  cell('shoes', '#2b3a55', (w, h) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { const c = ['#e9e7e0', '#1b1b1e', '#7a4a2a', '#b7352a', '#3b5d8f', '#8e9196', '#c9a23c'][r() * 7 | 0]; for (const s of [0, 11]) { const a = 3 + i * 25 + s, b = 3 + j * 28; x.fillStyle = 'rgba(0,0,0,.45)'; x.beginPath(); x.ellipse(a + 5.5, b + 13, 5.6, 12.6, 0, 0, 7); x.fill(); x.fillStyle = c; x.beginPath(); x.ellipse(a + 5, b + 12, 4.8, 11.6, 0, 0, 7); x.fill(); x.fillStyle = '#15151a'; x.beginPath(); x.ellipse(a + 5, b + 17, 2.9, 5, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.65)'; for (let q = 0; q < 3; q++) x.fillRect(a + 2.4, b + 6 + q * 2.2, 5.2, 1); } } });
  cell('cloth', '#bdbdbd', (w, h) => { for (let i = 0; i < 12; i++) { const a = r() * w; x.globalAlpha = .28; x.fillStyle = i % 2 ? '#222' : '#fff'; x.beginPath(); x.moveTo(a, h * .1); x.lineTo(a + 7, h * .1); x.lineTo(a + 10 * r() - 3, h); x.lineTo(a - 5, h); x.fill(); } });
  cell('denim', '#3f5878', (w, h) => { for (let i = 0; i < 12; i++) { x.fillStyle = i % 3 ? `rgba(20,30,50,${.2 + r() * .4})` : 'rgba(170,190,215,.5)'; x.fillRect(0, i * h / 12, w, 1.5 + r() * 5); } });
  cell('crate', '#fff', (w, h) => { x.fillStyle = 'rgba(0,0,0,.62)'; for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) x.fillRect(3 + i * 10, 6 + j * 12.5, 7, 8); });
  cell('rug', '#2f4d8f', (w, h) => { for (let i = 0; i < 9; i++) { x.fillStyle = i % 2 ? '#c23a30' : '#e8e4d6'; x.fillRect(i * 7.4, 0, 2.6, h); x.globalAlpha = .6; x.fillRect(0, i * 7, w, 2); x.globalAlpha = 1; } });
  cell('dial', '#2a1f16', w => { x.fillStyle = '#efe8d2'; x.beginPath(); x.arc(28, 28, 25, 0, 7); x.fill(); x.strokeStyle = '#1c1712'; x.lineWidth = 2; for (let i = 0; i < 12; i++) { const a = i * PI / 6; x.beginPath(); x.moveTo(28 + cos(a) * 20, 28 + sin(a) * 20); x.lineTo(28 + cos(a) * 24, 28 + sin(a) * 24); x.stroke(); } x.lineWidth = 3; x.beginPath(); x.moveTo(20, 18); x.lineTo(28, 28); x.lineTo(42, 22); x.stroke(); });
  cell('lp', '#9c3b2c', () => { x.fillStyle = '#121214'; x.beginPath(); x.arc(28, 28, 26, 0, 7); x.fill(); x.strokeStyle = '#3a3a3e'; for (let q = 11; q < 26; q += 3) { x.beginPath(); x.arc(28, 28, q, 0, 7); x.stroke(); } x.fillStyle = '#d8a23a'; x.beginPath(); x.arc(28, 28, 9, 0, 7); x.fill(); });
  cell('brass', '#9a7a34', (w, h) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#5d4517'); g.addColorStop(.35, '#f1dc95'); g.addColorStop(.55, '#a98235'); g.addColorStop(1, '#4a3512'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  cell('tile', '#26282b', (w, h) => { for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? '#3b3e42' : '#1a1b1e'; x.fillRect(i * 10.7, 0, 6, h); } for (let j = 0; j < 4; j++) { x.fillStyle = 'rgba(0,0,0,.4)'; x.fillRect(0, j * 14, w, 2); } });
  text('gate', '#101114', '#ff9d3a', '영업시간 10:00~19:00  식당가 21:00까지', 700, .56);
  cell('shut', '#d9d4c8', (w, h) => { const c = ['#c94a42', '#e9e6dc', '#d9b04a', '#4d7fae', '#e9e6dc', '#5e9a72', '#c78bb0', '#e9e6dc']; for (let j = 0; j < 20; j++) { x.fillStyle = c[j * 5 % 8]; x.fillRect(0, j * 4, w, 3.2); x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(0, j * 4 + 3.2, w, .8); } });
  text('hours', '#b9202a', '#fff', '화요일은 쉽니다', 800, .36);
  cell('glow', '#ffe2ac'); cell('white', '#fff');
}

export function sheet(THREE, hall = false) {
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = W; c.height = H; draw(x); if (hall) drawHall(x);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; if (!globalThis.__game?.renderer?.isWebGPURenderer) t.type = 1018; return t; // 16 bits a dot; made linear in the shader
}
export function paint(THREE, map, night, hall = false) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, map, roughness: .86, metalness: 0, envMapIntensity: .6, alphaTest: .5, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    s.uniforms.uNight = night;
    s.fragmentShader = (hall ? '#define HALL\n' : '') + 'uniform float uNight;\n' + s.fragmentShader
      .replace('#include <map_fragment>', 'vec4 tx=texture2D(map,vMapUv);tx.rgb*=tx.rgb*(tx.rgb*.305+.682)+.0125;diffuseColor*=tx;')
      .replace('#include <color_fragment>', 'diffuseColor.rgb*=vColor.rgb*vColor.rgb;')
      .replace('#include <emissivemap_fragment>', 'if(vMapUv.y<.06&&vMapUv.x>.9609&&vMapUv.x<.9766)totalEmissiveRadiance+=vColor.rgb*vec3(1.,.86,.66)*(.25+3.5*uNight);\n#ifndef HALL\nelse{totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.82,.6)*uNight*.16;if(vMapUv.y<.06&&vMapUv.x>.989||vMapUv.x<.25&&vMapUv.y>.39&&vMapUv.y<.5)totalEmissiveRadiance+=diffuseColor.rgb*(1.-uNight)*.42;}\n#endif\n');
  };
  m.customProgramCacheKey = () => 'market-dongmyo-1' + hall; return m;
}

// ---- shapes. at(x, y, z, yaw, sx, sz): everything after stands there; sx, sz: how the ground rises along the two axes
const PLAIN = (() => { const [x, y, w, h] = CELL.white; const a = (x + w / 2) / W, b = 1 - (y + h / 2) / H; return [a, b, a, b]; })(), CLOTHUV = (() => { const a = 1016 / W, b = PLAIN[1]; return [a, b, a, b]; })(), GLOW = (() => { const [x, y, w, h] = CELL.glow; const a = (x + w / 2) / W, b = 1 - (y + h / 2) / H; return [a, b, a, b]; })();
export function builder(THREE) {
  const P = [], N = [], C = [], U = [], I = []; let X = 0, Y = 0, Z = 0, co = 1, si = 0, SX = 0, SZ = 0, low = null;
  const vert = (x, y, z, a, b, c, col, u, v) => { const px = X + co * x + si * z, pz = Z - si * x + co * z; P.push(px, low && y < .05 ? low(px, pz, Y) + y + .012 : Y + y + x * SX + z * SZ, pz); N.push(co * a + si * c, b, -si * a + co * c); C.push(...col); U.push(u, v); return P.length / 3 - 1; };
  const T = {
    get mark() { return I.length; }, get triangles() { return I.length / 3; },
    at(x, y, z, yaw = 0, sx = 0, sz = 0) { X = x; Y = y; Z = z; co = cos(yaw); si = sin(yaw); SX = sx; SZ = sz; return T; },
    /** what lies flat follows the ground: f(x, z, y) */
    drape(f) { low = f; return T; },
    /** four corners in a row, seen from the side where they run against the clock */
    quad(p, hex = 0xffffff, q = PLAIN) { const [a, b, , d] = p, e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = hypot(...n) || 1, c = lin(hex), k = p.map((v, i) => vert(...v, n[0] / l, n[1] / l, n[2] / l, c, i === 0 || i === 3 ? q[0] : q[2], i < 2 ? q[1] : q[3])); I.push(k[0], k[1], k[2], k[0], k[2], k[3]); return T; },
    /** a box standing on y, turned by ry. tex: picture of the sides, top: of the lid */
    box(hex, x, y, z, w, h, d, { ry = 0, tex, top, low = false } = {}) {
      const c = cos(ry), s = sin(ry), v = (a, b, e) => [x + c * a + s * e, y + b, z - s * a + c * e], a = w / 2, e = d / 2, q = tex ? uv(tex) : PLAIN;
      T.quad([v(-a, 0, e), v(a, 0, e), v(a, h, e), v(-a, h, e)], hex, q).quad([v(a, 0, -e), v(-a, 0, -e), v(-a, h, -e), v(a, h, -e)], hex, q).quad([v(a, 0, e), v(a, 0, -e), v(a, h, -e), v(a, h, e)], hex, q).quad([v(-a, 0, -e), v(-a, 0, e), v(-a, h, e), v(-a, h, -e)], hex, q).quad([v(-a, h, e), v(a, h, e), v(a, h, -e), v(-a, h, -e)], hex, top ? uv(top) : q);
      if (low) T.quad([v(-a, 0, -e), v(a, 0, -e), v(a, 0, e), v(-a, 0, e)], hex); return T;
    },
    /** a round thing: rings of [radius, height] from below */
    turn(hex, x, y, z, rings, n = 8, tex) { const c = lin(hex), q = tex ? uv(tex) : PLAIN, base = P.length / 3; rings.forEach(([r, h], j) => { const a = rings[max(0, j - 1)], b = rings[min(rings.length - 1, j + 1)], ny = a[0] - b[0], nr = b[1] - a[1], l = hypot(ny, nr) || 1; for (let i = 0; i <= n; i++) { const t = i / n * 2 * PI; vert(x + cos(t) * r, y + h, z - sin(t) * r, cos(t) * nr / l, ny / l, -sin(t) * nr / l, c, q[0] + (q[2] - q[0]) * i / n, q[1] + (q[3] - q[1]) * j / (rings.length - 1)); } }); for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) { const k = base + j * (n + 1) + i; I.push(k, k + 1, k + n + 2, k, k + n + 2, k + n + 1); } return T; },
    /** a thin bar from a to b */
    bar(hex, a, b, r = .015, n = 3) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...d), u = d.map(v => v / l), p = abs(u[1]) > .9 ? [1, 0, 0] : [0, 1, 0], s = [u[1] * p[2] - u[2] * p[1], u[2] * p[0] - u[0] * p[2], u[0] * p[1] - u[1] * p[0]], m = hypot(...s), e = s.map(v => v / m), f = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]], c = lin(hex), base = P.length / 3; for (let i = 0; i <= n; i++) { const t = i / n * 2 * PI, k = [0, 1, 2].map(j => e[j] * cos(t) + f[j] * sin(t)); for (const o of [a, b]) vert(o[0] + k[0] * r, o[1] + k[1] * r, o[2] + k[2] * r, ...k, c, PLAIN[0], PLAIN[1]); } for (let i = 0; i < n; i++) { const k = base + i * 2; I.push(k, k + 2, k + 3, k, k + 3, k + 1); } return T; },
    /** a soft sheet over a thing: nx x nz squares, high(u, v) with u, v from -1 to 1 */
    field(hex, x, y, z, w, d, nx, nz, high, q, { ry = 0, wobble = 0, seed = 1, tint = 0 } = {}) {
      const r = rng(seed * 7919 + 13), c = cos(ry), s = sin(ry), h = [], px = [], pz = [], base = P.length / 3, col = lin(hex);
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const u = i / nx * 2 - 1, v = j / nz * 2 - 1, e = i % nx && j % nz ? 1 : 1.4; h.push(high(u, v, r)); px.push(u * w / 2 + (r() - .5) * wobble * e); pz.push(v * d / 2 + (r() - .5) * wobble * e); }
      const g = (i, j) => h[max(0, min(nz, j)) * (nx + 1) + max(0, min(nx, i))];
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const k = j * (nx + 1) + i, a = -(g(i + 1, j) - g(i - 1, j)) / (w / nx * 2), b = -(g(i, j + 1) - g(i, j - 1)) / (d / nz * 2), l = hypot(a, 1, b), t = 1 - r() * tint; vert(x + c * px[k] + s * pz[k], y + h[k], z - s * px[k] + c * pz[k], (c * a + s * b) / l, 1 / l, (c * b - s * a) / l, col.map(o => o * t), q[0] + (q[2] - q[0]) * i / nx, q[3] + (q[1] - q[3]) * j / nz); }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = base + j * (nx + 1) + i, m = k + nx + 1; if ((i + j) % 2) I.push(k, m, m + 1, k, m + 1, k + 1); else I.push(k, m, k + 1, k + 1, m, m + 1); } return T;
    },
    finish(name, material) {
      const size = [], o = [0, 1, 2].map(a => { let lo = 1e9, hi = -1e9; for (let i = a; i < P.length; i += 3) { lo = min(lo, P[i]); hi = max(hi, P[i]); } size.push((hi - lo) / 2); return P.length ? (lo + hi) / 2 : 0; }), R = max(...size) * 1.0001 || 1, n = P.length / 3, g = new THREE.BufferGeometry(), nn = new Int8Array(n * 4), cc = new Uint8Array(n * 4), uu = new Uint16Array(n * 2), pp = new Int16Array(n * 4); // 2 mm steps over 110 m
      for (let i = 0; i < n; i++) { for (let a = 0; a < 3; a++) { pp[i * 4 + a] = round((P[i * 3 + a] - o[a]) / R * 32767); nn[i * 4 + a] = round(N[i * 3 + a] * 127); cc[i * 4 + a] = min(255, C[i * 3 + a]); } cc[i * 4 + 3] = 255; uu[i * 2] = round(U[i * 2] * 65535); uu[i * 2 + 1] = round(U[i * 2 + 1] * 65535); }
      const put = (k, a, s, norm) => g.setAttribute(k, new THREE.BufferAttribute(a, s, norm)); put('position', pp, 4, true); put('normal', nn, 4, true); put('color', cc, 4, true); put('uv', uu, 2, true); g.setIndex(new THREE.BufferAttribute(new (n > 65535 ? Uint32Array : Uint16Array)(I), 1)); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, material); m.position.set(...o); m.scale.setScalar(R); m.name = name; m.castShadow = m.receiveShadow = true; P.length = N.length = C.length = U.length = I.length = 0; return m;
    },
  };
  return T;
}
const part = (n, a, b, w, h) => { const q = uv(n), u = q[2] - q[0], v = q[3] - q[1]; return [q[0] + u * a, q[1] + v * b, q[0] + u * (a + w), q[1] + v * (b + h)]; };

/** The goods. x runs along the stall, +z is where the customers stand. */
export function goods(T) {
  const CLOTH = [0x2c3142, 0xd8d3c6, 0x8a3b36, 0x3d5a48, 0x6e6257, 0xb99a62, 0x4a6a94, 0x232326, 0xc7867c, 0xa8adb2, 0x5a3f5e, 0xe2ddd0];
  const G = {
    /** a sheet on the ground with a heap of clothes on it */
    heap(x, z, w, d, h, seed, { rug = 0x2f5aa0, kind = seed % 2 ? 'heapA' : 'heapB', y = 0 } = {}) {
      if (rug != null) T.quad([[x - w / 2 - .22, y + .012, z + d / 2 + .2], [x + w / 2 + .2, y + .012, z + d / 2 + .16], [x + w / 2 + .24, y + .012, z - d / 2 - .1], [x - w / 2 - .18, y + .012, z - d / 2 - .12]], rug, uv('tarp'));
      const r = rng(seed * 31 + 5), a = r() * .5, b = r() * .5, big = min(1, w / 2.4), bumps = Array.from({ length: 4 }, () => [r() * 1.5 - .75, r() * 1.2 - .6, .4 + r() * .5]);
      return T.field(0xffffff, x, y + .012, z, w, d, max(5, round(w * 3.6)), max(4, round(d * 4)), (u, v, q) => { const e = max(0, 1 - u ** 4) * max(0, 1 - v ** 4); let k = 0; for (const [p, o, s] of bumps) k = max(k, 1 - ((u - p) ** 2 + (v - o) ** 2) / (s * 1.8)); return e < .001 ? 0 : h * e * (.32 + .55 * max(0, k)) + q() * .075; }, part(kind, a * (1 - big), b * .6, big, .55 + min(.45 - b * .27, d / 5)), { wobble: .1, seed, tint: .22 });
    },
    /** clothes on hangers over a bar */
    rack(x, z, l, seed, { h = 1.55, ry = 0, two = false } = {}) {
      const c = cos(ry), s = sin(ry), v = (a, y, b) => [x + c * a + s * b, y, z - s * a + c * b], r = rng(seed * 97 + 3); for (const a of [-l / 2, l / 2]) { T.bar(0x9a9da1, v(a, .04, 0), v(a, h, 0), .016); T.bar(0x8a8d91, v(a, .04, -.26), v(a, .04, .26), .016); } T.bar(0xa9acb0, v(-l / 2, h, 0), v(l / 2, h, 0), .014);
      const n = floor(l / .115); for (let i = 0; i < n; i++) { if (r() < .07) continue; const a = -l / 2 + .08 + i * (l - .16) / (n - 1), w = .40 + r() * .1, len = .62 + r() * .42, t = .045 + r() * .025, hex = CLOTH[(seed * 5 + (i / 2 | 0) * 7 + (r() * 3 | 0)) % 12], y1 = h - .05, y0 = y1 - len, k = (r() - .5) * .25, q = uv('cloth'), lo = w / 2 + .02; // a thin wedge: narrow at the shoulder, two broad sides, edges to the front
        const F1 = v(a - t + k * .1, y0, lo), F2 = v(a + t + k * .1, y0, lo), F3 = v(a + t * .7, y1 - .1, w / 2 - .03), F4 = v(a - t * .7, y1 - .1, w / 2 - .03), B1 = v(a - t, y0, -lo), B2 = v(a + t, y0, -lo), B3 = v(a + t * .7, y1 - .1, -w / 2 + .03), B4 = v(a - t * .7, y1 - .1, -w / 2 + .03), top = v(a, y1 + .02, 0);
        T.quad([F1, F2, F3, F4], hex, q).quad([B2, B1, B4, B3], hex, q).quad([F2, B2, B3, F3], hex, q).quad([B1, F1, F4, B4], hex, q).quad([F4, F3, top, top], hex, q); }
      return G;
    },
    /** shoes in pairs, on a sheet or a table top */
    shoes(x, z, w, d, seed, y = 0, rug = 0x3a4a66) {
      const r = rng(seed * 53 + 7), nx = max(2, floor(w / .31)), nz = max(1, floor(d / .42)); if (rug != null) T.quad([[x - w / 2 - .1, y + .01, z + d / 2 + .1], [x + w / 2 + .1, y + .01, z + d / 2 + .1], [x + w / 2 + .1, y + .01, z - d / 2 - .1], [x - w / 2 - .1, y + .01, z - d / 2 - .1]], rug, uv('tarp'));
      const C = [0xe8e6de, 0x202124, 0x6d4326, 0xa6352c, 0x3a5a88, 0x85888d, 0x4b3a2e, 0xd8c9a8]; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { if (r() < .06) continue; const hex = C[r() * 8 | 0], a = x - w / 2 + (i + .5) * w / nx, b = z - d / 2 + (j + .5) * d / nz, boot = r() < .14; for (const s of [-.055, .055]) { const X = a + s, t = (r() - .5) * .02; // toe towards the customer
        T.quad([[X - .046, y + .02, b + .145 + t], [X + .046, y + .02, b + .145 + t], [X + .036, y + (boot ? .2 : .115), b - .02 + t], [X - .036, y + (boot ? .2 : .115), b - .02 + t]], hex).quad([[X - .036, y + (boot ? .2 : .115), b - .02 + t], [X + .036, y + (boot ? .2 : .115), b - .02 + t], [X + .036, y + (boot ? .22 : .1), b - .13 + t], [X - .036, y + (boot ? .22 : .1), b - .13 + t]], 0x17171a);
          if (s > 0) T.quad([[X + .046, y + .012, b + .14 + t], [X + .042, y + .012, b - .14 + t], [X + .036, y + (boot ? .22 : .1), b - .13 + t], [X + .038, y + .09, b + .03 + t]], hex); else T.quad([[X - .042, y + .012, b - .14 + t], [X - .046, y + .012, b + .14 + t], [X - .038, y + .09, b + .03 + t], [X - .036, y + (boot ? .22 : .1), b - .13 + t]], hex); } }
      return G;
    },
    table(x, z, w, d, h = .62, hex = 0x7d6a52, cover = null) { T.box(hex, x, h - .04, z, w, .04, d, { low: true }); if (cover != null) T.quad([[x - w / 2, .16, z + d / 2 + .02], [x + w / 2, .16, z + d / 2 + .02], [x + w / 2, h, z + d / 2 + .02], [x - w / 2, h, z + d / 2 + .02]], cover, uv('tarp')).quad([[x - w / 2, h + .004, z + d / 2 + .02], [x + w / 2, h + .004, z + d / 2 + .02], [x + w / 2, h + .004, z - d / 2], [x - w / 2, h + .004, z - d / 2]], cover, uv('tarp')); for (const a of [-1, 1]) for (const b of [-1, 1]) T.bar(0x6f7276, [x + a * (w / 2 - .06), 0, z + b * (d / 2 - .06)], [x + a * (w / 2 - .06), h - .04, z + b * (d / 2 - .06)], .016); return G; },
    crate(x, y, z, hex, ry = 0) { T.box(hex, x, y, z, .5, .3, .36, { ry, tex: 'crate' }); return G; },
    /** books in stacks, spines to the front */
    books(x, z, w, y = 0, seed = 1, high = .5) { const r = rng(seed * 11 + 1), n = max(1, floor(w / .25)); for (let i = 0; i < n; i++) { const h = high * (.5 + r() * .5), a = r() * .7, q = part('books', a * .8, 0, .2, min(1, h / .9)), X = x - w / 2 + (i + .5) * w / n, t = (r() - .5) * .16, c = cos(t), s = sin(t), v = (p, e, f) => [X + c * p + s * f, y + e, z - s * p + c * f]; T.quad([v(-.11, 0, .15), v(.11, 0, .15), v(.11, h, .15), v(-.11, h, .15)], 0xffffff, q).quad([v(.11, 0, .15), v(.11, 0, -.15), v(.11, h, -.15), v(.11, h, .15)], 0xe9e2d0, part('books', .1, 0, .02, min(1, h / .9))).quad([v(-.11, 0, -.15), v(-.11, 0, .15), v(-.11, h, .15), v(-.11, h, -.15)], 0xe9e2d0, part('books', .5, 0, .02, min(1, h / .9))).quad([v(-.11, h, .15), v(.11, h, .15), v(.11, h, -.15), v(-.11, h, -.15)], [0xb8452f, 0x2f5a86, 0xe8e0cd, 0x3e6b4a, 0xd0ab45][r() * 5 | 0]); } return G; },
    /** small things of every sort, some of them standing up */
    junk(x, z, w, d, seed, y = 0, rug = 0x4a5160, tall = 5) {
      const r = rng(seed * 71 + 9); T.quad([[x - w / 2, y + .012, z + d / 2], [x + w / 2, y + .012, z + d / 2], [x + w / 2, y + .012, z - d / 2], [x - w / 2, y + .012, z - d / 2]], 0xffffff, part('junk', r() * .1, 0, .9, 1));
      for (let i = 0; i < tall; i++) { const a = x - w / 2 + .12 + r() * (w - .24), b = z - d / 2 + .1 + r() * (d - .2), k = r() * 10 | 0, t = (r() - .5) * .8; if (k === 0) G.radio(a, y, b, t); else if (k === 1) G.vase(a, y, b, .16 + r() * .16, seed + i); else if (k === 2) G.clock(a, y, b, .2 + r() * .12, t); else if (k === 3) T.turn(0xffffff, a, y, b, [[.05, 0], [.075, .01], [.03, .05], [.055, .12], [.075, .2], [.06, .2]], 8, 'brass'); else if (k === 4) G.phone(a, y, b, [0x1b1b1d, 0xa8332a, 0xe6dfc8][i % 3], t); else if (k === 5) T.box([0x5a4330, 0x8c6a42, 0x3a3f49][i % 3], a, y, b, .2 + r() * .12, .1 + r() * .14, .16, { ry: t }); else T.turn([0x30628c, 0xb84a34, 0x9da2a7][i % 3], a, y, b, [[.05, 0], [.055, .15], [.02, .19], [.02, .24], [0, .24]], 7); } return G;
    },
    radio(x, y, z, ry = 0) { T.box(0x3a2c22, x, y, z, .32, .19, .1, { ry }); const c = cos(ry), s = sin(ry), v = (a, b) => [x + c * a + s * .054, y + b, z - s * a + c * .054]; T.quad([v(-.14, .03), v(.02, .03), v(.02, .16), v(-.14, .16)], 0xb8a987, uv('crate')).quad([v(.04, .05), v(.14, .05), v(.14, .15), v(.04, .15)], 0xffffff, uv('dial')); return G; },
    clock(x, y, z, s = .26, ry = 0) { T.box(0x4a2f1c, x, y, z, s, s * 1.2, .09, { ry }); const c = cos(ry), n = sin(ry), v = (a, b) => [x + c * a + n * .049, y + b, z - n * a + c * .049]; T.quad([v(-s * .4, s * .22), v(s * .4, s * .22), v(s * .4, s * 1.06), v(-s * .4, s * 1.06)], 0xffffff, uv('dial')); return G; },
    vase(x, y, z, h, seed) { const c = [0xdfe3df, 0x7fa394, 0x5a4030, 0x31507a, 0xc9b68a][seed % 5]; T.turn(c, x, y, z, [[h * .2, 0], [h * .34, h * .3], [h * .36, h * .55], [h * .16, h * .85], [h * .2, h]], 9); return G; },
    phone(x, y, z, hex, ry = 0) { T.box(hex, x, y, z, .2, .09, .18, { ry }); T.box(hex, x, y + .1, z, .24, .035, .05, { ry }); const c = cos(ry), s = sin(ry), v = (a, b) => [x + c * a + s * b, y + .092, z - s * a + c * b]; T.quad([v(-.055, .085), v(.055, .085), v(.055, -.02), v(-.055, -.02)], 0xffffff, uv('dial')); return G; },
    /** hats or bags in rows */
    bags(x, z, w, y, seed) { const r = rng(seed * 17 + 2), n = floor(w / .34); for (let i = 0; i < n; i++) { const a = x - w / 2 + (i + .5) * w / n, c = [0x2a2a2d, 0x7a4b2c, 0x9b2f2c, 0x39465c, 0xb89a6b, 0x4d5b45][r() * 6 | 0], h = .22 + r() * .1; T.quad([[a - .14, y, z + .07], [a + .14, y, z + .07], [a + .11, y + h, z + .015], [a - .11, y + h, z + .015]], c, uv('cloth')).quad([[a + .14, y, z - .07], [a - .14, y, z - .07], [a - .11, y + h, z - .015], [a + .11, y + h, z - .015]], c).quad([[a + .14, y, z + .07], [a + .14, y, z - .07], [a + .11, y + h, z - .015], [a + .11, y + h, z + .015]], c).quad([[a - .14, y, z - .07], [a - .14, y, z + .07], [a - .11, y + h, z + .015], [a - .11, y + h, z - .015]], c); T.bar(c, [a - .07, y + h, z], [a - .04, y + h + .11, z], .008, 3).bar(c, [a - .04, y + h + .11, z], [a + .04, y + h + .11, z], .008, 3).bar(c, [a + .04, y + h + .11, z], [a + .07, y + h, z], .008, 3); } return G; },
    hats(x, z, w, y, seed) { const r = rng(seed * 19 + 4), n = floor(w / .3); for (let i = 0; i < n; i++) for (const b of [-.15, .15]) { const a = x - w / 2 + (i + .5) * w / n, c = [0x2b2d33, 0xc9bea2, 0x6b4a36, 0x34507a, 0x8a2f35, 0xe6e2d6][r() * 6 | 0]; T.turn(c, a, y, z + b, [[.145, .012], [.095, .03], [.08, .115], [0, .125]], 5); } return G; },
    /** folded clothes in piles on a table */
    folded(x, z, w, d, y, seed) { const r = rng(seed * 23 + 8), n = floor(w / .36), m = max(1, floor(d / .32)); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const h = .08 + r() * .2; T.box(r() < .35 ? 0xffffff : CLOTH[r() * 12 | 0], x - w / 2 + (i + .5) * w / n, y, z - d / 2 + (j + .5) * d / m, .3, h, .26, { ry: (r() - .5) * .14, tex: r() < .5 ? 'denim' : 'cloth' }); } return G; },
    /** a card with a price on a stick or against something */
    card(n, x, y, z, w = .5, ry = 0) { const c = cos(ry), s = sin(ry), h = w * .44, v = (a, b, e = 0) => [x + c * a + s * e, y + b, z - s * a + c * e]; T.quad([v(-w / 2, 0), v(w / 2, 0), v(w / 2, h, -.05), v(-w / 2, h, -.05)], 0xffffff, uv(n)); return G; },
    /** goods packed under a tarpaulin, tied with a cord */
    tarp(x, z, w, d, h, hex, seed) {
      T.field(hex, x, 0, z, w, d, max(5, round(w * 2.6)), 5, (u, v, r) => { const k = min(1, 6 * (1 - abs(u))) * min(1, 5 * (1 - abs(v))); return k <= 0 ? .01 : h * k ** .4 * (.8 + .2 * sin(u * 5 + seed) * cos(v * 3 + seed)) + (r() - .5) * .09; }, uv('tarp'), { wobble: .07, seed, tint: .14 });
      for (const a of [-.24, .26]) { const X = x + a * w; T.bar(0xd8c98f, [X, .03, z + d / 2 + .02], [X + .04, h * .93, z + d * .28], .009, 3); } return G;
    },
    stool(x, z, hex = 0xb3322c, h = .4) { T.turn(hex, x, 0, z, [[.15, 0], [.125, h - .02], [.15, h - .02], [.15, h], [0, h]], 6); return G; },
    chair(x, z, hex = 0xdcdcd6, ry = 0) { const c = cos(ry), s = sin(ry), v = (a, b) => [x + c * a + s * b, z - s * a + c * b]; T.box(hex, x, .4, z, .42, .04, .42, { ry }); const [a, b] = v(0, -.2); T.box(hex, a, .44, b, .42, .4, .03, { ry }); for (const p of [-.18, .18]) for (const q of [-.18, .18]) { const [e, f] = v(p, q); T.bar(hex, [e, 0, f], [e, .4, f], .018, 3); } return G; },
    /** a round parasol: colours go round */
    parasol(x, z, r, hexes, h = 2.15, tilt = 0) {
      const n = 8, rim = .34; T.turn(0x55585c, x, 0, z, [[.2, 0], [.2, .07], [.03, .1], [.02, .1]], 8); T.bar(0xd3d5d7, [x, .08, z], [x, h + .42, z], .02, 5);
      for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, c = hexes[i % hexes.length], y = q => h + sin(q) * tilt; T.quad([[x + cos(b) * r, y(b), z + sin(b) * r], [x + cos(a) * r, y(a), z + sin(a) * r], [x, h + .46, z], [x, h + .46, z]], c, CLOTHUV).quad([[x + cos(b) * r, y(b) - rim * .5, z + sin(b) * r], [x + cos(a) * r, y(a) - rim * .5, z + sin(a) * r], [x + cos(a) * r, y(a), z + sin(a) * r], [x + cos(b) * r, y(b), z + sin(b) * r]], c, CLOTHUV); } return G;
    },
    /** the square parasol of the Folk Flea Market: one pole, a low pyramid, a deep edge with the name of the market */
    square(x, z, s, hex, { h = 2.12, name = true, edge = null, post = true } = {}) {
      const a = s / 2, e = edge ?? hex, K = [[-a, a], [a, a], [a, -a], [-a, -a]]; if (post) { T.box(0x4c4f55, x, 0, z, .46, .07, .46); T.bar(0xd8dade, [x, .06, z], [x, h + .62, z], .021, 5); }
      K.forEach((p, i) => { const q = K[(i + 1) % 4], A = [x + p[0], h, z + p[1]], D = [x + q[0], h, z + q[1]]; T.quad([A, D, [x, h + .66, z], [x, h + .66, z]], hex, CLOTHUV); T.quad([[A[0], h - .3, A[2]], [D[0], h - .3, D[2]], D, A], e, CLOTHUV); if (name) { const L = (k, t, o) => [A[0] + (D[0] - A[0]) * k + (x - (A[0] + D[0]) / 2) * t, h + .66 * t + o, A[2] + (D[2] - A[2]) * k + (z - (A[2] + D[2]) / 2) * t]; T.quad([L(.2, .1, .02), L(.8, .1, .02), L(.8, .42, .02), L(.2, .42, .02)], hex === 0x8f86c4 ? 0xffffff : 0xe4f0ff, uv('folk')); } }); return G;
    },
    /** a folding tent on four legs */
    /** cloth over the pavement from a shop front (z0) outwards to z1, in stripes */
    awning(x, z0, z1, w, hexes, h0 = 2.75, h1 = 2.2, legs = true) { const n = max(4, round(w / .32)); for (let i = 0; i < n; i++) { const a = x - w / 2 + i * w / n, b = a + w / n, c = hexes[i % hexes.length]; T.quad([[a, h1, z1], [b, h1, z1], [b, h0, z0], [a, h0, z0]], c, CLOTHUV).quad([[a, h1 - .22, z1], [b, h1 - .22, z1], [b, h1, z1], [a, h1, z1]], c); } if (legs) for (const a of [-w / 2 + .05, w / 2 - .05]) T.bar(0xb9bcbf, [x + a, 0, z1 - .06], [x + a, h1, z1 - .06], .02, 5); return G; },
    lamp(x, y, z, r = .045) { const b = T.mark; T.turn(0xffffff, x, y, z, [[0, 0], [r, r], [0, r * 2.2]], 6, 'glow'); return b, G; },
  };
  G.tent = (x, z, w, d, hex, { h = 2.05, edge = hex } = {}) => {
    const a = w / 2, b = d / 2, K = [[-a, b], [a, b], [a, -b], [-a, -b]]; K.forEach((p, i) => { const q = K[(i + 1) % 4], A = [x + p[0], h, z + p[1]], D = [x + q[0], h, z + q[1]]; T.quad([A, D, [x, h + .72, z], [x, h + .72, z]], hex, CLOTHUV).quad([[A[0], h - .26, A[2]], [D[0], h - .26, D[2]], D, A], edge); T.bar(0xc9cbce, [A[0], 0, A[2]], [A[0], h, A[2]], .022, 4); }); return G;
  };
  return G;
}
/** What one stall has on its table and before it. q: { w, what }, o: its place (dongmyo-site.js stand) */
export function stock(T, M, q, i, o) {
  const w = q.w, W = q.what;
  if (W === 'clothes') { M.table(0, -.1, w, 1, .5, 0x6f7276, 0x39455c).heap(0, -.1, w - .15, .95, .34, 40 + i, { rug: null, y: .5 }); M.rack(0, -.85, w - .3, 20 + i); M.card(i % 2 ? 'c2000' : 'c1000', w * .3, .78, .28); M.heap(-w * .2, .95, 1.5, .7, .28, 60 + i); }
  else if (W === 'shoes') { M.shoes(0, .8, w, .72, i + 3); M.table(0, -.2, w, .9, .5, 0x6f7276, 0x4a3a3a).shoes(0, -.2, w - .1, .8, i + 9, .5, null); M.card('c5000', -w * .3, .72, -.55); }
  else if (W === 'bags') { M.table(0, 0, w, .9, .62, 0x7d6a52, 0x6b2f3f); M.bags(0, .15, w - .1, .62, i).bags(0, -.25, w - .3, .72, i + 5); M.bags(0, .72, w - .5, .02, i + 7); }
  else if (W === 'hats') { M.table(0, 0, w, .9, .66, 0x7d6a52, 0x2f5a4a).hats(0, 0, w - .1, .66, i); M.rack(0, -.8, w - .5, 70 + i, { h: 1.4 }); M.folded(0, .75, w - .6, .3, .02, i); }
  else if (W === 'books') { M.books(0, .62, w, 0, i, .55).books(0, .28, w, 0, i + 1, .85).books(0, -.1, w - .2, 0, i + 2, 1.15).books(0, -.8, w - .4, 0, i + 3, 1.6); M.crate(-w / 2 - .05, 0, .95, 0xe0a51e, .2); }
  else if (W === 'lp') { M.table(0, 0, w, .8, .6, 0x5a4636); for (let k = 0; k < 4; k++) { const x = -w / 2 + .35 + k * (w - .7) / 3; T.box(0x8a6a44, x, .6, .1, .42, .2, .42); for (let j = 0; j < 4; j++) T.quad([[x - .17, .66, .24 - j * .09], [x + .17, .66, .24 - j * .09], [x + .17, .98, .18 - j * .09], [x - .17, .98, .18 - j * .09]], [0xffffff, 0xd9c2a0, 0xa8c0d8, 0xe0b0a0][(j + k) % 4], uv('lp')); } M.radio(-w * .3, .6, -.25).radio(w * .2, .6, -.27, .2); M.junk(0, .85, w - .4, .55, i, 0, 0, 4); }
  else if (W === 'watch') { M.table(0, 0, w, .8, .7, 0x3d3a36, 0x1f2730).junk(0, .05, w - .15, .65, i, .7, 0, 3); for (let k = 0; k < 4; k++) M.clock(-w / 2 + .3 + k * .5, .7, -.32, .24, .05); M.card('old', w * .28, .98, -.1, .4); }
  else if (W === 'radio') { M.table(0, 0, w, .9, .55, 0x7d6a52, 0x30343c).junk(0, .1, w - .1, .7, i, .55, 0, 5); for (let k = 0; k < 4; k++) M.radio(-w / 2 + .3 + k * .62, .55, -.32, (k % 3 - 1) * .15); for (let k = 0; k < 3; k++) T.box([0x24262a, 0xb9bbb8, 0x3a3d42][k], -w * .3 + k * .75, .02, .82, .46, .3, .36, { ry: k * .2 - .1 }); }
  else if (W === 'brass') { M.table(0, 0, w, .9, .6, 0x5a4636, 0x6b2f2a).junk(0, .1, w - .15, .7, i, .6, 0, 4); for (let k = 0; k < 7; k++) { const x = -w / 2 + .25 + k * (w - .5) / 6, h = .16 + (k * 5 % 4) * .05; if (k % 3 === 2) M.vase(x, .6, -.28, h * 1.5, k + i); else T.turn(0xffffff, x, .6, -.28, [[.06, 0], [.08, .02], [.03, h * .4], [.07, h * .75], [.05, h], [0, h + .02]], 7, 'brass'); } M.card('old', w * .25, .95, .05, .42); T.box(0x5d3a22, -w * .32, 0, .85, .62, .42, .4).quad([[-w * .32 - .25, .08, 1.055], [-w * .32 + .25, .08, 1.055], [-w * .32 + .25, .36, 1.055], [-w * .32 - .25, .36, 1.055]], 0xffffff, uv('brass')); M.junk(w * .16, .9, w * .5, .6, i + 4, 0, 0, 4); }
  else if (W === 'drink') { T.box(0xb8bcc0, 0, .1, 0, w - .4, .78, .7); T.quad([[-w / 2 + .2, .22, .36], [w / 2 - .2, .22, .36], [w / 2 - .2, .8, .36], [-w / 2 + .2, .8, .36]], 0xffffff, uv('cart')); for (let k = 0; k < 3; k++) T.turn([0xc9a86a, 0x4a2c1c, 0xe7e1c8][k], -w * .25 + k * .42, .88, -.05, [[.11, 0], [.12, .28], [.05, .34], [.05, .38], [0, .38]], 8); for (let k = 0; k < 5; k++) T.turn(0xf1efe8, w * .22 + k % 3 * .1, .88, .08 + (k / 3 | 0) * .12, [[.03, 0], [.04, .11]], 6); }
  else if (W === 'toast') { T.box(0xb8bcc0, 0, .1, 0, w - .2, .78, .75); T.quad([[-w / 2 + .1, .22, .385], [w / 2 - .1, .22, .385], [w / 2 - .1, .8, .385], [-w / 2 + .1, .8, .385]], 0xffffff, uv('toast')); T.box(0x26282b, -.3, .88, 0, .8, .04, .5); for (let k = 0; k < 6; k++) T.box(0xd9a04a, -.58 + k % 3 * .27, .92, -.1 + (k / 3 | 0) * .2, .17, .035, .16, { ry: k }); for (let k = 0; k < 5; k++) T.turn(0xf1efe8, .3 + k * .1, .88, -.2, [[.03, 0], [.04, .1]], 6); T.box(0xf0ead8, .55, .88, .12, .26, .16, .2); }
  else { M.junk(0, .55, w, 1.1, i, 0, 0, 6); M.table(0, -.5, w, .6, .55, 0x7d6a52, 0x46525e).junk(0, -.5, w - .1, .5, i + 2, .55, 0, 5); M.crate(w / 2 + .1, 0, .3, 0x3f9a55, .1).crate(w / 2 + .1, .3, .3, 0xe0a51e, .25); }
}
