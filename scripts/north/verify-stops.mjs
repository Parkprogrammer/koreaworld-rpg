import assert from 'node:assert/strict';
import * as T from '../../src/three-ns.js';
import {ChunkCollider} from '../../src/streamer.js';
import {shelters} from '../../public/app-ext/north-stops.js';

// Use the game collider at the quantised placement, including the narrow
// passage between the two panels and the extra seat in the bench variant.
export function verifyShelters(rows,atlas) {
  const cells=new Set(),scene=new T.Scene(),collider=new ChunkCollider();
  const renderer=shelters({T,scene,collider,rows});
  const mat=new T.Matrix4(),types=new Set(),anchors=new Set();
  let tests=0;
  for(const row of rows){
    assert.ok(row.length===5 && row.every(Number.isSafeInteger));
    const [px,pz,h,angle,flags]=row;
    const x=px/100,z=pz/100,y=h/100,a=angle*Math.PI/18000,c=Math.cos(a),s=Math.sin(a);
    assert.ok(angle>=0 && angle<36000 && flags>=4 && flags<=7);
    cells.add(Math.floor(x/500)*65536+Math.floor(z/500));
    anchors.add(px+','+pz);
    const twin=!(flags&3),seat=!!(flags&2);
    types.add(twin?1:seat?2:0);
    renderer.rebuild(x,z);
    assert.ok(scene.children.length<=3);
    let matches=0;
    for(const mesh of scene.children){
      assert.ok(mesh.isInstancedMesh && mesh.count>0 && mesh.count<=rows.length);
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,mat);
        const v=mat.elements;
        if(Math.hypot(v[12]-x,v[14]-z)>.04)continue;
        assert.ok(Math.abs(v[13]-y)<.001 && Math.abs(v[0]-c)<.0001 && Math.abs(v[2]-s)<.0001);
        matches++;
      }
    }
    assert.equal(matches,1);
    const hit=(u,v,H=.5)=>{
      tests++;
      return !!collider.push({x:x+u*c-v*s,z:z+u*s+v*c},.35,y+H);
    };
    for(let i=-26;i<=26;i++){
      assert.ok(!hit(i*.1,-.47) && !hit(i*.1,1.21));
      if(twin)assert.ok(!hit(0,i*.05));
    }
    for(const u of twin?[-1.79,-.66,.66,1.79]:[-1.7,1.7]) {
      assert.ok(hit(u,.54));
      assert.ok(!hit(u,.54,3.4));
    }
    assert.equal(hit(0,-.02),seat);
  }
  assert.equal(types.size,3);
  assert.ok(anchors.size>=180 && anchors.size===rows.length);
  assert.deepEqual([...cells].sort((a,b)=>a-b),atlas.stopCells);
  renderer.dispose();
  renderer.rebuild(0,0);
  renderer.dispose();
  assert.equal(scene.children.length,0);
  assert.equal(collider.extra.length,0);
  console.log(rows.length,'road shelters and',tests,'access samples verified');
}
