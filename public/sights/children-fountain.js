// Main gate music fountain, OSM node 9039622654 (ODbL). Estimated radius,
// jets and paving. Water only. Seoul Facilities Corporation, water.jsp and
// 2026 notice 8690. Occasional cancellations and temporary hours are unknown.
import { gameDay, gameWeekday } from '../lib/game-day.js';
import { holidayOf } from '../lib/kr-holidays.js';

const X = 8843,
  Z = 1884,
  R = 9.6;
const { sin, cos, PI, floor } = Math;
const hours = [12, 14, 16, 17, 18, 19];
export function running(day, weekday, holiday, hour, wet) {
  const md = day.slice(5);
  if (wet || weekday === 2 || md < '03-15' || md > '10-31' || hour % 1 >= 0.5) return false;
  return hours.includes(floor(hour)) || ((weekday === 0 || holiday) && floor(hour) === 10);
}

export async function create(ctx) {
  const { scene, signal } = ctx,
    g = ctx.G();
  await g.streamer.ensureArrivalGround?.(X, Z);
  if (signal.aborted) return;
  const S = ctx.sculpt(),
    J = ctx.sculpt(),
    base = g.heightAt(X, Z) + 0.43;
  const rim = [],
    stone = [0.72, 0.7, 0.65],
    blue = [0.17, 0.54, 0.6],
    foam = [0.83, 0.96, 1];
  const at = (a, r, h) => [r * sin(a), h, r * cos(a)];
  for (let i = 0; i < 48; i++) {
    const a = (i * PI) / 24,
      b = ((i + 1) * PI) / 24;
    rim.push(X + R * sin(a), Z + R * cos(a));
    S.tri([0, 0, 0], at(a, R, 0), at(b, R, 0), i % 3 ? blue : [0.18, 0.56, 0.62]);
    S.quad(at(a, R, 0.16), at(a, R + 0.48, 0.16), at(b, R + 0.48, 0.16), at(b, R, 0.16), stone);
    S.quad(at(a, R + 0.48, -1), at(b, R + 0.48, -1), at(b, R + 0.48, 0.16), at(a, R + 0.48, 0.16), [0.38, 0.39, 0.38]);
    S.quad(at(b, R, 0), at(a, R, 0), at(a, R, 0.16), at(b, R, 0.16), stone);
    if (i % 2) continue;
    for (let j = 0; j < 9; j++) {
      const arch = (t) => at(a, 8.6 - 5 * t, 4 * t * (1 - t) * (i % 4 ? 2.8 : 4.3));
      J.bar(arch(j / 9), arch((j + 1) / 9), 0.046, 0.038, 4, j % 3 ? foam : [0.64, 0.84, 0.95]);
    }
    S.bar(at(a, 8.6, 0), at(a, 8.6, 0.1), 0.13, 0.082, 6, [0.26, 0.3, 0.32], 1);
    J.bar(at(a, 1.2, 0), at(a, 0.2, 5 + sin(a * 7)), 0.095, 0.036, 5, foam);
  }
  const basin = ctx.mesh(S, 'children-basin'),
    jets = ctx.mesh(J, 'children-jets');
  for (const o of [basin, jets]) {
    o.position.set(X, base, Z);
    o.castShadow = false;
  }
  const walls = [{ pts: rim, x0: X - R, x1: X + R, z0: Z - R, z1: Z + R, top: base + 0.16 }];
  const coll = g.streamer.collider;
  const poll = () => {
    jets.visible = running(gameDay(), gameWeekday(), !!holidayOf(), ctx.hour, ['rain', 'storm', 'snow'].includes(g.weather?.mode));
  };
  let t = 0;
  poll();
  coll.addExtra(walls);
  scene.add(basin, jets);
  return {
    poll,
    tick(dt) {
      if (jets.visible) {
        t += dt;
        jets.scale.y = 0.73 + 0.19 * sin(t * 1.54) + 0.08 * sin(t * 3.47);
      }
    },
    dispose() {
      coll.removeExtra(walls);
      scene.remove(basin, jets);
      basin.geometry.dispose();
      jets.geometry.dispose();
    },
  };
}
