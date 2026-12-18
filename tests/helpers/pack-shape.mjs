import { Box3, Ray, Vector3 } from 'three';
import assert from 'node:assert/strict';

// A real carry loop has daylight under the top webbing. Test the
// rear-facing surface on the posed outfit and the rigid crowd mesh.
// Infer the axes from the back panel colour, not the order of triangles.
export function checkPack(g, label, ids, matrix) {
  const {position:p,color:c} = g.attributes;
  const vertices = [], body = new Box3(), faces = [], ix = g.index?.array || Array.from({length:p.count},(_,i) => i);
  const anchor = ids ? Math.min(...ids) : 0;
  const dye = new Vector3().fromBufferAttribute(c,anchor), sample = new Vector3();
  for(let j=0;j<p.count;j++) if(!ids || ids.has(j)){
    const v = vertices[j] = new Vector3().fromBufferAttribute(p,j);
    if(matrix)v.applyMatrix4(matrix);
    if(sample.fromBufferAttribute(c,j).equals(dye))body.expandByPoint(v);
  }
  for(let k=0;k<ix.length;k+=3){
    const a=vertices[ix[k]], b=vertices[ix[k+1]], d=vertices[ix[k+2]];
    if(a)faces.push([a,b,d]);
  }
  const mid=body.getCenter(new Vector3()), size=body.getSize(new Vector3());
  const ray=new Ray(new Vector3(),new Vector3(0,0,1));
  let aperture=0, webbing=false;
  function cut(x,y){
    ray.origin.set(mid.x+x*size.x,body.max.y+y*size.y,mid.z-1);
    return faces.some(([a,b,c])=>ray.intersectTriangle(a,b,c,true,sample));
  }
  for(let i=0;i<=24;i++){
    const y=i/120;
    const center=cut(0,y), left=cut(-.04,y), right=cut(.04,y);
    if(!center && !left && !right && [-1,1].every(s=>[.1,.13,.16,.19].some(x=>cut(s*x,y)))) aperture++;
    if(aperture>=2 && center && left && right)webbing=true;
  }
  assert.ok(webbing,label+' missing open backpack handle');
}
