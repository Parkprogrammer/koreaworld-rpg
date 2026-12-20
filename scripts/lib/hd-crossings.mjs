// B3 measurements are in centimetres in survey-3d. Rebuild the rectangle
// from the ring just as build-hd-roads does, keeping the height range,
// survey date and polygon fill ratio to distinguish neighbouring facilities.
const {min,max,abs,hypot,floor}=Math;
function rectangle(path,date) {
  const pts=[];
  let lo=Infinity,hi=-Infinity,area=0;
  for(let i=0,x=0,z=0,h=0;i<path.length;i+=3) {
    area+=x*path[i+1]-z*path[i];
    x+=path[i];z+=path[i+1];h+=path[i+2];
    lo=min(lo,h);
    hi=max(hi,h);
    pts.push([x,z]);
  }
  let best=Infinity,box;
  for(let i=1;i<pts.length;i++) {
    const [x,z]=pts[i-1],dx=pts[i][0]-x,dz=pts[i][1]-z,d=hypot(dx,dz);
    if(d<25)continue;
    let u=dx/d,v=dz/d,n=Infinity,s=-Infinity,l=Infinity,r=-Infinity;
    for(const [a,b] of pts) {
      const t=(a-x)*u+(b-z)*v,q=(b-z)*u-(a-x)*v;
      n=min(n,t);s=max(s,t);l=min(l,q);r=max(r,q);
    }
    const w=r-l,h=s-n;
    if(w*h>=best)continue;
    best=w*h;
    const X=x+(n+s)*u/2-(l+r)*v/2,Z=z+(n+s)*v/2+(l+r)*u/2;
    if(w<h)[u,v]=[-v,u];
    box={x:X,z:Z,u,v,w:max(w,h)/2,h:min(w,h)/2,y:(lo+hi)/2,date};
  }
  if(box && abs(area)>=1.64*best && box.w>200 && box.w<3200 && hi-lo<60+.22*box.w)return box;
}

// Match a 534 bicycle crossing to an adjacent 5321 pedestrian band from
// the same survey. Return a pair only if the walking route is unambiguous.
// The two polygons can belong to different tiles.
export function bicycleCrossings(scan) {
  const bikes=[],walks=new Map(),cell=(x,z)=>floor(x/1200)*1e6+floor(z/1200);
  scan('B3',(_,[,kind,type,,date],parts)=>{
    if(type!=='5' || !(+date>20000000) || kind!=='5321' && kind!=='534')return;
    for(const [ring] of parts) {
      if(!ring?.length)continue;
      const a=rectangle(ring,date);
      if(!a)continue;
      if(kind==='534') {
        if(a.h>=44 && a.h<=190 && a.w>=2*a.h)bikes.push(a);
      } else {
        const id=cell(a.x,a.z);
        if(!walks.has(id))walks.set(id,[]);
        walks.get(id).push(a);
      }
    }
  });
  const result=[],used=new Set();
  check:for(const a of bikes) {
    let anchor;
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++) {
      const near=walks.get(cell(a.x+1200*i,a.z+1200*j));
      if(!near)continue;
      for(const b of near) {
        const dx=a.x-b.x,dz=a.z-b.z,dot=abs(a.u*b.u+a.v*b.v);
        if(dot<=.95 || abs(a.y-b.y)>=125)continue;
        const offset=abs(dx*a.v-dz*a.u),gap=abs(dx*a.u+dz*a.v)-a.h-b.h;
        if(gap< -38 && offset<a.w)continue check;
        if(a.date!==b.date || abs(a.y-b.y)>=60 || dot<=.996 || abs(gap)>=65 ||
          offset>=min(200,.26*a.w) || abs(a.w-b.w)>=max(120,.23*a.w))continue;
        if(anchor)continue check;
        anchor=b;
      }
    }
    if(anchor && !used.has(anchor)) {
      used.add(anchor);
      result.push([a,anchor]);
    }
  }
  return result;
}
