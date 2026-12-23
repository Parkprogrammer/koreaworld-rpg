// 저층 옥상 살림 여섯 가지의 모양(물탱크, 옥탑방, 실외기, 위성 안테나, 난간, 텃밭). L: 2 디테일, 1 일반, 0 멀리.
// 크기, 바닥 면적, 충돌은 public/props/roof-life.js의 인스턴스 크기를 그대로 따른다. 실제 제품을 재지 않은 일반형 추정이다.
// 물탱크, 옥탑방은 흰 바탕에 인스턴스 색을 곱한다. 그래서 철물 색도 함께 물든다.
// 빗물 자국, 바랜 방수 도료, 녹, 밑단 흙때는 꼭짓점 색으로만 칠한다(텍스처, 드로콜 없음). 자국의 자리와 세기는 추정이다.
import { kit, hex } from './prop-kit.js';
const W = [1, 1, 1], w = k => [k, k, k];
const STEEL = hex('#8b9196'), DARK = hex('#33363a'), GLASS = hex('#4a5c66');
// 꼭짓점마다 다른 색. kit은 면 색을 꼭짓점마다 펼쳐 넣으므로, 펼칠 때마다 다음 색을 준다(f = 몇 번째 꼭짓점 → 색)
const each = f => { let i = 0; return { [Symbol.iterator]: () => f(i++)[Symbol.iterator]() }; };
const fade = (lo, hi) => each(i => i % 4 < 2 ? lo : hi); // 옆면: 아래 lo, 위 hi
const mul = (a, k) => a.map(v => v * k), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const noise = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7 + 4.7) * 43758.5; return s - Math.floor(s); };
/** 격자 면: xs × ys 꼭짓점마다 색 c(x, y). 사이는 부드럽게 이어진다 */
function sheet(F, xs, ys, c, d = 0) {
  for (let i = 1; i < xs.length; i++) for (let j = 1; j < ys.length; j++) {
    const a = xs[i - 1], b = xs[i], e = ys[j - 1], g = ys[j], v = [c(a, e), c(b, e), c(b, g), c(a, g)];
    F.quad(a, e, b, g, each(k => v[k]), d);
  }
}

/** 물탱크: 지름 1 × 높이 1(인스턴스가 1.1~1.7 m, 높이 2.05~2.35 m로 늘림). 둥근 FRP 통, 보강 띠 셋, 맨홀 뚜껑, 배관 */
export function tank(L) {
  const K = kit(), n = [10, 16, 24][L], H = .22, stand = w(.33), band = w(.8);
  // 받침: 각관 다리 넷, 테두리, 깔판
  for (const x of [-1, 1]) for (const z of [-1, 1]) K.box(x * .4 - .03, 0, z * .4 - .03, x * .4 + .03, .18, z * .4 + .03, stand, 'bt');
  K.box(-.46, .175, -.46, .46, H, .46, stand, L ? '-' : 'b');
  if (L) for (const s of [-1, 1]) { K.bar([-.4, .03, s * .4], [.4, .15, s * .4], .022, stand); K.bar([s * .4, .03, .4], [s * .4, .15, -.4], .022, stand); }
  if (L > 1) for (const x of [-1, 1]) for (const z of [-1, 1]) K.box(x * .4 - .055, 0, z * .4 - .055, x * .4 + .055, .012, z * .4 + .055, stand);
  // 통: 위로 살짝 좁아지는 몸, 띠 셋, 어깨, 뚜껑
  const prof = [[.485, H]], col = [], ribs = L ? [.36, .54, .72] : [];
  for (const y of ribs) { const r = .49 - (y - H) * .03; prof.push([r, y], [r + .014, y + .012], [r + .014, y + .032], [r, y + .044]); col.push(W, band, band, band); }
  prof.push([.468, .885], [.40, .945], [.17, .962]); col.push(W, w(.94), w(.9));
  // 물때: 어깨에서 흘러내린 자국(몇 방향만 짙다), 밑동 흙때, 어깨 위 먼지. 회전체는 칸마다 (아래 a, 아래 b, 위 b, 위 a) 순서로 꼭짓점을 낸다
  const soil = (pr, cs) => each(v => {
    const i = Math.floor(v / 4 / n), q = v % 4, k = (Math.floor(v / 4) % n + (q === 1 || q === 2)) % n, [r, y] = pr[i + (q > 1)], c = cs[i];
    const streak = y > .93 ? 0 : (noise(k * 24 / n | 0) ** 3) * .36 * Math.min(1, .35 + (y - H) / .8);
    return mul(c, (1 - streak) * (y < .3 ? .7 : y > .93 ? .82 + .14 * noise(k, 3) : 1));
  });
  if (!L) { const pr = [[.49, H], [.47, .885], [.40, .945], [.17, .962]]; K.lathe(0, 0, pr, n, soil(pr, [W, w(.94), w(.9)])); for (const y of [.38, .56, .74]) K.lathe(0, 0, [[.497, y - .015], [.497, y + .02]], n, w(.72)); }
  else K.lathe(0, 0, prof, n, soil(prof, col));
  // 어깨에서 뚜껑 쪽으로 모이는 보강 살
  if (L > 1) for (let i = 0; i < 8; i++) { const t = (i + .5) * Math.PI / 4, c = Math.cos(t), z = Math.sin(t); K.bar([c * .17, .962, z * .17], [c * .405, .945, z * .405], .018, w(.84)); }
  K.lathe(0, 0, [[.17, .955], [.17, .985], [.13, 1], [0, 1]], L ? n / 2 : 6, w(.7));
  // 배관: 급수관이 옆을 따라 올라가 어깨로 들어가고, 배수 밸브가 앞 아래에 있다
  const pipe = w(.5), pn = L > 1 ? 8 : 4;
  K.path([[.52, 0, .06], [.52, .84, .06], [.36, .93, .06]], .035, pipe, { n: pn });
  if (L) {
    K.bar([0, .27, .46], [0, .27, .535], .05, pipe, { n: pn, caps: true }); K.path([[0, .27, .52], [0, .02, .52]], .032, pipe, { n: pn });
    K.box(-.035, .285, .5, .035, .3, .54, w(.25), '-');
    for (const y of [.42, .66]) K.box(.47, y, .035, .535, y + .02, .085, w(.4));
    // 수위계: 앞 오른쪽 세로 관
    K.bar([-.3, .32, .4], [-.3, .82, .385], .018, w(.3)); 
  }
  if (L) K.ladder(K.frame([-.5, 0, 0], [0, 0, 1], [0, 1, 0]), 0, 0, .92, w(.42), L, .025, .2, { t: .02, n: 9 });
  if (L > 1) {
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; K.box(Math.cos(a) * .15 - .008, .984, Math.sin(a) * .15 - .008, Math.cos(a) * .15 + .008, .994, Math.sin(a) * .15 + .008, w(.4)); }
    K.path([[-.08, .985, .0], [-.08, .998, .0], [.08, .998, .0], [.08, .985, .0]], .012, w(.35));
    // 볼탑 밸브: 급수관이 들어가는 자리의 몸통과 손잡이, 넘침관
    K.box(.33, .925, .025, .41, .975, .095, w(.38), '-'); K.box(.355, .975, .02, .385, .985, .12, hex('#8c3a2c'), '-');
    K.path([[.33, .86, -.33], [.4, .86, -.4], [.4, .24, -.4]], .03, pipe, { n: 6 });
    K.path([[-.3, .32, .4], [-.27, .32, .37]], .022, w(.35)); K.path([[-.3, .82, .385], [-.27, .82, .35]], .022, w(.35));
  }
  return K.done();
}

/** 옥탑방(계단실): 1 × 1 × 1(인스턴스가 2.4~2.6 × 2.5~2.8 × 3~3.4 m로 늘림). 2.5 × 2.65 × 3.2 m로 그린 뒤 단위 크기로 줄인다.
 *  벽 밖으로 나온 콘크리트 지붕판(앞은 문 위까지 더 나와 차양을 겸함)과 낮은 턱, 바랜 초록 방수 도료, 처마와 창턱에서 흘러내린 자국 */
export function stair(L) {
  const K = kit(), X = 1.25, Z = 1.6, H = 2.65, T = 2.38, S = 2.5, O = .13, OF = .34, trim = w(.42), cap = w(.74), sash = w(.62);
  const green = hex('#93bd9f'), bare = hex('#adada2'), door = hex('#9fb0b9'), rust = hex('#6b4a36'), dark = w(.05);
  const F = K.wall('f', Z), R = K.wall('r', X), B = K.wall('k', Z), Q = K.wall('l', X);
  // 벽: 자국 [가운데 x, 반폭, 세기, 시작 높이]마다 격자선을 세우고 그 줄만 어둡게 한다. 밑단은 흙이 튀고 처마 밑은 그늘져 검다
  const wall = (G, a, marks) => {
    const m = L ? marks.slice(0, L > 1 ? 9 : 2) : [], xs = [-a, a, ...m.flatMap(([x, r]) => [x - r * .7, x, x + r * 1.5])].filter((x, i, A) => Math.abs(x) <= a && A.indexOf(x) === i).sort((p, q) => p - q);
    const ys = L > 1 ? [0, .16, .5, 1.1, 1.8, 2.2, T] : L ? [0, .4, 1.7, T] : [0, .5, T];
    sheet(G, xs, ys, (x, y) => {
      const v = y < .01 ? .52 : y < .2 ? .68 : y < .6 ? .9 : y > T - .01 ? .72 : 1, k = m.reduce((s, [q, , t, top = 9]) => q === x && y <= top ? Math.max(s, t * (.12 + .88 * (y / Math.min(T, top)) ** (1 + 2 * noise(q)))) : s, 0);
      return mix(w(v * (L > 1 ? .93 + .07 * noise(x * 7, y * 5) : 1)), [.27, .26, .23], k);
    });
  };
  wall(F, X, [[-1.02, .08, .55], [.98, .07, .5, 2.38], [-.14, .1, .3], [-.87, .05, .45, 1.1], [-.38, .05, .4, 1.1]]);
  wall(B, Z - .35, [[.62, .13, .6], [-.72, .1, .5], [-.2, .07, .35], [-1.05, .08, .45], [.1, .06, .4, 1.8]]);
  wall(R, Z, [[-1.2, .14, .55], [.95, .1, .5], [.5, .06, .3], [-.68, .05, .5, 1.1], [.38, .05, .45, 1.1]]);
  wall(Q, Z, [[1.1, .14, .55], [-.95, .11, .5], [-1.35, .06, .35], [-.4, .05, .5, 1.1], [.45, .05, .45, 1.1]]);
  // 지붕판: 밑면은 그늘, 옆면은 물 끊기 홈 아래로 때가 맺힌다. 위에 낮은 턱, 턱 안쪽까지 방수 도료
  const x1 = X + O, zf = Z + OF, zb = Z + O, edge = [[K.wall('f', zf), -x1, x1], [K.wall('k', zb), -x1, x1], [K.wall('r', x1), -zf, zb], [K.wall('l', x1), -zb, zf]];
  K.poly([[-x1, T, -zb], [x1, T, -zb], [x1, T, zf], [-x1, T, zf]], w(.42));
  for (const [G, a, b] of edge) {
    const n = [1, 3, 8][L], xs = Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
    sheet(G, xs, L > 1 ? [T, S, H - .04] : [T, H - .04], (x, y) => mul(cap, y < T + .01 ? (L ? .5 + .4 * noise(x * 3, b) : .66) : y < H - .05 ? .8 + .2 * noise(x * 5, b) : 1.04));
  }
  // 턱 윗면(얇은 띠 넷)과 안쪽 면, 바랜 방수 바닥: 가장자리와 물 고이는 데는 도료가 벗겨져 시멘트 색
  const Y = H - .04, t = .11, ix = x1 - t, i0 = -zf + t, i1 = zb - t, top = K.top(Y), rimC = mix(cap, green, .35);
  top.quad(-x1, -zf, x1, i0, rimC); top.quad(-x1, i1, x1, zb, rimC); top.quad(-x1, i0, -ix, i1, rimC); top.quad(ix, i0, x1, i1, rimC);
  const fy = Y - .1, deep = mul(green, .6), inn = fade(deep, green);
  K.wall('k', -zf + t).quad(-ix, fy, ix, Y, inn); K.wall('f', -zb + t).quad(-ix, fy, ix, Y, inn); K.wall('l', -ix).quad(-i1, fy, -i0, Y, inn); K.wall('r', -ix).quad(i0, fy, i1, Y, inn);
  const gx = [1, 3, 6][L], gz = [1, 4, 8][L], span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
  sheet(K.top(fy), span(-ix, ix, gx), span(i0, i1, gz), (x, z) => {
    const u = noise(x * 2.3, z * 1.7), rim = Math.abs(x) > ix - .01 || z < i0 + .01 || z > i1 - .01;
    return mul(mix(green, bare, L ? (u > .62 ? (u - .5) * 1.7 : u * .3) : .3), (rim ? .74 : .92) + .14 * noise(z * 3, x));
  });
  // 앞: 틀을 두른 철문(작은 망입 유리, 손잡이, 아래로 갈수록 녹), 시멘트 문턱, 좁은 미닫이창
  const d0 = .04, d1 = .92, dy = .16, dh = 2.06;
  F.quad(d0 - .06, dy, d1 + .06, dh + .06, w(.16), .008); // 틀 안쪽 그늘
  F.quad(d0, dy + .02, d1, L ? .5 : dh, fade(mix(door, rust, L ? .55 : .2), L ? door : mul(door, .9)), .014);
  if (L) F.quad(d0, .5, d1, dh, fade(door, mul(door, .82)), .014);
  F.box(d0 - .12, 0, 0, d1 + .12, dy, .24, fade(w(.42), w(.66)), 'kb'); // 문턱 겸 디딤
  if (L) {
    for (const [a, b] of [[d0 - .07, d0], [d1, d1 + .07]]) F.box(a, dy, 0, b, dh + .07, .07, trim, 'kb');
    F.box(d0, dh, 0, d1, dh + .07, .07, trim, 'klr'); F.box(d0, dy, 0, d1, dy + .025, .06, hex('#8d9195'), 'kblr');
    F.quad(.6, 1.36, .78, 1.82, GLASS, .02); F.box(d1 - .15, 1.02, .014, d1 - .05, 1.09, .08, STEEL);
  }
  F.window(-.95, 1.12, -.3, 1.72, 2, sash, GLASS, L); R.window(-.6, 1.15, .3, 1.8, 2, sash, GLASS, L); Q.window(-.35, 1.2, .4, 1.75, 2, sash, GLASS, L);
  B.louver(-.2, 1.82, .3, 2.14, 5, w(.55), dark, Math.min(L, 1), .004);
  if (L) {
    // 창턱과 방범살
    R.box(-.72, 1.03, 0, .42, 1.09, .09, cap, 'k'); Q.box(-.46, 1.08, 0, .51, 1.14, .09, cap, 'k'); F.box(-1.04, 1, 0, -.21, 1.06, .09, cap, 'k');
    const n = L > 1 ? 7 : 4; for (let i = 0; i < n; i++) { const x = -.6 + .9 * (i + .5) / n; K.bar(R.at(x, 1.1, .08), R.at(x, 1.86, .08), .02, w(.5)); }
    if (L > 1) for (const y of [1.14, 1.82]) K.bar(R.at(-.68, y, .08), R.at(.38, y, .08), .024, w(.5));
  }
  // 뒤 모서리 홈통: 지붕판을 뚫고 내려와 바닥에서 꺾인다. 고정쇠
  const dp = w(.5), px = -.98;
  K.path([B.at(px, T, .08), B.at(px, .12, .08), ...(L ? [B.at(px, .06, .2)] : [])], .08, dp, { n: L > 1 ? 8 : 4 });
  if (L) F.box(-.12, 1.94, 0, -.04, 2.1, .1, w(.95)); // 벽등
  if (L > 1) {
    for (const y of [.4, 1.2, 2]) B.box(px - .06, y, 0, px + .06, y + .04, .13, w(.3));
    for (const y of [.3, 1, 1.75]) F.box(d0 - .03, y, 0, d0 + .02, y + .11, .085, STEEL); // 경첩
    F.box(d0 + .04, dy + .05, .014, d1 - .04, dy + .2, .02, mix(door, rust, .35)); // 발판 철판
    F.box(.2, dh - .1, .014, .42, dh - .04, .06, w(.3)); K.bar(F.at(.4, dh - .07, .06), F.at(.6, dh + .01, .09), .018, w(.3)); // 도어 클로저
    // 계량기함과 처마로 올라가는 전선관, 옥상 수도꼭지
    F.box(1.03, 1.3, 0, 1.19, 1.56, .08, w(.62)); F.quad(1.06, 1.42, 1.16, 1.52, GLASS, .085); K.bar(F.at(1.11, 1.56, .03), F.at(1.11, T, .03), .025, dp);
    K.path([Q.at(1.2, 0, .05), Q.at(1.2, .7, .05), Q.at(1.2, .7, .16), Q.at(1.2, .62, .16)], .03, STEEL);
    // 지붕 위: 갓 달린 배기관, 배수구
    K.lathe(-.5, -.7, [[.06, fy], [.06, fy + .26], [.12, fy + .26], [0, fy + .33]], 10, STEEL); K.lathe(.95, -1.35, [[.07, fy + .002], [.05, fy + .03], [0, fy + .04]], 8, DARK);
  }
  return K.scale(1 / (2 * X), 1 / H, 1 / (2 * Z)).done();
}

/** 상업 실외기: 0.94 × 1.38 × 0.40 m. 팬 둘, 옆 열교환기 살, 받침 */
export function condenser(L) {
  const K = kit(), body = hex('#d9d8cf'), seam = hex('#a9a89f'), dark = hex('#2a2c2f'), guard = hex('#75787a'), X = .45, Z = .18, Y0 = .08, Y1 = 1.38;
  for (const x of [-.36, .36]) K.box(x - .04, 0, -.2, x + .04, Y0, .2, DARK);
  // 밑단은 흙때와 녹물로 어둡고, 윗판은 볕에 바래고 먼지가 앉아 얼룩진다
  K.box(-X, Y0, -Z, X, Y1 - .04, Z, fade(mix(body, hex('#6f5e4c'), .5), body), 'bt'); K.box(-X - .01, Y1 - .04, -Z - .01, X + .01, Y1, Z + .01, seam, L ? 't' : 'bt');
  sheet(K.top(Y1), L ? [-X - .01, -.2, .15, X + .01] : [-X - .01, X + .01], L ? [-Z - .01, 0, Z + .01] : [-Z - .01, Z + .01], (x, z) => mul(seam, .72 + .4 * noise(x * 9, z * 11)));
  const F = K.wall('f', Z), n = [10, 16, 20][L];
  for (const y of [.42, 1.02]) {
    const c = -.06, pt = (r, t, d) => F.at(c + Math.cos(t) * r, y + Math.sin(t) * r, d), T = i => Math.PI * 2 * i / n;
    // 어두운 구멍 → 안쪽 날개 → 보호망
    F.shape(Array.from({ length: n }, (_, i) => [c + Math.cos(T(i)) * .235, y + Math.sin(T(i)) * .235]), L ? dark : hex('#3d4043'), .006);
    const ring = (r0, r1, d, col) => { for (let i = 0; i < n; i++) K.poly([pt(r1, T(i), d), pt(r1, T(i + 1), d), pt(r0, T(i + 1), d), pt(r0, T(i), d)], col); };
    if (!L) { ring(.225, .255, .012, seam); F.quad(c - .05, y - .05, c + .05, y + .05, guard, .012); continue; }
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + .3; K.poly([pt(.04, a, .008), pt(.2, a - .28, .008), pt(.215, a + .1, .012), pt(.17, a + .5, .012), pt(.05, a + .7, .01)], hex('#5a5e62')); }
    ring(.235, .262, .022, seam);
    for (const r of L > 1 ? [.06, .095, .13, .165, .2] : [.1, .17]) ring(r, r + .008, .026, guard);
    for (let i = 0; i < 4; i++) K.bar(pt(.03, i * Math.PI / 2 + .78, .024), pt(.24, i * Math.PI / 2 + .78, .024), .01, guard);
    F.box(c - .035, y - .035, .01, c + .035, y + .035, .034, guard);
  }
  // 앞판 이음새와 조작부, 옆과 뒤 열교환기
  F.quad(X - .19, Y0 + .02, X - .182, Y1 - .06, seam, .003); F.quad(-X, .715, X - .19, .725, seam, .003);
  K.wall('l', X).louver(-.14, .16, .14, 1.26, [0, 9, 16][L], seam, dark, Math.min(L, 1), .002);
  K.wall('k', Z).louver(-.4, .16, .3, 1.26, [0, 9, 16][L], seam, dark, Math.min(L, 1), .002);
  // 냉매 배관
  const R = K.wall('r', X);
  if (L) { K.path([R.at(.02, .3, 0), R.at(.02, .3, .05), R.at(.02, 0, .05)], .04, hex('#c9c6bb'), { n: L > 1 ? 8 : 4 }); R.box(-.05, .24, 0, .09, .48, .025, seam); F.box(X - .13, 1.12, 0, X - .05, 1.22, .012, hex('#b8c4c8')); }
  if (L > 1) { K.path([R.at(.08, .42, 0), R.at(.08, .42, .035), R.at(.08, 0, .035)], .022, DARK, { n: 6 }); for (const x of [-.36, .36]) for (const z of [-.17, .17]) K.box(x - .02, Y0, z * 1.13 - .012, x + .02, Y0 + .02, z * 1.13 + .012, STEEL); for (const y of [.12, 1.3]) for (const x of [-.42, .3, .42]) F.box(x - .008, y, 0, x + .008, y + .016, .008, STEEL); R.box(-.1, .95, 0, .1, 1.03, .015, seam); }
  return K.done();
}

/** 위성 안테나: 타원 접시(0.6 m)와 꺾인 팔, 수신부, 앵커 받침. 재질이 양면이라 접시는 한 겹 */
export function dish(L) {
  const K = kit(), pale = hex('#dcdcd6'), n = [10, 16, 24][L], c = Math.SQRT1_2;
  // 기둥과 받침판
  K.box(-.15, 0, -.15, .15, .03, .15, STEEL); K.bar([0, .03, 0], [0, .8, 0], .05, STEEL, { n: L ? 8 : 4 });
  if (L) for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) K.bar([x * .12, .03, z * .12], [0, .2, 0], .018, STEEL);
  if (L > 1) for (const x of [-1, 1]) for (const z of [-1, 1]) K.lathe(x * .12, z * .12, [[.016, .03], [.016, .05], [0, .05]], 6, DARK);
  // 접시: 앞 위 45도를 보는 얕은 포물면. 중심 (0, .85, .05), 세로가 조금 긴 타원
  const o = [0, .85, .06], u = [1, 0, 0], v = [0, c, -c], q = [0, c, c], rs = [[0, 0], [.17, .022], ...(L ? [[.26, .052]] : []), [.31, .075]];
  const at = (r, d, t) => [0, 1, 2].map(i => o[i] + u[i] * Math.cos(t) * r * .95 + v[i] * Math.sin(t) * r * 1.05 + q[i] * d);
  for (let i = 1; i < rs.length; i++) for (let k = 0; k < n; k++) { const a = Math.PI * 2 * k / n, b = Math.PI * 2 * (k + 1) / n, p = [at(...rs[i - 1], a), at(...rs[i], a), at(...rs[i], b)]; if (i > 1) p.push(at(...rs[i - 1], b)); K.poly(p, pale); }
  if (L) for (let k = 0; k < n; k++) { const a = Math.PI * 2 * k / n, b = Math.PI * 2 * (k + 1) / n; K.poly([at(.31, .075, a), at(.322, .066, a), at(.322, .066, b), at(.31, .075, b)], hex('#b9bab4')); }
  // 팔: 접시 아래 끝에서 앞으로, 끝에 수신부
  const low = at(.3, .03, -Math.PI / 2), foc = at(.1, .36, -Math.PI / 2);
  K.bar(low, foc, .026, STEEL); K.bar(foc, at(.02, .27, -Math.PI / 2), .055, pale, { n: L ? 8 : 4, caps: true });
  if (L) { K.box(-.05, .72, -.05, .05, .86, .04, DARK, '-'); K.path([foc, [foc[0], foc[1] - .05, foc[2] - .02], low, [.03, .66, .03], [.03, .05, .03]], .012, DARK); }
  if (L > 1) { for (const s of [-1, 1]) K.bar(at(.2, .03, s > 0 ? -.6 : Math.PI + .6), foc, .012, STEEL); K.bar([0, .74, -.03], at(.12, 0, Math.PI / 2), .025, STEEL); K.box(.02, .4, .025, .08, .5, .05, hex('#c4c6c2'), '-'); }
  return K.done();
}

/** 난간 한 칸: 길이 1(인스턴스가 최대 2 m로 늘림), 높이 1.05 m. 기둥은 x -0.5 쪽 하나. 세로살은 늘려도 간격이 고르다 */
export function rail(L) {
  const K = kit(), c = hex('#a9b0b2'), c2 = hex('#8d9496'), n = 8;
  K.box(-.5, 0, -.02, -.476, 1.05, .02, c2, L ? 'b' : 'bt');
  K.box(-.5, 1.01, -.022, .5, 1.05, .022, c, L ? '-lr' : 'blr'); K.box(-.5, .12, -.014, .5, .15, .014, c, 'lrb');
  for (let i = 0; i < n; i++) { const x = -.476 + .976 * (i + .5) / n, e = .0055; if (L) K.box(x - e, .15, -.009, x + e, 1.01, .009, c, 'bt'); else { K.wall('f', .002).quad(x - e, .15, x + e, 1.01, c); K.wall('k', .002).quad(-x - e, .15, -x + e, 1.01, c); } }
  if (L) { K.box(-.5, 0, -.05, -.45, .012, .05, c2); K.box(-.5, .93, -.014, .5, .955, .014, c, 'lr-'); }
  if (L > 1) { for (const z of [-.036, .036]) K.lathe(-.474, z, [[.008, .012], [.008, .03], [0, .032]], 6, DARK, { sx: .6 }); K.box(-.503, 1.05, -.024, -.473, 1.058, .024, c2); K.bar([-.49, .5, 0], [-.49, .03, .14], .018, c2); K.box(-.5, 0, .11, -.47, .012, .17, c2); }
  return K.done();
}

/** 옥상 텃밭: 1 × 1 m 틀(인스턴스가 길이만 2~4 m로 늘림), 높이 0.4 m. dry = 겨울: 마른 줄기, 짚, 비닐 멀칭만 남는다 */
export function bed(L, dry) {
  const K = kit(), wood = hex('#a5805a'), wood2 = hex('#8a6846'), soil = hex(dry ? '#6d5a48' : '#4b3a2b'), X = .5, Z = .5, H = .4, S = 1 / 3;
  // 널 세 장 틀: 널마다 색이 조금 다르고 모서리 기둥이 덮는다
  const boards = L ? 3 : 2;
  for (const [f, a] of [['f', X], ['k', X], ['l', Z], ['r', Z]]) for (let i = 0; i < boards; i++) { const y0 = H * i / boards, y1 = H * (i + 1) / boards; K.wall(f, X).quad(-a, y0, a, y1, i % 2 ? wood2 : wood); if (L > 1 && i) K.wall(f, X).quad(-a, y0 - .004, a, y0 + .004, hex('#5b442e'), .002); }
  const T = K.top(H); for (const s of [-1, 1]) { T.box(-X, s > 0 ? Z - .05 : -Z, -.05, X, s > 0 ? Z : -Z + .05, 0, wood, s > 0 ? 'klrt' : 'klrb'); T.box(s > 0 ? X - .05 * S * 1.4 : -X, -Z + .05, -.05, s > 0 ? X : -X + .05 * S * 1.4, Z - .05, 0, wood, s > 0 ? 'ktbr' : 'ktbl'); }
  K.top(H - .035).quad(-X + .02, -Z + .05, X - .02, Z - .05, soil);
  if (L) for (const x of [-1, 1]) for (const z of [-1, 1]) K.box(x > 0 ? X - .03 : -X - .004, 0, z > 0 ? Z - .07 : -Z - .008, x > 0 ? X + .004 : -X + .03, H + .01, z > 0 ? Z + .008 : -Z + .07, wood2);
  // 이랑 셋: 앞 두 줄은 상추, 뒷줄은 지지대를 세운 고추
  const r = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5; return s - Math.floor(s); }, y0 = H - .02;
  for (const z of [-.27, .02, .3]) { const h = .035, a = K.frame([0, H - .035, z], [1, 0, 0], [0, 1, 0]); K.poly([a.at(-.47, 0, .1), a.at(.47, 0, .1), a.at(.46, h, .03), a.at(-.46, h, .03)], soil.map(v => v * 1.15)); K.poly([a.at(-.46, h, .03), a.at(.46, h, .03), a.at(.46, h, -.03), a.at(-.46, h, -.03)], soil.map(v => v * 1.25)); K.poly([a.at(.47, 0, -.1), a.at(-.47, 0, -.1), a.at(-.46, h, -.03), a.at(.46, h, -.03)], soil.map(v => v * 1.15)); }
  const leaf = (x, y, z, t, len, wd, lift, c) => { // 휜 잎 한 장(양면): 밑동 → 가운데 폭 → 끝
    const d = [Math.cos(t) * S, 0, Math.sin(t)], s = [-Math.sin(t) * S, 0, Math.cos(t)], p = (a, b, h) => [x + d[0] * a + s[0] * b, y + h, z + d[2] * a + s[2] * b];
    const A = p(0, 0, 0), B = p(len * .6, wd, lift), D = p(len * .6, -wd, lift), E = p(len, 0, lift * .75);
    const u = c.map(v => v * .7); K.poly([A, B, E], c); K.poly([A, E, D], c); K.poly([A, E, B], u); K.poly([A, D, E], u);
  };
  const G = [hex('#6f9a3f'), hex('#86ad4a'), hex('#5d8a3a')], RL = hex('#7d4a3f'), straw = hex('#a08c5c');
  const cols = [5, 7, 7][L];
  for (const [ri, z] of [.3, .02].entries()) for (let i = 0; i < cols; i++) {
    const id = i + ri * 20, x = -.42 + .84 * (i + .5) / cols + (r(id) - .5) * .03;
    if (dry) { if (r(id + 5) < .5) continue; for (let k = 0; k < (L ? 3 : 1); k++) leaf(x, y0 + .02, z, r(id * 3 + k) * 6.28, .1, .02, .05, straw); continue; }
    const m = L > 1 ? 7 : L ? 5 : 3, c = ri && i % 3 === 1 ? RL : G[id % 3], sz = (.11 + r(id + 9) * .035) * (L ? 1 : 1.25);
    for (let k = 0; k < m; k++) leaf(x, y0 + .01, z, k * 6.283 / m + id, sz, sz * (L ? .42 : .6), .07 + r(id * 7 + k) * .04, c.map(v => v * (.85 + .3 * r(k + id))));
  }
  const pep = 4;
  for (let i = 0; i < pep; i++) {
    const x = -.4 + .8 * (i + .5) / pep, z = -.27, h = .5 + r(i + 40) * .1;
    K.box(x - .009 * S, y0, z - .009, x + .009 * S, H + .62, z + .009, hex('#7d8f7f'), L ? 'b' : 'bt');
    K.box(x + .02 * S, y0, z + .009, x + .045 * S, H + h * (dry ? .8 : 1), z + .034, dry ? straw : hex('#6b7f3c'), 'bt');
    const m = L > 1 ? 16 : L ? 11 : 4;
    for (let k = 0; k < m; k++) { if (dry && k % 3) continue; const y = H + .14 + (h - .1) * k / m; leaf(x + .04 * S, y, z + .02, k * 2.4 + i, L ? .19 : .24, L ? .055 : .085, dry ? -.05 : .03, dry ? straw : G[(k + i) % 3]); if (L && !dry && k % 4 === 1) K.bar([x + .1 * S * Math.cos(k), y - .01, z + .1 * Math.sin(k)], [x + .1 * S * Math.cos(k), y - .09, z + .1 * Math.sin(k)], .014, k % 8 === 1 ? hex('#b03a26') : hex('#4c7a33')); }
  }
  if (L) { for (const y of [.3, .55]) K.bar([-.4, H + y, -.27], [.4, H + y, -.27], .006, hex('#c9c3a8')); }
  // 작물 이름표와 모종삽
  if (L > 1) { for (const [x, z] of [[-.46, .3], [-.46, .02]]) { K.box(x - .003, y0, z - .005, x + .003, H + .09, z + .005, wood2); K.box(x - .012, H + .06, z - .035, x + .002, H + .12, z + .035, hex('#d8d4c4'), '-'); } K.box(.405, H - .02, .1, .43, H + .1, .13, hex('#9a5a2f')); }
  return K.done();
}
