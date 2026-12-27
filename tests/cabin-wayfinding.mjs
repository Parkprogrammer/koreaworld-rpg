import assert from 'node:assert/strict';
import { rowMarker, floorGuides } from '../public/airports/cabin-wayfinding.js';
import { exits } from '../public/airports/cabin.js';

// Both mounts flip cabin z. A label read from the nose therefore needs its
// leftmost digit at smaller cabin x, and the reverse applies from the tail.
// Probe the centres of the two zero strokes and the vertical bar of the one.
for(const side of [-1,1]) {
  const signs=[];
  rowMarker({face(a,b,c,d,color,normal){
    signs.push({corners:[a,b,c,d],color,normal});
  }},side,0,10,'economy');
  for(const facing of [-1,1]) {
    const faces=signs.filter(f=>f.normal[2]===facing);
    const center=faces[0].corners.reduce((sum,p)=>sum+p[0],0)/4;
    const lit=faces.filter(f=>f.color===0xfff8e9);
    const horizontal=lit.filter(f=>Math.abs(f.corners[1][0]-f.corners[0][0])>.02);
    assert.equal(horizontal.length,2);
    const position=f=>(center-f.corners.reduce((sum,p)=>sum+p[0],0)/4)*facing;
    assert.ok(horizontal.every(f=>position(f)>0),'zero should be on the right');
    assert.equal(lit.filter(f=>position(f)<0).length,2,'one should be on the left');
  }
}

const marks=[];
floorGuides({face(a,b,c,d,color,normal){
  assert.ok(normal[1]>0);
  marks.push({x:(a[0]+b[0])/2,z:(a[2]+d[2])/2});
}},exits);
for(const z of exits)for(const side of [-1,1]) {
  const path=marks.filter(p=>p.x*side>.5 && Math.abs(p.z-z)<.3);
  assert.equal(path.length,2);
  assert.ok(path.some(p=>p.z<z) && path.some(p=>p.z>z),'guide each side of the cross aisle');
}
console.log('[PASS] Row 10 reads in both directions and exit strips flank every cross aisle');
