// Run the real female locomotion clips against the CC0 skirt. A rounded hem
// alone can hide an even worse problem when the knee passes through the front.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { AnimationMixer, Box3, Ray, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

async function part(name) {
  const data = fs.readFileSync(new URL('../public/avatar-assets/' + name + '.glb', import.meta.url));
  return new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), '');
}

function panel(mesh) {
  const g = mesh.geometry, ix = g.index.array;
  const points = Array.from({ length: g.attributes.position.count }, () => new Vector3());
  const faces = [], edges = new Map();
  for (let i = 0; i < ix.length; i += 3) {
    const a = ix[i], b = ix[i+1], c = ix[i+2];
    faces.push([points[a], points[b], points[c], new Box3()]);
    for (const [u, v] of [[a,b], [b,c], [c,a]]) {
      const key = Math.min(u,v)*points.length + Math.max(u,v);
      edges.set(key, [points[u], points[v]]);
    }
  }
  return { faces, edges: [...edges.values()], update() {
    for (const [i, p] of points.entries()) mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld);
    for (const [a,b,c,box] of faces) box.set(a,a).expandByPoint(b).expandByPoint(c);
  } };
}

const ray = new Ray(), hit = new Vector3(), span = new Box3();
function crosses(lines, surface) {
  for (const [u,v] of lines.edges) {
    span.set(u,u).expandByPoint(v);
    ray.origin.copy(u);
    const length = ray.direction.subVectors(v,u).length();
    ray.direction.normalize();
    for (const [a,b,c,box] of surface.faces) {
      if (span.intersectsBox(box) && ray.intersectTriangle(a,b,c,false,hit) && hit.distanceTo(u) < length) return true;
    }
  }
  return false;
}

const { scene } = await part('parts/f-formal-legs');
const { animations } = await part('anims-f');
const mixer = new AnimationMixer(scene), pieces = [];
scene.traverse(o => { if (o.isSkinnedMesh) pieces.push(o); });
assert.equal(pieces.length, 2);
const cloth = panel(pieces.find(p => p.material.name === 'LimeGreen'));
const skin = panel(pieces.find(p => p.material.name === 'Skin'));
assert.ok(skin.faces.length + cloth.faces.length <= 482);
for (const name of ['Idle', 'Walk', 'Run']) {
  const clip = animations.find(c => c.name === name);
  mixer.stopAllAction();
  mixer.clipAction(clip).reset().play();
  let collisions = 0;
  for (let i = 0; i < 32; i++) {
    mixer.setTime(clip.duration * i / 32);
    scene.updateMatrixWorld(true);
    cloth.update();
    skin.update();
    if (crosses(skin, cloth) || crosses(cloth, skin)) collisions++;
  }
  console.log(name, collisions, 'intersections in 32 poses');
  assert.equal(collisions, 0, 'knees stay clear of hem on ' + name);
}
