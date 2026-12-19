import {alignDashes} from './road-paint.js';
import {roadJoins} from './road-joins.js';

// One transverse row describes all the lanes at a station on the road.
// Observations can change the paint at that station, never the driving path.
// Distances and association tolerances are in metres, not map pixels.
const {abs,min,max,round,hypot,floor}=Math;
const bin=(i,j)=>i*131072+j;
// All asphalt reds are linear and below .25. Encode a marked row as
// -(flags/4 + red). The vertex shader unpacks it before interpolation.
// Leave the blue channel entirely available to the HD clearance masks.
const SOLID=1, DASH=8, SINGLE=64, OPEN=128, TURN=256, MEDIAN=512;
function mark(col,j,bits) {
  const red=col[3*j];
  col[3*j]=red<0 ? red-.25*(bits&~floor(-4*red)) : -red-.25*bits;
}
function indexLines() {
  const cells=new Map();
  function add(x,z,X,Z,type,city) {
    const len=hypot(X-x,Z-z);
    if(!(len>.25 && len<131))return;
    const s={x,z,ux:(X-x)/len,uz:(Z-z)/len,len,type,city};
    for(let i=floor((min(x,X)-2)/16);i<=floor((max(x,X)+2)/16);i++)
      for(let j=floor((min(z,Z)-2)/16);j<=floor((max(z,Z)+2)/16);j++) {
        const id=bin(i,j);
        if(!cells.has(id))cells.set(id,[]);
        cells.get(id).push(s);
      }
  }
  function match(x,z,ux,uz,centre,bus=false) {
    const rows=cells.get(bin(floor(x/16),floor(z/16)));
    if(!rows)return 0;
    let best=Infinity,result=0;
    for(const s of rows) {
      if((s.type===17)!==bus || (s.type<200)!==centre || abs(ux*s.ux+uz*s.uz)<.985)continue;
      const dx=x-s.x,dz=z-s.z,t=dx*s.ux+dz*s.uz;
      if(t<-.75 || t>s.len+.75)continue;
      const d=abs(dx*s.uz-dz*s.ux);
      if(d>(centre?1.15:.72))continue;
      // Prefer the national survey to older city observations. A nearby
      // endpoint can fill a small sampling gap, but never win over a hit.
      const cost=(s.city?4:0)+d+(t<0 || t>s.len?1:0)+max(0,-t,t-s.len);
      if(cost<best || cost===best && s.type<result) {best=cost;result=s.type;}
    }
    return result;
  }
  // At a shared median, different travel directions can survey opposite
  // members of the same yellow pair. A common axis avoids flickering when
  // the two pieces of asphalt alternate in the depth buffer.
  function offset(x,z,ux,uz) {
    const rows=cells.get(bin(floor(x/16),floor(z/16)));
    if(!rows)return 0;
    let lo=Infinity,hi=-Infinity;
    for(const s of rows) {
      if(s.city || s.type>=200)continue;
      const dot=ux*s.ux+uz*s.uz;
      if(abs(dot)<.985)continue;
      const dx=x-s.x,dz=z-s.z,t=dx*s.ux+dz*s.uz;
      if(t< -1 || t>s.len+1)continue;
      const d=(dx*s.uz-dz*s.ux)/dot;
      if(abs(d)>1.1)continue;
      lo=min(lo,d);
      hi=max(hi,d);
    }
    return hi>=lo && hi-lo<1 ? (lo+hi)*.5 : 0;
  }
  return {add,match,offset};
}

// Detect short, turning one-way branches which share a fork with
// a wider network. Their map width often describes the entire arterial.
// Painting six extra lanes on a right turn cuts straight across the mainline.
function isTurn(r,nearby,ways) {
  if(!r.o || r.u || r.v || r.c===0 || (r.f&176)===48)return false;
  const p=r.pts,a=p[0],b=p[1],c=p.at(-2),d=p.at(-1);
  const dx=b[0]-a[0],dz=b[1]-a[1],ux=d[0]-c[0],uz=d[1]-c[1];
  const cos=(dx*ux+dz*uz)/(hypot(dx,dz)*hypot(ux,uz));
  if(r.w>=11 && !(cos<.94))return false;
  let length=0;
  for(let i=1;i<p.length;i++)length+=hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);
  if(length>125)return false;
  // A straight slip can also peel away diagonally. Require a wider
  // through road entering and leaving the exact same node, in that order.
  function slip([x,z],tx,tz) {
    const L=hypot(tx,tz);
    let incoming,outgoing;
    for(const s of nearby(x,z)) {
      if(s[9] || s[8]>r.c || s[4]<.85*r.w || !ways[s[7]].o)continue;
      const dot=tx*s[5]+tz*s[6];
      if(dot<.5*L || dot>.98*L)continue;
      if(x===s[0] && z===s[1])outgoing=s;
      if(x===s[2] && z===s[3])incoming=s;
    }
    return incoming && outgoing && incoming[5]*outgoing[5]+incoming[6]*outgoing[6]>.97;
  }
  if(r.w<11 && (slip(a,dx,dz) || slip(d,ux,uz)))return true;
  if(r.w<8 || !(cos<.94) || length>7*r.w)return false;
  const fork=([x,z])=>nearby(x,z).filter(s=>!s[9] && ways[s[7]]!==r && s[4]>=3.5 &&
    (x===s[0] && z===s[1] || x===s[2] && z===s[3])).length>=2;
  return cos<.82 ? fork(a) || fork(d) : fork(a) && fork(d);
}

export function roadMarkings(ways,nearby,neighbours,dist,hd,bridges) {
  const ribbons=[],fills=[],lines=indexLines();
  const turns=new Set(),removed=new Set();
  const joins=roadJoins(ways,nearby,neighbours,dist);
  const hasStyles=hd?.city?.length || hd?.lanes?.length;
  function add(start,P,r) {
    if(isTurn(r,nearby,ways))turns.add(r);
    else joins.add(r);
    let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
    for(const [x,z] of r.pts) {
      x0=min(x0,x); x1=max(x1,x);
      z0=min(z0,z); z1=max(z1,z);
    }
    const pad=r.w*.5+2.3;
    ribbons.push({start,P,r,n:r.w>16?5:r.w>7?3:2,x0:x0-pad,z0:z0-pad,x1:x1+pad,z1:z1+pad});
  }
  function collect() {
    const guides=[];
    for(const row of hd?.city||[]) {
      const [x,z,X,Z,type]=row;
      if(type===14 || type>=32 && type<52)guides.push(row);
      else lines.add(x,z,X,Z,type,true);
    }
    const slips=hd?.movements?.length && turns.size ? [...turns].map(r=>r.pts) : undefined;
    const gores=joins.ramps.size ? joins.gores() : undefined;
    if(!hd?.lanes?.length)return guides.length || gores?.length ? {...hd,guides,slips,gores} : hd;
    const lanes=hd.lanes.slice();
    for(let i=0;i<lanes.length;i++) {
      const row=lanes[i];
      if(!row)continue;
      const [x,z,X,Z,kind,type]=row;
      // Mixed/double pairs and expressways retain the directed projection
      // path. Ordinary street lines use exactly the same arc as the shader.
      if(kind===501 && (type===111 || type===121))lines.add(x,z,X,Z,type,false);
      const mx=(x+X)/2,mz=(z+Z)/2,dx=X-x,dz=Z-z,len=hypot(dx,dz);
      // Preserve measured tapers. Snapping a line which traverses a
      // lane to its nearest divider would jump at the halfway point.
      if(kind!==503 || type!==211 && type!==212 || nearby(mx,mz).some(s=>{
        const dot=abs(dx*s[5]+dz*s[6]);
        return (s[9] || s[8]===0 || dot>.95*len && dot<.996*len && len>5) &&
          dist(mx,mz,s[0],s[1],s[2],s[3])<s[4]+1;
      }))continue;
      lanes[i]=null;
      lines.add(x,z,X,Z,type,false);
    }
    return {...hd,lanes,phaseRows:hd.lanes,guides,slips,gores};
  }
  // A short piece between measured through lanes can lack an A2 sample.
  // Accept a count only from two unambiguous, aligned neighbours. This
  // changes the display only, never the lane count reported to traffic.
  function link(r,hw,span,detail,start,n) {
    if(!r.o || r.c===0 || r.pts.length!==2)return;
    const [[x,z],[X,Z]]=r.pts,L=hypot(X-x,Z-z);
    if(!(L>0 && L<20))return;
    const ux=(X-x)/L,uz=(Z-z)/L;
    function arm(a,b,j) {
      let match;
      for(const s of nearby(a,b)) {
        if(s[j]!==a || s[j+1]!==b || s[9] || s[8]!==r.c || abs(s[4]-hw)>.6 ||
           ux*s[5]+uz*s[6]<.985)continue;
        const o=ways[s[7]];
        if(!o.o || o.t || turns.has(o))continue;
        if(match)return;
        match=o;
      }
      return match;
    }
    const a=arm(x,z,2),b=arm(X,Z,0);
    if(!a || !b || a===b)return;
    const lanes=!r.lanes && a.lanes && a.lanes===b.lanes ? a.lanes : 0;
    let change=lanes;
    // The bus lane bake requires 20 m of overlap. Fill a shorter link
    // only when the city bus line and both directed neighbours agree.
    if(a.u && b.u && !r.u && !r.v && hw>=6.5 && hd?.city) {
      const count=(r.lanes || lanes)*32 || max(1,floor(span/3.2+.35));
      const ac=hw-.5-span/count;
      if(lines.match((x+X)*.5+uz*ac,(z+Z)*.5-ux*ac,ux,uz,true,true))change+=2;
    }
    if(change)for(let j=start;j<start+n;j++)detail[j]+=change;
  }
  // Only erase the outer edge in the actual mouth of a connecting road.
  // A nearby parallel driveway or a passing flyover must not open the ring.
  function openRings({col,detail,pos},portals,limit) {
    if (!ways.some(r=>r.t)) return;
    const arms=[];
    function arm(P,w,end) {
      const i=end ? P.length-1 : 0, step=end ? -1 : 1;
      const [x,z]=P[i];
      for (const s of nearby(x,z)) {
        const ring=ways[s[7]]?.t;
        if (!ring || s[9] || dist(x,z,s[0],s[1],s[2],s[3])>1.2) continue;
        const [cx,cz]=ring, radius=hypot(x-cx,z-cz);
        for(let j=i+step;P[j];j+=step) {
          const [X,Z]=P[j];
          if(hypot(X-cx,Z-cz)<radius+min(2,s[4]*.7))continue;
          arms.push([x,z,X,Z,w*.5,cx,cz,radius]);
          break;
        }
        break;
      }
    }
    for (const r of ways) if (!r.t && !r.b && r.c<=5 && r.pts.length>1) {
      arm(r.pts,r.w,0);
      arm(r.pts,r.w,1);
    }
    for (const r of portals||[]) if (r.t===4) {
      arm(r.P,r.w,0);
      arm(r.P,r.w,1);
    }
    if (!arms.length) return;
    for (let j=0;j<limit;j++) {
      if (detail[j]<160 || (detail[j]&6)!==4) continue;
      const x=pos[3*j],z=pos[3*j+2];
      for (const [a,b,c,d,w,cx,cz,radius] of arms) {
        if (abs(x-a)>w+10 || abs(z-b)>w+10 || hypot(x-cx,z-cz)<radius+.5) continue;
        if (dist(x,z,a,b,c,d)<w+.4) {
          mark(col,j,OPEN);
          break;
        }
      }
    }
  }
  function finish({col,detail,pos,uv},portals,limit) {
    openRings({col,detail,pos},portals,limit);
    const data=collect();
    for(const ribbon of ribbons) {
      const {start,P,r,n}=ribbon;
      const hw=floor(detail[start]/16)*.1,one=!!r.o;
      const span=one?max(2.8,2*hw-1):max(2.2,hw-.5);
      const turn=turns.has(r);
      const mains=joins.main.get(r),ramps=joins.ramps.get(r);
      if(!turn)link(r,hw,span,detail,start,n*P.length);
      const count=(!P.taper && round((detail[start]%1)*32))||max(1,floor(span/(one?3.2:3.15)+.35));
      const width=span/count;
      ribbon.count=count;
      if(!turn && !mains && !ramps && !hasStyles && r.c>3)continue;
      const overlapsBridge=hasStyles && bridges.some(b=>ribbon.x0<=b.x1b && ribbon.x1>=b.x0 &&
        ribbon.z0<=b.z1b && ribbon.z1>=b.z0);
      for(let i=0,a=start;i<P.length;i++,a+=n) {
        const [x,z]=P[i],end=a+n-1;
        const surface=P.taper ? r.w-(P[i].n[2]-.375)*64 : r.w;
        const nx=(pos[3*a]-pos[3*end])/surface,nz=(pos[3*a+2]-pos[3*end+2])/surface;
        const ux=nz,uz=-nx;
        const local=nearby(x,z);
        // A negative junction channel is a visual cut only. Keep the
        // physical surface and routing points available to the simulation.
        if(r.c>0 && r.c<=3 && !r.u && !r.v && joins.covered(local,x,z,ux,uz,r)) {
          for(let k=3*a+1;k<=3*end+1;k+=3)col[k]=-1;
          continue;
        }
        // Regional flags are disjoint from explicit deck layers. A road
        // above a named underpass keeps its own paint across the crossing.
        if(r.f===16 && !one)for(let j=a;j<=end;j++)mark(col,j,MEDIAN);
        if((r.f&192)===64) {
          const overlaps=s=>!s[9] && dist(x,z,s[0],s[1],s[2],s[3])<s[4]+.75;
          if(local.some(overlaps) || neighbours(x,z).some(overlaps))
            for(let j=a;j<=end;j++)mark(col,j,TURN|OPEN);
          continue;
        }
        if(turn) {
          // Lower the visual layer only. The main ribbon must win the
          // depth test even when the branch was emitted last. Keep the
          // outside edge where it leaves the shared carriageway.
          for(let j=a;j<=end;j++) {
            const X=pos[3*j],Z=pos[3*j+2];
            mark(col,j,TURN);
            for(const s of nearby(X,Z))if(!s[9] && s[8]<=4 && ways[s[7]]!==r &&
                dist(X,Z,s[0],s[1],s[2],s[3])<s[4]+.75)col[3*j+1]=0;
          }
          continue;
        }
        const ramp=joins.active(ramps,x,z),main=joins.active(mains,x,z);
        if(ramp) {
          let overlap=false;
          for(let j=a;j<=end;j++) {
            const d=joins.distance(pos[3*j],pos[3*j+2],ramp,false);
            if(d>1.4)continue;
            // Yield only the part that still shares the through pavement.
            // The outside edge reappears before the inside edge of the fork.
            if(d<.4)mark(col,j,TURN|OPEN);
            const k=3*j+1;
            // On a grade the two tessellations can differ by more than
            // the layer offset. Clip the buried portion, leaving a narrow
            // overlap for quantisation and curved outside shoulders.
            col[k]=min(col[k],d<.4?max(-2,-.45+.32*(d+.45)):(d+6)/24);
            overlap=true;
          }
          if(overlap)continue;
        }
        // Overlapping opposite one-way roads both paint the SAME yellow
        // pair, halfway across the overlap. Either surface can win depth.
        let median=0,best=Infinity;
        if(one && r.c>0 && hw>=6.5)for(const s of local) {
          const o=ways[s[7]];
          const dot=ux*s[5]+uz*s[6];
          if(s[9] || !o.o || o===r || o.c!==r.c || o.t || turns.has(o) || s[4]<6.5 ||
             dot>-.985)continue;
          // Intersect the opposite axis with this cross-section. Measuring
          // from its first vertex alone drifts on long non-parallel links.
          const X=x-s[0],Z=z-s[1],gap=(Z*s[5]-X*s[6])/dot;
          const overlap=hw+round(10*s[4])*.1-gap;
          if(overlap<0 || overlap>min(6.2,hw*.5))continue;
          const along=(X-gap*nx)*s[5]+(Z-gap*nz)*s[6];
          const beyond=max(0,-along,along-hypot(s[2]-s[0],s[3]-s[1]));
          if(beyond>2 || beyond>=best)continue;
          best=beyond;
          median=1+round(10*overlap);
          if(!best)break;
        }
        if(median) {
          const inset=.05*(median-1),ac=inset-hw;
          const shift=lines.offset(x+nx*ac,z+nz*ac,ux,uz);
          if(abs(shift)<inset-.25)median=min(63,median+round(20*shift));
          for(let j=a;j<=end;j++)mark(col,j,median*MEDIAN);
        }
        // A driveway opening interrupts the kerb line only. A full-width
        // crossing road or a conflicting carriageway still clears all lanes.
        if(r.c<=3 && r.w>=10 && (main || median || col[3*(a+(n>>1))+1]<1 || turns.size)) {
          let minor=false,branch=false,limit=18;
          const visit=(s,other)=>{
            const turn=turns.has(other) || main && other===main.r;
            const dot=abs(ux*s[5]+uz*s[6]);
            if(!turn && dot>.85) {
              // A narrower, fully contained duplicate has yielded its
              // surface to this road. Keep the through lanes visible.
              if(!one && dot>=.985 && other && r.c<=other.c &&
                 r.w>=max(12,1.23*other.w) && dist(x,z,s[0],s[1],s[2],s[3])+s[4]<=hw+.05)minor=true;
              return;
            }
            const d=dist(x,z,s[0],s[1],s[2],s[3])-s[4]-1.5;
            if(d>=18)return;
            if(turn)branch=true;
            else if(s[4]<=min(3,r.w*.18) && (!other || other.c>r.c))minor=true;
            else limit=min(limit,d);
          };
          for(const s of local)if(!s[9] && s[8]<=4 && ways[s[7]]!==r)visit(s,ways[s[7]]);
          for(const s of neighbours(x,z))visit(s);
          if((minor || branch || median) && limit>0)for(let j=a;j<=end;j++) {
            const k=3*j+1;
            if(j===a || j===end) {
              const X=pos[3*j],Z=pos[3*j+2];
              for(const s of nearby(X,Z))if(!s[9] && s[8]<=4 && ways[s[7]]!==r &&
                  (turns.has(ways[s[7]]) || main && ways[s[7]]===main.r || abs(ux*s[5]+uz*s[6])<.85) &&
                  dist(X,Z,s[0],s[1],s[2],s[3])<s[4]+1)mark(col,j,OPEN);
            }
            col[k]=max(col[k],(limit+6)/24);
          }
        }
        if(!hasStyles || r.c===0 || one && count===1 ||
            local.some(s=>s[9] && dist(x,z,s[0],s[1],s[2],s[3])<s[4]+hw) ||
            overlapsBridge && bridges.some(b=>x>=b.x0-hw && x<=b.x1b+hw && z>=b.z0-hw && z<=b.z1b+hw))continue;
        if(!one) {
          const type=lines.match(x,z,ux,uz,true);
          if(type)fills.push(a,end,type===121?34:2+(type===112?192:0));
        }
        // Each of the three repeating divider slots is local to a road
        // triangle. Only set its two bracketing transverse vertices.
        for(let side=one?1:-1;side<=1;side+=2)for(let m=1;m<count;m++) {
          const off=one?m*width-hw+.5:side*m*width;
          const type=lines.match(x+nx*off,z+nz*off,ux,uz,false);
          if(!type)continue;
          const slot=((one||side<0?m-1:-m)%3+3)%3;
          const bit=(type===211?SOLID:DASH)<<slot;
          const j=a+min(n-2,max(0,floor((.5-off/r.w)*(n-1))));
          for(let k=j;k<=j+1;k++)mark(col,k,bit);
        }
      }
    }
    alignDashes(ribbons,turns,uv);
    return data;
  }
  function clear({col,pos,detail,uv},deckStart,end) {
    for(const row of ribbons)if(row.P.transition)joins.taper(row,uv);
    // B2 centre styles, including mixed pairs, always have priority.
    for(let i=0;i<fills.length;i+=3)for(let j=fills[i];j<=fills[i+1];j++) {
      const k=3*j+2;
      if(!(col[k]&2))col[k]=(col[k]|0)|fills[i+2];
      if((col[k]&34)===2)mark(col,j,SINGLE);
    }
    // Worker pads follow the decks, ahead of the surveyed overlays. Keep
    // the clearance signed, as in hd-paint, even between sparse rows.
    for(let i=deckStart;i<end;i++) {
      if(detail[i]!==2 || uv[2*i+1]!==0 || uv[2*i]>=0 || removed.has(i))continue;
      const w=-uv[2*i],cols=w>7 ? 5 : 3,m=i+(cols>>1),t=m+3*cols;
      if(t>=end || detail[t]!==2)continue;
      const x=pos[3*m],z=pos[3*m+2],dx=pos[3*t]-x,dz=pos[3*t+2]-z;
      const len=hypot(dx,dz);
      if(!(len>3))continue;
      const ux=dx/len,uz=dz/len,stop=col[3*i+2]>.5;
      for(const {start,P,n,r,x0,z0,x1,z1} of ribbons) {
        if(x<x0-11 || x>x1+11 || z<z0-11 || z>z1+11 || turns.has(r))continue;
        for(let j=0,a=start;j<P.length;j++,a+=n) {
          const X=P[j][0]-x,Z=P[j][1]-z,s=X*ux+Z*uz;
          if(s< -5 || s>10 || abs(X*uz-Z*ux)>min(w,r.w*.5))continue;
          const l=3*a,h=3*(a+n-1);
          if(abs((pos[l]-pos[h])*uz-(pos[l+2]-pos[h+2])*ux)<.92*r.w)continue;
          for(let k=l;k<=h;k+=3) {
            const u=pos[k]-x,v=pos[k+2]-z,ac=u*uz-v*ux,along=u*ux+v*uz;
            const extent=stop && (r.o || ac>=0) ? 5.6 : 3.8;
            const q=64+Math.ceil(8*min(along+.25,extent-along));
            const b=col[k+2]|0;
            if(q>0 && q>(b>>16) && !(b&0xff00))
              col[k+2]=(b&255) | (255<<8) | (q<<16);
          }
        }
      }
      i+=4*cols-1;
    }
  }
  return {add,finish,clear,removed};
}
