// Things that move with the wind or with a hull: street banners, steam over winter stalls, wakes on the Han.
// Run: node tests/street-motion.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import * as THREE from 'three';
import { setHanRiverData, setHanWaterShader, buildHanRiverSystem } from '../src/hanriver.js';
import { FLUTTER, flutter } from '../public/props-ext/banner-boards.js';
import { PUFFS, STEAM } from '../public/props-ext/winter-stalls.js';
import { SWAY_U, SWAY_K, waveHan } from '../src/tree-wind.js';

const read = f => readFileSync(f, 'utf8');
const streamer = read('src/streamer.js');

// 1. The wind of the street trees reaches modules outside the bundle.
assert.match(streamer, /\n    sway: SWAY_U,\n/);
assert.ok(SWAY_U.uWind.value.length === 2 && 'value' in SWAY_U.uSwayT);

// 2. Banners. The patch lands once in each chunk of the Lambert vertex shader.
const lambert = flutter(THREE.ShaderLib.lambert.vertexShader);
for (const part of FLUTTER) assert.equal(lambert.split(part).length, 2);
const [head, normal, move] = FLUTTER;
assert.ok(head.includes('uniform vec2 uWind;uniform float uSwayT;') && !/texture\w*\(/.test(head));
assert.equal(move, '#ifdef USE_INSTANCING\ntransformed.z=clothD/length(instanceMatrix[2].xyz);\n#endif', 'depth stays in metres whatever the atlas cell');
assert.ok(normal.includes('objectNormal=vec3(-clothS*length(instanceMatrix[0].xyz),0.,length(instanceMatrix[2].xyz));'));
// The same arithmetic as the shader, with its constants read from the text.
const num = re => { const m = re.exec(head); assert.ok(m, 'review the banner term: ' + re); return m.slice(1).map(Number); };
const [ripple, least, most] = num(/float k=6\.2832\*clamp\(wl\/([\d.]+),([\d.]+),([\d.]+)\)/);
const [cap, perPush, perGust] = num(/amp=min\(([\d.]+),([\d.]+)\*abs\(push\)\+([\d.]+)\*gust\)/);
const [pace0, pace1] = num(/uSwayT\*\(([\d.]+)\+([\d.]+)\*sqrt\(gust\)\)/);
const [belly, perBelly, sag] = num(/float d=sign\(push\)\*min\(([\d.]+),([\d.]+)\*abs\(push\)\)\+face\*\(([\d.]+)\+amp\*/);
assert.ok(head.includes('face=az.x+az.z*1.618<0.?-1.:1.') && head.includes('run=dot(w,ax)<0.?-1.:1.') && head.includes('env=cos(x*3.14159)'));
assert.ok(head.includes('abs(dot(im[3].xyz,ax))/wl*1.3+im[3].y*3.1+v*.9'), 'the phase is the same for both faces');
const cloth = (x, v, { pos, yaw, width, cell }, wind, t) => {
  const ax = [Math.cos(yaw) * width, -Math.sin(yaw) * width], az = [Math.sin(yaw), Math.cos(yaw)];
  const push = wind[0] * az[0] + wind[1] * az[1], gust = Math.hypot(...wind), run = wind[0] * ax[0] + wind[1] * ax[1] < 0 ? -1 : 1, face = az[0] + az[1] * 1.618 < 0 ? -1 : 1;
  const k = 6.2832 * Math.min(most, Math.max(least, width / ripple)), env = Math.cos(x * 3.14159), amp = Math.min(cap, perPush * Math.abs(push) + perGust * gust);
  const ph = k * x * run - t * (pace0 + pace1 * Math.sqrt(gust)) + Math.abs(pos[0] * ax[0] + pos[2] * ax[1]) / width * 1.3 + pos[1] * 3.1 + v * .9;
  const d = Math.sign(push) * Math.min(belly, perBelly * Math.abs(push)) + face * (sag + amp * (.6 * Math.sin(ph) + .4 * Math.sin(1.9 * ph + 1.3)));
  // world offset along the face normal, and where on the banner this vertex sits
  return { out: [az[0] * env * d, az[1] * env * d], at: [pos[0] + ax[0] * x, pos[2] + ax[1] * x], cell };
};
const speed = v => SWAY_K * v * v;
let deepest = 0;
for (const yaw of [0, .7, 2.2, 4]) for (const v of [0, 3.6, 8, 20]) for (const from of [0, 1.1, 2.9, 4.6]) {
  const wind = [Math.cos(from) * speed(v), Math.sin(from) * speed(v)], n = [Math.sin(yaw), Math.cos(yaw)];
  // the two faces of one banner: 1 cm to either side, the back one turned around
  const front = { pos: [10 + n[0] * .01, 3, 20 + n[1] * .01], yaw, width: 5.6, cell: 1 }, back = { pos: [10 - n[0] * .01, 3, 20 - n[1] * .01], yaw: yaw + Math.PI, width: 5.6, cell: 20 };
  for (const t of [0, .37, 4.1]) for (const x of [-.5, -.31, 0, .18, .5]) for (const row of [0, .5, 1]) {
    const a = cloth(x, row, front, wind, t), b = cloth(-x, row, back, wind, t);
    assert.ok(Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]) < .03, 'the same point of the cloth');
    assert.ok(Math.hypot(a.out[0] - b.out[0], a.out[1] - b.out[1]) < 1e-6, 'both faces move together');
    const depth = Math.hypot(...a.out);
    if (Math.abs(x) === .5) assert.ok(depth < 1e-5, 'tied at both ends');
    if (!v) assert.ok(Math.abs(depth - sag * Math.cos(x * 3.14159)) < 1e-6, 'no wind: only the sag');
    assert.ok(depth <= sag + belly + cap + 1e-9);
    deepest = Math.max(deepest, depth);
  }
}
assert.ok(deepest > .15 && sag === .04 && cap <= .15 && belly <= .1, 'a gale moves a banner by ' + deepest.toFixed(2) + ' m');
assert.ok(pace0 + pace1 * Math.sqrt(speed(3.6)) < 2 * Math.PI * 2 && pace0 + pace1 * Math.sqrt(speed(20)) < 2 * Math.PI * 5, 'ripples pass slower than five a second');
assert.match(read('public/props-ext/banner-boards.js'), /new THREE\.PlaneGeometry\(1, 1, 24, 2\)/, 'three ripples need more than eight segments');

// 3. Steam over the stalls: one batch, driven by the shared clock and wind, nothing written per frame.
const [steamV, steamF] = STEAM, stalls = read('public/props-ext/winter-stalls.js');
assert.equal(PUFFS, 5);
assert.ok(steamV.includes('uniform float uSwayT,uNight;uniform vec2 uWind;attribute float aPuff;') && !/texture\w*\(/.test(steamV + steamF));
assert.ok(steamV.includes('vA=smoothstep(0.,.15,ph)*pow(1.-ph,1.5);'), 'a ball starts and ends clear');
assert.match(stalls, /uniforms: \{ uSwayT: sway\.uSwayT, uWind: sway\.uWind, uNight: night \}/);
assert.match(stalls, /transparent: true, depthWrite: false,/);
assert.match(stalls, /new steam\.instanceMatrix\.constructor\(puff, 1\)/, 'the module namespace has no InstancedBufferAttribute');
assert.ok(!/steam[^\n]*onBeforeRender|setInterval\([^)]*steam/.test(stalls));
assert.match(stalls, /steam\.count = n \* PUFFS;/);
const phases = Array.from({ length: PUFFS }, (_, j) => (j < 3 ? 0 : 1) + (j < 3 ? j / 3 : (j - 3) / 2 + .08) * .999);
assert.deepEqual(phases.map(p => p < .9995), [true, true, true, false, false], 'three over the pot, two over the plate');
assert.equal(new Set(phases.map(p => (p % 1).toFixed(2))).size, PUFFS, 'no two balls rise together');

// 4. Wakes on the Han: baked into the river shader, fed by the boats.
const { hanWater } = JSON.parse(read('public/data/streamer-shaders.json')), river = hanWater.f;
execFileSync(process.execPath, ['scripts/patches/han-water.mjs'], { stdio: 'pipe' });
assert.ok(river.includes('uniform vec4 uBoat[6];') && river.includes('uniform float uSkim;') && river.includes('for(int i=0;i<6;i++){'));
assert.ok(river.includes('vec4 boatWake(vec2 p,float h,float spk,float pixel){'));
assert.ok(river.includes('if(s2<.0004||dot(d,d)>176400.)continue;'), 'a hull at a pier or far away costs one test');
// Kelvin ship waves, as written in the shader: both roots of 2 r t^2 - t + r = 0 and their phase and wavenumber.
for (const part of ['float k0=9.81/(U*U),X=k0*x,r=ay/x,rr=min(r,.3535),sq=sqrt(max(1.-8.*rr*rr,0.));',
  'float t1=2.*rr/(1.+sq),q1=1.+t1*t1,k1=k0*q1,psi1=X*q1*sqrt(q1)/(1.+2.*t1*t1)',
  'float t2=(1.+sq)/(4.*max(rr,.002)),q2=1.+t2*t2,k2=k0*q2,psi2=X*q2*sqrt(q2)/(1.+2.*t2*t2)',
  'k0*sqrt(q1)*(-dir-side*sy*t1)', 'k0*sqrt(q2)*(-dir-side*sy*t2)']) assert.ok(river.includes(part), 'review the ship waves: ' + part);
const cusp = 1 / (2 * Math.SQRT2);
assert.ok(Math.abs(cusp - .3535) < 1e-4 && Math.abs(Math.atan(cusp) * 180 / Math.PI - 19.47) < .01, 'the Kelvin wedge');
const phase = t => (1 + t * t) ** 1.5 / (1 + 2 * t * t);
for (const r of [.01, .1, .2, .3, .35]) {
  const sq = Math.sqrt(1 - 8 * r * r), t1 = 2 * r / (1 + sq), t2 = (1 + sq) / (4 * r);
  for (const t of [t1, t2]) {
    assert.ok(Math.abs(2 * r * t * t - t + r) < 1e-12, 'a root of the direction equation');
    // The phase is stationary in the wave direction, and its gradient is the wavenumber (1 + t^2) along (1, -t) / sqrt(1 + t^2).
    const e = 1e-6, at = (x, y, u) => (x * Math.cos(Math.atan(u)) - y * Math.sin(Math.atan(u))) / Math.cos(Math.atan(u)) ** 2;
    assert.ok(Math.abs(at(1, r, t + e) - at(1, r, t - e)) / (2 * e) < 1e-5);
    assert.ok(Math.abs(at(1, r, t) - phase(t)) < 1e-9, 'phase at x = 1 for k0 = 1');
    const root = (x, y) => { const q = y / x, s = Math.sqrt(1 - 8 * q * q); return t === t1 ? 2 * q / (1 + s) : (1 + s) / (4 * q); };
    const psi = (x, y) => x * phase(root(x, y));
    const gx = (psi(1 + e, r) - psi(1 - e, r)) / (2 * e), gy = (psi(1, r + e) - psi(1, r - e)) / (2 * e);
    assert.ok(Math.abs(gx - Math.sqrt(1 + t * t)) < 1e-4 && Math.abs(gy + t * Math.sqrt(1 + t * t)) < 1e-4, 'slope direction used by the shader');
  }
  assert.ok(t1 <= Math.SQRT1_2 + 1e-9 && t2 >= Math.SQRT1_2 - 1e-9, 'transverse below 35.26 degrees, divergent above');
}
// The suit outruns ship waves: its wash runs out sideways from where it passed.
assert.ok(river.includes('float tau=x/U,slow=1.+.25*tau,lag=7.*tau/slow-ay;') && river.includes('}else if(x>1.){'));
// White water is drawn after the pier foam, the smooth trail before the normal.
assert.ok(river.includes('float shade=0., wake=0., pierLight=0.;') && river.includes('min(.86,bw.z)*(1.-S(.6,3.,pixel))'));
assert.ok(river.indexOf('g*=1.-.72*bw.w;') > 0 && river.indexOf('g*=1.-.72*bw.w;') < river.indexOf('vec3 N=normalize(vec3(g.x*.16,1.,g.y*.16));'));
// The wind factor still finds the ripple normal, and the wake is added after it.
assert.equal(river.split('vec3(g.x*.16,1.,g.y*.16)').length, 2);
const windy = waveHan(river);
assert.ok(windy.indexOf('vec3(g.x*.16*uWave,1.,g.y*.16*uWave)') < windy.indexOf('N=normalize(vec3(N.x/N.y+bw.x'));
assert.match(read('src/hanriver.js'), /uBoat: \{ value: new Float32Array\(24\) \}, uSkim: \{ value: 0 \},/);
const boats = read('public/hanriver/han-water.js');
assert.match(boats, /wakes\[i \* 4\] = x; wakes\[i \* 4 \+ 1\] = z; wakes\[i \* 4 \+ 2\] = cos\(yaw\) \* pace\[i\]; wakes\[i \* 4 \+ 3\] = -sin\(yaw\) \* pace\[i\];/);
assert.match(boats, /wake\(i, x, z, yaw, t < run \? SPEED : 0, dt\);/);
assert.match(boats, /NB = legs\.length \? 4 : 0, NC = cruiseLeg \? 1 : 0/, 'five hulls fill the first five slots');
assert.match(boats, /const SPEED = 8\.5,/, 'the shader reads speed as a multiple of 8.5 m/s');
assert.ok(river.includes('float pace=sqrt(s2),U=8.5*pace;'));
// The sixth slot is the sky suit when it skims the river: the terms of its spray (flight-fx.js), pressing hardest low down.
assert.match(read('public/app-ext/flight-fx.js'), /if \(on && skimY != null && Number\.isFinite\(skimY\) && sp > 12\) \{/);
assert.match(boats, /const on = st\?\.mode === 'fly' && sp > 12 && up > -1 && up < 7 && g\.coverAt\?\.\(P\.x, P\.z\) === 3;/);
assert.match(boats, /wakes\[22\] = on \? v\.x \/ SPEED : 0; wakes\[23\] = on \? v\.z \/ SPEED : 0;/);
assert.match(boats, /skim\.value = on \? min\(1\.2, sp \/ 25\) \* min\(1, \(7 - up\) \/ 4\) : 0;/);

// 5. A low, fast pass startles the walkers beside it: the half step and the look of the personal space rule.
const npc = read('public/npc/npc.js');
assert.match(npc, /const skim = st\?\.mode === 'fly' && alt < 7 && !!st\.flyVel && hy\(st\.flyVel\.x, st\.flyVel\.z\) > 12;/);
assert.match(npc, /if \(skim && canStop\(a\) && !\(a\.spT > simT - 8\) && !a\.sit && !a\.st && !a\.kdT && !\(a\.wt > 99\)\) \{\n        const near = hy\(a\.x - px, a\.z - pz\);\n        if \(near < 9\) \{ a\.spX = \(a\.x - px\) \/ max\(near, \.05\); a\.spZ = \(a\.z - pz\) \/ max\(near, \.05\); a\.spT = simT \+ \.65; a\.bkT = simT; a\.wt = max\(a\.wt \|\| 0, 1\.6\); \}/);
// The step and the look it borrows are still there.
assert.ok(npc.includes('else if (a.spT > simT && !a.sit) {') && npc.includes('} else if (a.fr > simT - 5 || a.bkT > simT - 2) {'));

// 6. The river surface outlives the boat layer. Disposing the boats takes their wakes along, and a new layer on the
// same surface draws its own. Real route data and the baked shader, river and boats in one scene.
const json = f => JSON.parse(read('public/' + f));
setHanRiverData(json('data/han-river.json'));
setHanWaterShader(hanWater);
const scene = new THREE.Scene(), origin = json('chunks/manifest.json').origin, han = buildHanRiverSystem(scene, origin);
const surface = scene.getObjectByName('han-water'), { uBoat, uSkim } = surface.material.uniforms;
const still = () => uBoat.value.every(v => v === 0) && uSkim.value === 0;
assert.ok(uBoat.value.length === 24 && still(), 'a new surface carries no wake');
const untouched = buildHanRiverSystem(new THREE.Scene(), origin).group.getObjectByName('han-water').material.uniforms;
const fetch0 = globalThis.fetch, game0 = globalThis.__game;
globalThis.fetch = async url => { try { const d = json(String(url).replace(/^\.?\//, '')); return { ok: true, json: async () => d }; } catch { return { ok: false, status: 404, json: async () => { throw new Error('404 ' + url); } }; } };
const st = { mode: 'walk', flyVel: new THREE.Vector3() };
globalThis.__game = { st, coverAt: () => 3 };
const { createHanWater } = await import('../public/hanriver/han-water.js');
const launch = async () => {
  const layer = createHanWater({ THREE, scene, assetUrl: f => f });
  for (let k = 0; k < 400 && !layer.boats.count; k++) await new Promise(done => setTimeout(done, 10));
  assert.equal(layer.boats.count, 5, 'four buses and the cruise boat');
  return layer;
};
// The suit skims the river over the first hull: 6 m up, 25 m/s, for three seconds at 30 Hz.
const P = new THREE.Vector3(), skimOver = layer => {
  st.mode = 'fly'; st.flyVel.set(25, 0, 0);
  for (let k = 0; k < 90; k++) { layer.update(1 / 30, P, 'noon'); const [x, , z] = layer.boats.at(0); P.set(x, 6, z); }
};
const pace = i => Math.hypot(uBoat.value[i * 4 + 2], uBoat.value[i * 4 + 3]);
const drawn = layer => {
  const under = [0, 1, 2, 3, 4].filter(i => pace(i) > .05), [x, , z] = layer.boats.at(0);
  assert.ok(under.length >= 3, 'hulls under way leave a wake: ' + under.length);
  assert.ok(Math.abs(uBoat.value[0] - x) < 1e-3 && Math.abs(uBoat.value[1] - z) < 1e-3, 'the wake starts at its hull');
  assert.ok(Math.abs(pace(5) - 25 / 8.5) < 1e-5 && uBoat.value[23] === 0 && uSkim.value === 1, 'the suit presses the water');
  return under.length;
};
const sun = new THREE.Vector3(.3, .7, .5).normalize();
const gone = (layer, what) => {
  assert.ok(scene.getObjectByName('hangang-boats') && scene.getObjectByName('hangang-cruiser'), what + ': hulls drawn');
  layer.dispose();
  assert.ok(still(), what + ': dispose clears the wakes at once');
  st.mode = 'walk'; st.flyVel.set(0, 0, 0);
  for (let k = 0; k < 300; k++) han.update(3 + k / 30, sun, 'noon');
  assert.ok(still(), what + ': nothing left after ten more seconds of the surface alone');
  assert.ok(!scene.getObjectByName('hangang-boats') && !scene.getObjectByName('hangang-cruiser'), what + ': hulls removed');
  assert.ok(scene.getObjectByName('han-water') === surface && surface.material.uniforms.uBoat === uBoat, what + ': the surface stays');
  // The game loop keeps calling update() on the layer it holds, also in flight over the river.
  st.mode = 'fly'; st.flyVel.set(25, 0, 0);
  for (let k = 0; k < 30; k++) layer.update(1 / 30, P, 'noon');
  assert.ok(still(), what + ': a late update draws nothing');
  st.mode = 'walk'; st.flyVel.set(0, 0, 0);
};
const first = await launch(); skimOver(first);
const wakes = drawn(first);
gone(first, 'first layer');
const second = await launch(); skimOver(second);
assert.equal(drawn(second), wakes, 'a new layer on the kept surface draws the same wakes');
gone(second, 'second layer');
assert.ok(untouched.uBoat.value.every(v => v === 0) && untouched.uSkim.value === 0, 'a surface without boats never had any');
assert.match(boats, /hanUpdate = \(\) => \{\};\n      wakes\?\.fill\(0\); if \(skim\) skim\.value = 0;/);
han.dispose();
globalThis.fetch = fetch0; globalThis.__game = game0;

console.log(`[PASS] street motion: banners up to ${deepest.toFixed(2)} m, ${PUFFS} steam balls a stall, wake wedge ${(Math.atan(cusp) * 180 / Math.PI).toFixed(2)} degrees, six wake sources (${wakes} hulls under way, cleared with their layer), startle step`);
