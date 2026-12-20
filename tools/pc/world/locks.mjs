// Weave thin ribbons along the exact flow UVs the original hair shader
// uses. Adjacent triangles intersect the same isolines. Width, dye and
// lift depend on strand number, never on the animation frame.
import { BufferGeometry,Float32BufferAttribute,Mesh,MeshStandardMaterial,
  DoubleSide,Vector3 } from 'three';

export function weave(mesh,level) {
  const g=mesh.geometry,{position:p,normal:n,uv}=g.attributes;
  if (!uv || !n || mesh.isSkinnedMesh || !g.index || !mesh.material?.map?.image?.data) return;
  const texture=mesh.material.map.image;
  const density=level==='ultra'?1760:level==='full'?720:240;
  const pos=[],normals=[],colors=[],index=[];
  const dye=mesh.material.color;
  const a=new Vector3(),b=new Vector3(),na=new Vector3(),nb=new Vector3();
  const v=new Vector3(),tangent=new Vector3(),lateral=new Vector3();
  const point=(i,j,t,v,attr)=>{
    const f=(t-uv.getX(i))/(uv.getX(j)-uv.getX(i));
    v.fromBufferAttribute(attr,i).lerp(temp.fromBufferAttribute(attr,j),f);
  };
  const temp=new Vector3();
  const order=[0,1,2],joints=new Map(),span=p.count;
  const edge=new Vector3(),opposite=new Vector3(),ends=[0,0,0,0];
  // Neighbouring triangles cross the exact same strand at their common
  // edge. Reuse its two vertices and bisect the turn to avoid cracks.
  function joint(i,j,t,id,point,normal,width,lift,color,at) {
    if (uv.getX(i)===t) j=i;
    if (uv.getX(j)===t) i=j;
    const key=(id*span+i)*span+j;
    const last=joints.get(key);
    lateral.crossVectors(normal,tangent).normalize();
    if (last!==undefined) {
      edge.fromArray(pos,(last+1)*3).sub(opposite.fromArray(pos,last*3));
      const swap=edge.dot(lateral)<0?1:0;
      if (swap) lateral.negate();
      lateral.add(edge.normalize()).normalize();
      ends[at]=last+swap;
      ends[at+1]=last+1-swap;
    } else {
      ends[at]=pos.length/3;
      ends[at+1]=ends[at]+1;
      joints.set(key,ends[at]);
      colors.push(color.r,color.g,color.b,color.r,color.g,color.b);
    }
    const base=last??ends[at];
    for(let k=0;k<2;k++) {
      const sign=k*2-1,offset=3*(base+k);
      v.copy(point).addScaledVector(normal,lift).addScaledVector(lateral,sign*width).toArray(pos,offset);
      v.copy(normal).addScaledVector(lateral,sign*.44).normalize().toArray(normals,offset);
    }
  }
  for (let i=0;i<g.index.count;i+=3) {
    for(let k=0;k<3;k++) order[k]=g.index.getX(i+k);
    order.sort((x,y)=>uv.getX(x)-uv.getX(y));
    const [x,y,z]=order;
    const end=Math.ceil(uv.getX(z)*density);
    if (end-Math.ceil(uv.getX(x)*density)>density) throw Error('Invalid hair UVs');
    for(let id=Math.ceil(uv.getX(x)*density);id<end;id++) {
      const t=id/density,l=t<uv.getX(y)?x:y,r=l===x?y:z;
      if (uv.getX(l)===uv.getX(r) || uv.getX(x)===uv.getX(z)) continue;
      point(x,z,t,a,p);
      point(l,r,t,b,p);
      if (a.distanceToSquared(b)<1e-12) continue;
      point(x,z,t,na,n); na.normalize();
      point(l,r,t,nb,n); nb.normalize();
      tangent.subVectors(b,a).normalize();
      const f=Math.sin(id*38.21),h=.5+.5*Math.sin(id*9.136);
      const fly=level==='ultra' && id%23===1;
      const width=(level==='ultra'?.00021:level==='full'?.00035:.00046)*(.9+f*.26);
      const lift=.00027+.00056*h+(fly?.0027:0);
      const u=t*mesh.material.map.repeat.x;
      const grain=texture.data[4*Math.floor((u-Math.floor(u))*texture.width)]/255;
      const color=dye.clone().multiplyScalar((.6+1.05*h+.55*f)*grain+.16);
      joint(x,z,t,id,a,na,width,lift,color,0);
      joint(l,r,t,id,b,nb,width,lift,color,2);
      index.push(ends[0],ends[2],ends[1],ends[1],ends[2],ends[3]);
      if(pos.length>3000000) throw Error('Invalid strand count');
    }
  }
  if (!index.length) return;
  const out=new BufferGeometry();
  out.setAttribute('position',new Float32BufferAttribute(pos,3));
  out.setAttribute('normal',new Float32BufferAttribute(normals,3));
  out.setAttribute('color',new Float32BufferAttribute(colors,3));
  out.setIndex(index);
  const mat=new MeshStandardMaterial({vertexColors:true,roughness:.55,side:DoubleSide});
  const lines=new Mesh(out,mat);
  lines.name=mat.name='strands';
  lines.castShadow=lines.receiveShadow=true;
  mesh.add(lines);
  return lines;
}
