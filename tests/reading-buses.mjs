import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { busLibraries, source } from '../scripts/journey/reading-buses.mjs';
import { libraryAreas } from '../public/journey/reading-areas.js';
import { districts } from '../public/journey/library-bus-index.js';
import { pins } from '../public/journey/reading-bus-pins.js';
import { libraryConnections } from '../public/journey/reading-bus.js';
import { libraryRows } from '../public/journey/reading-catalog.js';
import { filterConnections } from '../public/journey/connection-core.js';

const read = file=>JSON.parse(readFileSync(file));
const position = {x:0,z:0};
const display = text=>text;

test('the optional pin index is current and does not copy route details',()=>{
  const bytes = readFileSync('public/journey/reading-bus-pins.js');
  assert.equal(bytes.toString().replaceAll('\r\n','\n'),source(busLibraries()));
  assert.ok(gzipSync(bytes).length<4096);
  assert.deepEqual(pins('unknown'),[]);
});

test('every served library keeps only its own buses and reachable terminals',()=>{
  let served = 0, rural = 0, pairs = 0, both = 0;
  for (const [region,,url] of libraryAreas) {
    const rows = libraryRows(read(url),region,position,display);
    const seen = new Set();
    for (const [x,z,id] of pins(region)) {
      const matches = rows.filter(row=>row.x===x && row.z===z);
      assert.equal(matches.length,1);
      const [row] = matches;
      assert.ok(!seen.has(row));
      seen.add(row);
      const [area,,file] = districts.find(entry=>entry[1]===id);
      const pack = read(file);
      assert.equal(area,region===row.area.name ? region : region+' '+row.area.name);
      const data = libraryConnections(pack,area,row,position,display);
      const index = pack.sites.findIndex(([name,a,b])=>a===x && b===z && name===row.name);
      const expected = pack.rows.filter(leg=>leg[1]===index);
      assert.ok(expected.length);
      assert.deepEqual(new Set(data.terms.map(t=>t.id)),new Set(expected.map(leg=>leg[0])));
      assert.equal(data.pairs.flatMap(p=>p.legs.flat()).length,expected.length);
      assert.ok(data.pairs.every(p=>p.site.name===row.name && p.site.x===x && p.site.z===z));
      if (filterConnections(data.pairs,{day:1,both:true}).length) both++;
      if (area.endsWith('군')) rural++;
      pairs+=data.pairs.length;
      served++;
    }
  }
  assert.ok(served>0 && rural>0 && both>0);
  console.log({served,rural,pairs,both});
});

test('renamed or moved libraries never fall back to another route in the district',()=>{
  const [area,,file] = districts.find(([name])=>name.endsWith('순천시'));
  const pack = read(file);
  const [name,x,z] = pack.sites[0];
  for (const row of [{name:name+' 별관',x,z},{name,x:x+1,z}]) {
    assert.throws(()=>libraryConnections(pack,area,row,position,display),/no longer served/);
  }
});
