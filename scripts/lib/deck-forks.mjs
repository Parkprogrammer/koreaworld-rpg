// Adjacent strips on a broad, one-way fork end at different XZ centres.
// Certify a connection only when the directed lane table and the actual
// worker decks agree. A nearby centre or a shared graph node alone is unsafe.
const { abs, hypot, round } = Math;
const endKey = (p, e, w, f) => [e,round(p[0]*10),round(p[1]*10),round(w*10),f].join(',');
const routeKey = p => [...p[0],...p.at(-1)].map(round).join(',');

function section(r, end) {
  const [x,z]=r.pts.at(end?-1:0), [a,b]=r.pts.at(end?-2:1);
  const len=hypot(a-x,b-z)*(end?-1:1);
  return { x,z, ux:(a-x)/len, uz:(b-z)/len, y:r.ys.at(end?-1:0) };
}

// Project each lane on the normal at the seam. Require overlap along
// the road and at least a vehicle width across it on both projections.
export function lanesMeet(a,b,from,to) {
  const u=section(a,true), v=section(b,false);
  if (!(abs(u.y-v.y)<.05 && u.ux*v.ux+u.uz*v.uz>.98)) return false;
  const x=v.x-u.x, z=v.z-u.z;
  for (const {ux,uz} of [u,v]) {
    const s=x*ux+z*uz, t=z*ux-x*uz;
    if (!(s<=0 && s>=-8)) return false;
    const left=a.w*(from/a.n-.5), right=t+b.w*(to/b.n-.5);
    const width=Math.min(left+a.w/a.n,right+b.w/b.n)-Math.max(left,right);
    if (!(width>=2.7)) return false;
  }
  return true;
}

export async function forkContacts(map,roads) {
  const ends=new Set(), cells=new Set();
  for (const key of Object.keys(map.routedDecks||{})) {
    const [x,z,u,v]=key.split(',');
    ends.add(x+','+z);
    ends.add(u+','+v);
  }
  for (const {c,pts,tx,tz} of roads) {
    if (c!==0 || !ends.size) continue;
    for (const j of [0,pts.length-2]) {
      if (ends.has(round(pts[j])+','+round(pts[j+1]))) cells.add(tx+','+tz);
    }
  }
  const pieces=[], contacts=new Set();
  if (cells.size) {
    const {roadWorker}=await import('./seoul-road-worker.mjs');
    const build=await roadWorker();
    for (const cell of cells) {
      const [x,z]=cell.split(',').map(Number);
      for (const r of build(x,z,true)?.roadSegs||[]) {
        if (r.c!==0 || !r.o || !r.ys) continue;
        const key=routeKey(r.pts), id=map.routedDecks[key];
        if (id!=null) pieces.push({...r,id,n:map.deckSections[key]});
      }
    }
  }
  let count=0;
  for (const a of pieces) for (const b of pieces) {
    const lanes=map.laneRoutes?.[a.id];
    if (lanes?.length!==a.n || !lanes.some(([target])=>target===b.id)) continue;
    const from=map.mapRoads[a.id], to=map.mapRoads[b.id];
    if (from.at(-2)!==to[2] || from.at(-1)!==to[3]) continue;
    if (!lanes.every(([target,k],i)=>target!==b.id ||
        k>=0 && k<b.n && lanesMeet(a,b,i,k))) continue;
    contacts.add(endKey(a.pts.at(-1),1,a.w,a.f));
    contacts.add(endKey(b.pts[0],0,b.w,b.f));
    count++;
  }
  return { count, has(r,e) {
    const p=r.pts, j=e?p.length-2:0;
    return contacts.has(endKey([p[j],p[j+1]],e,r.w,r.flags));
  }};
}
