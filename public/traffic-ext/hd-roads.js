// Shared by the near renderer and traffic. Keep a bounded cache of compact
// binary tiles, not the decoded national lane graph. Missing regions and
// failed requests must leave the game's normal road generation in place.
const dir = new URL('../data/hd/', import.meta.url);
const names = ['stops','signals','bumps','crossings','links','lanes'];
const widths = [4,3,5,5,6,6];
const cache = new Map();
let index;

async function get(name) {
  const signal = typeof globalThis.AbortSignal?.timeout === 'function' ? AbortSignal.timeout(1800) : undefined;
  const res = await fetch(new URL(name,dir), {signal});
  if (!res.ok) throw Error('HD road data unavailable');
  return res;
}

function tile(id,rev) {
  let job=cache.get(id);
  if (job) cache.delete(id);
  else job=get(id+'.bin?v='+rev).then(r=>r.arrayBuffer()).then(buf=>{
    const dv=new DataView(buf);
    if (dv.getUint32(0)!==0x48445231) throw Error('Invalid HDR1 tile');
    let size=28;
    const counts=widths.map((w,i)=>{
      const n=dv.getUint32(4+4*i,true);
      size+=2*w*n;
      return n;
    });
    if (size!==buf.byteLength) throw Error('Truncated HDR1 tile');
    return {dv,counts};
  }).catch(()=>{ if (cache.get(id)===job) cache.delete(id); return null; });
  cache.set(id,job);
  if (cache.size>20) cache.delete(cache.keys().next().value);
  return job;
}

function collect(out,{dv,counts},ox,oz,x,z,r) {
  let o=28;
  for (let k=0;k<names.length;k++) {
    const rows=out[names[k]], step=2*widths[k];
    for (let i=0;i<counts[k];i++,o+=step) {
      const a=ox+dv.getInt16(o,true)/10, b=oz+dv.getInt16(o+2,true)/10;
      if (Math.abs(a-x)>r || Math.abs(b-z)>r) continue;
      const c=dv.getInt16(o+4,true);
      if (k===1) rows.push([a,b,c]);
      else if (k===2 || k===3) rows.push([a,b,Math.cos(c/10000),Math.sin(c/10000),
        dv.getInt16(o+6,true)/10,dv.getInt16(o+8,true)/10]);
      else {
        const row=[a,b,ox+c/10,oz+dv.getInt16(o+6,true)/10];
        if (k) row.push(dv.getInt16(o+8,true),dv.getInt16(o+10,true));
        rows.push(row);
      }
    }
  }
}

export async function hdNear(x,z,r) {
  const out=Object.fromEntries(names.map(k=>[k,[]]));
  if (!Number.isFinite(x+z+r) || r<0 || r>2000) return out;
  const ids=await (index ??= get('index.json').then(res=>res.json()).catch(()=>{ index=null; return {}; }));
  // Determine tile ownership using segment centres, filter on first point.
  const reach=r+40, jobs=[];
  for (let i=Math.floor((x-reach)/2000); i<=Math.floor((x+reach)/2000); i++)
    for (let j=Math.floor((z-reach)/2000); j<=Math.floor((z+reach)/2000); j++) {
      const id=i+'_'+j;
      if (ids[id]) jobs.push(tile(id,ids[id]).then(t=>[t,i,j]));
    }
  for (const [t,i,j] of await Promise.all(jobs)) {
    if (t) collect(out,t,i*2000,j*2000,x,z,reach);
  }
  return out;
}

// Sparse 16 km packs shared by neighbouring near chunks. Keep only the
// packed bytes on the main thread and transfer this chunk's entries by value.
let paintIndex;
const paintCache=new Map();
async function paintChunk({tx,tz}) {
  const id=(tx>>5)+'_'+(tz>>5);
  const ids=await (paintIndex??=get('../paint/index.json').then(r=>r.json()).catch(()=>{
    paintIndex=null;
    return {};
  }));
  if(!ids[id])return;
  let job=paintCache.get(id);
  if(job)paintCache.delete(id);
  else job=get('../paint/'+id+'.bin?v='+ids[id]).then(r=>r.arrayBuffer()).then(buf=>{
    const d=new DataView(buf);
    if(d.getUint32(0)!==0x52504c31 || 2054+d.getUint16(2052,true)*10!==buf.byteLength)
      throw Error('Invalid RPL1');
    return d;
  }).catch(()=>{ if(paintCache.get(id)===job)paintCache.delete(id); });
  paintCache.set(id,job);
  if(paintCache.size>6)paintCache.delete(paintCache.keys().next().value);
  const d=await job;
  if(!d)return;
  const o=4+2*((tx&31)+32*(tz&31)), start=d.getUint16(o,true), end=d.getUint16(o+2,true);
  if(end<=start || end>d.getUint16(2052,true))return;
  const rows=new Map();
  for(let i=start;i<end;i++) {
    const k=2054+10*i;
    rows.set(d.getUint32(k,true),[d.getUint16(k+4,true),d.getUint16(k+6,true),d.getUint16(k+8,true)]);
  }
  return rows;
}

// Begin I/O alongside chunk decoding. Use the same bounded request as traffic
// so cold-cache chunks also receive their matching stop lines.
export async function hdChunk(m) {
  const [{stops,crossings,bumps,lanes},paint]=await Promise.all([
    hdNear(500*m.tx+250,500*m.tz+250,250),paintChunk(m).catch(()=>null)
  ]);
  return paint || stops.length || crossings.length || bumps.length || lanes.length ?
    {stops,crossings,bumps,lanes,paint} : null;
}
