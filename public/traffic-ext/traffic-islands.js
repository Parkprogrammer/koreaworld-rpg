// Estimated safety areas. Only use a closed, independently verified box,
// a turning road and a corresponding A2 movement. A box on an ordinary
// four-way intersection does not imply the presence of a painted island.
const {abs,hypot,min,max,ceil}=Math;

// The small paved gore between a through lane and a ramp follows the
// measured heights at its two edges. The chevrons are a material pattern,
// so long merges do not spend a separate set of vertices on each stripe.
export function noses(areas,{out,base,limit,surface,occupied,nearDeck}) {
  for(const [,,,,points] of areas) {
    const rows=[];
    for(const [x,z,X,Z,w,d] of points) {
      const a=surface(x,z,true),b=surface(X,Z,true);
      const row=rows.at(-1);
      if(a==null || b==null || !(abs(a-b)<.075*w+.07) || row && (abs(a-row[1])>.24 || abs(b-row[4])>.24) ||
         occupied((x+X)/2,(z+Z)/2,w/2+.6) || nearDeck(x,z,w+1))break;
      rows.push([x,a,z,X,b,Z,w*.5,d]);
    }
    if(!rows.length || rows.at(-1)[7]<5 || rows.at(-1)[6]<.82 || out.detail.length+2*rows.length>limit)continue;
    const [x,,z,X,,Z]=rows[0];
    const flip=(X-x)*(rows[1][2]-z)-(Z-z)*(rows[1][0]-x)>0;
    for(let k=0;k<rows.length;k++) {
      const [x,a,z,X,b,Z,w,d]=rows[k],i=base+out.detail.length;
      out.pos.push(x,a,z,X,b,Z);
      out.col.push(.05,w,.06,.05,w,.06);
      out.norm.push(0,1,0,0,1,0);
      out.uv.push(-w,d,w,d);
      out.detail.push(8,8);
      if(k) {
        if(flip)out.idx.push(i-2,i,i-1,i-1,i,i+1);
        else out.idx.push(i-2,i-1,i,i-1,i+1,i);
      }
    }
  }
}

export function corners(hd,ring,sides,inward,{out,base,limit,surface,occupied,nearDeck}) {
  if(!hd.slips || !hd.movements?.length)return;
  for(let i=0;i<4;i++) {
    const a=sides[i],b=sides[i+3&3];
    if(min(a.h,b.h)<9 || abs(a.u*b.u+a.v*b.v)>.21)continue;
    const ux=-a.u,uz=-a.v,vx=b.u,vz=b.v,det=ux*vz-uz*vx;
    const x=ring[i][0]+3.5*(ux+vx),z=ring[i][1]+3.5*(uz+vz);
    if(nearDeck(x,z,12))continue;
    let route=Infinity,link=Infinity;
    const paths=[];
    function observe(X,Z,Y,W,mode) {
      if(abs(X-x)>75 || abs(Z-z)>75)return;
      const s=((X-x)*vz-(Z-z)*vx)/det,t=((Z-z)*ux-(X-x)*uz)/det;
      const dx=Y-X,dz=W-Z,ds=(dx*vz-dz*vx)/det,dt=(dz*ux-dx*uz)/det;
      const dd=ds*ds+dt*dt;
      if(!(dd>.01))return;
      if(mode)paths.push([s,t,ds,dt,dd]);
      if(mode>1 || ds*dt>-.23*dd)return;
      const k=max(0,min(1,(t-s)/(ds-dt)));
      const u=s+ds*k,v=t+dt*k;
      if(min(u,v)<1.2 || abs(u-v)>4 || u+v>28)return;
      if(mode)link=min(link,u+v);
      else route=min(route,u+v);
    }
    for(const p of hd.slips)for(let j=1;j<p.length;j++)observe(...p[j-1],...p[j],0);
    if(!Number.isFinite(route))continue;
    for(const row of hd.movements)observe(row[0],row[1],row[2],row[3],row[4]===1?1:2);
    if(!(abs(link-route)<6))continue;
    const size=min(13,min(link,route)-3.8);
    if(size<3.6)continue;
    const n=ceil(size/1.3),points=[],idx=[],blocked=[];
    if(out.detail.length+(n+1)*(n+2)/2>limit)continue;
    // All three borders must sit on connected paving at the same level.
    // A curved slip can leave a triangular hole *inside* those borders.
    const first=base+out.detail.length;
    const triangle=(a,b,c)=>inward>0?idx.push(a,c,b):idx.push(a,b,c);
    build:for(let k=0;k<=n;k++)for(let j=0;j<=n-k;j++) {
      const u=size*k/n,v=size*j/n,X=x+ux*u+vx*v,Z=z+uz*u+vz*v;
      if(occupied(X,Z,.9))blocked.push([u,v]);
      for(const [s,t,ds,dt,dd] of paths) {
        const f=max(0,min(1,((u-s)*ds+(v-t)*dt)/dd));
        if((s+ds*f-u)**2+(t+dt*f-v)**2<3.61)break build;
      }
      let y=surface(X,Z);
      if(y===undefined && j && k && j+k<n) {
        // Do not extrapolate or bridge gaps outside the island. Require
        // support on both axes and matching slopes across the opening.
        const a=points[points.length-j][1],b=surface(x+ux*u+vx*(size-u),z+uz*u+vz*(size-u));
        const c=points[j][1],d=surface(x+ux*(size-v)+vx*v,z+uz*(size-v)+vz*v);
        if(b==null || d==null || abs(a-b)>.08*(size-u)+.1 || abs(c-d)>.08*(size-v)+.1)break build;
        const lo=a+(b-a)*v/(size-u),hi=c+(d-c)*u/(size-v);
        if(abs(lo-hi)>.24)break build;
        y=(lo+hi)/2;
      }
      if(y==null || j && abs(points.at(-1)[1]-y)>.24 ||
          k && abs(points[points.length-(n+2-k)][1]-y)>.24)break build;
      const q=first+points.length;
      if(j<n-k) {
        triangle(q,q+n-k+1,q+1);
        if(j<n-k-1)triangle(q+1,q+n-k+1,q+n-k+2);
      }
      points.push([X,y,Z,u,v]);
    }
    if(points.length!==(n+1)*(n+2)/2)continue;
    // Keep the same diagonal and shrink away from the end of a stop bar.
    // Exclude the painted triangle if no small inset clears every stop.
    const step=size/n;
    const safe=[[0,0],[step,0],[0,step],[step,step],[2*step,0],[0,2*step]].find(
      ([a,b])=>size-a-b>=3.6 && !blocked.some(([u,v])=>u>=a && v>=b));
    if(!safe)continue;
    const [a0,b0]=safe;
    for(const [x,y,z,u,v] of points) {
      out.pos.push(x,y,z);
      out.col.push(size-a0-b0,.44,.04);
      out.norm.push(0,1,0);
      out.uv.push(u-a0,v-b0);
      out.detail.push(7);
    }
    out.idx.push(...idx);
  }
}
