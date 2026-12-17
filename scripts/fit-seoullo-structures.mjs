// Remove only the four obsolete generic footbridges replaced by Seoullo 7017.
// Source identities (OpenStreetMap contributors, ODbL), each joining the elevated
// park, not a pair of ground stairs: ways 495011620, 495011621, 767089222 +
// 767089221 + 781442236, and 495003429. Coordinates below are game decimetres.
// Rebuild without the raw Overture archive:
// node scripts/fit-seoullo-structures.mjs --output <new-file>
// No output file means check only. The input and existing files are never written.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const spans = [
  [-2746,10683, -2826,10501], [-2672,10994, -2796,10709],
  [-3167,10872, -2942,11340], [-7757,10609, -7838,10321],
];
const near = (x,z,a,b) => Math.hypot(x-a,z-b) <= 2;

// Also used before the full bake creates two artificial stairs per crossing.
export function seoulloSpan(P) {
  const [x,z] = P[0], [u,v] = P.at(-1);
  return spans.some(([a,b,c,d]) => near(10*x,10*z,a,b) && near(10*u,10*v,c,d)
    || near(10*x,10*z,c,d) && near(10*u,10*v,a,b));
}

function read(buf) {
  assert.equal(buf.readUInt32LE(0), 0x52545352, 'expected unpacked RSTR');
  const rows = [], names = [];
  let o = 8;
  for (let n=buf.readUInt32LE(4); n>0; n--) {
    const m = buf.readUInt16LE(o+2), end = o+4+10*m;
    assert.ok(m>=2 && end<=buf.length, 'invalid RSTR geometry');
    rows.push(buf.subarray(o,end));
    o = end;
  }
  const count = buf.readUInt16LE(o);
  o += 2;
  for (let i=0; i<count; i++) {
    const index = buf.readUInt16LE(o), end = o+3+buf[o+2];
    assert.ok(index<rows.length && end<=buf.length, 'invalid name record');
    names.push({index, bytes:buf.subarray(o+2,end)});
    o = end;
  }
  assert.equal(o,buf.length,'unknown RSTR suffix');
  return { rows, names };
}

export function retireSeoullo(buf) {
  const {rows,names} = read(buf), keep = [], remap = [], removed = [];
  for (const r of rows) {
    const x=r.readInt32LE(4), z=r.readInt32LE(8);
    if (r[0]<=1 && spans.some(([a,b,c,d]) => near(x,z,a,b) || near(x,z,c,d))) {
      remap.push(-1);
      removed.push(r);
    } else {
      remap.push(keep.length);
      keep.push(r);
    }
  }
  if (!removed.length) return buf;
  // Guard all vertices, widths, heights, order and flags. No fixed global indices.
  assert.equal(removed.length,12,'partial or duplicate Seoullo structures');
  assert.equal(createHash('sha256').update(Buffer.concat(removed)).digest('hex'),
    '6d827da6000bb4f7198a4df4ee50f08a96921f93660918f581c2c2dc2e8ff5f7',
    'Seoullo structures have changed, review their geometry first');
  const header = Buffer.from(buf.subarray(0,8)), tail = Buffer.alloc(2);
  header.writeUInt32LE(keep.length,4);
  tail.writeUInt16LE(names.length,0);
  const parts = [header,...keep,tail];
  for (const {index,bytes} of names) {
    assert.ok(remap[index]>=0,'cannot drop a named structure');
    const target = Buffer.alloc(2);
    target.writeUInt16LE(remap[index],0);
    parts.push(target,bytes);
  }
  const out = Buffer.concat(parts), again = read(out);
  assert.equal(again.rows.length,keep.length);
  for (const [i,row] of keep.entries()) assert.ok(again.rows[i].equals(row));
  assert.equal(again.names.length,names.length);
  for (const [i,{index,bytes}] of names.entries()) {
    assert.equal(again.names[i].index,remap[index]);
    assert.ok(again.names[i].bytes.equals(bytes));
    assert.ok(again.rows[again.names[i].index].equals(rows[index]));
  }
  return out;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const source = readFileSync(new URL('../public/data/road-structures.bin', import.meta.url));
  const out = retireSeoullo(source);
  const [mode,file] = process.argv.slice(2);
  if (mode==='--output' && file) writeFileSync(file, out, {flag:'wx'});
  else {
    assert.ok(!mode || mode==='--check','usage: --check or --output <new-file>');
    assert.equal(source.length,out.length,'generic Seoullo decks still present');
  }
  console.log('Seoullo RSTR: '+source.length+' -> '+out.length+' bytes');
}
