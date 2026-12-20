// The material bakes use the existing wall, glass and shop materials.
// Check repeatable shader generation and cell isolation after compression.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { ShaderChunk, ShaderLib } from 'three';
import { applyShopRooms } from '../scripts/patches/shop-rooms.mjs';
import { applyStreetFacades } from '../scripts/patches/street-facades.mjs';

const read = path => readFileSync(new URL('../public/' + path, import.meta.url));
const state = JSON.parse(read('data/streamer-shaders.json'));
const { ui, shop, wall, px } = state;
const slot = ui.pbrM.find(([name,key]) => name === 'shop' && key === 'roughnessMap');
assert.ok(slot && ui.pbr[slot[2]] === 'shop_rooms_albedo');
assert.deepEqual(ui.pbr.filter(name => name.startsWith('shop_')),['shop_rooms_albedo']);
assert.ok(shop[1][1].includes('vec2(mod(id,3.),4.-floor(id/3.))'));
assert.ok(shop[1][1].includes('textureGrad(roughnessMap,uv,') && shop[1][1].includes('#ifdef USE_ROUGHNESSMAP'));
assert.ok(!/shSeg\(|shGlyph\(/.test(JSON.stringify(shop)), 'the actual shop sign atlas owns lettering');
assert.ok(shop[2][1].includes('roughnessFactor=mix('));
const atlas=read('textures/' + ui.pbr[slot[2]] + '.webp');
assert.ok(atlas.length <= 128 * 1024, 'room atlas transfer bound');
const {data,info}=await sharp(atlas).removeAlpha().raw().toBuffer({resolveWithObject:true});
assert.deepEqual([info.width,info.height,info.channels],[864,800,3]);
const rooms=[];
for (let i=0;i<15;i++) {
  const ox=288*(i%3), oy=160*Math.floor(i/3);
  const light=(x,y)=>{
    const p=((oy+y)*info.width+ox+x)*3;
    return .299*data[p]+.587*data[p+1]+.114*data[p+2];
  };
  let error=0;
  for (let y=6;y<154;y++) {
    error+=Math.abs(light(2,y)-light(6,y))+Math.abs(light(285,y)-light(281,y));
  }
  for (let x=6;x<282;x++) {
    error+=Math.abs(light(x,2)-light(x,6))+Math.abs(light(x,157)-light(x,153));
  }
  assert.ok(error/(2*(148+276))<6, 'edge padding for room '+(i+1));
  const samples=[];
  for (let y=10;y<150;y+=6) for (let x=8;x<280;x+=6) samples.push(light(x,y));
  assert.ok(Math.max(...samples)-Math.min(...samples)>100, 'lit interior with depth');
  for (const prev of rooms) {
    const distance=samples.reduce((d,v,j)=>d+Math.abs(v-prev[j]),0)/samples.length;
    assert.ok(distance>15, 'visibly distinct room '+(i+1));
  }
  rooms.push(samples);
}

// The upper blinds and emitted light must use the same tagged bay across
// the old 15 m, 22 m, 25 m and 33 m hash boundaries, even well off origin.
assert.ok(wall[1][1].includes('w1=t45Sample(wCl.x,wCl.y,wCl.z+203)'));
assert.ok(wall[5][1].includes('int wSd=wCl.x;') && !wall[5][1].includes('floor(vR01W'));
assert.ok(px[4][1].includes('int pSd=tgd?wCl.x:'));
assert.ok(px[4][1].includes('t45Sample(pSd,pBay,pRow+203)') && !px[4][1].includes('pxH(cid'));
// The street reflection is packed in the R and B planes of the original
// roughness slot. An ordinary greyscale export would turn all panes white.
const glass = ui.pbrM.filter(([name,key]) => name === 'glass' && key === 'roughnessMap');
assert.equal(glass.length,1);
assert.equal(ui.pbr[glass[0][2]],'glass_rough');
const probe = read('textures/glass_rough.webp');
assert.ok(probe.length <= 10*1024, 'reflection transfer bound');
const image = await sharp(probe).raw().toBuffer({resolveWithObject:true});
assert.deepEqual([image.info.width, image.info.height, image.info.channels],[512,256,3]);
let walls=0, sky=0, lit=0, dark=0;
for(let i=0; i<image.data.length; i+=3) {
  const day=image.data[i], night=image.data[i+2];
  assert.equal(image.data[i+1],239,'roughness must not track the reflected scene');
  if(day<150) walls++;
  if(day>240) sky++;
  if(night>150 && day<240) lit++;
  if(night<15) dark++;
}
assert.ok(walls>20000 && sky>20000 && lit>500 && lit<10000 && dark>50000);
// Test the shader contract with the installed renderer. It must still
// fetch roughness once after the UV override, supplying both light maps.
const standard = ShaderLib.standard.fragmentShader;
assert.ok(standard.includes('#include <color_fragment>') &&
  standard.indexOf('#include <color_fragment>') < standard.indexOf('#include <roughnessmap_fragment>'));
assert.deepEqual(px.slice(1,3).map(p=>p[0]),['color_fragment','roughnessmap_fragment']);
assert.match(ShaderChunk.roughnessmap_fragment,/texelRoughness\s*=\s*texture2D\(\s*roughnessMap,\s*vRoughnessMapUv\s*\)/);
assert.ok(px[0][1].includes('#ifdef USE_ROUGHNESSMAP') && px[0][1].includes('vec2 glassUV('));
assert.ok(px[1][1].includes('#define vRoughnessMapUv gProbeUV') && px[1][1].includes('gProbeUV=glassUV(gEye'));
assert.ok(px[2][1].includes('#undef vRoughnessMapUv') && px[2][1].includes('skyGlass(texelRoughness.rb,'));
for (const [,body] of px) assert.doesNotMatch(body,/\btexture\w*\s*\(/, 'reuse the standard roughness sample');
assert.ok(px[1][1].includes('#else\ngReflect=skyGlass(gEye'), 'textureless glass retains the analytic sky');
assert.ok(px[4][1].includes('if(tgd&&pRow==0&&d2<19600.)'), 'entrance detail only at street level nearby');
for (const hook of [px,wall]) {
  assert.ok(hook[0][1].includes('vec3 skyGlass('));
  assert.ok(hook[1][1].includes('skyGlass('));
  assert.ok(hook.at(-1)[1].includes('/* dayReflection */'));
}
const repeat=structuredClone(state);
applyShopRooms(repeat);
applyStreetFacades(repeat,(pair,id,code)=>{
  const a=pair[1].indexOf('/* '+id+' */'), b=pair[1].indexOf('/* /'+id+' */');
  assert.ok(a>=0 && b>a && pair[1].lastIndexOf('/* '+id+' */')===a);
  assert.equal(pair[1].slice(a+id.length+6,b).trim(),code.trim().replace(/^ +/gm,''));
});
assert.ok(JSON.stringify(repeat)===JSON.stringify(state), 'a second material bake is stable');
console.log('[PASS] Stable tagged windows, 15 distinct rooms, 6px texture guards, '+atlas.length+' bytes');
