import {motorwayBounds} from './carriageway.js';

// An address centreline represents two directions. A slip joining it on
// the right is not an intersection across both carriageways. Apply this
// to the graph itself so buses, cars and pathfinding see the same turns.
const {abs,max,min,hypot,ceil,round}=Math;
const dot=(a,b)=>a.dx1*b.dx0+a.dz1*b.dz0;
const right=(a,b)=>a.dx1*b.dz0-a.dz1*b.dx0;

// The mapped ramp starts on the main centreline. The driven path starts
// at the OUTER lane and stays there until the asphalt actually diverges.
// Ease into the surveyed ramp over a lane width in the lateral direction.
export function kerbPath(p,end,through,width) {
  const step=end?-2:2,i0=end?p.length-2:0,x=p[i0],z=p[i0+1];
  const u=end?through.dx0:through.dx1,v=end?through.dz0:through.dz1;
  const offset=width*.5*(1-.5/max(1,min(4,round(width/6.8))));
  const q=[x-v*offset,z+u*offset];
  let d=0,free=false;
  for(let i=i0+step;i>=0 && i<p.length;i+=step) {
    const a=p[i-step],b=p[i-step+1],dx=p[i]-a,dz=p[i+1]-b,L=hypot(dx,dz);
    if(free){q.push(p[i],p[i+1]);continue;}
    const n=max(1,ceil(min(L,105)/3));
    for(let j=1;j<=n;j++) {
      const s=j/n,X=a+dx*s,Z=b+dz*s,lateral=(Z-z)*u-(X-x)*v;
      const gap=offset-lateral;
      if(gap<=-2.6) {free=true;q.push(p[i],p[i+1]);break;}
      if(d+s*L>105 || lateral<-.3 || (dx*u+dz*v)*(end?-1:1)<L*.52)return;
      const shift=gap>=2.6?gap:(gap+2.6)**2/10.4;
      q.push(X-v*shift,Z+u*shift);
    }
    d+=L;
  }
  if(!free)return;
  const out=new Float32Array(q.length);
  for(let i=0;i<q.length;i+=2) {
    const j=end?q.length-2-i:i;
    out[j]=q[i];out[j+1]=q[i+1];
  }
  return out;
}

export function connectRamps(roads,nodes,edges,mkEdge) {
  const incoming=new Map();
  for(const e of edges)if(nodes[e.v].routed) {
    const road=roads[e.ri];
    if(road?.routed && e.ow && e.c<=1)motorwayBounds(e,road.taper);
    if(!incoming.has(e.v))incoming.set(e.v,[]);
    incoming.get(e.v).push(e);
  }
  for(const [k,ins] of incoming) {
    const node=nodes[k],outs=node[3].map(i=>edges[i]);
    const controlled=e=>roads[e.ri]?.routed;
    if(ins.length+outs.length!==5)continue;
    const slips=ins.concat(outs).filter(controlled);
    const ramp=slips[0];
    if(slips.length!==1 || !ramp.ow || ramp.c!==1 || ramp.w>9)continue;
    const end=ramp.v===k;
    const before=ins.filter(e=>e!==ramp),after=outs.filter(e=>e!==ramp);
    if(before.length!==2 || after.length!==2 ||
       before.concat(after).some(e=>e.ow || e.sep || e.c>2 || e.w<max(10,1.55*ramp.w)))continue;
    // Use directions, not the neighbour's node ID. Its other end may
    // already have been split into the two directions of a preceding exit.
    const a=before.find(e=>end?e.dx1*ramp.dx1+e.dz1*ramp.dz1>.54:dot(e,ramp)>.54);
    if(!a)continue;
    const b=after.find(e=>dot(a,e)>.95);
    if(!b || dot(a,b)<.95 || abs(a.w-b.w)>1.5 ||
       (end?dot(ramp,b)<.54 || right(ramp,b)<-.035:right(a,ramp)<-.035))continue;
    // Leave through traffic on one side completely isolated from the
    // other side, even when the caller is planning a new route from scratch.
    const id=nodes.length,other=before.find(e=>e!==a),opposite=after.find(e=>e!==b);
    if(dot(other,opposite)<.95 || dot(other,b)>-.95 || dot(a,opposite)>-.95)continue;
    other.v=opposite.u=id;
    nodes.push([node[0],node[1],node[2],[opposite.id],-1,id]);
    node[3]=node[3].filter(i=>i!==opposite.id);
    if(end)ramp.krMerge=b;
    else a.krExit=ramp;
    if(roads[ramp.ri].ys || ramp.w>6)continue;
    const p=kerbPath(ramp.pts,end,end?b:a,min(a.w,b.w));
    if(!p)continue;
    const fitted=mkEdge(ramp.id,ramp.u,ramp.v,ramp.c,ramp.w,p);
    if(!fitted)continue;
    for(const key of ['pts','cumLen','L','mx','mz','dx0','dz0','dx1','dz1'])ramp[key]=fitted[key];
    ramp.fitted=1;
  }
}
