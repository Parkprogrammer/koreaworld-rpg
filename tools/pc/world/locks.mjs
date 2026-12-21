// Weave thin ribbons along the exact flow UVs the original hair shader
// uses. Adjacent triangles intersect the same isolines. Width, dye and
// lift depend on strand number, never on the animation frame.
import { BufferGeometry,Float32BufferAttribute,Mesh,MeshStandardMaterial,
  DoubleSide,Vector3 } from 'three';

// Subdivide the original rigid lock once. UV seams share their curve in
// space but retain separate dye and direction coordinates. The three
// millimetre bound protects the eye line, ears and hat fit.
export function comb(mesh) {
  const g=mesh.geometry,{position:p,uv}=g.attributes;
  if (mesh.isSkinnedMesh || !uv || !g.index || !mesh.material?.map?.image?.data || p.count>8000) return;
  const slots=new Map(),points=[],ids=[],near=[],edgeMap=new Map();
  const coords=[],indices=[],lookup=new Map();
  for(let i=0;i<p.count;i++) {
    const v=new Vector3().fromBufferAttribute(p,i);
    const key=v.toArray().map(x=>Math.round(50000*x)).join(',');
    if (!slots.has(key)) {
      slots.set(key,points.length);
      points.push(v);near.push(new Set());
    }
    ids.push(slots.get(key));
    coords.push(uv.getX(i),uv.getY(i));
  }
  const base=points.length;
  const pair=(a,b,n)=>Math.min(a,b)*n+Math.max(a,b);
  function middle(i,j,k) {
    const a=ids[i],b=ids[j],c=ids[k],edge=pair(a,b,base);
    let row=edgeMap.get(edge);
    if (!row) {
      row={a,b,far:[],id:base+edgeMap.size};
      edgeMap.set(edge,row);
      near[a].add(b);near[b].add(a);
    }
    row.far.push(c);
    const key=pair(i,j,p.count);
    if (!lookup.has(key)) {
      lookup.set(key,ids.length);
      ids.push(row.id);
      coords.push(.5*(uv.getX(i)+uv.getX(j)),.5*(uv.getY(i)+uv.getY(j)));
    }
    return lookup.get(key);
  }
  for(let i=0;i<g.index.count;i+=3) {
    const a=g.index.getX(i),b=g.index.getX(i+1),c=g.index.getX(i+2);
    const ab=middle(a,b,c),bc=middle(b,c,a),ca=middle(c,a,b);
    indices.push(a,ab,ca,ab,b,bc,bc,c,ca,ca,ab,bc);
  }
  const limit=(v,d)=>v.clone().add(d.clampLength(0,.003));
  const pin=near.map(()=>[]),next=[];
  for(const {a,b,far,id} of edgeMap.values()) {
    const centre=points[a].clone().lerp(points[b],.5);
    if (far.length!==2) {
      pin[a].push(b);pin[b].push(a);
      next[id]=centre;
    } else {
      const d=points[far[0]].clone().add(points[far[1]]).addScaledVector(centre,-2);
      next[id]=limit(centre,d.multiplyScalar(1/8));
    }
  }
  for(let i=0;i<base;i++) {
    const ring=pin[i].length?pin[i]:Array.from(near[i]),v=points[i];
    if (ring.length<2) {next[i]=v;continue;}
    const d=new Vector3();
    for(const j of ring) d.add(points[j]);
    d.addScaledVector(v,-ring.length);
    next[i]=limit(v,d.multiplyScalar((ring.length===2?.25:.375)/ring.length));
  }
  const pos=new Float32Array(ids.length*3);
  ids.forEach((id,i)=>next[id].toArray(pos,i*3));
  const out=new BufferGeometry();
  out.setAttribute('position',new Float32BufferAttribute(pos,3));
  out.setAttribute('uv',new Float32BufferAttribute(coords,2));
  out.setIndex(indices);
  out.computeVertexNormals();
  const normal=out.attributes.normal,temp=new Vector3(),sum=next.map(()=>new Vector3());
  ids.forEach((id,i)=>sum[id].add(temp.fromBufferAttribute(normal,i)));
  ids.forEach((id,i)=>sum[id].normalize().toArray(normal.array,i*3));
  mesh.geometry=out;
}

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
