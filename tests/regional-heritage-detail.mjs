import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Box3, Scene, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import '../scripts/lib/world-static.mjs';
import { ChunkCollider } from '../src/streamer.js';

const oldFetch = globalThis.fetch;
globalThis.fetch = async url => new Response(fs.readFileSync('public/' + url));
const { createLandmarkManager } = await import('../src/landmarks/index.js');
globalThis.fetch = oldFetch;
const doc = globalThis.document;
globalThis.document = { createElement: () => ({ getContext: () => ({
  fillRect() {}, createLinearGradient: () => ({ addColorStop() {} })
}) }) };
const scene = new Scene();
let quality = 1;
const lm = createLandmarkManager({ scene, nearScale: () => quality });
globalThis.document = doc;
const get = id => lm.entries.find(e => e.id === id);

let northLanding;
// The previous models set the upper limits. Extra detail must fit the old budgets.
for (const [id, calls, tris, bytes, height] of [
  ['gyeongju-cheomseongdae', 1, 4776, 334584, 9.17],
  ['busan-tower', 5, 2420, 123412, 120],
  ['jeonju-pungnammun', 1, 25102, 1104220, 17.2],
  ['jecheon-cheongpung-hanbyeongnu', 1, 24546, 1290188, 8.43],
  ['namwon-gwanghallu', 1, 35532, 1262284, 12]
]) {
  const bin = fs.readFileSync('public/' + get(id).glb);
  const glb = JSON.parse(bin.subarray(20, 20 + bin.readUInt32LE(12)));
  const parts = glb.meshes.flatMap(m => m.primitives);
  const count = parts.reduce((n,p) => n + glb.accessors[p.indices].count / 3, 0);
  assert.ok(parts.length <= calls && count <= tris && bin.length <= bytes, id);
  assert.equal(glb.textures?.length ?? 0, 0);
  // Quantized landmarks have a node transform. Check bounds after decoding.
  const {scene: mesh} = await new GLTFLoader().parseAsync(Uint8Array.from(bin).buffer, '');
  mesh.updateMatrixWorld();
  assert.ok(Math.abs(new Box3().setFromObject(mesh).max.y - height) < .01, id);
  console.log(id, count, 'triangles', bin.length, 'bytes');
  if (id === 'gyeongju-cheomseongdae') {
    const front = y => new Raycaster(new Vector3(.1,y,6),new Vector3(0,0,-1)).intersectObject(mesh)[0]?.point.z;
    // A shaded recess, with intact stone immediately above and below it.
    assert.ok(front(4.5) > .5 && front(4.5) < 1.1);
    assert.ok(front(3.8) > 1.5 && front(5.1) > 1.4);
  }
  if (id === 'jecheon-cheongpung-hanbyeongnu') {
    // Beams beneath the raised deck, between the piers and under the planks.
    const beam = (x,z) => new Raycaster(new Vector3(x,1.8,z),new Vector3(0,1,0),0,.28)
      .intersectObject(mesh)[0]?.point.y;
    for (const x of [-5.65,-2.82,0,2.82,5.65]) assert.ok(Math.abs(beam(x,.1)-2) < .01, 'cross beam '+x);
    for (const z of [-3.63,3.63]) assert.ok(Math.abs(beam(1.41,z)-1.94) < .01, 'longitudinal beam '+z);
    // Three center-line posts support the underside only.
    for (const x of [-2.82,0,2.82]) {
      const post = y => new Raycaster(new Vector3(x,y,.75),new Vector3(0,0,-1),0,.75)
        .intersectObject(mesh).length > 0;
      assert.ok(post(1.14) && !post(3.3), 'open hall above center post '+x);
    }
    // Four independent pairs at the lower wing, each with a tie above the passage.
    for (const x of [-11.96,-10.16,-8.36,-6.56]) {
      for (const z of [-1.08,1.08]) {
        const pier = new Raycaster(new Vector3(x-.4,.48,z),new Vector3(1,0,0),0,.3);
        assert.ok(pier.intersectObject(mesh).length, 'wing pier '+x+','+z);
      }
      const tie = new Raycaster(new Vector3(x,3.1,0),new Vector3(0,1,0),0,.75);
      assert.ok(tie.intersectObject(mesh).length, 'wing tie '+x);
    }
  }
  if (id === 'namwon-gwanghallu') {
    // The shared bracket generator must not put Hanbyeongnu's wing ties
    // and ridge posts in the middle of Gwanghallu's open hall.
    for (const x of [-1.53,1.66]) {
      const gap = new Raycaster(new Vector3(x-.45, x<0 ? 3.82 : 4.4, .04),new Vector3(1,0,0),0,.9);
      assert.equal(gap.intersectObject(mesh).length, 0, 'floating brace '+x);
    }
    const down = (x,y,z) => new Raycaster(new Vector3(x,y,z),new Vector3(0,-1,0))
      .intersectObject(mesh)[0]?.point.y;
    // Four intervals per main bay. Stop before reaching the columns behind the rail.
    for (const x of [-4.77,-1.53,1.66,4.77,7.65]) {
      const post = new Raycaster(new Vector3(x,2.8,6),new Vector3(0,0,-1),0,.267);
      assert.ok(post.intersectObject(mesh).length, 'misaligned pond rail '+x);
    }
    // A single eave below the east wing's two stepped gables.
    for (const z of [-1.68,7.12]) {
      const heights = [10.65,11.15,11.8,12.35].map(x=>down(x,14,z));
      assert.ok(Math.max(...heights)-Math.min(...heights) < .05, 'continuous wing eave '+z);
    }
    assert.ok(down(11.15,14,2.72)-down(11.5,14,2.72) > .5, 'ridge step');
    northLanding = down(.065,2.95,-12.52);
    assert.ok(Math.abs(down(.065,2.95,-9.2)-1.44)<.02, 'middle landing');
    // The high, inner corner meets the sloping entrance. A one-metre
    // terrain sample grid put the ground here about .41 m below the origin.
    assert.ok(get(id).yOff + down(1.365,2.95,-11.26) > -.40, 'terrain covers stair landing');
    const edge = new Raycaster(new Vector3(.065,.41,-13.4),new Vector3(0,0,1),0,1);
    assert.ok(Math.abs(edge.intersectObject(mesh)[0]?.point.z+12.72)<.01, 'landing meets stair collider');
    // Nine east-wing boards. Limit rays to the apron so the posts behind it
    // do not fill the apertures. Probe the center, valley and right lobe.
    const pitch = (5.75 + .24) / 9;
    for (let i=0; i<9; i++) {
      const solid = (u,h) => new Raycaster(new Vector3(17.758,2.37+h,5.75-(i+.5+u)*pitch),
        new Vector3(-1,0,0),0,.076).intersectObject(mesh).length > 0;
      assert.ok(!solid(0,.224) && solid(.09,.215) && !solid(.16,.207), 'east railing profile '+i);
    }
  }
}

// The gate has a closed door, but the side entrance to the barbican is open.
const gate = get('jeonju-pungnammun'), coll = new ChunkCollider();
coll.addExtra(gate.footprints);
const c = Math.cos(gate.ry), s = Math.sin(gate.ry);
const blocked = (x,z) => coll.hits({x:gate.x+x*c+z*s, z:gate.z-x*s+z*c},.36);
for (let x=-15; x<=0; x+=.25) assert.ok(!blocked(x,12.5), 'barbican approach '+x);
for (let z=12.5; z>=1; z-=.25) assert.ok(!blocked(0,z), 'recessed arch '+z);
for (const [x,z] of [[0,.25],[0,19],[8.5,13],[-8.3,8],[-8.3,15.8],[5,2]]) assert.ok(blocked(x,z), 'solid masonry or gate');

// Gwanghallu faces the pond. The northern road is behind the pavilion.
// Keep the two branches of the garden path open, including their bend beside
// the stair. Points are approximate game metres from the KHS locator, sampled
// from the displayed paths in OpenFreeMap 14/13989/6467 (OSM 546241692/702).
{
  const hall = get('namwon-gwanghallu'), site = new ChunkCollider();
  const O = JSON.parse(fs.readFileSync('public/chunks/manifest.json')).origin;
  const x0 = (127.379771 - O.lon) * O.kx, z0 = (O.lat - 35.403955) * O.kz;
  const cos = Math.cos(hall.ry), sin = Math.sin(hall.ry);
  const point = (x,z) => ({x:hall.x+x*cos+z*sin,z:hall.z-x*sin+z*cos});
  assert.ok(Math.abs(180 - hall.ry * 180 / Math.PI - 187) < 1, 'front faces south toward Yeonji');
  assert.ok(point(17.35,2.72).x > x0+12 && point(.065,-12.52).z < z0-9, 'east wing and north stair');
  // Low-spec terrain samples in metres relative to the center. Keep the
  // lowest footing seated and the top of the first tread above its approach.
  for (const [footing,approach] of [[-.85,-.72],[-.81,-.54]]) {
    assert.ok(hall.yOff <= footing && hall.yOff + northLanding >= approach-.01, 'plinth and first tread');
  }
  site.addExtra(hall.footprints);
  for (const path of [
    [[-20,-3.16],[-3.92,-14.27],[-3.92,-24.87]],
    [[-3.92,-14.27],[1.68,-10.87],[7.38,-9.96],[17.38,-2.16]]
  ]) for (let i=1; i<path.length; i++) {
    const [x,z]=path[i-1], dx=path[i][0]-x, dz=path[i][1]-z;
    const count = Math.ceil(Math.hypot(dx,dz)*10);
    for (let j=0; j<=count; j++) {
      const p = {x:x0+x+dx*j/count,z:z0+z+dz*j/count};
      assert.ok(!site.push(p,.5), 'garden path beside Gwanghallu');
    }
  }
  for (const [x,z] of [[.065,-13.2],[-6,-9],[5,-9],[13,-3],[17,-1.5],[0,8.4]]) {
    assert.ok(!site.hits(point(x,z),.4), 'walk beside the stair, below the rear eaves or past the wing');
  }
  assert.ok(!site.hits(point(.065,-12.76),.02) && site.hits(point(.065,-12.68),.02), 'landing edge');
  for (const [x,z] of [[.065,-12.52],[-1.53,-12.82],[1.66,-12.82],[-9.16,-7.52],[9.16,7.34],[17.35,5.45],[13.17,0]]) {
    assert.ok(site.hits(point(x,z),.02), 'solid stair and support '+x+','+z);
  }
}

const tower=get('busan-tower');
const batch=scene.getObjectByName('lm-far-batch');
for (quality of [1,.6]) {
  lm.update({x:tower.x+quality*tower.nearRadius+350,z:tower.z});
  assert.ok(tower.farMesh?.visible && !tower.nearGroup.visible && !tower.nearPromise);
  batch.onBeforeRender();
  assert.ok(batch._indirectTexture.image.data.slice(0,batch._multiDrawCount)
    .includes(lm.entries.filter(e=>e.farMesh).indexOf(tower)));
}
tower.farMesh.geometry.computeBoundingBox();
assert.equal(tower.farMesh.geometry.boundingBox.max.y,120);
assert.ok(tower.farMesh.geometry.attributes.position.count <= 180*3);
lm.dispose();
console.log('[PASS] Regional detail, arch access and batched Busan skyline');
