// A left and a right umbrella grasp for each instanced citizen. Rebuild
// after changing a bind pose, the hand mesh or the walking skeleton.
import fs from 'node:fs';
import { Matrix4, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { joint, place, point } from './lib/citizen-rig.mjs';

const file = 'public/data/npc/templates.json';
const source = fs.readFileSync(file,'utf8'), tpl = JSON.parse(source);
const man = JSON.parse(fs.readFileSync('public/models/citizens/manifest.json'));
const { boneAnimation:ba } = man;
const raw = new Int16Array(Uint8Array.from(fs.readFileSync('public/'+ba.file)).buffer);
const poses = i => Array.from({length:20}, (_,j) => Array.from({length:ba.bones}, (_,b) => {
  const k = ((i*ba.framesPerArchetype+j)*ba.bones+b)*12;
  return new Matrix4().set(...Array.from(raw.subarray(k,k+12),x=>x/ba.quantScale),0,0,0,1);
}));
const grip = [];
for (const [i,ar] of man.archetypes.entries()) {
  if (tpl.ar[i] !== ar.id || ba.texWidth !== 60 || ba.texHeight !== 432) throw Error('Crowd atlas layout changed');
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(fs.readFileSync('public/'+ar.file)).buffer,'');
  const clip = poses(i);
  for (const side of [1,-1]) {
    const upper = side>0 ? 7 : 11;
    const chain = [upper-1,upper,upper+1].map(b=>joint(clip,b,b+1));
    const [shoulder,,wrist] = chain;
    const palm = new Vector3();
    let count = 0;
    scene.traverse(o=>{
      if (!o.geometry) return;
      const {position,uv} = o.geometry.attributes;
      for (let j=0;j<position.count;j++) if ((Math.round(uv.getX(j))>>8) === upper+2) {
        const v = new Vector3().fromBufferAttribute(position,j);
        if (v.distanceTo(wrist) < .25) { palm.add(v); count++; }
      }
    });
    if (!count) throw Error(ar.id+' has no hand');
    palm.divideScalar(count);
    // Thumb upwards, palm around the handle. Close the long fingers a
    // little. The crowd hand has only one bone, the close rig has digits.
    const scale = ar.heightM / 1.7, [,elbow] = chain;
    const hold = new Vector3(.024*side,.029,.119).multiplyScalar(scale);
    const m = new Matrix4().makeRotationX(-1.4).scale(new Vector3(1,.925,.68));
    const ray = palm.clone().sub(wrist), delta = hold.clone().sub(point(m,ray));
    for (let r=0;r<3;r++) m.elements[4+r] += delta.getComponent(r)/ray.y;
    place(palm,new Vector3(),m);
    if (grip.length%240 === 224) grip.push(...Array(16).fill(0)); // eight hands per 60-texel row
    // Seven RGBA texels: three measured joint centres and two bone
    // lengths, the grip offset and the baked palm transform.
    grip.push(...shoulder.toArray(),shoulder.distanceTo(elbow),...elbow.toArray(),elbow.distanceTo(wrist),
      ...wrist.toArray(),palm.y,...hold.toArray(),0,...m.transpose().toArray().slice(0,12));
  }
}
const data = grip.map(v=>Math.round(v*ba.quantScale));
if (process.argv.includes('--write')) {
  const next = source.replace(/^  "grip": .+\n/m,'').replace(/^  "ar": /m,'  "grip": '+JSON.stringify(data)+',\n  "ar": ');
  if (JSON.parse(next).grip?.length !== data.length) throw Error('Missing templates entry');
  fs.writeFileSync(file,next);
} else if (JSON.stringify(tpl.grip) !== JSON.stringify(data)) throw Error('Rebake with --write');
console.log('citizen grip', man.archetypes.length, 'bodies,', data.length/4,'texels');
