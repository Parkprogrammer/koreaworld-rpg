// node scripts/bake-walk-hands.mjs [--write]
// The shipped Quaternius walk fans the fingers almost straight. Bend just the
// two outer joints progressively toward the little finger, in wrist-local
// palm direction (-Z). Art-directed angles in degrees, not measurements.
// Re-centre the bend on each track so retuning preserves subtle key motion.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { Quaternion, Vector3 } from 'three';

const bend = { Index:[17,18], Middle:[23,23], Ring:[26,25], Pinky:[30,28] };
for (const body of ['m','f']) {
  const file = 'public/avatar-assets/anims-' + body + '.glb';
  const data = fs.readFileSync(file);
  const end = 20 + data.readUInt32LE(12);
  const gltf = JSON.parse(data.toString('utf8',20,end));
  const walk = gltf.animations.find(a=>a.name==='Walk');
  const use = gltf.animations.flatMap(a=>a.channels.map(c=>a.samplers[c.sampler].output));
  let n = 0, changed = false;
  for(const c of walk.channels) {
    const digit = /^(Index|Middle|Ring|Pinky)([23])[.][LR]$/.exec(gltf.nodes[c.target.node].name);
    if (!digit || c.target.path !== 'rotation') continue;
    const s = walk.samplers[c.sampler], attr = gltf.accessors[s.output], view = gltf.bufferViews[attr.bufferView];
    assert.equal(use.filter(i=>i===s.output).length,1);
    assert.ok(!view.byteStride && !attr.sparse && !attr.min && !attr.max && !view.buffer &&
      attr.type==='VEC4' && attr.componentType===5126 && (s.interpolation || 'LINEAR')==='LINEAR');
    const v = new Float32Array(data.buffer, data.byteOffset+end+8+(view.byteOffset||0)+(attr.byteOffset||0), attr.count*4);
    assert.ok((attr.byteOffset||0)+v.byteLength<=view.byteLength);
    let mean=0;
    // Shortest signed local X twist, independent of quaternion sign.
    for(let i=0;i<v.length;i+=4) mean+=2*Math.atan(v[i]/v[i+3])/attr.count;
    const diff = -bend[digit[1]][digit[2]-2]*Math.PI/180 - mean;
    assert.ok(Number.isFinite(diff) && Math.abs(diff)<.65);
    n++;
    if(Math.abs(diff)<1e-6) continue;
    changed=true;
    const delta=new Quaternion().setFromAxisAngle(new Vector3(1,0,0),diff);
    for(let i=0;i<v.length;i+=4) new Quaternion().fromArray(v,i).multiply(delta).normalize().toArray(v,i);
  }
  assert.equal(n,16);
  if(changed && process.argv.includes('--write')) fs.writeFileSync(file,data);
  else assert.ok(!changed, file + ' needs --write');
  console.log(file, n, 'relaxed finger tracks,',data.length,'bytes');
}
