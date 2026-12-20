// Weave thin ribbons along the exact flow UVs the original hair shader
// uses. Adjacent triangles intersect the same isolines. Width, dye and
// lift depend on strand number, never on the animation frame.
import { BufferGeometry,Float32BufferAttribute,Mesh,MeshStandardMaterial,
  DoubleSide,Vector3 } from 'three';

export function weave(mesh,level) {
  const g=mesh.geometry,{position:p,normal:n,uv}=g.attributes;
  if (!uv || !n || mesh.isSkinnedMesh || !g.index || !mesh.material?.map?.image?.data) return;
  const texture=mesh.material.map.image;
  const density=level==='ultra'?1760:720;
  const pos=[],normals=[],colors=[],index=[];
  const dye=mesh.material.color;
  const a=new Vector3(),b=new Vector3(),na=new Vector3(),nb=new Vector3();
  const v=new Vector3(),tangent=new Vector3(),lateral=new Vector3();
  const point=(i,j,t,v,attr)=>{
    const f=(t-uv.getX(i))/(uv.getX(j)-uv.getX(i));
    v.fromBufferAttribute(attr,i).lerp(temp.fromBufferAttribute(attr,j),f);
  };
  const temp=new Vector3();
  const order=[0,1,2];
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
      const width=(level==='ultra'?.00021:.00035)*(.9+f*.26);
      const lift=.00027+.00056*h+(fly?.0027:0);
      const u=t*mesh.material.map.repeat.x;
      const grain=texture.data[4*Math.floor((u-Math.floor(u))*texture.width)]/255;
      const color=dye.clone().multiplyScalar((.6+1.05*h+.55*f)*grain+.16);
      const base=pos.length/3;
      for(const corner of [0,1]) {
        const normal=corner?nb:na;
        lateral.crossVectors(normal,tangent).normalize();
        for(const sign of [-1,1]) {
          v.copy(corner?b:a).addScaledVector(normal,lift).addScaledVector(lateral,sign*width);
          pos.push(v.x,v.y,v.z);
          v.copy(normal).addScaledVector(lateral,sign*.44).normalize();
          normals.push(v.x,v.y,v.z);
          colors.push(color.r,color.g,color.b);
        }
      }
      index.push(base,base+2,base+1,base+1,base+2,base+3);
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
