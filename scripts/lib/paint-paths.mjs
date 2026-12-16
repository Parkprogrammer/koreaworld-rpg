import { paintKey } from '../../public/traffic-ext/paint-key.js';
import { RFLAG_BRIDGE, RFLAG_ONEWAY } from '../../src/chunk-decode.js';

// Use decoded Float32 positions, including the rounding in distant regions.
// Shared 10 cm points agree exactly. Never snap across a divider or junction.
const key=(x,z)=>Math.round(x*10)*16777216+Math.round(z*10);
const angle=(r,end)=>{
  const a=r.pts, i=end?a.length-2:0, j=end?i-2:2;
  const x=a[j]-a[i], z=a[j+1]-a[i+1], len=Math.hypot(x,z);
  return [x/len,z/len,len/Math.ceil(len/3)];
};
const mod=x=>((x%8)+8)%8;
const bearing=(x,z)=>1+(Math.round(Math.atan2(z,x)*32767/Math.PI)+65534)%65534;
const pathLength=a=>{
  let sum=0;
  for(let i=2;i<a.length;i+=2) sum+=Math.hypot(a[i]-a[i-2],a[i+1]-a[i-1]);
  return sum;
};

// A half-edge is 2*road + end (0=start, 1=end). At most one continuation
// is allowed. Mark all interior vertices before matching, including T junctions.
export function paintGraph(match, near) {
  const edges=[], nodes=new Map(), stats={ roads:0, joins:0, crossTile:0,
    chains:0, ringRoads:0, supported:0, multiLaneJoins:0, maxErrorMm:0, examples:[] };
  const seen=(p,i)=>{
    const prev=nodes.get(p);
    if(prev==null) nodes.set(p,i);
    else if(typeof prev==='number' && prev>=0 && i>=0) nodes.set(p,[prev,i]);
    else nodes.set(p,-1);
  };
  function add({tx,tz,roads},local=true) {
    const tile=tx+','+tz;
    for(const {c,w,flags,pts} of roads) {
      if (c>4 || (flags&RFLAG_BRIDGE) || pts.length<4) continue;
      const idx=edges.length*2, n=pts.length-2;
      for(let i=0;i<=n;i+=2) seen(key(pts[i],pts[i+1]),w<5?-1:i===0?idx:i===n?idx+1:-1);
      if(w>=5) edges.push({tile,local,c,w,flags,pts,length:pathLength(pts),
        next:[-1,-1], normal:[0,0], phase:0, count:0, visited:false});
    }
  }
  function bake() {
    stats.roads=edges.length;
    for(const pair of nodes.values()) {
      if(typeof pair==='number')continue;
      const [u,v]=pair, a=edges[u>>1], b=edges[v>>1], e=u&1, f=v&1;
      if(a===b || a.c!==b.c || a.flags!==b.flags || a.w!==b.w || (a.flags&RFLAG_ONEWAY && e===f)) continue;
      const [x,z,l]=angle(a,e),[X,Z,L]=angle(b,f);
      // A common transverse row cannot turn farther than the nearest sampled
      // row. Leave very short kinks to normal junction handling.
      if(!(x*X+z*Z<-.95 && a.w*.25*Math.abs(x*Z-z*X)<.65*Math.min(l,L)))continue;
      a.next[e]=v; b.next[f]=u;
      a.normal[e]=bearing((e?-1:1)*(x-X),(e?-1:1)*(z-Z));
      b.normal[f]=e===f ? 1+(a.normal[e]-1+32767)%65534 : a.normal[e];
    }
    nodes.clear();
    const out=new Map();
    for(let i=0;i<edges.length;i++) {
      const r=edges[i];
      if(r.visited || r.next[0]>=0 && r.next[1]>=0) continue;
      const chain=[], votes=new Float64Array(10);
      let distance=0;
      for(let h=2*i+(r.next[0]<0?0:1);h>=0;) {
        const a=edges[h>>1], reverse=h&1;
        a.visited=true;
        // The shader paints [0,3] modulo 8. Reversing a centreline reflects
        // the painted interval about 1.5 m, not about zero.
        a.phase=Math.round(mod(reverse?3-distance-a.length:distance)*512)&4095;
        chain.push([a,reverse]);
        if(match && a.local) match(a).forEach((v,k)=>{votes[k]+=v;});
        distance+=a.length;
        h=a.next[1-reverse];
      }
      const count=votes.findIndex(n=>n>.6*distance);
      if(chain.length>1) stats.chains++;
      for(let j=0;j<chain.length;j++) {
        const [a,reverse]=chain[j];
        if(count>0) {a.count=count; stats.supported++;}
        if(j>0) {
          const [p,rev]=chain[j-1];
          stats.joins++;
          if(a.tile!==p.tile) stats.crossTile++;
          const err=(s,t)=>{
            const diff=mod((rev?3-s:s+p.length)-(reverse?3-t-a.length:t));
            return Math.min(diff,8-diff);
          };
          // Baseline uses raw chain length only. End extensions are measured
          // separately by the renderer tests.
          const before=err(0,0), after=err(p.phase/512,a.phase/512);
          const one=!!(a.flags&RFLAG_ONEWAY), half=Math.min(200,Math.round(a.w*5))/10;
          const n=a.count || Math.max(1,Math.floor((half-.5)*(one?2:1)/(one?3.2:3.15)+.35));
          if(n>1)stats.multiLaneJoins++;
          stats.maxErrorMm=Math.max(stats.maxErrorMm,1000*after);
          if(after>.002)throw Error('Broken phase at '+a.tile);
          const k=reverse?a.pts.length-2:0, x=a.pts[k], z=a.pts[k+1];
          if(near ? Math.hypot(x-near.x,z-near.z)<=near.radius :
            n>1 && before>3 && p.tile!==a.tile && stats.examples.length<4) {
            stats.examples.push({from:p.tile,to:a.tile,x,z,one,width:a.w,lanes:n,
              source:a.count?'map':'width',resetErrorM:before,phaseErrorMm:after*1000});
          }
        }
        if(chain.length===1 && !a.count) continue;
        const id=paintKey(a.c,a.w,a.flags,a.pts);
        let records=out.get(a.tile);
        if(!records) out.set(a.tile,records=new Map());
        if(records.has(id))throw Error('Duplicate paint key in '+a.tile);
        records.set(id,[a.phase+(a.count<<12),...a.normal]);
      }
    }
    // Closed rings use a different shader period and have no natural origin.
    stats.ringRoads=edges.reduce((n,r)=>n+!r.visited,0);
    return {out,stats};
  }
  return {add,bake};
}
