import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {survey} from '../public/palaces/survey.js';
import {routes,sideTours} from '../src/palace-sites.js';
const source=id=>new URL('../public/models/khs/survey/'+id,import.meta.url);
const ids=new Set();
for(const s of survey){
  const id='survey-'+s.id;
  const route=routes[id];
  assert.equal(route.length,2);
  assert.equal(sideTours[id][2].length,2);
  assert(route.flat().every(Number.isFinite));
  assert(s.pivot.every(Number.isFinite)&&s.scale>0);
  if(s.h)assert(s.h>s.base&&s.back<s.door&&s.door<s.size[2]/2);
  const runs=JSON.parse(readFileSync(source(s.id+'.json')));
  assert.equal(runs.length%2,0);
  assert(runs.every((v,i)=>Number.isInteger(v)&&v>=0&&(!i||v>runs[i-1])));
  assert(runs.at(-1)<=s.cols*(Math.floor(s.size[2]*6)+2));
  for(const code of [s.id,s.alternate].filter(Boolean)){
    assert(!ids.has(code));ids.add(code);
    const b=readFileSync(source(code+'.glb'));
    assert.equal(b.toString('ascii',0,4),'glTF');
    assert.equal(b.length,b.readUInt32LE(8));
    const length=b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,20+length));
    assert(j.asset.copyright.includes(code));
    for(const m of j.meshes)for(const p of m.primitives){
      assert.equal(j.accessors[p.attributes.TEXCOORD_0].count,j.accessors[p.attributes.POSITION].count);
      const tex=j.materials[p.material].pbrMetallicRoughness.baseColorTexture;
      const image=j.images[j.textures[tex.index].extensions.EXT_texture_webp.source];
      const view=j.bufferViews[image.bufferView];
      const start=28+length+(view.byteOffset||0);
      assert.equal(b.toString('ascii',start+8,start+12),'WEBP');
      assert(start+view.byteLength<=b.length);
    }
  }
}
assert.equal(ids.size,57);
assert.equal(survey.length,55);
console.log(ids.size,'assets,',survey.length,'tour stops,',survey.filter(s=>s.h).length,'entrances');
