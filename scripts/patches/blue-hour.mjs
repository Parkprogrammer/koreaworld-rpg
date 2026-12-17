// Last light over Yeongdong-daero. See docs/ASSETS.md for the photo and limits.
// Apply to the sky and its environment probe together. No extra texture or pass.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { minifyGLSL } from '../vite-glsl-minify.mjs';

const tone = '#include <tonemapping_fragment>';
// Fade out between 2 and 7 degrees. Use the existing sunset haze, cloud
// coverage and scattering angle so the warm rim follows the actual sun.
export const blueHour = minifyGLSL(`
if(uHa>.15 && vSunDirection.y<.12 && uOvc<1.) {
  float late=(1.-smoothstep(.035,.12,vSunDirection.y))*(1.-uOvc);
  float y=max(0.,direction.y), f=max(0.,cosTheta);
  float high=smoothstep(.018,.24,y), west=f*f;
  vec3 zen=mix(vec3(.24,.53,1.15),vec3(.049,.143,.408),smoothstep(.175,.75,y));
  vec3 veil=mix(vec3(.204,.262,.367),zen,high);
  veil+=vec3(.193,.128,.08)*hg+vec3(7.,5.,3.6)*west*west*f*hg*hg;
  vec3 rays=gl_FragColor.rgb;
  vec3 blue=veil+rays*mix(vec3(.98,1.12,1.27),vec3(.64,.73,.8),high);
  gl_FragColor.rgb=mix(rays,blue,late*(1.-.93*smoothstep(.855,1.,f)));
}`, false);

// On clear nights the brightest scattered city light stays close to the
// horizon. Water, distant mountains and streets still meet the old horizon.
// Restore the broad glow as cloud cover builds. The star and moon intensity
// and the zero-glow probe are independent of this contribution.
const cityStart = 'uCitySkyglow*';
export const cityGlow = minifyGLSL(`
uCitySkyglow*mix(mix(vec3(.010,.013,.022),vec3(.025,.046,.102),uOvc),
  vec3(.176,.208,.298),mix(hg*hg,hg,uOvc))`, false).trim().replace(/\n/g, '');

export function sunsetSource(text) {
  if (text.split(cityStart).length !== 2 || !text.includes('vec3 sc=gl_FragColor.rgb+' + cityStart)) {
    throw new Error('Missing city skyglow');
  }
  text = text.replace(/uCitySkyglow\*[^;]+;/, () => cityGlow + ';');
  const start = text.indexOf('if(uHa>.15');
  const end = text.indexOf(tone);
  if (end < 0 || end !== text.lastIndexOf(tone) || start > end || !text.includes('float hg=')) {
    throw new Error('Sky haze or tone mapping stage changed');
  }
  return text.slice(0, start >= 0 ? start : end) + blueHour + '\n' + text.slice(end);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const path = new URL('../../public/data/streamer-shaders.json', import.meta.url);
  const raw = readFileSync(path, 'utf8');
  const {skyFrag} = JSON.parse(raw);
  const next = sunsetSource(skyFrag);
  if (skyFrag !== next) {
    if (!process.argv.includes('--write')) throw new Error('Run node scripts/patches/blue-hour.mjs --write');
    if (raw.split(JSON.stringify(skyFrag)).length !== 2) throw new Error('Expected one skyFrag');
    writeFileSync(path, raw.replace(JSON.stringify(skyFrag), () => JSON.stringify(next)));
  }
}
