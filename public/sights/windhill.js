// On the footbridge of Wind Hill in Seoul Forest: lean on the railing over the sika deer until they come and look up, and sit down in the
// silvergrass of the hill to hear the wind. The bridge and the grass stand in public/nature/windhill.js, the animals belong to ./seoulsup.js:
// they are only looked at here. They come to somebody who stands still and run from somebody who runs, by the rules of ./seoulsup-deer.js.
//   Fact: bridge and eco forest are open 05:30 to 21:30 (thetravelnews.co.kr, balpumnews.com, 2026). Everything else about the visit is play.
import { along, levelAt, onBridge, SEAT, HALF } from '../nature/windhill.js';
import { HERD } from './seoulsup-deer.js';
const { hypot, atan2, abs, min, round, PI } = Math;
const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
/** the part of the bridge with the deer below it, metres from the hill */
export const DEER = [18, 82];
export const bridgeOpen = h => h >= 5.5 && h < 21.5;
/** who of the herd stands close under somebody at x, z and looks up: their numbers. A deer has mode, x, z, head (below 0: raised) */
export const lookers = (D, x, z) => D.filter(d => d.mode === 'visit' && hypot(d.x - x, d.z - z) < 9).map(d => d.i);

export function create(ctx) {
  const { G, say, cue } = ctx, S = () => ctx.save('windhill'); let act = null;
  const herd = () => ctx.scene.userData?.sights?.all.find(s => s.id === 'seoulsup')?.made?.herd?.D, once = (k, n, why) => { const r = S(); if (r[k]) return false; r[k] = 1; ctx.keep(); ctx.xp(n, why); return true; };
  function stop() {
    const a = act, s = ctx.st; if (!a) return; act = null; if (s.seat === ctl) s.seat = null; s.camDist = a.dist; s.camPitch = a.pitch; try { a.wind?.stop?.(); } catch { /* it had ended */ } if (a.kind === 'rail') G().hands?.stop?.();
    if (s.mode === 'walk' && hypot(s.pos.x - a.x, s.pos.z - a.z) < 3) { s.vy = 0; s.onGround = true; }
  }
  function start(kind, x, y, z, yaw, view) {
    const s = ctx.st; if (act || s.seat || s.mode !== 'walk') return false; act = { kind, x, y, z, yaw, t: 0, seen: 0, told: 0, dist: s.camDist, pitch: s.camPitch, wind: null }; s.pos.set(x, y, z); G().velVec?.set(0, 0, 0);
    s.camYaw = yaw + PI + (view[2] || 0); s.camPitch = view[0]; s.camDist = view[1]; ctl.focusY = kind === 'rail' ? 1.6 : .95; ctl.doing = kind === 'rail' ? null : { sit: .02 }; s.seat = ctl; return true;
  }
  function ctl(dt) {
    const a = act, s = ctx.st, g = G(); if (!a || s.mode !== 'walk' || hypot(s.pos.x - a.x, s.pos.z - a.z) > 3) { stop(); return false; } a.t += dt = min(.1, dt || 0);
    if (a.t > .4 && MOVE.some(k => g.keys?.has(k))) { stop(); return false; }
    s.pos.set(a.x, a.y, a.z); s.yaw += (a.yaw - s.yaw - 2 * PI * round((a.yaw - s.yaw) / (2 * PI))) * min(1, dt * 8); s.vy = 0; s.onGround = true; g.velVec?.set(0, 0, 0); s.walkPhase *= .8; const who = g.getPerson?.(), av = typeof g.avatar === 'function' ? g.avatar() : g.avatar; if (who) { who.position.copy(s.pos); who.rotation.set(0, s.yaw, 0); }
    if (a.kind === 'rail') { s.onWalk?.(who, false); rail(a); } else { av?.sit?.(.02); wind(a); } return true;
  }
  function rail(a) {
    const D = herd(); if (!D || a.t < 1.5) return; const L = lookers(D, a.x, a.z); if (L.length <= a.seen) return; a.seen = L.length; cue('note', .3);
    if (L.length === 1) say('{name} 다리 밑으로 와서 고개를 들고 올려다봐요.', { name: ctx.tr(HERD[L[0]].name) }); else say('사슴 {n}마리가 나란히 서서 올려다봐요.', { n: L.length });
    once('deer', 20, '다리 위에서 만난 꽃사슴'); if (L.length > 2) once('three', 25, '사슴 세 마리와 눈 맞추기');
  }
  function wind(a) {
    if (!a.told && a.t > 1) { a.told = 1; a.wind = cue('wind', .32, undefined, undefined, { dur: 26, lp: 1500, rate: .9 }); } if (a.told === 1 && a.t > 7) { a.told = 2; say('강에서 올라온 바람이 억새를 쓸고 지나가요. 서울숲에서 가장 높은 언덕이에요.'); } if (a.told === 2 && a.t > 15) { a.told = 3; once('wind', 20, '바람의 언덕에서 쉬기'); }
  }
  function lean(q) { // always the north railing: the yard with its hay lies on that side
    const [x, z] = along(q[0], HALF - .36), [a, b] = along(q[0], HALF), y = levelAt(q[0]); if (!start('rail', x, y, z, atan2(a - x, b - z), [.82, 1.7, .5])) return;
    G().hands?.do?.('use_at', { x: a, y: y + 1.17, z: b }, { away: .36, hold: 1, reach: .7, back: .4, until: () => act?.kind !== 'rail' })?.catch?.(() => {}); say('난간에 기대어 가만히 기다려요. 사슴은 조용한 사람을 좋아해요.');
  }
  return {
    near(x, z, out) {
      const add = (px, pz, r, icon, label, run, low) => { const d = hypot(px - x, pz - z); if (d <= r) out.push({ kind: 'sight', x: px, z: pz, d, r, icon, label, run, s: 'windhill', ...(low ? { low } : null) }); };
      if (act) return add(x, z, 2, '↩️', act.kind === 'rail' ? '난간에서 물러나기' : '일어나기', stop, -1); if (!ctx.foot) return;
      const y = ctx.P.y, q = onBridge(x, z); if (q && q[0] > DEER[0] && q[0] < DEER[1] && abs(y - levelAt(q[0])) < 1) { if (bridgeOpen(ctx.hour)) add(x, z, 2, '🦌', '난간에 기대어 사슴 내려다보기', () => lean(q)); else add(x, z, 2, '🌙', '보행가교는 5시 30분부터 21시 30분까지', () => say('사슴도 쉬는 시간이에요. 아침에 다시 오세요.')); }
      add(SEAT[0], SEAT[1], 2.2, '🌾', '바람의 언덕에 앉아 바람 듣기', () => start('wind', SEAT[0], G().surfaceAt?.(SEAT[0], SEAT[1], y, 1.2) ?? G().heightAt(SEAT[0], SEAT[1]), SEAT[1], SEAT[2], [.3, 4.2, .45]));
    },
    leave: stop, dispose: stop, get act() { return act; }, // act: for tests and pictures
  };
}
