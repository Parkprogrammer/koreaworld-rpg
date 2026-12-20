// A4 footways can be central bus platforms, traffic islands or ordinary
// sidewalks. Keep a platform only when ground A2 lanes on both sides
// and a measured 501 pair establish its position and direction.
import {grid,path,spread} from './bus-medians.mjs';
const {abs,min,max,ceil,hypot}=Math;

// Sample across the longest chord. Reject holes and concave sections
// with more than one occupied interval along a transverse line.
function sections(p) {
  let far=0,u,v,start;
  for(let i=0;i<p.length;i++)for(let j=i+1;j<p.length;j++) {
    const x=p[j][0]-p[i][0],z=p[j][1]-p[i][1],d=x*x+z*z;
    if(d>far){far=d;start=p[i];u=x;v=z;}
  }
  const len=Math.sqrt(far);
  if(len<1200 || len>16500)return;
  u/=len;v/=len;
  const [a,b]=start,n=ceil(len/150);
  const poly=p.map(([x,z,h])=>[(x-a)*u+(z-b)*v,(z-b)*u-(x-a)*v,h]);
  const rows=[];
  let sum=0;
  for(let k=0;k<=n;k++) {
    const t=3+(len-6)*k/n,cuts=[];
    for(let i=1;i<p.length;i++) {
      const [x,z,h]=poly[i-1],[X,Z,H]=poly[i];
      if((x>t)===(X>t))continue;
      const f=(t-x)/(X-x);
      cuts.push([z+f*(Z-z),h+f*(H-h)]);
    }
    if(cuts.length!==2)return;
    cuts.sort((a,b)=>a[0]-b[0]);
    const [[l,y],[r,Y]]=cuts,side=(l+r)/2;
    if(r-l>690)return;
    sum+=r-l;
    rows.push([a+t*u-v*side,b+t*v+u*side,(y+Y)/2,(r-l)/2]);
  }
  const w=sum/rows.length;
  if(w>=110 && w<=550 && len>=w*4)return {rows,u,v};
}

function fit({u,v,rows},axes,lanes) {
  let balance=0;
  for(const [x,z,h,r] of rows) {
    const a=[],b=[],bus=[];
    function hit(s) {
      const dot=u*s.u+v*s.v;
      if(abs(dot)<.94)return;
      const t=((x-s.x)*u+(z-s.z)*v)/dot;
      if(t<-.3 || t>s.len+.3 || abs(h-s.h-s.w*t)>65)return;
      return (s.z+t*s.v-z)*u-(s.x+t*s.u-x)*v;
    }
    for(const s of axes.at(x,z)) {
      const d=hit(s);
      if(abs(d)-r>=245 && abs(d)-r<=555)a.push(d);
    }
    for(const s of lanes.at(x,z)) {
      const t=min(s.len,max(0,(x-s.x)*s.u+(z-s.z)*s.v));
      if(abs(h-s.h-s.w*t)<=65 && hypot(x-s.x-s.u*t,z-s.z-s.v*t)<r+100)return;
      const d=hit(s),side=s.u*u+s.v*v>0?1:-1;
      if(abs(d)-r<106)return;
      if(!(abs(d)-r<=305))continue;
      if(s.type==='4' && d*side<0)bus.push({d,side,date:s.date});
      if(s.type==='6' && d*side>0)b.push({side,date:s.date});
    }
    // The axis is further inboard than the dedicated lane. A second
    // lane outside the footway must run in the same direction.
    const lane=bus.find(({d,side,date})=>date &&
      b.some(t=>side===t.side && date===t.date) &&
      a.some(q=>(d-q)*side>=110 && (d-q)*side<=310));
    if(lane)balance+=lane.side;
  }
  if(abs(balance)<.6*rows.length)return;
  if(balance<0){rows.reverse();u=-u;v=-v;}
  return rows.map(([x,z,,r])=>[x+v*r,z-u*r,x-v*r,z+u*r]);
}

export function busPlatforms(scan,runs) {
  const axes=grid(),lanes=grid(),near=grid(),candidates=[];
  for(const run of runs) {
    let distance=0,prev;
    const p=run.map(([x,z,,,,,h])=>{
      if(prev)distance+=hypot(x-prev[0],z-prev[1]);
      return prev=[x,z,h,distance];
    });
    spread(axes,p,950);
  }
  scan('A4',(bounds,[id,type],parts)=>{
    const [x,z,X,Z]=bounds;
    if(type!=='3' || parts.length!==1 || parts[0].length!==1 ||
      max(X-x,Z-z)>16500 || max(X-x,Z-z)<845 || parts[0][0].length>1350 ||
      !axes.nearby(bounds,0))return;
    const profile=sections(path(parts[0][0]));
    if(profile) {
      candidates.push({id,profile});
      near.add(bounds,510,true);
    }
  });
  scan('A2',(bounds,props,parts)=>{
    if(props[8]!=='1' || !near.nearby(bounds,0))return;
    const info={type:props[10],date:props.at(-1)};
    for(const line of parts)spread(lanes,path(line),720,info);
  });
  const result=[];
  for(const {id,profile} of candidates) {
    const p=fit(profile,axes,lanes);
    if(p)result.push({id,p});
  }
  return result;
}
