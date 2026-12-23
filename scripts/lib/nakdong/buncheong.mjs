// Gimhae Buncheong ceramics museum, Jillye. Published (idomin.com 948949): exhibition rooms on
// two floors, separate kiln annex; the city's page gives the opening year 2009. Plan (19.5 x
// 27 m), angle, height 11 m and place: OpenStreetMap (ODbL). No published description of the
// facade could be read, so front side, facade, bowl shaped porch, colours and yard are
// estimated and follow buncheong ware: grey clay, white slip brush strokes, stamped rows.
import { addBox, lathe, surface, ribbon, edge, tube, GLASS, GLOW } from '../leveled-kit.mjs';
import { kit, place, block, shades } from './parts.mjs';

export const RY = .149, W = 9.75, D = 13.5;
const CLAY = 0x9b9a90, SLIP = 0xd6d2c6, DARK = 0x6a6a63, GL = 0x475a63, LIT = 0xb5af98, BRICK = 0x8b8478;

/** Front to +z in here; the caller turns it. X runs along the 27 m side. */
export function build() {
  const L = kit({ matte: { rough: .82, metal: .02 }, emissive: [1, .84, .58], seed: 31 }), S = shades(9), q = S.r;
  place(L, { ry: RY - Math.PI / 2 }, L => { const { b, d } = L, X = D, Z = W, H = 10.6;
    addBox(b, -X, X, -3, .45, -Z, Z, 0x7c776d); addBox(b, -X + .02, X - .02, .45, 10, -Z + .02, Z - .02, CLAY, 0, { top: false }); addBox(b, -X + .3, X - .3, 9.7, 9.72, -Z + .3, Z - .3, 0x87857d);
    for (const [x0, x1, z0, z1] of [[-X - .15, X + .15, Z - .25, Z + .15], [-X - .15, X + .15, -Z - .15, -Z + .25], [-X - .15, -X + .25, -Z + .25, Z - .25], [X - .25, X + .15, -Z + .25, Z - .25]]) addBox(b, x0, x1, 9.75, H, z0, z1, SLIP, 0, { bottom: true });
    const F = [edge([-X, Z], [X, Z], -1), edge([X, Z], [X, -Z], -1), edge([X, -Z], [-X, -Z], -1), edge([-X, -Z], [-X, Z], -1)];
    // Brick courses at the foot, clay panels above, a belt of stamped rows between floors.
    F.forEach((e, f) => {
      e.quad(b, 0, e.len, .45, 1.35, .03, BRICK); e.bar(b, 0, e.len, 1.35, 1.47, 0, .1, SLIP); for (let k = 1; k < 6; k++) e.quad(d, 0, e.len, .45 + k * .15, .463 + k * .15, .042, 0x6d685e);
      e.bar(b, 0, e.len, 4.75, 5.75, 0, .07, 0x83837a); for (const y of [4.75, 5.68]) e.bar(b, 0, e.len, y, y + .1, .07, .14, SLIP);
      const m = Math.round(e.len / .75); for (let i = 0; i < m; i++) for (let r = 0; r < 2; r++) { const s = (i + .5 + r * .5) * e.len / m, y = 5.06 + r * .36; if (s > e.len - .2) continue; const P = [[-.14, 0], [0, -.14], [.14, 0], [0, .14]].map(([u, v]) => e.p(s + u, y + v, .078)); (r || i % 2 ? d : b).pushQuad(0, ...P, SLIP, e.p(0, 0, 1).map((v, k) => v - e.p(0, 0, 0)[k])); }
      const n = Math.round(e.len / 2.25), w = e.len / n;
      for (let i = 1; i < n; i++) for (const [y0, y1] of [[1.47, 4.75], [5.78, 9.75]]) e.quad(d, i * w - .02, i * w + .02, y0, y1, .012, DARK);
      for (let i = 0; i < n; i++) { if (!f && i > 3 && i < 8) continue; const lit = (i + f) % 4 === 1; for (const [y0, y1, on] of [[1.9, 4.2, 1], [6.5, 9, i % 2]]) { if (!on) continue; const a = i * w + .5, z = a + w - 1; if (f === 1 && y0 < 5 && i % 2) continue; e.quad(b, a, z, y0, y1, .02, lit ? LIT : GL, lit ? GLOW : GLASS); for (const [s0, s1, h0, h1] of [[a - .1, z + .1, y0 - .12, y0], [a - .1, z + .1, y1, y1 + .1]]) e.bar(b, s0, s1, h0, h1, 0, .16, DARK); for (const s of [a - .1, z]) e.bar(d, s, s + .1, y0, y1, 0, .16, DARK); e.bar(d, (a + z) / 2 - .03, (a + z) / 2 + .03, y0, y1, .02, .08, DARK); e.bar(d, a, z, y1 - .7, y1 - .64, .02, .08, DARK); } } });
    // Porch hall shaped like a wide buncheong bowl in front of the box.
    const cz = Z + 1.6, prof = [[4.6, .45], [4.6, 1], [4.75, 1.1], [5, 3.2], [5.45, 5.4], [6.05, 7.4], [6.6, 8.7], [6.85, 9.2], [6.85, 9.45], [6.55, 9.5], [6.1, 8.6]];
    lathe(b, 0, cz, [[5.3, -3], [5.3, .44], [4.5, .45]], 0x8d877b, { sides: 32, from: -.35, to: Math.PI + .35 });
    prof.slice(1).forEach((p, i) => { const col = i < 1 ? DARK : i < 4 ? CLAY : i < 6 ? 0xa9a79c : SLIP; lathe(b, 0, cz, [prof[i], p], col, { sides: 36, from: -.32, to: Math.PI + .32 }); });
    lathe(b, 0, cz, [[6.2, 8.75], [.01, 8.8]], 0x8f8d84, { sides: 24 });
    // Brushed slip: broken pale strokes that wrap the bowl.
    const R = y => { for (let i = 1; i < prof.length; i++) if (y <= prof[i][1]) { const [r0, y0] = prof[i - 1], [r1, y1] = prof[i]; return r0 + (r1 - r0) * (y - y0) / (y1 - y0 || 1); } return 6.8; };
    for (let i = 0; i < 46; i++) { const a = -.2 + q() * 2.9, y = 1.5 + q() * 5.6, l = .25 + q() * .6, h = .05 + q() * .13, k = 3; if (Math.abs(a + l / 2 - Math.PI / 2) < .45 && y < 4.6) continue; for (let j = 0; j < k; j++) { const t0 = a + l * j / k, t1 = a + l * (j + 1) / k, P = (t, v, o) => { const yy = y + o * h + (t - a) * .25; return [Math.cos(t) * (R(yy) + .02), yy, cz + Math.sin(t) * (R(yy) + .02)]; }, e0 = j ? 1 : .3, e1 = j < k - 1 ? 1 : .2; (i % 3 ? b : d).pushQuad(0, P(t0, 0, -e0), P(t1, 0, -e1), P(t1, 0, e1), P(t0, 0, e0), S.vary(0xd3cfc3, .03), [Math.cos(t0), 0, Math.sin(t0)]); } }
    // Glass doorway set in the bowl under a thin steel hood.
    const gz = cz + 5.45; addBox(b, -2.15, 2.15, .3, 4.3, cz + 3.6, gz, DARK); b.pushQuad(GLOW, [-1.95, .5, gz + .02], [1.95, .5, gz + .02], [1.95, 3, gz + .02], [-1.95, 3, gz + .02], LIT, [0, 0, 1]); b.pushQuad(GLASS, [-1.95, 3.1, gz + .02], [1.95, 3.1, gz + .02], [1.95, 4.1, gz + .02], [-1.95, 4.1, gz + .02], GL, [0, 0, 1]);
    for (const x of [-1.95, -.98, 0, .98, 1.95]) addBox(b, x - .05, x + .05, .45, 4.15, gz, gz + .08, 0x50534f); addBox(b, -1.95, 1.95, 3, 3.1, gz, gz + .08, 0x50534f); addBox(b, -2.8, 2.8, 4.3, 4.48, gz - .6, gz + 1.7, 0x5c5f5a, 0, { bottom: true }); for (const x of [-.12, .12]) addBox(d, x - .02, x + .02, 1.1, 2, gz + .08, gz + .14, 0xb9bcb8);
    for (let i = 0; i < 3; i++) addBox(b, -3.4 - i * .35, 3.4 + i * .35, -1.5, .45 - i * .15, cz + 4.4, gz + 1.5 + i * .38, 0x9f998e);
    // Yard: two large jars on plinths and a row of small bowls on the sill wall.
    const jar = (x, z, k, y, p, col, band) => { block(b, x, -1.5, z, 1.3 * k, 1.5 + y, 1.3 * k, 0x8b867b); const P = p.map(([r, h]) => [r * k, y + h * k]); P.slice(1).forEach((v, i) => lathe(b, x, z, [P[i], v], band.includes(i) ? SLIP : col, { sides: 16 })); };
    jar(-7.6, Z + 5.4, 1.25, .5, [[.36, 0], [.42, .1], [.72, .7], [.8, 1.1], [.7, 1.5], [.36, 1.85], [.28, 2.05], [.42, 2.2], [.34, 2.2]], 0x8e8f86, [2, 3]);
    jar(7.6, Z + 5.2, 1.2, .5, [[.3, 0], [.34, .1], [.5, .35], [.86, .8], [1, 1.15], [.94, 1.15], [.4, .5]], 0x9a978b, [3, 4]);
    // Roof plant and a low side stair.
    addBox(b, 5.5, 9.5, 9.7, 12, -6, -2.5, 0xb3b2aa); for (let i = 0; i < 6; i++) ribbon(d, [[5.6, 10 + i * .32, -2.48], [9.4, 10 + i * .32, -2.48]], .1, DARK);
    for (let i = 0; i < 6; i++) addBox(b, -X - 1.4, -X, -1.5, .45 - i * .15, -4 + i * .32, -3.6 + i * .32 + .1, 0x9a948a);
  });
  return L;
}
