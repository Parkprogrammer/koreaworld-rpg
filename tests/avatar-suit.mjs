// Unroll the indices before hashing. Sewing the seams may split a chart or
// share more vertices, but must preserve the actual skin on every triangle.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const read = p => fs.readFileSync(new URL('../public/avatar-assets/'+p,import.meta.url));
const image = read('suiting.webp');
assert.equal(image.toString('ascii',8,12),'WEBP');
let bytes = image.length, tris = 0, cloth = 0;
const digest = createHash('sha256');
for (const name of ['f-suit-top','m-suit-top','f-suit-legs','m-suit-legs']) {
  const file = read('parts/'+name+'.glb');
  bytes += file.length;
  const model = await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length), '');
  model.scene.traverse(o => {
    if (!o.isMesh) return;
    const { attributes:a, index } = o.geometry;
    tris += index.count / 3;
    const order = index.array;
    for (const key of ['position','skinIndex','skinWeight','color']) {
      const v = a[key];
      if (!v) continue;
      const unrolled = new Int32Array(order.length*v.itemSize);
      let k = 0;
      for (const i of order) for (let j=0;j<v.itemSize;j++)
        unrolled[k++] = Math.round(v.getComponent(i,j)*65535);
      digest.update(Buffer.from(unrolled.buffer));
    }
    const { name:material,userData } = o.material;
    if (material==='Skin') return assert.ok(!userData.suiting && !a.uv);
    assert.equal(userData.suiting,1,material);
    assert.equal(a.uv.count,a.position.count);
    const panels = new Set();
    for (const i of order) {
      const u = a.uv.getX(i)*256, v = a.uv.getY(i)*256;
      assert.ok(u>0 && u<256 && v>0 && v<256,'sample within chart');
      panels.add(v<164 ? (u<134?'front':'back') : u<168 ? 'leg' : v<212 ? 'shirt' : 'arm');
    }
    const expected = name.endsWith('legs') ? ['leg'] : /^(White|Tie)$/.test(material) ? ['shirt'] : ['front','back','arm'];
    assert.deepEqual(panels,new Set(expected),name+' '+material);
    cloth++;
  });
}
// Reference from the four original CC0 parts, 469548 bytes without the atlas.
assert.equal(digest.digest('hex'),'a89f73f2df0361be2b531e527d81d82a8db5de78a841aa0c2cc05883788be184');
assert.equal(tris,7084);
assert.equal(cloth,7);
assert.ok(image.length<=16*1024 && bytes<=250*1024);
console.log('[PASS] Same skinned suit triangles, one dye mask for seven panels', {tris,bytes});
