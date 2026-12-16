// Protect nearby lettering, grade into the skyline and retain distant relief.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ShaderChunk, MathUtils } from 'three';
import { waveLake } from '../src/tree-wind.js';
import { fogChunk, lakeDepth } from '../scripts/patches/air-depth.mjs';
import { minifyGLSL } from '../scripts/vite-glsl-minify.mjs';

const data = name => JSON.parse(readFileSync(new URL('../public/data/'+name+'.json',import.meta.url)));
const {ui:{fogFragment},lake} = data('streamer-shaders');
const source = ShaderChunk.fog_fragment;
const shipped = minifyGLSL(source,false);
assert.notEqual(source, shipped);
for (const input of [source,shipped]) {
  const actual = fogChunk(input);
  assert.equal(actual, fogFragment);
  assert.ok(actual.includes('fgC=mix(fogColor') && actual.includes('mix(gl_FragColor.rgb,fgC,fogFactor)'));
  assert.ok(actual.includes('#ifdef FOG_EXP2') && actual.includes('fogDensity*fogDensity'));
  assert.ok(!/uniform|texture2D|discard/.test(actual));
}
const wet = waveLake(lake[1]);
assert.ok(wet.includes(lakeDepth) && wet.includes('ic=uIce') && wet.includes('uWave'));
assert.ok(fogFragment.includes(lakeDepth.replaceAll('dm','vFogDepth').replaceAll('fg','fogFactor').replaceAll('uFogFar','fogFar')));

const [,nearLimit,weight,scale] = /vFogDepth-([\d.]+),0\..*?fogFactor\+=([\d.]+)\*b\*b\*gap\/\(gap\+([\d.]+)\*fogFar/.exec(fogFragment).map(Number);
for (const {id,fogNear,fogFar} of data('world-static').todPresets) {
  let prev=0, peak=0;
  for (let d=0;d<=fogFar+50;d++) {
    const base=MathUtils.smoothstep(d,fogNear,fogFar);
    const gap=Math.max(0,d-nearLimit);
    const extra=weight*(1-base)**4*gap/(gap+scale*fogFar), result=base+extra;
    if(d<=55||d>=fogFar) assert.equal(result,base);
    assert.ok(result>=prev-1e-10 && result<=1 && result-prev<.0005,id+' at '+d);
    if(d>=.65*fogFar) assert.ok(extra<.006,'distant relief '+id+' '+d);
    peak=Math.max(peak,extra);
    prev=result;
  }
  assert.ok(peak>.08 && peak<.14,id+' excess coverage '+peak);
}
console.log('[PASS] Development and packed fog agree, including lake ice, close signs and clear ridges');
