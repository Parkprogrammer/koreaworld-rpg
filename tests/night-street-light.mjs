// Night light on the street: colour of mast lamps by road width, and the colour of ground no lamp reaches.
// node tests/night-street-light.mjs
import fs from 'node:fs';
import * as THREE from 'three';
import { createStreetGlow, FRONT, STRENGTH, falloff, glowSources, innerCity, lampHeads, lampWhite } from '../public/app-ext/street-glow.js';
import { DIM, mapLamps } from '../public/props-ext/viaduct-lights.js';

let failed = 0;
const check = (ok, text) => { console.log(`[${ok ? 'PASS' : 'FAIL'}] ${text}`); if (!ok) failed++; };

// 1. Seoul's standard: 25 m and wider 4,000 to 5,000 K (neutral), from 12 m 3,500 to 5,000 K, under 12 m 3,000 to 4,000 K (warm).
// A lamp carries the carriageway width: 17 m stand for a 25 m road, 8.5 m for a 12 m road.
check(lampWhite(22) === 1 && lampWhite(17) === 1, 'carriageways of 17 m and more (Gangnam-daero is 22 m in the data) have neutral white lamps');
check(lampWhite(16) === .5 && lampWhite(12) === .5 && lampWhite(9) === .5, 'the default widths of main, secondary and collector roads (16, 12, 9 m) stand between');
check(lampWhite(8) === 0 && lampWhite(6) === 0 && lampWhite(undefined) === 0, 'narrow streets and lamps of unknown road keep warm white');
check(lampWhite(22, true) === 0 && lampWhite(12, true) === 0, 'every road inside the Four Great Gates has warm lamps');
{ // The defaults by road class in the data: no class of road lands on a boundary by accident.
  const m = fs.readFileSync('scripts/build-data.mjs', 'utf8').match(/const WIDTH = \[([\d., ]+)\]/), w = m[1].split(',').map(Number);
  check(w.slice(0, 5).join() === '22,16,12,9,6' && w.slice(0, 5).map(v => lampWhite(v)).join() === '1,0.5,0.5,0.5,0', `road classes 0 to 4 are ${w.slice(0, 5)} m wide: ${w.slice(0, 5).map(v => lampWhite(v))}`);
}

// 2. Inside the Four Great Gates: the old centre is in, Gangnam, Hongdae, Yeouido and Seoul Station are out.
const inside = [[37.5704, 126.9920], [37.5636, 126.9850], [37.5657, 126.9773], [37.5759, 126.9769]];
const outside = [[37.5004, 127.0260], [37.5560, 126.9236], [37.5219, 126.9245], [37.5547, 126.9707], [37.5407, 127.0700]];
check(inside.every(p => innerCity(...p)), 'Jongno 3-ga, Myeongdong, City Hall and Gwanghwamun are inside the gates');
check(outside.every(p => !innerCity(...p)), 'Gangnam, Hongdae, Yeouido, Seoul Station and Konkuk University are outside');

// 3. The sources carry it: masts by their road, alley lamps warm, shop fronts as before.
const mast = (w, tee) => ({ x: 0, z: 0, hx: 3, hz: 0, y: 5, w, tee });
const low = [[{ hx: 9, hz: 9, y: 5, h: 5.2, dim: .3 }], []], shop = [[1, 2, 8, '', 0, 0, 1, 1]];
const whites = (inner) => glowSources([mast(22), mast(12), mast(8), mast(22, true)], low, shop, 1, [], [], inner).map(s => s.w);
check(JSON.stringify(whites(false)) === '[1,0.5,0,1,0,1]', `sources outside the gates: ${whites(false)}`);
check(JSON.stringify(whites(true)) === '[0,0,0,0,0,1]', `sources inside the gates: ${whites(true)}`);
check(glowSources([mast(22), mast(12)], low, shop).every(s => Number.isInteger(s.w * 8)), 'whiteness fits the eighths the map stores');
const heads = lampHeads([mast(22), mast(8)], low);
check(heads[0][4] === 1 && heads[1][4] === 0 && heads[2][4] === 0 && heads[0][3] === 1 && heads[2][3] === .15, 'lamp heads carry the same whiteness, strength unchanged');

// 4. The drawn quads: whiteness in eighths above the corner number, read back by the shader; no extra draw.
{
  const scene = new THREE.Scene(), sun = new THREE.DirectionalLight(); sun.castShadow = true;
  let stage = null, draws = 0;
  const renderer = { shadowMap: { enabled: true }, domElement: {}, getRenderTarget: () => null, setRenderTarget() {}, getClearAlpha: () => 1, getClearColor: c => c, setClearColor() {}, clear() {}, render(s) { stage = s; draws++; } };
  const glow = createStreetGlow({ THREE, scene, sun, renderer });
  const run = (sunAt, x) => { glow.update(x, 5, 0, x * 1e3 + 1e5, { streetlights: { glow: 1, version: 1, lamps: [mast(22), mast(8)], lowLamps: [[], []] }, clockH: () => 21, env: { sunAt: { lat: 35.1, lon: 129 } }, manifest: { origin: { lat: sunAt.lat, lon: sunAt.lon - x / 88e3, kx: 88e3, kz: 111e3 } } }); return stage.children[0]; };
  let mesh = run({ lat: 37.5004, lon: 127.026 }, 0);
  const z = i => mesh.geometry.attributes.position.getZ(i);
  check([0, 1, 2, 3].every(v => z(v) === v + 32) && [4, 5, 6, 7].every(v => z(v) === v - 4), 'Gangnam: the lamp of a 22 m carriageway is drawn neutral, that of an 8 m street warm');
  mesh = run({ lat: 37.5704, lon: 126.992 }, 100);
  check([0, 1, 2, 3, 4, 5, 6, 7].every(v => z(v) === v % 4), 'Jongno: both lamps are drawn warm');
  check(draws === 2 && stage.children.length === 1, 'still one quad mesh in one pass per map');
  const vs = mesh.material.vertexShader, fs2 = mesh.material.fragmentShader;
  check(vs.includes('floor(position.z / 4. + .01) / 8.') && fs2.includes('mix(vec3(1., .80, .58), vec3(1., .91, .78), vW)'), 'the map shader mixes warm and neutral white by that number');
  const pts = scene.getObjectByName('lamp-heads'), pw = pts.geometry.attributes.aPower;
  check(pw.itemSize === 2 && pw.getX(0) === 1 && pw.getY(0) === 0 && pts.material.vertexShader.includes('attribute vec2 aPower') && pts.material.fragmentShader.includes('.6 * vT'), 'lamp points take strength and whiteness in one attribute');
  check(scene.children.filter(o => o.isPoints).length === 1, 'no new object in the scene');
}

// 5. A lit shop front against a street lamp: the paving 2 m before the glass gets more light than the road between
// two masts 30 m apart, and at the kerb 5 m out about as much; far less than the foot of a lamp would blind.
{
  const [f] = glowSources([], [], shop), d = r => f.k * falloff(r - 1.4 * 1.3, f.h) * Math.max(0, 1 - ((r - 1.4 * 1.3) / f.r) ** 2) ** 2;
  const road = 2 * falloff(15, 9.9);
  check(FRONT === .75 && f.k === FRONT * 1.2, `a full front gives ${f.k} of a lamp at its foot`);
  check(d(2) > 1.4 * road && d(2) < 2.2 * road, `paving 2 m from a lit front: ${(d(2) / road).toFixed(2)} times the road between two masts`);
  check(d(5) > .5 * road && d(5) < 1.1 * road && d(12) < .05 * road, `at the kerb ${(d(5) / road).toFixed(2)} times, on the carriageway 12 m out ${(d(12) / road).toFixed(2)}`);
}

// 6. Ground no lamp reaches at night: neutral dark grey, as bright as before (linear luminance .052), not blue.
{
  const night = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8')).todPresets.find(p => p.id === 'night');
  const c = new THREE.Color(night.groundFill), y = .2126 * c.r + .7152 * c.g + .0722 * c.b;
  check(Math.abs(y - .052) < .003, `night ground fill keeps its level (${y.toFixed(4)})`);
  check(c.b <= c.r && c.r / c.b < 1.2 && Math.abs(c.g / c.r - 1) < .1, `night ground fill is neutral, slightly warm (${[c.r, c.g, c.b].map(v => v.toFixed(3))})`);
}

// 7. Phones and Low draw no shadow map, so by day the light map's slot carries the shade of buildings while the sun is up.
// At night the same direction is the moon's, 26 degrees up in the night preset: the lamps keep the slot and give light.
{
  const scene = new THREE.Scene(), sun = new THREE.DirectionalLight(); sun.castShadow = false;
  const renderer = { isWebGLRenderer: true, shadowMap: { enabled: false }, domElement: {}, getRenderTarget: () => null, setRenderTarget() {}, getClearAlpha: () => 1, getClearColor: c => c, setClearColor() {}, clear() {}, render() {} };
  const glow = createStreetGlow({ THREE, scene, sun, renderer }), lights = { glow: 1, version: 1, lamps: [mast(22)], lowLamps: [[], []] };
  const house = { x0: 0, z0: 0, x1: 10, z1: 10, top: 30, pts: [0, 0, 10, 0, 10, 10, 0, 10] };
  const game = tod => ({ streetlights: lights, clockH: () => 21, env: { tod }, streamer: { collider: { byChunk: new Map([['0,0', [house]]]), quads: b => [b] } } });
  const moon = new THREE.Vector3().setFromSphericalCoords(1, 64 * Math.PI / 180, 4.9);
  glow.update(0, 5, 0, 1e5, game('night'), moon);
  check(glow.light.decay === -1 && glow.light.map === glow.target.texture && glow.light.intensity === STRENGTH, `without shadow maps a night with the moon up keeps the lamp light (${glow.light.intensity})`);
  lights.glow = 0;
  glow.update(0, 5, 0, 2e5, game('noon'), moon);
  check(glow.light.decay === -2 && glow.light.intensity === 0, 'by day the same height of the sun hands the slot to the shade of buildings');
  lights.glow = 1;
  glow.update(0, 5, 0, 3e5, game('night'), moon);
  check(glow.light.decay === -1 && glow.light.intensity === STRENGTH, 'and the lamps get it back at night');
}

// 8. Lamps under a rail viaduct are sources of the same map, not a second layer of light on top of it.
{
  const spots = [[10, 0, 23.7, 18.6], [22, 0, 23.7, 18.6]], low = mapLamps(spots);
  check(low.length === 2 && low[0].hx === 10 && low[0].y === 18.6 && Math.abs(low[0].h - 5.1) < 1e-9 && low[0].dim === DIM, 'a viaduct lamp stands on the street and hangs 5.1 m above it');
  const src = glowSources([], [[], [], low]);
  check(src.length === 2 && Math.abs(src[0].k - 1.3 * DIM) < 1e-9 && src[0].k > .25 && src[0].k < .5, `it gives ${src[0].k.toFixed(2)} of a mast lamp at its foot`);
  // Under a mast and a viaduct lamp together the road gets less than twice the mast alone, however many lamps overlap.
  const level = s => s / (1 + .3 * s), both = 1 + src[0].k;
  check(level(both) / level(1) < 1.3, `mast and viaduct lamp together: ${(level(both) / level(1)).toFixed(2)} times the mast alone`);
  const scene = new THREE.Scene(), sun = new THREE.DirectionalLight(); sun.castShadow = true;
  let stage = null, draws = 0;
  const renderer = { shadowMap: { enabled: true }, domElement: {}, getRenderTarget: () => null, setRenderTarget() {}, getClearAlpha: () => 1, getClearColor: c => c, setClearColor() {}, clear() {}, render(s) { stage = s; draws++; } };
  const glow = createStreetGlow({ THREE, scene, sun, renderer }), lights = { glow: 1, version: 1, lamps: [], lowLamps: [[], []] }, game = { streetlights: lights, clockH: () => 21 };
  check(glow.update(0, 18.6, 0, 1e5, game) === true && draws === 0, 'no lamps, nothing drawn into the map');
  scene.userData.viaductLights = { lamps: 2, low };
  check(glow.update(0, 18.6, 0, 1e5 + 16, game) === true && draws === 1 && stage.children[0].geometry.drawRange.count === 12, 'the viaduct lamps are drawn into the map as soon as they are placed');
  check(glow.update(0, 18.6, 0, 1e5 + 32, game) === false, 'and the map is kept while they stay');
  const pts = scene.getObjectByName('lamp-heads');
  check(pts.geometry.drawRange.count === 2 && Math.abs(pts.geometry.attributes.position.getY(0) - 23.7) < 1e-4, 'their points of light sit at the fitting under the deck');
  const code = fs.readFileSync('public/props-ext/viaduct-lights.js', 'utf8');
  check(code.includes('pools.visible = heads.visible && !g.streetlights?.mapped') && !/heads\.visible = pools\.visible/.test(code), 'the additive pools are drawn only where no light map is');
}

console.log(failed ? `night street light: ${failed} failed` : 'night street light: ok');
process.exit(failed ? 1 : 0);
