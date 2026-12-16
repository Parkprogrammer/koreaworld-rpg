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

// At a shallow urban fork the through lanes must keep their dashes.
// Clip only the two facing kerb lines, where they enter the other carriageway.
// The centre-dash bits are unused on ordinary one-way roads.
export function forkEdges() {
  const arms=new Map();
  function add(P,r,base) {
    if (!r.o || !r.c || r.c>2 || r.u || r.v || r.b || r.t || r.beforeClip || r.w<=7 || r.w>=12.9) return;
    for(const s of [1,-1]) {
      const n=s>0?0:r.pts.length-1,[x,z]=r.pts[n],[u,v]=r.pts[n+s];
      const len=Math.hypot(u-x,v-z);
      if(len<10) continue;
      const k=x+','+z+','+s, group=arms.get(k)||[];
      group.push({x,z,dx:(u-x)/len,dz:(v-z)/len,len,edge:r.w/2-.52,s,
        i:base+(s>0?0:3*(P.length-1))+1});
      arms.set(k,group);
    }
  }
  function apply({pos,col}) {
    for(const pair of arms.values()) {
      if(pair.length!==2) continue;
      const [a,b]=pair,d=a.dx*b.dx+a.dz*b.dz,h=a.dx*b.dz-a.dz*b.dx;
      if(d<.78 || d>.965) continue;
      const u=(a.edge*d+b.edge+.52)/Math.abs(h),v=(b.edge*d+a.edge+.52)/Math.abs(h);
      if(u+1.6>a.len || v+1.6>b.len) continue;
      cut(a,u,Math.sign(h));cut(b,v,-Math.sign(h));
    }
    function cut({i,s,x,z,dx,dz,len},end,side) {
      for(let j=0;j<Math.ceil(len/3);j++,i+=s*3) {
        const t=(pos[3*i]-x)*dx+(pos[3*i+2]-z)*dz;
        const level=Math.min(3,Math.round(1.5+(end-t)*.67));
        if (level<=0) break;
        const k=3*(i-s*side)+2;
        col[k]=(col[k]|0)|(level<<6);
      }
    }
  }
  return {add,apply};
}
