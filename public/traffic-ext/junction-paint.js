// A058_L 012-001 white junction guides and 014 keep-clear boundaries.
// The coordinates are surveyed. Width, dash length and spacing are estimates.
// Work on the same triangle grid as the national road markings.
const {abs, floor, hypot, max, min}=Math;

function edge([x,z,X,Z]) {
  const length=hypot(X-x,Z-z);
  return {x:(x+X)/2,z:(z+Z)/2,u:(X-x)/length,v:(Z-z)/length,h:length/2};
}
function near(a,b,d,pad) {
  const x=b.x-a.x,z=b.z-a.z;
  return abs(x*a.v-z*a.u)<d && abs(x*a.u+z*a.v)<a.h+pad;
}

export function junctionPaint(hd,{pos:p,detail},out,grid,cell,deckStart,bridges,pads,remove,stats,limit) {
  const stops=(hd.stops || []).filter(Boolean).map(edge);
  const boundaries=[];
  for(const row of hd.guides)if(row[4]===14) {
    const a=edge(row);
    if(a.h<4)continue;
    // The older municipal outline alone cannot retire a crossing. Require
    // an independently surveyed stop on this edge and a second approach.
    if(stops.some(b=>b.h>=2 && abs(a.u*b.u+a.v*b.v)>.96 && near(a,b,9,1)) &&
       stops.some(b=>abs(a.u*b.u+a.v*b.v)<.55 && near(a,b,36,12)))boundaries.push(a);
  }
  for(const pad of pads) {
    const {i,end,x,z,dx,dz,hw,len}=pad;
    // City SXWK crossings are always 3.6 m long. Only the worker's longer
    // extrapolated approach pads can be contradicted by this survey.
    if(len<=4 || remove.has(i) || hw<5)continue;
    const m={x:x+1.8*dx,z:z+1.8*dz};
    if(!boundaries.some(a=>abs(a.u*dz-a.v*dx)>.96 && near(a,m,10,hw*.6)))continue;
    if(hd.crossings?.some(b=>b && hypot(m.x-b[0],m.z-b[1])<hw+b[4]+4))continue;
    for(let j=i;j<=end;j++)remove.add(j);
    stats.replaced++;
  }
  const avoid=[];
  for(const pad of pads)if(!remove.has(pad.i))avoid.push([pad.x+1.8*pad.dx,pad.z+1.8*pad.dz,pad.dx,pad.dz,pad.hw,1.8]);
  for(const row of hd.crossings||[])if(row)avoid.push(row);
  for(const a of stops)avoid.push([a.x,a.z,-a.v,a.u,a.h,.25]);

  // Sample the top of overlapping ground ribbons. Unlike a clipped long
  // stripe, an individual dash can cross several arms of the junction.
  // Reject the sample if there is also a deck, or no supporting triangle.
  function surface(x,z) {
    const tris=grid.get(cell(floor(x/16),floor(z/16)));
    if(!tris)return;
    let y=-Infinity;
    for(const t of tris) {
      if(x<t.x0 || x>t.x1 || z<t.z0 || z>t.z1)continue;
      const i=3*t.a,j=3*t.b,k=3*t.f;
      const dx=x-p[i],dz=z-p[i+2],bx=p[j]-p[i],bz=p[j+2]-p[i+2];
      const fx=p[k]-p[i],fz=p[k+2]-p[i+2],det=bx*fz-bz*fx;
      if(abs(det)<1e-6)continue;
      const u=(dx*fz-dz*fx)/det,v=(bx*dz-bz*dx)/det;
      if(u<0 || v<0 || u+v>1)continue;
      if(t.a>=deckStart || t.code&8)return;
      y=max(y,p[i+1]*(1-u-v)+p[j+1]*u+p[k+1]*v);
    }
    if(y>-Infinity)return y+.022;
  }
  for(const row of hd.guides) {
    const [x,z,X,Z,code]=row;
    if(code<32 || code>=56)continue;
    const length=hypot(X-x,Z-z),ux=(X-x)/length,uz=(Z-z)/length;
    if(!(length>.2 && length<41))continue;
    const span=edge(row);
    if(!boundaries.some(a=>near(a,span,36,20)) && !stops.some(a=>near(a,span,26,18)))continue;
    for(let t=-(code-32)/10;t<length;t+=2.4) {
      const a=max(t,0),b=min(t+1,length);
      if(b-a<.12)continue;
      if(out.detail.length+4>limit)return;
      const mx=x+(a+b)*.5*ux,mz=z+(a+b)*.5*uz;
      if(bridges.some(d=>mx>d.x0-1 && mx<d.x1b+1 && mz>d.z0-1 && mz<d.z1b+1))continue;
      if(avoid.some(([u,v,dx,dz,w,h])=>abs((mx-u)*dx+(mz-v)*dz)<h+.75 &&
        abs((mx-u)*dz-(mz-v)*dx)<w+.65))continue;
      const x0=x+a*ux,z0=z+a*uz,x1=x+b*ux,z1=z+b*uz;
      const y0=surface(x0,z0),y1=surface(x1,z1),y=surface(mx,mz);
      if(!(abs(y1-y0)<.16*(b-a)+.02 && abs(y-(y0+y1)/2)<.016))continue;
      const i=detail.length+out.detail.length,dx=.075*uz,dz=-.075*ux;
      out.pos.push(x0-dx,y0,z0-dz,x0+dx,y0,z0+dz,x1-dx,y1,z1-dz,x1+dx,y1,z1+dz);
      for(let j=0;j<4;j++) {
        out.col.push(.58,.57,.54);
        out.norm.push(0,1,0);
        out.detail.push(3);
        out.uv.push(j%2,j>>1);
      }
      out.idx.push(i,i+2,i+1,i+1,i+2,i+3);
    }
  }
}
