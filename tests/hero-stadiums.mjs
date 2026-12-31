// node tests/hero-stadiums.mjs
// Stadium heroes: one draw, open bowls, and collision that follows the drawn stands.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Group, Matrix4, Raycaster, Texture, Vector3 } from 'three';
import { decodeChunk, decodeTerrainTile } from '../src/chunk-decode.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { checkGlbStats, inspectGlb } from '../public/contribute/asset-checks.mjs';
import { visitWorldcup } from '../src/landmarks/worldcup.js';
import layout from '../src/landmarks/worldcup-layout.json' with { type: 'json' };

const read = name => readFileSync(new URL('../public/' + name, import.meta.url));
const { meta } = JSON.parse(read('data/landmarks-meta.json'));
const loader = new GLTFLoader().register(() => ({
  name: 'SkipImageDecode', loadTexture: async () => new Texture(),
}));
const inside = (p, q) => q.reduce((s, a, i) => {
  const b = q[(i + 1) % q.length];
  return (a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0] ? !s : s;
}, false);

for (const [id, field, width, eave] of [['jamsil-stadium', .36, 240, 36], ['worldcup', 1.4, 270, 31]]) {
  const row = meta.find(m => m.id === id), bytes = read(row.glb), stats = inspectGlb(bytes);
  assert.deepEqual(checkGlbStats(stats, 'landmark', row.glb).errors, []);
  assert.ok(stats.drawCalls === 1 && stats.tris <= (id === 'worldcup' ? 18000 : 15000) && row.approxDims);
  const { scene } = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
  scene.updateMatrixWorld(true);
  const down = (x, z) => new Raycaster(new Vector3(x, 90, z), new Vector3(0, -1, 0)).intersectObject(scene, true)[0]?.point.y;
  assert.ok(Math.abs(down(-6, 6) - field) < .06, id + ' pitch lies open to the sky');
  assert.ok(stats.max[0] - stats.min[0] >= width, id + ' mapped width');
  assert.ok(row.r >= Math.max(...[...row.coll, ...(row.plat || [])].flatMap(c => c.pts.map(p => Math.hypot(...p)))), 'platforms inside the hero radius');
  const stands = row.coll.filter(c => c.h > 20);
  assert.equal(stands.length, id === 'worldcup' ? layout.rings.length : 24);
  assert.ok(!row.coll.some(c => inside([-6, 6], c.pts)), 'pitch is free');
  for (const { pts } of stands) {
    const x = pts.reduce((s, p) => s + p[0], 0) / 4, z = pts.reduce((s, p) => s + p[1], 0) / 4;
    assert.ok(down(x, z) > 8, 'stand above each wall');
    const out = [(pts[1][0] + pts[2][0]) / 2, (pts[1][1] + pts[2][1]) / 2];
    assert.ok(down(...out) > eave - 3, 'roof over the outer wall');
  }
  for (const { pts, h } of (row.plat || []).filter(p => p.h > 3)) {
    const x = pts[0][0] * .1 + pts[1][0] * .9, z = pts[0][1] * .1 + pts[1][1] * .9;
    const y = down(x, z);
    assert.ok(Math.abs(y - h) < .06 || y > 28, 'deck height');
  }
  if (id === 'worldcup') {
    const c = Math.cos(Math.PI / 12), s = Math.sin(Math.PI / 12);
    const at = (u, v) => [-5.6 + u*c - v*s, 2.2 + u*s + v*c];
    const step = row.plat.find(p => p.slope && inside(at(0, -180), p.pts));
    const [base, dz, z0, dx, x0, rise] = step.slope;
    // All three walking lines, including the first and last tread and the road crossing.
    for (const u of [-16, 3, 16]) {
      for (let i = 0; i < 40; i++) {
        const [x, z] = at(u, -187 + (i+.5)*.52);
        const y = base + rise*Math.floor((dz*(z+z0) + dx*(x+x0))/rise);
        assert.ok(inside([x,z], step.pts) && Math.abs(down(x,z) - y) < .03, 'north stair tread');
      }
      const crossing = at(u, -158);
      const slab = row.coll.find(p => inside(crossing, p.pts));
      assert.ok(slab.low > 4 && Math.abs(down(...crossing) - slab.h) < .04, 'open service road under bridge');
    }
    const floor = (u,v,y) => {
      const [x,z] = at(u,v);
      const ray = new Raycaster(new Vector3(x,y,z), new Vector3(0,-1,0));
      return ray.intersectObject(scene,true)[0]?.point.y;
    };
    for (const u of [-4,0,4]) {
      const [a,b] = at(u,-122);
      const path = new Raycaster(new Vector3(a,6.5,b), new Vector3(-s,0,c),0,64);
      assert.equal(path.intersectObject(scene,true).length,0,'open north gate and tunnel');
      for (let v=-121;v<-57;v+=.2) {
        const p = at(u,v);
        assert.ok(!row.coll.some(o => o.h>5.1 && (o.low??0)<7 && inside(p,o.pts)), 'unblocked entrance');
        assert.ok(row.plat.some(o => inside(p,o.pts)), 'continuous floor');
      }
      for (const [v,count] of [[-70.8,15],[-64.36,7]]) {
        const flight = row.plat.find(o => o.slope && inside(at(u,v-1),o.pts));
        const [y,dz,z0,dx,x0,h] = flight.slope;
        for (let i=0;i<count;i++) {
          const t = v-(i+.5)*.52, [x,z] = at(u,t);
          const tread = y+h*Math.floor((dz*(z+z0)+dx*(x+x0))/h);
          assert.ok(Math.abs(floor(u,t,7)-tread)<.03, 'inner stair tread');
        }
      }
    }
    for (const u of [-12,12]) {
      assert.ok(stands.some(o => inside(at(u,-87),o.pts)), 'solid stand');
      assert.ok(!row.coll.some(o => inside(at(u,-69),o.pts)), 'open cross aisle');
      assert.ok(Math.abs(floor(u,-69,6)-2.55)<.01, 'first row access');
    }

    const e = { nearGroup:new Group() };
    const eye = new Vector3(0,0,450);
    visitWorldcup(e,eye,0,true);
    assert.equal(e.nearGroup.children.length,0);
    const [a,b] = at(8,-69);
    eye.set(a,4,b);
    visitWorldcup(e,eye,0,true);
    const group = e.nearGroup.children[0];
    const blocks = group.children.filter(o => o.isInstancedMesh);
    const tags = group.children.filter(o => o.material.isMeshBasicMaterial);
    assert.equal(blocks.length,3,'single batch per seat detail level');
    assert.equal(tags.length,1,'one sheet of seat numbers');
    assert.equal(group.children.length,5,'bounded draw count for the entire bowl');
    const label = tags[0].geometry;
    const activeUV = label.attributes.uv.array.subarray(0,label.drawRange.count*8/6);
    assert.ok(activeUV.length && activeUV.every(n => n>0 && n<1));
    const staircase = group.children[0];
    const risers = 2*layout.lowerRows;
    for (let i=0;i<layout.rings.length;i+=4) {
      const [,,x,z,xx,zz] = layout.rings[i];
      const flight = row.plat.find(o => o.slope && inside([(x+xx)/2,(z+zz)/2],o.pts));
      const [y,dz,z0,dx,x0,h] = flight.slope;
      for (const tread of [0,12,31,risers-1]) {
        const t = (tread+.5)/risers, u = x+(xx-x)*t, v = z+(zz-z)*t;
        const height = y+h*Math.floor((dz*(v+z0)+dx*(u+x0))/h);
        const ray = new Raycaster(new Vector3(u,height+.4,v),new Vector3(0,-1,0),0,.8);
        const drawn = ray.intersectObject(staircase)[0]?.point.y;
        assert.ok(Math.abs(height-drawn)<.01,'seating aisle '+i+' step '+tread);
        assert.ok(!row.coll.some(o => o.h>12 && inside([u,v],o.pts)), 'stairway clear');
      }
    }
    const m = new Matrix4();
    assert.equal(blocks.reduce((n,o) => n+o.count,0),66704);
    assert.equal(new Set(blocks.map(o => o.geometry)).size,3,'near, middle and far shells');
    const detail = blocks.find(o => o.geometry.index.count>300);
    detail.geometry.computeBoundingBox();
    const size = detail.geometry.boundingBox.getSize(new Vector3());
    assert.ok(size.y>.85 && size.z>.43 && size.x>.4, 'full height backs, pans and feet');
    for (const block of blocks) {
      for (let i=0;i<block.count;i++) {
        block.getMatrixAt(i,m);
        const x = m.elements[12]+5.6, y = m.elements[13], z = m.elements[14]-2.2;
        assert.ok(Number.isFinite(x+y+z));
        assert.ok(y>9.65 || z*c-x*s>-64 || Math.abs(x*c+z*s)>5.4, 'seats clear of stairs');
        assert.ok(m.elements[8]*x+m.elements[10]*z<0,'faces pitch');
      }
    }
    // Check the same positions and colours after a full rebucket. A swap must
    // preserve every seat even if its old slot was the last one in the batch.
    const seats = () => {
      const byPosition = new Map();
      for (const mesh of blocks) {
        assert.ok(mesh.count<=mesh.instanceMatrix.count);
        const rgb = mesh.instanceColor.array;
        for (let j=0;j<mesh.count;j++) {
          mesh.getMatrixAt(j,m);
          const [x,y,z] = m.elements.slice(12,15).map(v => Math.round(v*100));
          byPosition.set((x*4000+y)*30000+z,rgb[j*3]+rgb[j*3+1]+rgb[j*3+2]);
        }
      }
      assert.equal(byPosition.size,66704);
      return byPosition;
    };
    const original = seats();
    for (const [x,y,z] of [[100,16,0],[-52,26,70],[0,200,0],[a,4,b]]) {
      visitWorldcup(e,eye.set(x,y,z),0,true);
      assert.deepEqual(seats(),original);
      assert.ok(label.drawRange.count<=label.index.count);
    }
    assert.ok(label.drawRange.count>0,'seat numbers return');
    let released=0;
    blocks.forEach(o => o.addEventListener('dispose', () => released++));
    visitWorldcup(e,eye.set(400,0,0),0,true);
    assert.equal(released,blocks.length);
    assert.equal(e.nearGroup.children.length,0);
    visitWorldcup(e,eye.set(a,4,b),1,true);
    assert.equal(e.nearGroup.children.length,1);
    visitWorldcup(e,eye,1,false);
    assert.equal(e.nearGroup.children.length,0);

    const binary = name => new Uint8Array(read('chunks/' + name + '.bin')).buffer;
    const {buildings} = decodeChunk(binary('c_-15_-1'));
    assert.ok(!buildings.some(({pts}) => inside([-7082.3, -360.6],
      Array.from({length:pts.length/2}, (_,i) => [pts[2*i], pts[2*i+1]]))), 'no shop over the stairs');
    const {heights, cover, n, cell, x0: ox, z0: oz} = decodeTerrainTile(binary('height_-8_-1'));
    const {origin} = JSON.parse(read('chunks/manifest.json'));
    const {heroLandmarks, landmarkDemY} = JSON.parse(read('data/world-static.json'));
    const {lat, lon} = heroLandmarks.find(l => l.id === id);
    const x = (lon-origin.lon)*origin.kx, z = (origin.lat-lat)*origin.kz;
    const deck = row.coll.filter(p => p.h === 5).map(p => p.pts[1]);
    assert.equal(deck.length, layout.rings.length);
    // Forest terrain rises up to 7 m in flight, even where individual tree models are excluded.
    heights.forEach((h, k) => {
      const a = ox + (k%n)*cell - x + 5.6, b = oz + Math.floor(k/n)*cell - z - 2.2;
      if (cover[k] === 1)
        assert.ok(!inside([a-5.6,b+2.2], deck), 'forest canopy above the stadium');
      if (Math.abs(a*c+b*s) < 44 && Math.abs(b*c-a*s) < 65)
        assert.ok(h < landmarkDemY[id] + field - .06, 'soil above the pitch');
    });
    // At flight distances a second surface under the grass can show through the pitch.
    for (const u of [-32, 7, 30]) {
      const [a, b] = at(u, 21);
      const ray = new Raycaster(new Vector3(a, field + .2, b), new Vector3(0, -1, 0), 0, .4);
      assert.equal(ray.intersectObject(scene, true).length, 1, 'one turf surface');
    }
    for (const v of [-52.5, 52.5]) {
      assert.ok(Math.abs(down(...at(0, v)) - (field+2.56)) < .04, 'crossbar');
    }
  }
  console.log('[PASS]', id, stats.tris, 'triangles');
}

for (const [id, top] of [['gocheok-dome', 67.5], ['kspo-dome', 31.8]]) {
  const row = meta.find(m => m.id === id), bytes = read(row.glb), stats = inspectGlb(bytes);
  assert.deepEqual(checkGlbStats(stats, 'landmark', row.glb).errors, []);
  assert.ok(stats.drawCalls === 1 && stats.tris <= 15000 && row.approxDims);
  assert.ok(Math.abs(stats.max[1] - top) < .5, id + ' height');
  console.log('[PASS]', id, stats.tris, 'triangles');
}
