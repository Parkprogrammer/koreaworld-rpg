// B3 bicycle crossings (534) run beside a specific pedestrian band
// (5321). Snap to its heading only after that band reached the mesh.
// An unplaced band, changed road or moved crossing leaves no red trace.
const {abs,hypot,min,sign}=Math;
function overlap(a,b) {
  const dx=a.x-b.x,dz=a.z-b.z,d=abs(a.u*b.u+a.v*b.v),s=abs(a.u*b.v-a.v*b.u);
  return abs(dx*a.u+dz*a.v)<a.h+d*b.h+s*b.w &&
    abs(dx*a.v-dz*a.u)<a.w+d*b.w+s*b.h &&
    abs(dx*b.u+dz*b.v)<b.h+d*a.h+s*a.w &&
    abs(dx*b.v-dz*b.u)<b.w+d*a.w+s*a.h;
}
export function cycleStrips(hd,bands,paint) {
  const avoid=bands.slice();
  for(const bar of hd.stops||[]) {
    if(!bar)continue;
    const [x,z,X,Z]=bar,len=hypot(x-X,z-Z);
    if(len>1)avoid.push({x:(x+X)/2,z:(z+Z)/2,u:(z-Z)/len,v:(X-x)/len,w:len/2,h:.25});
  }
  for(const [x,z,U,V,w,h,X,Z] of hd.survey.bikes) {
    const b=bands.find(a=>hypot(X-a.x,Z-a.z)<.14);
    if(!b || abs(w-b.w)>1.3+.23*w || abs(U*b.u+V*b.v)<.995)continue;
    const {u,v}=b,dx=x-b.x,dz=z-b.z,t=u*dx+v*dz;
    if(abs(t)<.1 || abs(abs(t)-h-b.h)>.77 || abs(v*dx-u*dz)>min(2.2,.3*w))continue;
    // The fitted rectangles may overlap slightly on a skew kerb.
    // Trim only the inner edge. Do not move the surveyed outer edge.
    const depth=min(h,(abs(t)+h-b.h-.04)/2);
    if(depth<.4 || depth<h*.7)continue;
    const pad=sign(t)*(h-depth);
    const a={x:x+pad*u,z:z+pad*v,u,v,w,h:depth};
    if(avoid.some(q=>overlap(a,q)))continue;
    if(paint(a.x,a.z,u,v,w,depth,b))avoid.push(a);
  }
}
