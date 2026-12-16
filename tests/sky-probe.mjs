import assert from 'node:assert/strict';
import { SkyProbe } from '../src/sky-probe.js';

import { readFileSync } from 'node:fs';
import { Scene, Fog, Vector3, PerspectiveCamera, HemisphereLight, DirectionalLight } from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { minifyGLSL } from '../scripts/vite-glsl-minify.mjs';
import { createEnvironment, setTodPresets, setSkyFrag } from '../src/environment.js';

// Exercise Three's actual cube allocation, including changes in quality.
const probe = new SkyProbe({});
for (const size of [128, 256, 128]) {
  probe._setSize(size);
  const target = probe._allocateTarget(), source = probe._getSourceTarget(true);
  assert.equal(target.width, size);
  assert.equal(source.width, size);
  assert.equal(source.height, size);
  const mips = target.texture.mipmaps;
  assert.deepEqual(mips.map(m => m.width), size === 128 ? [128, 64, 32, 16, 8] : [256, 128, 64, 32, 16, 8]);
  const last = mips.length - 1;
  for (let i = 0; i <= last; i++) {
    const roughness = SkyProbe.lodToRoughness(i, last);
    assert.ok(Math.abs(last * roughness * (2 - roughness) - i) < 1e-6);
  }
  target.dispose();
}
probe.dispose();
console.log('[PASS] Sky reflection mip chain, roughness coverage, quality changes');

// Observe the probe's inputs without a GPU. A wet preset change used to render
// twice, then leave dense rain clouds in both skies after the weather cleared.
const presets = JSON.parse(readFileSync('public/data/world-static.json')).todPresets;
setTodPresets(presets);
setSkyFrag(JSON.parse(readFileSync('public/data/streamer-shaders.json')).skyFrag);
const sky = new Sky(), scene = new Scene(), samples = [];
scene.fog = new Fog();
const state = u => [u.cloudDensity.value, u.cloudCoverage.value, u.uHa.value, u.uOvc.value, u.time.value];
const clearDensity = sky.material.uniforms.cloudDensity.value;
const doc = globalThis.document;
globalThis.document = { getElementById: () => null };
SkyProbe.prototype.fromScene = function (envScene) {
  const reflected = envScene.children.find(o => o.isSky).material;
  assert.equal(reflected.fragmentShader, sky.material.fragmentShader, 'same clouds in the sky and wet reflections');
  samples.push(state(reflected.uniforms));
  return { texture: {}, dispose() {} };
};
try {
  const env = createEnvironment({ scene, sky, camera: new PerspectiveCamera(), renderer: {}, sunDir: new Vector3(), hemi: new HemisphereLight(), sun: new DirectionalLight() });
  const shader = minifyGLSL(sky.material.fragmentShader);
  const raw = new Sky().material.fragmentShader;
  const layer = shader.split('float evolve=')[1].split('gl_FragColor')[0];
  for (const input of ['vSunDirection.y', 'cosTheta', 'Fex', 'vSunE', 'forwardLobe', 'veil', 'uOvc', 'cloudDensity', 'cloudCoverage']) {
    assert.ok(layer.includes(input), 'cloud lighting lost ' + input);
  }
  assert.match(layer, /for\(int i=0;i<4;i\+\+\)/);
  assert.equal(layer.split('noise(').length, 2, 'one sample per octave');
  assert.doesNotMatch(layer, /fbm\(|texture|sampler/, 'no duplicate stock cloud path or added texture');
  for (const wet of [1, .15, .65]) {
    env.setOvercast(wet);
    const count = samples.length;
    env.applyTod(presets.findIndex(p => p.id === 'sunset'));
    assert.equal(samples.length, count + 1, 'one bake for the wet sunset');
    const sunset = samples.at(-1);
    assert.deepEqual(sunset, state(sky.material.uniforms), 'wet sky and reflection agree');
    assert.ok(sunset[2] > 0, 'sunset haze');
    env.setOvercast(wet);
    assert.equal(samples.length, count + 1, 'steady weather does not rebake the sky');
    env.setOvercast(0);
    const clear = state(sky.material.uniforms);
    assert.equal(samples.length - count, 2, 'one bake for sunset, one for clearing');
    assert.equal(clear[0], clearDensity, 'rain density cannot leak into clear weather');
    assert.deepEqual(samples.at(-1), clear, 'reflections match the visible sky after clearing');
    assert.equal(sunset[2], clear[2], 'sunset haze also colors the reflection');
    assert.equal(sunset[3], wet);
  }
  const wind = sky.material.uniforms.time, start = wind.value, baked = samples.length;
  for (let i = 0; i < 30; i++) env.recordFrame(1 / 30);
  const oneSecond = wind.value - start;
  assert.ok(oneSecond > 0 && oneSecond < 1, 'slow cloud drift');
  for (let i = 0; i < 60; i++) env.recordFrame(1 / 60);
  assert.ok(Math.abs(wind.value - start - 2 * oneSecond) < 1e-6, 'wind does not depend on FPS');
  assert.equal(samples.length, baked, 'ordinary frames never rebake the reflection');
  env.setOvercast(.7);
  assert.deepEqual(samples.at(-1), state(sky.material.uniforms), 'new probe samples the current cloud phase');
  env.dispose();

  // Production also minifies Three's source before the sky patch is applied at runtime.
  sky.material.fragmentShader = minifyGLSL(raw);
  const built = createEnvironment({ scene, sky, renderer: {}, sunDir: new Vector3(), hemi: new HemisphereLight(), sun: new DirectionalLight() });
  assert.equal(minifyGLSL(sky.material.fragmentShader), shader, 'source and minified Three both get the daylight path');
  built.dispose();
} finally {
  delete SkyProbe.prototype.fromScene;
  if (doc) globalThis.document = doc; else delete globalThis.document;
}
console.log('[PASS] One probe per wet preset and clear cloud density restored');
