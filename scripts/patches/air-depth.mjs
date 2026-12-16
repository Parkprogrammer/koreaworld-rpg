// Build the entire Three.js fog chunk before Vite rewrites the shader library.
// Development has "fogColor, fogFactor", the shipped source "fogColor,fogFactor".
// The former runtime string substitution silently discarded forward scattering.
// The weights below are a visual approximation, independent of the dust model.
// Rebuild with node scripts/patches/air-depth.mjs --write.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { ShaderChunk } from 'three';
import { minifyGLSL } from '../vite-glsl-minify.mjs';

const tint = `vec3 fgC = fogColor;
#if (defined(STANDARD) || defined(LAMBERT) || defined(PHONG) || defined(TOON)) && NUM_DIR_LIGHTS > 0
{
  vec3 sun = directionalLights[0].color;
  vec3 hue = sun / max(max(sun.r, sun.g), max(sun.b, 1e-4));
  float ray = max(dot(normalize(-vViewPosition), directionalLights[0].direction), 0.);
  float cone = ray * ray * ray;
  fgC = mix(fogColor, min(fogColor * (1.1956 + .3904 * hue), vec3(1.)), .7 * cone * cone);
}
#endif`;

// Leave the first 55 m unchanged and follow the existing fog horizon. The
// correction goes to zero with its slope at the far plane. With the same
// camera there is one lookup-free calculation for terrain, glass and water.
function depth(f, z, far) {
  return `{float gap=max(${z}-55.,0.);float a=1.-${f};float b=a*a;${f}+=.45*b*b*gap/(gap+.35*${far});}`;
}

export function fogChunk(source = ShaderChunk.fog_fragment) {
  const s = minifyGLSL(source, false);
  const ramp = 'float fogFactor=smoothstep(fogNear,fogFar,vFogDepth);';
  const mix = 'gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fogFactor);';
  assert.ok(s.includes(mix) && s.includes(ramp), 'review the upstream fog program');
  return s.replace(ramp, ramp + depth('fogFactor','vFogDepth','fogFar'))
    .replace(mix, minifyGLSL(tint, false)+'\n'+mix.replace('fogColor','fgC'));
}
export const lakeDepth = depth('fg','dm','uFogFar');
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const file = new URL('../../public/data/streamer-shaders.json', import.meta.url);
  const data = JSON.parse(readFileSync(file));
  const mark = 'float fg=smoothstep(uFogNear,uFogFar,dm);';
  assert.ok(data.lake[1].includes(mark));
  if (process.argv.includes('--write')) {
    if (!data.lake[1].includes(mark + lakeDepth)) {
      assert.ok(data.lake[1].includes(mark+'col=mix('), 'review the existing lake depth');
      data.lake[1] = data.lake[1].replace(mark, mark + lakeDepth);
    }
    data.ui.fogFragment = fogChunk();
    delete data.ui.sunFog;
    writeFileSync(file,JSON.stringify(data));
  }
  assert.equal(data.ui.fogFragment, fogChunk());
  assert.ok(data.lake[1].includes(mark + lakeDepth));
}
