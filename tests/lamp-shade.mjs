// Night shadows under street lamps: direction and length from the lamp geometry, depth from the light pool,
// the batch for walkers and cars, and the wiring into the contact shadows.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { lampShade, casts, lit, fall, tall, PER, QUADS, WALKERS, CARS, POOL, POOL_GAIN, FULL, FLOOR, MAX_LEN, CAR_LEN } from '../public/npc/lamp-shade.js';
import { footShade } from '../public/npc/foot-shade.js';

const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const near = (a, b, e = 1e-4) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);

// The falloff and the lamp weight are the ones the pools and the lamp list are drawn with.
const lights = read('../src/props/streetlights.js'), meta = JSON.parse(read('../public/data/traffic-meta.json'));
assert.match(lights, /poolFall = r2 => \(r2 >= 1 \? 0 : \(1 - r2\) \*\* 2\.2 \* \(0\.28 \+ 0\.72 \/ \(1 \+ 7\.5 \* r2\)\)\)/);
assert.match(meta.lightPoolFrag, /dome=pow\(1\.-r2,2\.2\),inv=1\.\/\(1\.\+7\.5\*r2\),f=dome\*\(\.28\+\.72\*inv\)/);
assert.match(meta.lightPoolFrag, new RegExp(`col\\*\\(\\.${String(POOL_GAIN).slice(2)}\\*uGlow\\*uGlow\\*f`));
assert.match(lights, new RegExp(`TREE_LAMP_K = ${FULL}\\b`));
assert.match(lights, /get heads\(\) \{ return treeLamps\.value; \}/);
assert.equal(fall(0), 1); assert.equal(fall(1), 0); assert.equal(fall(4), 0);
near(fall(.25), .75 ** 2.2 * (.28 + .72 / 2.875)); assert.ok(fall(.1) > fall(.3) && fall(.3) > fall(.8));
// one round pool stands in for the drawn ovals: between their half sizes under a 9.91 m head
for (const [rx, rz] of Object.values(meta.pool)) assert.ok(POOL * 9.91 > rx && POOL * 9.91 < rz + .5, `pool ${rx} x ${rz}`);

// One lamp 10 m up. A 1.7 m walker 4 m east of it throws a shadow further east, 1.7 * 4 / 8.3 m long.
const heads = new Float32Array(64), out = new Float32Array(PER * 6);
const lamp = (i, x, y, z, w) => heads.set([x, y, z, w], i * 4);
lamp(0, 0, 10, 0, FULL);
assert.equal(casts(heads, 4, 0, 0, 1.7, out), 1);
near(out[0], 1); near(out[1], 0); near(out[2], 4); near(out[3], 1.7 * 4 / 8.3); near(out[4], POOL * 10); near(out[5], 1);
assert.ok(lit(heads, 4, 0, 0));
// taller and further means longer, and never past the cap
assert.equal(casts(heads, 0, 0, -9, 3.1, out, CAR_LEN), 1);
near(out[0], 0); near(out[1], -1); near(out[3], 3.1 * 9 / 6.9);
assert.equal(casts(heads, 11, 0, 0, 9, out), 1); assert.equal(out[3], MAX_LEN);
// no shadow that ends: under the lamp, outside its pool, a lamp below the caster's top, a lamp on another deck
assert.equal(casts(heads, 0, 0, 0, 1.7, out), 0);
assert.equal(casts(heads, POOL * 10 + .1, 0, 0, 1.7, out), 0); assert.ok(!lit(heads, POOL * 10 + .1, 0, 0));
assert.equal(casts(heads, 2, 0, 0, 9.7, out), 0);
assert.equal(casts(heads, 2, -8, 0, 1.7, out), 0); assert.equal(casts(heads, 2, 12, 0, 1.7, out), 0); assert.ok(!lit(heads, 2, 12, 0));
// two lamps: two shadows, the nearer lamp first, each away from its own lamp. A third lamp is left out.
lamp(1, 10, 10, 0, FULL); lamp(2, 3, 10, 6, FULL * .2);
assert.equal(casts(heads, 3, 0, 0, 1.7, out), PER);
near(out[0], 1); near(out[2], 3); near(out[6], -1); near(out[8], 7); assert.ok(out[3] < out[9]);
// a dimmed or fading lamp passes its strength on, and the list ends at the first empty slot
lamp(0, 0, 10, 0, FULL * .36); lamp(1, 0, 0, 0, 0);
assert.equal(casts(heads, 4, 0, 0, 1.7, out), 1); near(out[5], .36);
heads.fill(0); assert.equal(casts(heads, 4, 0, 0, 1.7, out), 0); assert.ok(!lit(heads, 4, 0, 0));
assert.ok(tall({ isBus: true }) > tall({ kind: 'truck', wid: 1.9 }) && tall({ kind: 'truck', wid: 1.9 }) > tall({ kind: 'sedan', wid: 1.8 }));

// The batch: drawn after the light pools, without depth writes, empty until a lamp is lit.
const scene = new T.Scene(), L = lampShade(T, scene), mesh = scene.getObjectByName('lamp-shade'), geo = mesh.geometry;
const pools = read('../src/props/streetlights.js').match(/im\.renderOrder = (\d+)/);
assert.ok(mesh.renderOrder > +pools[1] && mesh.material.transparent && !mesh.material.depthWrite && mesh.material.depthTest && !mesh.visible);
assert.equal(geo.attributes.position.count, QUADS * 4); assert.equal(QUADS, (WALKERS + CARS) * PER);
// The shader draws the same pool as fall, and keeps clear of names GLSL reserves.
const frag = mesh.material.fragmentShader;
assert.ok(frag.includes(`${POOL_GAIN}*B.w*pow(1.-r2,2.2)*(.28+.72/(1.+7.5*r2))`));
assert.doesNotMatch(frag.replace(/\/\/.*$/gm, ''), /\b(half|input|output|sample|filter|common|active|partition)\b/);
const player = { x: 0, y: 0, z: 0 }, walk = (x, z) => ({ x, z, _gy: 0, hM: 1.7 });
L.update(heads, [walk(4, 0)], player, false, true);
assert.ok(!mesh.visible, 'no lamp lit');
lamp(0, 0, 10, 0, FULL);
const game = { heightAt: () => 0 };
L.update(heads, [walk(4, 0), { ...walk(5, 1), sit: true }, { ...walk(5, 2), _gy: null }, walk(60, 0)], player, false, true, game);
assert.ok(mesh.visible); assert.equal(geo.drawRange.count, 6); assert.equal(L.stats.walkers, 1);
{ // the strip starts at the feet and runs away from the lamp, just above the paving
  const P = geo.attributes.position, A = geo.attributes.aA, B = geo.attributes.aB, x0 = (P.getX(0) + P.getX(1)) / 2, x1 = (P.getX(2) + P.getX(3)) / 2;
  near(x0, 3.95); near(x1, 4 + 1.7 * 4 / 8.3 + .05); near(P.getY(0), .03); near(P.getY(2), .03);
  near(A.getX(0), 1.7 * 4 / 8.3); near(A.getY(0), 4); assert.equal(A.getW(0), 0, 'a figure');
  near(B.getZ(0), POOL * 10); near(B.getW(0), 1); assert.ok(B.getX(0) > .5 && B.getX(0) <= 1);
}
// rising ground lifts the far end, and only where the terrain is the ground the walker stands on
L.update(heads, [walk(4, 0)], player, false, true, { heightAt: x => (x - 4) * .1 });
assert.ok(geo.attributes.position.getY(2) > geo.attributes.position.getY(0) + .05);
L.update(heads, [walk(4, 0)], player, false, true, { heightAt: x => 30 + (x - 4) * .1 });
near(geo.attributes.position.getY(2), geo.attributes.position.getY(0));
// the player, the ambient walkers (the whole simulation when it is published) and the limit of the batch
L.update(heads, [], { x: 3, y: 0, z: 0 }, true, true, game); assert.equal(geo.drawRange.count, 6);
const crowd = [{ x: 2, y: 0, z: 2, shade: 1 }, { x: -3, y: 0, z: 1, shade: 0 }];
L.update(heads, [], player, false, true, game, crowd); assert.equal(L.stats.walkers, 1);
crowd.sim = { N: 3, x: [2, -3, 5], y: [0, 0, 0], z: [2, 1, -1], fade: [1, 1, 0], ch: [1, 1, 1] };
L.update(heads, [], player, false, true, game, crowd); assert.equal(L.stats.walkers, 2);
L.update(heads, Array.from({ length: 200 }, (_, i) => walk(2 + (i % 20) * .3, -3 + (i / 20 | 0) * .6)), player, true, true, game);
assert.ok(L.stats.walkers <= WALKERS * PER && L.stats.quads <= QUADS && geo.drawRange.count === L.stats.quads * 6);
// dusk: the same shadows against a brighter floor
assert.equal(mesh.material.uniforms.uFloor.value, FLOOR[0]);
L.update(heads, [walk(4, 0)], player, false, false, game); assert.equal(mesh.material.uniforms.uFloor.value, FLOOR[1]); assert.ok(FLOOR[1] > FLOOR[0]);

// A car: a box in its own axes that reaches from the body out to the shadow of its roof. Hidden slots cast nothing.
const im = { instanceMatrix: { array: new Float32Array(48) } }, M = new T.Matrix4();
M.makeRotationY(Math.PI / 2).setPosition(5, 0, 0).toArray(im.instanceMatrix.array, 16);
const car = { active: true, im, slot: 1, wid: 1.8, len: 4.4, kind: 'sedan' }, ghost = { active: true, im, slot: 2, wid: 1.8, len: 4.4, kind: 'sedan' };
L.update(heads, [], player, false, true, { traffic: { agents: [car, ghost], parked: [] } });
assert.equal(L.stats.cars, 1); assert.equal(L.stats.walkers, 0);
{
  const P = geo.attributes.position, A = geo.attributes.aA, B = geo.attributes.aB, s = 10 / (10 - 1.48);
  near(A.getZ(0), .9); near(A.getW(0), 2.2); near(B.getY(0), s);
  // the car faces +x after the turn, so the sweep away from the lamp runs along its own forward axis
  near(A.getX(0), 0, 1e-3); near(A.getY(0), 5 * (s - 1), 1e-3);
  let x0 = Infinity, x1 = -Infinity; for (let i = 0; i < 4; i++) { x0 = Math.min(x0, P.getX(i)); x1 = Math.max(x1, P.getX(i)); near(P.getY(i), .04); }
  assert.ok(x0 < 5 - 2.2 && x1 > 5 + 5 * (s - 1) + 2.2 * s, `box ${x0} to ${x1}`);
}
L.update(heads, [], { x: 0, y: 20, z: 0 }, false, true, { traffic: { agents: [car] } }); assert.ok(!mesh.visible, 'a road on another level');
L.dispose(); assert.equal(scene.children.length, 0);

// Wiring: the contact shadows fetch this batch on the first lit night and hide and dispose it with their own.
const src = read('../public/npc/foot-shade.js');
assert.match(src, /street && sun\.castShadow && game\?\.streetlights\?\.heads/); assert.match(src, /import\('\.\/lamp-shade\.js'\)/);
assert.match(read('../public/npc/npc.js'), /ambGh\.length = 0; ambGh\.sim = S;/);
{
  const sc = new T.Scene(), sun = new T.DirectionalLight(); sc.add(sun); sun.position.set(10, 15, 0);
  const shade = footShade(T, sc, undefined, true), g = { streetlights: { heads }, heightAt: () => 0 }, me = { x: 2, y: 0, z: 1 };
  shade.update([walk(4, 0)], me, true, false, 0); assert.ok(!sc.getObjectByName('lamp-shade'), 'no lamp list, no batch');
  shade.update([walk(4, 0)], me, true, true, 0, g);
  await new Promise(r => setTimeout(r, 60));
  assert.ok(!sc.getObjectByName('lamp-shade'), 'low quality, without shadow maps, goes without');
  sun.castShadow = true;
  shade.update([walk(4, 0)], me, true, true, 0, g);
  await new Promise(r => setTimeout(r, 60));
  shade.update([walk(4, 0)], me, true, true, 0, g);
  const m = sc.getObjectByName('lamp-shade');
  assert.ok(m?.visible && m.geometry.drawRange.count === 12, 'walker and player');
  heads[3] = 0; shade.update([walk(4, 0)], me, true, true, 0, g); assert.ok(!m.visible, 'lamps off');
  heads[3] = FULL; shade.update([walk(4, 0)], me, true, true, 0, g); assert.ok(m.visible);
  shade.hide(); assert.ok(!m.visible && !sc.getObjectByName('pedestrian-contact').visible);
  shade.dispose(); assert.ok(!sc.getObjectByName('lamp-shade') && !sc.getObjectByName('pedestrian-contact'));
}
console.log('lamp-shade ok');
