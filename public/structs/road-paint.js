import {paintKey} from '../traffic-ext/paint-key.js';

// RPL1. Carry coordinates on the temporary ribbon only. Sidewalks, ramps and
// the path supplied to traffic and pedestrians keep their original points.
export function setPaint(rp,P,r,paint) {
  if(!paint || r.w<5)return 0;
  const original=r.beforeClip || r.pts;
  const record=paint.get(paintKey(r.c,r.w,r.f,original));
  if(!record)return 0;
  const [packed,a,b]=record;
  const same=(u,v)=>u[0]===v[0] && u[1]===v[1];
  const start=a && same(original[0],P[0]), finish=b && same(original.at(-1),P.at(-1));
  const length=pts=>{
    let s=0;
    for(let i=1;i<pts.length;i++)s+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);
    return s;
  };
  function end(i,angle) {
    if(!angle)return;
    const t=(angle-1)*Math.PI/32767;
    const p=rp[i]=P[i].slice();
    p.n=[-Math.sin(t),Math.cos(t)];
  }
  if(start)end(0,a);
  if(finish)end(P.length-1,b);
  // Non-joined ends still overlap the intersection pavement. That apron
  // precedes the measured path and cannot count towards the first dash.
  if(start||finish) {
    // A portal may cut the original path in two. Preserve only the outside
    // join of each surviving piece and measure the far piece from its end.
    const cut=!start && r.beforeClip ? length(original)-length(P) : 0;
    rp.arc=(packed&4095)/512+cut-Math.hypot(rp[0][0]-P[0][0],rp[0][1]-P[0][1]);
  }
  r.lanes=(packed>>12)/32;
  return r.lanes;
}

// Consult the same ground-only neighbours already decoded for sidewalk cuts.
// Ignore shallow merges, overpasses and nearly parallel service lanes.
export function neighbourCrossings(at,dist) {
  return (x,z,ux,uz,d)=>{
    for(const s of at(x,z)) if(s[7]>.1 && Math.abs(ux*s[5]+uz*s[6])<.5)
      d=Math.min(d,dist(x,z,s[0],s[1],s[2],s[3])-s[4]-1.5);
    return d;
  };
}
