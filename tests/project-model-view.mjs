// Keep the optional studio usable from a plain static deployment. Test the
// shipped index separately from --fresh, so adding a new place stays cheap.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import * as T from 'three';
import { unpackDetail } from '../public/app-ext/north-world.js';
import { decoder } from '../public/app-ext/pyongyang.js';

const asset = file => new URL('../public/' + file,import.meta.url);
const read = file => readFileSync(asset(file));
const unpack = file => inflateRawSync(read(file));
const json = file => JSON.parse(read(file));
const catalogue = json('project/models.json');
const all = Object.entries(catalogue);
const names = [new Set(),new Set()];
let glbs=0, built=0;
for (const [id,[ko,en,file=id]] of all) {
  assert.match(id,/^[\w-]+$/);
  for (const [i,name] of [ko,en].entries()) {
    assert(name && !names[i].has(name),name);
    names[i].add(name);
  }
  if (file !== null) {
    assert.match(file,/^[\w-]+$/);
    assert(existsSync(asset('models/heroes/'+file+'.glb')),file);
    glbs++;
  } else {
    const data=JSON.parse(unpack('project/geometry/'+id+'.bin'));
    assert(data.length,id);
    for (const [bucket,mesh] of data) {
      const g = new T.BufferGeometryLoader().parse({data:mesh});
      const n = g.attributes.position.count;
      assert(n>0 && n===g.attributes.normal.count && n===g.attributes.color.count,bucket);
      g.computeBoundingSphere();
      assert(Number.isFinite(g.boundingSphere.radius) && g.boundingSphere.radius>0,id);
      g.dispose();
    }
    built++;
  }
}
const north=JSON.parse(unpack('north/atlas.bin'));
for (const [id,pack] of [['ryugyong','models'],['namdae','kae-city'],['puyong','haeju']]) {
  const { directory,geo }=decoder(T,Uint8Array.from(unpack('north/'+pack+'.bin')).buffer);
  const { detail }=directory.get(id);
  assert.equal(north.detailPlanes[id],detail.hash);
  const vertices=unpackDetail(unpack('north/detail/'+detail.hash+'.bin'));
  assert.equal(vertices.byteLength,detail.count*13);
  const geometry=geo([0,detail.count],detail.shine,new DataView(vertices.buffer));
  geometry.computeBoundingBox();
  const {x,y,z}=geometry.boundingBox.getSize(new T.Vector3());
  const h=north.sites.find(s=>s.key===id).h;
  assert(x>0 && z>0 && y>.7*h && y<1.6*h && x<600 && z<600, id+' bounds '+[x,y,z]);
  geometry.dispose();
}
const view=read('project/model-view.js').toString();
const page=read('project/index.html').toString();
assert(page.includes('model-view.js') && page.includes('model-view.css'));
assert(!page.includes('three-tools') && !page.includes('model-stage.js'));
assert(view.includes("await import('./model-stage.js"));
const stage=read('project/model-stage.js').toString();
for (const [,path] of stage.matchAll(/(?:from |import\()'(\.\.\/[^']+)'/g)) {
  assert(existsSync(new URL(path,asset('project/'))),path);
}
console.log('Model viewer',glbs,'file-backed sites,',built,'generated sites, three northern detail meshes');
