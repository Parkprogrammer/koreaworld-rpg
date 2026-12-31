import {parts} from './parts.js';
const hire=(...args)=>import('./caretaker.js').then(m=>m.caretaker(...args));
// Door steps are visual boxes, absent from the terrain collision query.
// Check the full width, including rails and stairs along the next storefront.
function obstructed(runs,x,z){
  if(!runs)return false;
  for(const [cx,cz,first,last,rx,rz,left,right] of runs){
    if(first>=last)continue; // fitted sill replaced this step
    const dx=x-cx,dz=z-cz,t=dx*rx+dz*rz;
    if(Math.abs(dx*rz-dz*rx)<.55 && t>left-.45 && t<right+.45)return true;
  }
  return false;
}
export function shops(c,make=hire,key='shopLandings',lane=0){
  const shovel=parts(c,4),paths=[];
  const estate=key==='estateEntries';
  // In estate-gates.doorParts the glass is 1.57 m out from the wall.
  const offset=estate?1.58:0;
  function ground(d,x,z,along){
    const h=c.g.surfaceAt(x,z,d.y,1);
    return estate && along+offset<=d.end ? Math.max(d.y+.05,h) : h;
  }
  let job,next=0,steps;
  function stop(){job?.actor?.dispose();job=null;}
  return {update(dt){
    shovel.reset();
    if(!estate && steps!==c.scene.userData.shopStepRuns){
      steps=c.scene.userData.shopStepRuns;
      if(job&&obstructed(steps,job.x,job.z)){
        if(job.path)paths.splice(paths.indexOf(job.path),1);
        stop();
      }
    }
    if(c.time>=next){
      next=c.time+2;
      const doors=c.scene.userData[key]||[];
      if(job&&(!doors.includes(job.d)||Math.hypot(job.x-c.p.x,job.z-c.p.z)>23))stop();
      if(!job&&c.cover>.23){
        for(const d of doors){
          const {nx:u,nz:v,y}=d,x=d.x+lane*v+offset*u,z=d.z-lane*u+offset*v;
          if(!(Math.hypot(x-c.p.x,y-c.p.y,z-c.p.z)<18)||paths.some(p=>p.x===x&&p.z===z&&c.burial-p.b<65))continue;
          if(obstructed(steps,x,z))continue;
          if(estate && d.end<offset+2.13 && c.g.streamer.collider.kindAt?.(x+2.13*u,z+2.13*v)===1)continue;
          const task=job={d,x,z,y,u,v};
          make(key+lane,()=>job===task).then(actor=>{
            if(job!==task)return actor?.dispose();
            if(!actor)return stop();
            task.actor=actor;task.start=c.time;c.scene.add(actor.obj);
          }).catch(()=>{if(job===task)stop();});
          break;
        }
      }
    }
    if(!job?.actor)return;
    const {actor,start,x,y,z,u,v}=job,t=c.time-start;
    if(t>=6||c.cover<.12)return stop();
    const a=(t%2)/2,k=.5-.5*Math.cos(a*Math.PI*2),lift=Math.max(0,-Math.sin(2*Math.PI*a));
    const r=.74+.28*k,X=x+u*r,Z=z+v*r,Y=ground(job.d,X,Z,r);
    if(!(Math.abs(Y-y)<.7))return stop();
    const yaw=Math.atan2(u,v),h=.93-.11*k+.15*lift,l=.29+.3*k;
    actor.obj.position.set(X,Y,Z);actor.obj.rotation.y=yaw;
    const visible=actor.push(dt,h,l,lift)!==false;
    const put=(b,q,w,H,D,color,pitch=0)=>visible&&shovel.put(X+b*u,Y+q,Z+b*v,w,H,D,yaw,color,pitch);
    const tip=l+.52,base=ground(job.d,X+u*tip,Z+v*tip,r+tip);
    if(!(Math.abs(base-Y)<.35))return stop();
    const H=base-Y+.095+.32*lift;
    put(l,h,.51,.038,.038,0x292f32);
    put(l+.26,(h+H)/2,.036,Math.hypot(h-H,.52),.036,0xb1a387,-Math.atan2(.52,h-H));
    put(tip,H,.78,.2,.05,0xae3c16,-.38);
    put(tip+.12,H-.08,.79,.025,.22,0x677478);
    if(!job.path){
      if(paths.length>=12)paths.shift();
      paths.push(job.path={x,y,z,u,v,b:c.burial,end:0});
    }
    job.path.end=Math.max(job.path.end,r+tip);
    if(visible&&lift)for(let i=-3;i<=3;i++){
      const e=r+tip+1.3*(a-.5);
      c.fx.add(x+u*e+v*i*.091,base+.09+lift*.48,z+v*e-u*i*.091,.09,.065,.11);
    }
  },sample(s,x,y,z){
    for(const p of paths){
      const a=x-p.x,b=z-p.z,r=a*p.u+b*p.v;
      if(r>.38&&r<p.end&&Math.abs(y-p.y)<.8&&Math.abs(a*p.v-b*p.u)<.43&&c.burial-p.b<65){
        s.clean=true;s.ice=false;s.wet=.6;s.snow=Math.min(s.snow||0,(c.burial-p.b)/65);
      }
    }
  },dispose(){stop();shovel.dispose();}};
}
