// Two on-demand navigation resources. The crossing test must agree with
// codeAt even on the islands. No terrain, models or demographics here.
import { readFileSync as read, writeFileSync as write } from 'node:fs';
import { inflateRawSync, deflateRawSync } from 'node:zlib';
const url = name => new URL('../../public/'+name,import.meta.url);
const world = name => inflateRawSync(read(url('north/'+name+'.bin')));
const grid=world('surface');
const nx=grid.readUInt16LE(12)*8, nz=grid.readUInt16LE(14)*8;
const bytes=grid.subarray(16+7*nx*nz/64);
const rows=[], offsets=[];
for (let j=0;j<nz;j++) {
  offsets.push(rows.length);
  let value=false;
  for(let i=0;i<=nx;i++) {
    const land=i<nx && !!bytes[j*nx+i];
    if(land!==value) { rows.push(i); value=land; }
  }
}
offsets.push(rows.length);
if (rows.length >= 65536) throw Error('Frontier row index overflow');
const data=Buffer.alloc(16+2*(nz+rows.length));
grid.copy(data,0,0,16);
data.write('KPB1');
let offset=16;
for(let j=0;j<nz;j++) offset=data.writeUInt16LE(offsets[j+1]-offsets[j],offset);
for(let j=0;j<nz;j++) for(let i=offsets[j];i<offsets[j+1];i++) {
  const prev=j && i-offsets[j]<offsets[j]-offsets[j-1] ? rows[offsets[j-1]+i-offsets[j]] : 0;
  offset=data.writeInt16LE(rows[i]-prev,offset);
}
write(url('data/frontier.bin'),deflateRawSync(data,{level:9}));

const { cities,places,sites }=JSON.parse(world('atlas'));
const pins=sites.map(p=>[p.name,p.en,p.lat,p.lon,'l',p.city || '평양시']);
write(url('data/peninsula.json'),JSON.stringify({
  cities, places:[...places,...pins],
  outline: read(url('north/outline.svgpath'),'utf8').trim(),
})+'\n');
