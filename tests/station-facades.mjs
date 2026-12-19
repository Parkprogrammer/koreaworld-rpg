// Check the shipped, transformed meshes and the same lots the worker sees.
// No screenshots, generated test doubles for geometry or local caches.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Box3, Raycaster, Vector2, Vector3 } from 'three';
import { decodeChunk, decodeHLOD, decodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { loadWorkerData } from '../src/worker-init-data.js';
import { pointInPoly } from '../src/streamer.js';
import { planChunkSigns } from '../src/signs.js';
import { heightAt } from '../scripts/bake-props.mjs';
import { landmarkMeshes } from './helpers/landmark-meshes.mjs';

const read = name => readFileSync(new URL('../public/' + name, import.meta.url));
const json = name => JSON.parse(read(name + '.json'));
const raw = name => Uint8Array.from(read('chunks/' + name + '.bin')).buffer;
const manifest = json('chunks/manifest'), origin = manifest.origin;
const { meta } = json('data/landmarks-meta');
const close = (a,b,d=.02) => assert.ok(Math.abs(a-b)<d, a + ' vs ' + b);
async function load(id) {
  const site = meta.find(m => m.id === id);
  const meshes = await landmarkMeshes(site);
  const x = (site.lon - origin.lon) * origin.kx, z = (origin.lat - site.lat) * origin.kz;
  const anchor = new Vector3(x, heightAt(x,z) + (site.yOff || 0), z);
  const yaw = v => v.applyAxisAngle(new Vector3(0,1,0), site.ry || 0);
  const cast = (x,y,z,v=[0,-1,0]) => new Raycaster(yaw(new Vector3(x,y,z)),
    yaw(new Vector3(...v)).normalize()).intersectObjects(meshes);
  const byName = name => meshes.find(m => m.material.name === name);
  assert.ok(meshes.length <= 8 && read(site.glb).length <= 1536*1024, id);
  assert.ok(meshes.reduce((sum,m) => sum+m.geometry.index.count/3,0) <= 60000, id);
  return { site, meshes, byName, anchor, cast };
}

const lg = await load('lg-twin-towers');
for (const [left,right,back,front,top] of lg.site.coll.slice(0,17)) {
  close(lg.cast((left+right)/2,210,(back+front)/2)[0].point.y, top, .16);
}
for (const i of [0,6]) {
  assert.deepEqual(lg.site.coll.slice(i,i+6).map(box => box[4]), [144,140,136,132,128,124]);
}
const fki = await load('fki-tower');
close(fki.cast(0,300,18.36)[0].point.y,245.47); // Parapet
close(fki.cast(0,300,0)[0].point.y,245.26); // Drainage gap between racks
close(fki.cast(37,40,3)[0].point.y,11.35,.25); // Raised link
assert.equal(fki.cast(38,5,0,[0,0,1]).length,0);
close(fki.cast(61,40,3)[0].point.y,16,.25);
assert.ok(fki.cast(61,10,90,[0,0,-1])[0].distance < 34);
const west = await load('galleria-west');
const discs = west.byName('Pearl glazing').geometry;
assert.equal(discs.index.count,4330*6*3);
assert.ok(discs.attributes.uv1);

const station = await load('gangnam-crossing'), avenue = await load('gangnam-avenue');
const south = await load('gangnam-south'), meritz = await load('meritz-tower');
const seocho = await load('gangnam-seocho'), yeoksam = await load('gangnam-yeoksam');
const pagoda = await load('gangnam-pagoda'), city = await load('gangnam-city');
const starplex = await load('gangnam-starplex'), yuhwa = await load('gangnam-yuhwa');
const blocks = [station,avenue,south,seocho,yeoksam,pagoda,city,starplex,yuhwa];
const dial = station.byName('Station dial');
assert.equal(dial.geometry.index.count,36*3);
const map = dial.material.map, uv = dial.geometry.attributes.uv;
map.updateMatrix();
let centre = false;
for (let i=0; i<uv.count; i++) {
  const p = map.transformUv(new Vector2().fromBufferAttribute(uv,i)).multiplyScalar(1024);
  const r = Math.hypot(p.x-688,p.y-976);
  if (r<.05) centre = true;
  else close(r,44.51,.07);
}
assert.ok(centre);
assert.ok(station.byName('Station screens').geometry.attributes.uv1);
for (const block of blocks) {
  assert.ok(block.byName('Sky glazing').geometry.attributes.uv1);
  assert.ok(block.site.approxDims && block.site.approxFacade);
}
for (const [owner,i,x,z] of [[south,0,51,1],[south,1,36,34],[yeoksam,0,-15,-38]]) {
  const plate = owner.site.coll[i];
  close(owner.cast(x,150,z)[0].point.y,plate.h,.05);
  close(owner.cast(x,0,z,[0,1,0])[0].point.y,plate.low,.05);
}

// Every service housing must sit on the same deck that the worker supplies.
// Include the larger upper outlines above the entrances at 372, 374 and 376.
let rooms = 0;
for (const model of blocks) {
  for (const rect of model.site.coll.filter(Array.isArray)) {
    const [x0,x1,z0,z1,h,,base] = rect;
    const ray = model.cast((x0+x1)/2,h+1,(z0+z1)/2);
    close(ray[0].point.y,h,.06);
    assert.ok(h-base>2.5);
    rooms++;
  }
}
assert.equal(rooms,54);

// The north-facing LED at number 364 is a portrait display. Check actual
// transformed vertices in metres, regardless of the street rotation.
const screen = yeoksam.byName('Station screens');
assert.ok(screen.geometry.attributes.uv1);
const span = new Box3().setFromObject(screen,true).getSize(new Vector3());
close(Math.hypot(span.x,span.z),12.6,.05);
close(span.y,17.3,.05);
// Rays reach the glass through the semi-circular reveal, with the wider
// opening at the spring line. Stone must project in front of both edges.
const depth = (y,z) => yeoksam.cast(-26,y,z,[1,0,0])[0].distance;
for (const offset of [-4.81,4.81]) {
  assert.ok(depth(10.1,38.26+offset) > depth(12.85,38.26+offset)+.26);
}
assert.ok(depth(12.85,38.26)>depth(14.41,38.26)+.22);

// Check luminous area after export, counting the whole length of each
// curved return. UV seams must not add another face to the panel.
function displays(model, specs) {
  const mesh = model.byName('Station screens'), { attributes, index } = mesh.geometry;
  assert.ok(attributes.uv1);
  const at = i => new Vector3().fromBufferAttribute(attributes.position,index.getX(i))
    .applyMatrix4(mesh.matrixWorld);
  const areas = new Map(specs.map(([height])=>[height,0]));
  for (let i=0;i<index.count;i+=3) {
    const a = at(i), b = at(i+1), c = at(i+2);
    const span = Math.max(a.y,b.y,c.y)-Math.min(a.y,b.y,c.y);
    const key = [...areas.keys()].find(h=>Math.abs(h-span)<.025);
    assert.ok(key, model.site.id+' panel '+span);
    areas.set(key,areas.get(key)+b.sub(a).cross(c.sub(a)).length()/2);
  }
  for (const [height,length] of specs) close(areas.get(height)/height,length,.065);
}
displays(pagoda,[[17.34,13.09]]);
displays(city,[[8.6,24.4],[8,28]]);
displays(starplex,[[20,11.2],[12,25]]);
const panelRoof = city.site.coll.find(box=>box.pts?.length===12);
close(city.cast(-11.862,55,57.01)[0].point.y,panelRoof.h,.14);
for (const [i,h] of [[248,30],[252,39.8]]) {
  const lot = decodeChunk(raw('c_8_14')).buildings[i];
  close(lot.h,h);
  assert.equal(lot.hEst,0);
}

// Load all the GLBs before giving the real worker a local fetch bridge.
globalThis.fetch = async p => p.endsWith('.json') ? Response.json(JSON.parse(read(p))) :
  new Response(null,{ status:404 });
const { tables, bldgColors, signFaces } = await loadWorkerData(p => p);
let built;
globalThis.self = { postMessage(msg) { built = msg; } };
await import('../src/chunk-worker.js');
self.onmessage({ data: { type:'init', tables, bldgColors, roofPalette:ROOF_PALETTE,
  overview:decodeTerrainOverview(raw('terrain_overview')) } });

function openCrown() {
  const base = built.coll.find(b => b.openCrown);
  assert.ok(base);
  const pieces = built.coll.filter(b => b.bx===base.x0 && b.bz===base.z0 && b.rt!=null);
  assert.equal(pieces.length,3);
  const { x, y, z } = meritz.anchor;
  close(base.top-y,119.8);
  const p = base.pts;
  const dx = p[0]-p[6]+1.19*(p[4]-p[6]), dz = p[1]-p[7]+1.19*(p[5]-p[7]);
  const through = h => meritz.cast(p[6]-x-dx/2,h,p[7]-z-dz/2,[dx,0,dz]);
  assert.ok(through(118).length && through(139).length);
  assert.equal(through(126).length,0);
  for (let j=1; j<84; j++) {
    const inPath = b => pointInPoly(p[6]+dx*j/100,p[7]+dz*j/100,b.pts);
    assert.ok(!pieces.some(b => b.rt<y+126 && inPath(b)));
    assert.ok(pieces.some(b => b.top>y+143 && b.rt>y+139 && inPath(b)));
  }
}

// Destination coordinates belong to the pavement, outside buildings and
// traffic lanes. Include the adjoining cell across the avenue.
const streetTiles = ['8_14','8_15','9_15'].map(key=>decodeChunk(raw('c_'+key)));
const pins = manifest.namedBuildings.filter(([x,z,,,px,pz]) =>
  Math.hypot(x-4376.57,z-7605.62)<510 && Number.isFinite(px+pz));
assert.equal(pins.length,55);
assert.equal(new Set(pins.map(p=>p[3])).size,pins.length);
for (const [cx,cz,,label,x,z] of pins) {
  let nearest = Infinity;
  for (const { buildings, roads } of streetTiles) {
    for (const { pts:p } of buildings) {
      assert.ok(!pointInPoly(x,z,p),label);
      for (let i=0;i<p.length;i+=2) nearest = Math.min(nearest,distance(p,i));
    }
    for (const { c,w,pts:p } of roads) if (c<=4) {
      for (let i=0;i+2<p.length;i+=2) assert.ok(distance(p,i)>w/2+.6,label);
    }
  }
  assert.ok(nearest>1.5 && nearest<1.89 && Math.hypot(cx-x,cz-z)<42,label);
  function distance(p,i) {
    const j = (i+2)%p.length, dx = p[j]-p[i], dz = p[j+1]-p[i+1];
    const t = ((x-p[i])*dx+(z-p[i+1])*dz)/(dx*dx+dz*dz || 1);
    const u = Math.max(0,Math.min(1,t));
    return Math.hypot(x-p[i]-dx*u,z-p[i+1]-dz*u);
  }
}

const distant = decodeHLOD(raw('hlod'));
let inspected = 0;
for (const [key,heights,owners] of [
  ['8,14',{101:94.6,102:94.6},[
    [avenue,[101,102,322,323]], [pagoda,[21,23,24,26,28,29]], [city,[254,255,256,257,318,321]],
    [starplex,[248,249,250,251,252]], [yuhwa,[14,15,16,18,19]],
  ]],
  ['8,15',{27:99.9,30:77.8,106:72.2,110:98.8},[
    [station,[21,26,27,28,29,30,32,96,97,98,99,100,101,109]],
    [meritz,[104]], [south,[33,85,106,108,110]], [seocho,[86,87,88,89]],
  ]],
  ['9,15',{407:85.5},[[yeoksam,[185,186,187,189,407]]]],
]) {
  const name = key.replace(',','_');
  const models = new Map(owners.flatMap(([model,indices])=>indices.map(i=>[i,model])));
  const buffer = raw('c_'+name), data = decodeChunk(buffer);
  await self.onmessage({ data:{ type:'build', lod:'near', key, buffer, demBuf:raw('height_4_7'),
    roofParts:manifest.roofParts[key] } });
  assert.ok(built.coll,built.message);
  if (key==='8,15') openCrown();
  const fitted = built.coll.filter(b=>b.fittedRoof);
  assert.equal(fitted.length,models.size);
  for (const [id,model] of models) {
    const { pts:p } = data.buildings[id];
    const host = fitted.find(b=>b.pts[0]===p[0] && b.pts[1]===p[1]);
    assert.ok(host,model.site.id+' '+id);
    if (host.openCrown) continue;
    const rooms = model.site.coll.filter(r=>Array.isArray(r) && Math.abs(r[6]+model.anchor.y-host.top)<.03);
    const overhangs = model.site.coll.filter(r=>r.pts && Math.abs(r.h+model.anchor.y-host.top)<.03);
    assert.ok(rooms.some(([x0,x1,z0,z1]) => [x0,x1].every(x=>[z0,z1].every(z=>{
      const pt = new Vector3(x,0,z).applyAxisAngle(new Vector3(0,1,0),model.site.ry).add(model.anchor);
      return pointInPoly(pt.x,pt.z,p) || overhangs.some(b=>pointInPoly(x,z,b.pts.flat()));
    }))),model.site.id+' '+id+' roof support');
  }
  for (const [i,h] of Object.entries(heights)) {
    const b = data.buildings[i], n = b.pts.length/2;
    close(b.h,h);
    assert.equal(b.hEst,0);
    let x=0,z=0;
    for (let j=0;j<n;j++) { x+=b.pts[2*j]/n; z+=b.pts[2*j+1]/n; }
    assert.ok(distant.some(v => Math.hypot(v.cx-x,v.cz-z)<16 && Math.abs(v.h-h)<.06),i);
  }
  const signs = planChunkSigns(json('chunks/s_'+name),{ signMountCm:manifest.signMountCm[key],
    blds:built.coll, shop:built.shop, pip:pointInPoly, signFaces:signFaces.get(key),
    heightAt, maxSigns:1200 });
  for (const [f,t,hw,,low,top,kind] of signs) {
    if (kind<2 || kind===7) continue;
    const host = f[11], i = data.buildings.findIndex(b => b.pts[0]===host?.pts[0] && b.pts[1]===host?.pts[1]);
    const owner = models.get(i);
    if (!owner) continue;
    const normal = new Vector3(f[6],0,f[7]), along = new Vector3(f[8],0,f[9]);
    const mount = f[19] || 0;
    for (const a of (kind===5 ? [0] : [-.88,-.41,0,.41,.88])) for (const h of [low+.11,(low+top)/2,top-.11]) {
      const pt = new Vector3(f[0],h,f[1]).sub(owner.anchor)
        .addScaledVector(along,t+a*hw).addScaledVector(normal,1.24);
      const ray = new Raycaster(pt,normal.clone().negate(),0,1.27);
      const hit = ray.intersectObjects(owner.meshes)[0];
      const depth = hit ? 1.24-hit.distance : 0;
      assert.ok(depth<mount+.019,[key,i,kind,depth,mount].join(', '));
    }
    inspected++;
  }
}
assert.ok(inspected>=180);
console.log('Station architecture and sign mounts OK',inspected);
