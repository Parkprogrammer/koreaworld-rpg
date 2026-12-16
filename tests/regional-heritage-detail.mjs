import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Box3, Scene, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import '../scripts/lib/world-static.mjs';
import { ChunkCollider, sampleTri } from '../src/streamer.js';
import { terracePads } from '../src/korea-stream.js';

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
const ground = new Map();
const lm = createLandmarkManager({ scene, nearScale: () => quality,
  hasTerrainAt: x => ground.has(x), heightAt: x => ground.get(x) });
globalThis.document = doc;
const get = id => lm.entries.find(e => e.id === id);

let northLanding, westStep;
// The previous models set the upper limits. Extra detail must fit the old budgets.
for (const [id, calls, tris, bytes, height] of [
  ['gyeongju-cheomseongdae', 1, 4776, 334584, 9.17],
  ['busan-tower', 5, 2420, 123412, 120],
  ['jeonju-pungnammun', 1, 25102, 1104220, 17.2],
  ['jecheon-cheongpung-hanbyeongnu', 1, 24546, 1290188, 8.51],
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
    assert.ok(Math.abs(new Box3().setFromObject(mesh).min.y+.38)<.003, 'west apron reaches the sloping ground');
    // Along both stair eaves, the pale ends project 34 mm from the tile edge.
    for (const side of [-1,1]) for (let i=0; i<=40; i++) {
      const u = (i-20)/21, x = -9.05+3.72*u, y = 4.03+.21*u**8-.029;
      // The inner gap behind one main column is still part of the fascia.
      const hits = new Raycaster(new Vector3(x,y,2.1*side),new Vector3(0,0,-side),0,.19)
        .intersectObject(mesh);
      const tile = hits.find(hit => side*hit.point.z < 1.98);
      assert.ok(Math.abs(side*tile?.point.z-(i%2 ? 1.94 : 1.974)) < .002, 'wing tile '+side+','+i);
    }
    // The long rails meet both returns over the deck. Sample alternating
    // shoe and fascia positions, keeping the stair opening free.
    const edge = 3.63*1.082;
    for (const [side,start,end,n] of [[1,-edge,edge,13],[-1,1.07,edge,3],[-1,-1.07,-edge,5]]) {
      for (let i=0; i<=2*n; i++) {
        if (side < 0 && i===2*n) continue; // Long rail supplies the last upright.
        const z = start+(end-start)*i/(2*n);
        const hit = new Raycaster(new Vector3(6.2*side,2.23,z),new Vector3(-side,0,0),0,.19)
          .intersectObject(mesh)[0]?.point.x;
        const corner = side > 0 && (i===0 || i===2*n);
        const expected = i%2 ? 6.035 : corner ? 6.039 : 6.053;
        assert.ok(Math.abs(side*hit-expected)<.003, 'side fascia '+side+','+z);
      }
    }
    // The two internal flights end at the upper landing and the main deck.
    // At 0.93 m from center each tread must give way to the lower landing.
    const floorAt = (x,z) => new Raycaster(new Vector3(x,2.8,z),new Vector3(0,-1,0))
      .intersectObject(mesh)[0]?.point.y;
    for (const [end,n,base,rise] of [[-10.23,2,1.28,.18],[-6.01,4,1.64,.195]]) {
      for (let i=0; i<n; i++) {
        const x = end-.26*(n-i-.5);
        for (const z of [-.93,-.89,0,.89,.93]) {
          const height = Math.abs(z) < .91 ? base+(i+1)*rise : base;
          assert.ok(Math.abs(floorAt(x,z)-height)<.003, 'wing tread or post clearance '+x+','+z);
        }
      }
      for (const z of [-.8,0,.8])
        assert.ok(Math.abs(floorAt(end+.09,z)-base-n*rise)<.003, 'flush landing '+end+','+z);
    }
    // Three stone courses, then daylight under the timber step and landing.
    for (const z of [-.45, 0, .45]) {
      for (const [x,y] of [[-13.15,.408],[-12.95,.626],[-12.75,.844],[-12.35,1.062],[-12.06,1.28]]) {
        const ray = new Raycaster(new Vector3(x,1.45,z),new Vector3(0,-1,0),0,1.45);
        const top = ray.intersectObject(mesh)[0]?.point.y;
        assert.ok(Math.abs(top-y) < .003, 'entrance tread '+x);
        if (x === -13.15) westStep = top;
      }
      for (const y of [.92,1.14]) {
        const opening = new Raycaster(new Vector3(-13.4,y,z),new Vector3(1,0,0),0,1.24);
        assert.equal(opening.intersectObject(mesh).length,0,'open stair '+y);
      }
    }
    for (const z of [-4.11,4.11]) for (const x of [-4.23,-1.41,1.41,4.23]) {
      const beam = new Raycaster(new Vector3(x,4.92,z),new Vector3(0,1,0),0,.08);
      assert.ok(Math.abs(beam.intersectObject(mesh)[0]?.point.y-4.95)<.003, 'outer beam');
    }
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
    for (const x of [-11.96,-10.23,-8.29,-6.56]) {
      // Opposing rays distinguish the two 70 mm shifts even when the old
      // axes still lie inside a square pier or a timber tie.
      for (const [y,z] of [[.60,-1.08],[.60,1.08],[2.75,-1.08],[2.75,1.08],[3.815,0],[4.42,0]]) {
        const at = side => new Raycaster(new Vector3(x+.35*side,y,z),new Vector3(-side,0,0),0,.34)
          .intersectObject(mesh)[0]?.point.x;
        assert.ok(Math.abs((at(1)+at(-1))/2-x)<.002, 'wing axis '+x+','+y+','+z);
      }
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
    // The wall-end post leaves a clear bay before the exposed corner.
    const wingFront = (x,y,range=.95) => new Raycaster(new Vector3(x,y,6.1),
      new Vector3(0,0,-1),0,range).intersectObject(mesh)[0]?.point.z;
    for (const y of [.25,.65,1.45,2.15,3.25,3.85,4.20]) {
      assert.ok(wingFront(16.06,y)>5.55, 'Yoseongak wall-end shaft '+y);
      assert.equal(wingFront(16.73,y,1.6),undefined,'open end bay '+y);
    }
    for (const x of [10.28,13.17,16.06,17.35]) {
      assert.ok(wingFront(x,4.78,.405)>5.695, 'Yoseongak bracket '+x);
      const toe = wingFront(x,.19);
      assert.ok(toe>5.765 && toe<5.79, 'shoe inside plinth '+x);
    }
    // Section measurements between the two feet, stone shafts and timbers.
    for (const [y,width] of [[.23,.411],[1.45,.682],[2.88,.921]]) {
      const edge = side => new Raycaster(new Vector3(16.70,y,5.45),new Vector3(side,0,0),0,.60)
        .intersectObject(mesh)[0]?.point.x;
      assert.ok(Math.abs(edge(1)-edge(-1)-width) < .004, 'east opening '+y);
    }
    // The pond corner beams project diagonally beyond the props. The
    // southwest pole lies closer to the eave beneath a lower tile course.
    for (const [side,z0,reach,crown] of [[1,7.34,.65,6.455],[-1,7.52,.49,6.387]]) {
      for (const d of [.24,reach-.04]) for (const w of [-.12,0,.12]) {
        const x = side*(9.16+.73*d+.684*w), z = z0+.684*d-.73*w;
        const hit = new Raycaster(new Vector3(x,5.85,z),new Vector3(0,1,0),0,.85)
          .intersectObject(mesh)[0]?.point.y;
        assert.ok(Math.abs(hit-(6.2-.27*d))<.003, 'pond beam underside '+x+','+z);
        assert.ok(down(x,8,z)>crown-.14*d+.001, 'pond beam below tiles '+x+','+z);
      }
    }
    // Both free-standing props are outside the east rail. Each one needs
    // a flared foot and a narrower shaft under the eave.
    for (const z of [-1.27,6.71]) {
      const side = y => new Raycaster(new Vector3(18.8,y,z),new Vector3(-1,0,0),0,.5)
        .intersectObject(mesh)[0]?.point.x;
      assert.ok(side(.06)>18.60 && side(3)>18.46 && side(3)<18.51, 'Yoseongak eave support');
      assert.ok(Math.abs(side(.135)-side(.145)-.04)<.005, 'Yoseongak stone ledge '+z);
    }
    // Local +Z points toward the pond. Probe both shoulders from outside
    // each run, and stop just before the handrail to isolate the dark band.
    for (const [start,n,pitch,face,dx,dz] of [
      [7.65,15,(17.72-7.65)/15,5.75,0,1],
      [5.75,17,-11.5/17,-7.99,-1,0],
      [5.75,9,-5.99/9,17.72,1,0]
    ]) {
      const hit = (t,y,limit) => {
        const x = dx ? face : t, z = dz ? face : t;
        return new Raycaster(new Vector3(x+.25*dx,y,z+.25*dz),new Vector3(-dx,0,-dz),0,limit)
          .intersectObject(mesh).length>0;
      };
      for (let i=0; i<n; i++) {
        const at = start+pitch*i;
        assert.ok(!hit(at+pitch/2,2.555,.288), 'clear rail opening '+face+','+i);
        if (i===0 && dx) continue; // The perpendicular run supplies the corner.
        assert.ok(hit(at-.061,2.985,.23) && hit(at+.061,2.985,.23), 'rail shoulder '+face+','+i);
        assert.ok(hit(at,3.05,.179), 'outer strap '+face+','+i);
      }
    }
    for (const x of [-1.415,1.545]) {
      const frame = new Raycaster(new Vector3(x,5.1,6),new Vector3(0,0,-1),0,.2);
      assert.ok(Math.abs(frame.intersectObject(mesh)[0]?.point.z-5.9)<.004, 'S33 plaque frame');
    }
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
  for (const [x,z] of [[.065,-12.52],[-1.53,-12.82],[1.66,-12.82],[-9.16,-7.52],[9.16,7.34],[18.4,-1.27],[18.4,6.71],[17.35,5.45],[13.17,0]]) {
    assert.ok(site.hits(point(x,z),.02), 'solid stair and support '+x+','+z);
  }
}

// The Cheongpung register point is offset from the roof. Compare the in-game
// footprint and path on tile 210,124 in local game metres, without a network.
{
  const entry = get('jecheon-cheongpung-hanbyeongnu'), site = new ChunkCollider();
  site.addExtra(entry.footprints);
  const c = Math.cos(entry.ry), s = Math.sin(entry.ry);
  const point = (x,z) => ({x:entry.x+x*c+z*s,z:entry.z-x*s+z*c});
  assert.ok(Math.hypot(entry.x-105317.43,entry.z-62306.38)<1 && c>.98, 'west wing, south facade');
  for (const [x,z] of [[-13.15,0],[-11.96,-1.08],[-5.65,3.63],[5.65,-3.63]]) {
    assert.ok(site.hits(point(x,z),.02),'solid post or step');
  }
  for (let z=6; z>=0; z-=.1) assert.ok(!site.push(point(-14.35,z),.5),'west approach');
  for (const z of [-3,3]) assert.ok(!site.hits(point(-10,z),.5),'open beside the narrow wing');
  // The 2.6 m wide garden path bends just southwest of the pavilion.
  for (let i=0; i<=100; i++) {
    const f=i/100;
    assert.ok(!site.push({x:105277.1+32.2*f,z:62311.9+.9*f},1.3));
    assert.ok(!site.push({x:105309.3+4.7*f,z:62312.8+13.3*f},1.3));
  }
}

{
  const {pads} = JSON.parse(fs.readFileSync('public/data/korea-atlas.json')).cfg;
  const n=105, cover=new Uint8Array(n*n), miss=new Uint8Array(n*n);
  for (const [id,tx,tz,rise] of [
    ['jecheon-cheongpung-hanbyeongnu',105,62,1.3],
    ['namwon-gwanghallu',35,239,.4]
  ]) {
    const e=get(id), x0=tx*1000-20, z0=tz*1000-20;
    const [, ,anchor,cells] = pads.find(([x,z]) => x===tx && z===tz);
    assert.ok(cells.length<=9);
    for (const [off] of cells) {
      const q=anchor+off, x=q%n, z=Math.floor(q/n);
      assert.ok(x>=5 && x<n-5 && z>=5 && z<n-5,'outside adjacent terrain tiles');
    }
    const h=new Float32Array(n*n).fill(200), sample=(x,z)=>sampleTri(h,n,n,x0,z0,10,x,z,cover);
    const q=anchor+cells[0][0];
    cover[q]=3;
    h[q]=192;
    terracePads(tx,tz,h,cover,miss,pads);
    assert.equal(h[q],192,'water remains intact');
    cover[q]=0;
    h.fill(200);
    if (tx===105) {
      miss[anchor]=1;
      terracePads(tx,tz,h,cover,miss,pads);
      assert.ok(h.every(v=>v===200),'already level offline');
      miss[anchor]=0;
    }
    terracePads(tx,tz,h,cover,miss,pads);
    const c=Math.cos(e.ry), s=Math.sin(e.ry), y=sample(e.x,e.z);
    const clear=(x,z,top)=>y+e.yOff+top-sample(e.x+c*x+s*z,e.z-s*x+c*z);
    if (tx===105) {
      assert.ok(clear(-13.15,0,westStep)>.28 && clear(-13.15,0,westStep)<.5,'unburied west step');
    } else for (const x of [-1.235,.065,1.365]) {
      assert.ok(clear(x,-11.26,northLanding)>.12,'clear across northern landing');
    }

    // Legacy cached z12 heights stayed on the GLB and collision tops when
    // a z14 terrain tile arrived. Exercise the actual manager at low spec.
    quality=.6;
    const tops=e.footprints.map(f=>f.top-e.y);
    ground.set(e.x,y-rise);
    e.nearLoaded=true;
    lm.update(e);
    assert.ok(Math.abs(e.y-y+rise)<.001,'first terrain');
    ground.set(e.x,y);
    for (let i=0; i<30; i++) lm.update(e);
    assert.ok(Math.abs(e.nearGroup.position.y-y-e.yOff)<.001,'terrain replacement');
    e.footprints.forEach((f,i)=>assert.ok(Math.abs(f.top-y-tops[i])<.001,'collision follows replacement'));
    e.nearLoaded=false;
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
