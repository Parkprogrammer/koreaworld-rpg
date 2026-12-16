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
export function forkEdges(hd) {
  const rows=hd && new Map();
  const arms=new Map();
  function add(P,r,base) {
    if(rows && (r.c===1 || r.c===4))rows.set(paintKey(r.c,r.w,r.f,r.pts),[base,P.length]);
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
  function apply(road) {
    const {pos,col}=road;
    if(rows)sadang(rows,hd,road);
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

// Sadang. A short east arm ends inside the northbound roadway. Two HD
// 501/111 chains run straight past it. The 22 and 15.6 m bus ribbons
// overlap, so use one transverse paint frame on both. Keep all mesh,
// collision and outer turn geometry. Match the complete original paths.
function sadang(roads,hd,{pos,col,uv,detail}) {
  const keys=[962218763,2574403871,2027883435,779270477,2892074347];
  if(!keys.every(k=>roads.has(k)))return;
  const inRoad=(x,z,u,v)=>Math.min(x,u)<357 && Math.max(x,u)>317 &&
    Math.min(z,v)<9775 && Math.max(z,v)>9610;
  if(hd.stops?.some(a=>a && inRoad(...a)) || hd.crossings?.some(a=>{
    if(!a)return false;
    const [x,z,,,w,h]=a,r=Math.hypot(w,h);
    return inRoad(x-r,z-r,x+r,z+r);
  }))return;
  const stop=hd.stops?.find(a=>a && a[0]===339.4 && a[1]===9608.6 && a[2]===342.6 && a[3]===9608.8);
  if(!stop || !hd.lanes)return;
  for(const s of [1,-1]) {
    let end=9610,last;
    const lanes=[];
    for(const a of hd.lanes) if(a && a[4]===501 && a[5]===111 &&
       Math.abs(a[0]-336)<5 && Math.abs(a[2]-336)<5 && (a[3]-a[1])*s>0)
      lanes.push(s>0?a:[a[2],a[3],a[0],a[1]]);
    for(const [x,z,u,v] of lanes.sort((a,b)=>a[1]-b[1])) {
      if(v<=end || (last===undefined?z>end:z!==end || x!==last))continue;
      end=v; last=u;
    }
    if(end<9775)return;
  }
  for(const key of keys.slice(0,3)) {
    const [i,n]=roads.get(key), step=key===2027883435 ? 3 : 5;
    for(let j=i;j<i+n*step;j+=step){
      const row=pos[3*(j+(step>>1))+2];
      for(let m=0;m<step;m++){
        const h=j+m,x=pos[3*h],z=pos[3*h+2],dz=z-9660.9;
        // Outer kerbs from the three straight source segments. Ease
        // back to the separated section at the HD 91 merge (z=9726.5).
        const east=353.4-(dz<0?1/75.4:1.3/38.8)*dz,west=320.4-3.8/121.8*(z-9586.9);
        const b=Math.min(1,Math.max(0,(z-9672.3)/54.2)), mid=(east+west)/2;
        const center=mid+(east-21.5-mid)*b*b*(3-2*b);
        uv[2*h]=3.52*(x-center)/(x<center?center-west:east-center);
        uv[2*h+1]=(9785-row)/5;
        // 17.6 m median to kerb, four HD through lanes per direction.
        detail[h]=176*16+2+4/32;
        if(step===3 ? m>0 : m>=(z<9620?2:3))
          col[3*h+1]=Math.min(1,Math.max(0,Math.min(z-stop[3]+10.85,9786.7-z)/24));
      }
    }
  }
}
