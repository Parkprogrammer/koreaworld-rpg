// What is written in the halls: a plate at every piece, a board at the start of every hall, the plan of the house in the lobby (public/walkin/sheet.js).
import { FONT, createSheet } from '../walkin/sheet.js';
import { PI2, sizes } from './text.js';
const PANEL = [340, 256], PLATE = [256, 128];

function paint(m, P) {
  const S = createSheet(1024), { g, write, wrap } = S;
  const [pw, ph] = PANEL;
  m.halls.forEach((h, i) => S.cell(i % 3 * pw, Math.floor(i / 3) * ph, pw, ph, '#23272b', () => {
    write(String(i + 1), 18, 48, 34, '#d8b46a', 700); write(h.ko, 50, 47, 27, '#f4f1ea', 700); g.fillStyle = '#d8b46a'; g.fillRect(18, 62, pw - 36, 2);
    g.font = `400 18px ${FONT}`; wrap(h.text, pw - 40).slice(0, 7).forEach((t, k) => write(t, 20, 92 + k * 25, 18, '#dedad0'));
  }));
  const k = m.halls.length; // the plan of the house
  S.cell(k % 3 * pw, Math.floor(k / 3) * ph, pw, ph, '#f2efe8', () => {
    write(m.ko, 16, 34, 22, '#23272b', 700);
    const s = Math.min(200 / P.deep, 6.4), ox = 86, oy = 246;
    for (const h of P.halls) { g.fillStyle = h.lobby ? '#d8cfbd' : '#b9c4bf'; g.fillRect(ox + h.x0 * s, oy + h.z0 * s, (h.x1 - h.x0) * s, (h.z1 - h.z0) * s); if (h.lobby) continue; write(String(h.i), ox + (h.x0 + h.x1) / 2 * s - 6, oy + (h.z0 + h.z1) / 2 * s + 7, 19, '#23272b', 700); }
    m.halls.forEach((h, i) => { g.font = `500 14px ${FONT}`; write(`${i + 1}  ${wrap(h.ko, 150)[0]}`, 172, 74 + i * 26, 14, '#23272b', 500); });
    g.fillStyle = '#b4472e'; g.beginPath(); g.arc(ox, oy - 8, 4, 0, PI2); g.fill();
  });
  const [w, h] = PLATE, top = 512;
  P.shows.forEach(({ q }, i) => S.cell(i % 4 * w, top + Math.floor(i / 4) * h, w, h, '#ece8df', () => {
    g.font = `700 21px ${FONT}`;
    const name = wrap(q.ko, w - 24).slice(0, 2);
    name.forEach((t, e) => write(t, 12, 29 + e * 24, 21, '#1d2023', 700));
    const y = 29 + name.length * 24;
    write(q.era, 12, y, 15, '#4a4d50'); write(sizes(q, t => t), 12, y + 20, 14, '#4a4d50');
    if (q.rank) write(q.no ? `${q.rank} (옛 지정 번호 ${q.no}호)` : q.rank, 12, y + 41, 14, '#97402a', 700);
  }));
  return S;
}

/** -> mesh with everything written in the halls */
export function createLabels(THREE, m, P) {
  const S = paint(m, P);
  P.panels.forEach((p, i) => S.put(i, p.x, .92, p.z, 1.9, 1.43, p.yaw, 0, .85));
  S.put(m.halls.length, P.board.x, .8, P.board.z, 2.5, 1.88, P.board.yaw, 0, 1);
  P.shows.forEach((s, i) => { // on the front of the case, or on a small stand before an open plinth
    const f = Math.cos(s.yaw), id = m.halls.length + 1 + i;
    if (s.st.open) S.put(id, s.x + f * (s.w / 2 - .1), .72, s.z + f * (s.d / 2 + .42), .44, .22, s.yaw, .7, .8);
    else S.put(id, s.x, s.st.base - .27, s.z + f * (s.d / 2 + .004), Math.min(.44, s.w - .06), Math.min(.22, (s.w - .06) / 2), s.yaw, 0, .8);
  });
  return S.mesh(THREE, 'museum-labels');
}
