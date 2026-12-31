import { footprint } from './north-display-kit.js';
import { yardPaint } from './north-grain-paint.js';
import { makeCourt } from './north-grain-models.js';
import { contacts } from './north-grain-soil.js';

function index(buf){
  // KGY1. Centre (dm, cm, dm), heading in turns / 65536, two signed
  // slopes in units of 1/500 and a layout number.
  function invalid(){
    globalThis.dispatchEvent?.(new Event('koop:skew'));
    throw Error('Unreadable farmyards');
  }
  if(buf.byteLength<21||(buf.byteLength-4)%17)invalid();
  const v=new DataView(buf),cells=new Map();
  if(v.getUint32(0)!==0x4b475931)invalid();
  for(let i=4;i<buf.byteLength;i+=17){
    const x=v.getInt32(i,true)*.1,z=v.getInt32(i+8,true)*.1;
    const k=Math.floor(x/256)*8192+Math.floor(z/256);
    if(v.getUint8(i+16)>2)invalid();
    if(!cells.has(k))cells.set(k,[]);
    cells.get(k).push(i);
  }
  return (x,z)=>{
    const found=[];
    for(let i=Math.floor((x-136)/256);i<=Math.floor((x+136)/256);i++){
      for(let j=Math.floor((z-136)/256);j<=Math.floor((z+136)/256);j++){
        const group=cells.get(i*8192+j);
        if(!group)continue;
        for(const at of group){
          const u=v.getInt32(at,true)*.1,w=v.getInt32(at+8,true)*.1;
          const d=(u-x)**2+(w-z)**2;
          if(d>=136**2)continue;
          found.push({at,x:u,z:w,d,y:v.getInt32(at+4,true)*.01,
            angle:v.getUint16(at+12,true)*360/65536,
            sx:v.getInt8(at+14)/500,sz:v.getInt8(at+15)/500,kind:v.getUint8(at+16)});
        }
      }
    }
    return found.sort((a,b)=>a.d-b.d).slice(0,3);
  };
}

// Keep verticals upright. Shear the bases, the mat and the contact
// shadows onto one plane. Tilt the collision bases by the same amount.
function stand(T,scene,material,p,year){
  const {x,y,z,sx,sz,angle,kind}=p;
  const r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const seed=(Math.imul(Math.round(x*10),2654435761)^Math.imul(Math.round(z*10),67867967))>>>0;
  const flip=seed&1024?-1:1;
  const {geometry,blocks}=makeCourt(T,kind,year,seed);
  const mesh=new T.Mesh(geometry,material);
  mesh.name='KP farmyard '+kind;
  const frame=new T.Matrix4().set(c*flip,0,-s,x,(c*sx+s*sz)*flip,1,c*sz-s*sx,y,s*flip,0,c,z,0,0,0,1);
  mesh.matrixAutoUpdate=false;
  mesh.receiveShadow=true;
  mesh.matrix.copy(frame);
  mesh.matrixWorldNeedsUpdate=true;
  scene.add(mesh);
  const hits=blocks.map(([u,v,facing,w,d,top])=>{
    const a=c*u*flip-s*v,b=s*u*flip+c*v;
    const base={x:x+a,y:y+sx*a+sz*b,z:z+b,angle:angle+flip*facing};
    return footprint(base,w/2,-d/2,d/2,top);
  });
  function dispose(){
    mesh.removeFromParent();
    geometry.dispose();
  }
  return {p,frame,flip,year,hits,dispose};
}

export function grainYards({T,scene,buf,blocked}){
  let nearby=index(buf),owner,material,soil,hits=[],active=new Map();
  let px=Infinity,pz=Infinity,step=9,next=0;
  function clearHits(){
    if(hits.length)owner.removeExtra(hits);
    hits=[];owner=null;
  }
  function release(){
    soil?.dispose();soil=null;
    material?.map.dispose();
    material?.dispose();material=null;
  }
  function update(pos,collider,season){
    if(!nearby)return;
    const {x,z}=pos,now=Date.now();
    const year=p=>season?.(now,37.5665-p.z/110950,p.y)?.k||'summer';
    if(owner===collider&&(x-px)**2+(z-pz)**2<step){
      if(!active.size||now<next)return;
      next=now+500;
      let changed=false;
      for(const item of active.values())if(item.year!==year(item.p))changed=true;
      if(!changed)return;
    }
    const same=owner===collider;
    clearHits();
    owner=collider;
    px=x;pz=z;next=now+500;step=9;
    const visible=new Map();
    for(const p of nearby(x,z)){
      const prev=same&&active.get(p.at);
      const local=p.d<3.2**2;
      // Never spawn a sheaf under the player or trap their feet when
      // loose grain becomes a stack of full sacks at season change.
      if(local&&!prev){step=.36;continue;}
      if(blocked(p.x,p.z,2.65)||Number.isFinite(collider.roadAt?.(p.x,p.z))||
        collider.push?.({x:p.x,z:p.z},2.38,p.y+.4))continue;
      const k=year(p);
      let item;
      if(prev&&(prev.year===k||local)){
        item=prev;
        active.delete(p.at);
        if(local&&prev.year!==k)step=.36;
      }else{
        material??=new T.MeshLambertMaterial({map:yardPaint(T),alphaTest:.45,side:T.DoubleSide,vertexColors:true});
        item=stand(T,scene,material,p,k);
      }
      visible.set(p.at,item);
      hits.push(...item.hits);
    }
    for(const item of active.values())item.dispose();
    active=visible;
    if(!active.size){release();return;}
    if(hits.length)owner.addExtra(hits);
    soil??=contacts(T,scene);
    soil.fill(active);
  }
  function dispose(){
    nearby=null;clearHits();
    for(const item of active.values())item.dispose();
    active.clear();release();
  }
  return {update,dispose};
}
