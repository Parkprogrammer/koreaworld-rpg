// Night shadows under street lamps: direction and length from the lamp geometry, depth from the lamp's share of the
// street glow, the batch for walkers and cars, and the wiring into the contact shadows.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { lampShade, nearLamps, light, casts, lit, tall, PER, QUADS, WALKERS, CARS, NEAR, FLOOR, DARK, MIN_SHARE, MIN_LIGHT, MAX_LEN, CAR_LEN, REACH, MOVE } from '../public/npc/lamp-shade.js';
import { glowSources, falloff } from '../public/app-ext/street-glow.js';
import { footShade } from '../public/npc/foot-shade.js';

const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const near = (a, b, e = 1e-4) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);
const lamp = (x, z, y = 0) => ({ hx: x, hz: z, x, z, y }), alley = (x, z, y = 0) => ({ hx: x, hz: z, y, h: 5.2, dim: .3 });

// The lamps are the sources the glow map is drawn from, nearest first, and their light is the map's.
const lights = { lamps: [lamp(0, 0)], lowLamps: [[], []], glow: 1, version: 1 }, L = new Float32Array(NEAR * 6), out = new Float32Array(PER * 5);
assert.equal(nearLamps(lights, 4, 0, L), 1);
const s0 = glowSources(lights.lamps, lights.lowLamps)[0], H = s0.h;
assert.deepEqual([...L.slice(0, 6)], [s0.x, s0.y + s0.h, s0.z, s0.k, s0.h, s0.r].map(Math.fround));
near(light(L, 0, 4, 0, 0), s0.k * (1 - 16 / s0.r ** 2) ** 2 * falloff(4, H), 1e-6);
assert.ok(light(L, 0, 2, 0, 0) > light(L, 0, 8, 0, 0) && light(L, 0, 8, 0, 0) > light(L, 0, 30, 0, 0));
assert.equal(light(L, 0, s0.r + 1, 0, 0), 0, 'beyond the reach of the lamp');
assert.equal(light(L, 0, 4, H - 1, 0), 0, 'a deck at the height of the lamp'); assert.equal(light(L, 0, 4, -8, 0), 0, 'a road far underneath');
assert.ok(lit(L, 1, 4, 0, 0) && !lit(L, 1, 45, 0, 0) && !lit(L, 1, 4, -8, 0)); assert.ok(light(L, 0, 45, 0, 0) < MIN_LIGHT);

// A 1.7 m walker 4 m east of the lamp throws a shadow further east, 1.7 * 4 / (H - 1.7) m long, as deep as the lamp's share.
assert.equal(casts(L, 1, 4, 0, 0, 1.7, FLOOR[0], out), 1);
const e4 = light(L, 0, 4, 0, 0);
near(out[0], 1); near(out[1], 0); near(out[2], 4); near(out[3], 1.7 * 4 / (H - 1.7)); near(out[4], e4 / (e4 + FLOOR[0]), 1e-6);
// more light from elsewhere, a shallower shadow
casts(L, 1, 4, 0, 0, 1.7, FLOOR[1], out); near(out[4], e4 / (e4 + FLOOR[1]), 1e-6); assert.ok(FLOOR[1] > FLOOR[0]);
// taller and further means longer, and never past the cap
assert.equal(casts(L, 1, 0, 0, -9, 3.1, FLOOR[0], out, CAR_LEN), 1);
near(out[0], 0); near(out[1], -1); near(out[3], 3.1 * 9 / (H - 3.1));
assert.equal(casts(L, 1, 7, 0, 0, H - .5, FLOOR[0], out), 1); assert.equal(out[3], MAX_LEN);
// no shadow that ends: under the lamp, where the lamp gives too small a share, a lamp no higher than the caster, another deck
assert.equal(casts(L, 1, 0, 0, 0, 1.7, FLOOR[0], out), 0);
assert.equal(casts(L, 1, 45, 0, 0, 1.7, FLOOR[0], out), 0); assert.ok(light(L, 0, 45, 0, 0) / (light(L, 0, 45, 0, 0) + FLOOR[0]) < MIN_SHARE);
assert.equal(casts(L, 1, 2, 0, 0, H - .2, FLOOR[0], out), 0);
assert.equal(casts(L, 1, 4, -8, 0, 1.7, FLOOR[0], out), 0);
// two lamps: two shadows, the nearer lamp first, each away from its own lamp, and the shares never add up to all the light
lights.lamps = [lamp(10, 0), lamp(0, 0), lamp(3, 40)];
assert.equal(nearLamps(lights, 3, 0, L), 3); assert.deepEqual([L[0], L[6], L[12]], [0, 10, 3], 'nearest first');
assert.equal(casts(L, 3, 3, 0, 0, 1.7, FLOOR[0], out), PER);
near(out[0], 1); near(out[2], 3); near(out[5], -1); near(out[7], 7); assert.ok(out[3] < out[8] && out[4] > out[9] && out[4] + out[9] < 1);
// a low alley light: weaker, and the same walker throws a longer shadow under it
lights.lamps = []; lights.lowLamps = [[alley(0, 0)], []];
assert.equal(nearLamps(lights, 3, 0, L), 1); near(L[1], 5.2); near(L[3], .3 * 1.3); near(L[5], 5.2 * 3.2);
assert.equal(casts(L, 1, 3, 0, 0, 1.7, FLOOR[0], out), 1); near(out[3], 1.7 * 3 / (5.2 - 1.7));
// the list keeps the nearest NEAR and nothing past REACH
lights.lowLamps = [[], []]; lights.lamps = Array.from({ length: 80 }, (_, i) => lamp(i * 2, 0)).concat(lamp(REACH + 5, 0));
assert.equal(nearLamps(lights, 0, 0, L), NEAR); assert.equal(L[(NEAR - 1) * 6], (NEAR - 1) * 2);
lights.lamps = [lamp(REACH + 5, 0)]; assert.equal(nearLamps(lights, 0, 0, L), 0);
assert.ok(tall({ isBus: true }) > tall({ kind: 'truck', wid: 1.9 }) && tall({ kind: 'truck', wid: 1.9 }) > tall({ kind: 'sedan', wid: 1.8 }));

// The batch: transparent, no depth writes, drawn after the contact shadows, empty until a lamp is lit.
const scene = new T.Scene(), S = lampShade(T, scene), mesh = scene.getObjectByName('lamp-shade'), geo = mesh.geometry;
assert.ok(mesh.renderOrder > 0 && mesh.material.transparent && !mesh.material.depthWrite && mesh.material.depthTest && !mesh.visible);
assert.equal(geo.attributes.position.count, QUADS * 4); assert.equal(QUADS, (WALKERS + CARS) * PER);
// GLSL reserves these names.
assert.doesNotMatch(mesh.material.fragmentShader.replace(/\/\/.*$/gm, ''), /\b(half|input|output|sample|filter|common|active|partition)\b/);
const player = { x: 0, y: 0, z: 0 }, walk = (x, z) => ({ x, z, _gy: 0, hM: 1.7 }), game = { heightAt: () => 0 };
lights.lamps = [lamp(0, 0)]; lights.version++; lights.glow = 0;
S.update(lights, [walk(4, 0)], player, false, true, game);
assert.ok(!mesh.visible, 'no lamp lit');
lights.glow = 1;
S.update(lights, [walk(4, 0), { ...walk(5, 1), sit: true }, { ...walk(5, 2), _gy: null }, walk(60, 0)], player, false, true, game);
assert.ok(mesh.visible); assert.equal(geo.drawRange.count, 6); assert.equal(S.stats.walkers, 1); assert.equal(S.stats.lamps, 1);
const depth = () => geo.attributes.aB.getX(0);
{ // the strip starts at the feet and runs away from the lamp, just above the paving
  const P = geo.attributes.position, A = geo.attributes.aA, x0 = (P.getX(0) + P.getX(1)) / 2, x1 = (P.getX(2) + P.getX(3)) / 2, len = 1.7 * 4 / (H - 1.7);
  near(x0, 3.95); near(x1, 4 + len + .05); near(P.getY(0), .03); near(P.getY(2), .03);
  near(A.getX(0), len); near(A.getY(0), 4); assert.equal(A.getW(0), 0, 'a figure');
  near(depth(), DARK * e4 / (e4 + FLOOR[0]));
}
// dusk: the lamps are dim and the sky still lights the paving, so the same shadow is much shallower
const night = depth();
lights.glow = .6; S.update(lights, [walk(4, 0)], player, false, false, game);
near(depth(), DARK * e4 / (e4 + FLOOR[1] / .36)); assert.ok(depth() < night * .4);
lights.glow = 1;
// rising ground lifts the far end, and only where the terrain is the ground the walker stands on
S.update(lights, [walk(4, 0)], player, false, true, { heightAt: x => (x - 4) * .1 });
assert.ok(geo.attributes.position.getY(2) > geo.attributes.position.getY(0) + .05);
S.update(lights, [walk(4, 0)], player, false, true, { heightAt: x => 30 + (x - 4) * .1 });
near(geo.attributes.position.getY(2), geo.attributes.position.getY(0));
// the lamp list is drawn up again when lamps are placed anew or the player has walked on, not every frame
lights.lamps.push(lamp(6, 3)); S.update(lights, [walk(4, 0)], player, false, true, game); assert.equal(S.stats.lamps, 1, 'same version, same place');
S.update(lights, [walk(4, 0)], { x: MOVE + 1, y: 0, z: 0 }, false, true, game); assert.equal(S.stats.lamps, 2, 'walked on');
lights.lamps.pop(); lights.version++; S.update(lights, [walk(4, 0)], { x: MOVE + 1, y: 0, z: 0 }, false, true, game); assert.equal(S.stats.lamps, 1, 'placed anew');
// the player, the ambient walkers (the whole simulation when it is published) and the limit of the batch
S.update(lights, [], { x: 3, y: 0, z: 0 }, true, true, game); assert.equal(geo.drawRange.count, 6);
const crowd = [{ x: 2, y: 0, z: 2, shade: 1 }, { x: -3, y: 0, z: 1, shade: 0 }];
S.update(lights, [], player, false, true, game, crowd); assert.equal(S.stats.walkers, 1);
crowd.sim = { N: 3, x: [2, -3, 5], y: [0, 0, 0], z: [2, 1, -1], fade: [1, 1, 0], ch: [1, 1, 1] };
S.update(lights, [], player, false, true, game, crowd); assert.equal(S.stats.walkers, 2);
S.update(lights, Array.from({ length: 200 }, (_, i) => walk(2 + (i % 20) * .3, -3 + (i / 20 | 0) * .6)), player, true, true, game);
assert.ok(S.stats.walkers <= WALKERS * PER && S.stats.quads <= QUADS && geo.drawRange.count === S.stats.quads * 6);

// A car: a box in its own axes that reaches from the body out to the shadow of its roof. Hidden slots cast nothing.
const im = { instanceMatrix: { array: new Float32Array(48) } }, M = new T.Matrix4();
M.makeRotationY(Math.PI / 2).setPosition(5, 0, 0).toArray(im.instanceMatrix.array, 16);
const car = { active: true, im, slot: 1, wid: 1.8, len: 4.4, kind: 'sedan' }, ghost = { active: true, im, slot: 2, wid: 1.8, len: 4.4, kind: 'sedan' };
S.update(lights, [], player, false, true, { traffic: { agents: [car, ghost], parked: [] } });
assert.equal(S.stats.cars, 1); assert.equal(S.stats.walkers, 0);
{
  const P = geo.attributes.position, A = geo.attributes.aA, B = geo.attributes.aB, s = H / (H - 1.48), e5 = light(L.fill(0) && (nearLamps(lights, 0, 0, L), L), 0, 5, 0, 0);
  near(A.getZ(0), .9); near(A.getW(0), 2.2); near(B.getY(0), s); near(B.getX(0), DARK * e5 / (e5 + FLOOR[0]));
  // the car faces +x after the turn, so the sweep away from the lamp runs along its own forward axis
  near(A.getX(0), 0, 1e-3); near(A.getY(0), 5 * (s - 1), 1e-3);
  let x0 = Infinity, x1 = -Infinity; for (let i = 0; i < 4; i++) { x0 = Math.min(x0, P.getX(i)); x1 = Math.max(x1, P.getX(i)); near(P.getY(i), .04); }
  assert.ok(x0 < 5 - 2.2 && x1 > 5 + 5 * (s - 1) + 2.2 * s, `box ${x0} to ${x1}`);
}
S.update(lights, [], { x: 0, y: 20, z: 0 }, false, true, { traffic: { agents: [car] } }); assert.ok(!mesh.visible, 'a road on another level');
S.dispose(); assert.equal(scene.children.length, 0);

// Wiring: the contact shadows fetch this batch on the first lit night and hide and dispose it with their own.
const src = read('../public/npc/foot-shade.js');
assert.match(src, /street && sun\.castShadow && game\?\.streetlights;/); assert.match(src, /lights\?\.glow > \.01/); assert.match(src, /import\('\.\/lamp-shade\.js'\)/);
assert.match(read('../public/npc/npc.js'), /ambGh\.length = 0; ambGh\.sim = S;/);
{
  const sc = new T.Scene(), sun = new T.DirectionalLight(); sc.add(sun); sun.position.set(10, 15, 0);
  const shade = footShade(T, sc, undefined, true), g = { streetlights: lights, heightAt: () => 0 }, me = { x: 2, y: 0, z: 1 };
  shade.update([walk(4, 0)], me, true, false, 0); assert.ok(!sc.getObjectByName('lamp-shade'), 'no lamp layer, no batch');
  shade.update([walk(4, 0)], me, true, true, 0, g);
  await new Promise(r => setTimeout(r, 60));
  assert.ok(!sc.getObjectByName('lamp-shade'), 'low quality, without shadow maps, goes without');
  sun.castShadow = true;
  shade.update([walk(4, 0)], me, true, true, 0, g);
  await new Promise(r => setTimeout(r, 60));
  shade.update([walk(4, 0)], me, true, true, 0, g);
  const m = sc.getObjectByName('lamp-shade');
  assert.ok(m?.visible && m.geometry.drawRange.count === 12, 'walker and player');
  lights.glow = 0; shade.update([walk(4, 0)], me, true, true, 0, g); assert.ok(!m.visible, 'lamps off');
  lights.glow = 1; shade.update([walk(4, 0)], me, true, true, 0, g); assert.ok(m.visible);
  shade.hide(); assert.ok(!m.visible && !sc.getObjectByName('pedestrian-contact').visible);
  shade.dispose(); assert.ok(!sc.getObjectByName('lamp-shade') && !sc.getObjectByName('pedestrian-contact'));
}
console.log('lamp-shade ok');
