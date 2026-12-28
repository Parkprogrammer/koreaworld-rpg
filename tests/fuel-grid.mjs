import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {decodeFuel, D} from '../public/traffic-ext/fuel-stations.js';
import {fuelGrid} from '../public/traffic-ext/fuel-grid.js';

function check(data, queries) {
  const {s,n} = data, grid = fuelGrid(data,D);
  for (const [x,z] of queries) {
    let best = null;
    const expected = [];
    for (let i = 0; i < n; i++) {
      const a = s[i*D], b = s[i*D+1], d = Math.hypot(a-x,b-z);
      if (d < 1500) expected.push(i);
      if (!s[i*D+6] && d < (best?.d ?? 1e9)) best = {x:a,z:b,d};
    }
    assert.deepEqual(grid.nearest(x,z),best);
    const found = [];
    grid.nearby(x,z,i => {
      if (Math.hypot(s[i*D]-x,s[i*D+1]-z) < 1500) found.push(i);
    });
    assert.deepEqual(found.sort((a,b)=>a-b),expected);
  }
}

// Equal distances spanning two tiles, and an EV bay at the query point.
check({n:4,s:[100,0,0,0,1,1,0, -100,0,0,0,1,1,0,
  0,0,0,0,1,1,3, 100,1,0,0,1,1,0]},[[0,0],[101,2],[11000,-9000]]);
check({n:1,s:[0,0,0,0,1,1,2]},[[0,0]]);
for (const name of ['fuel-stations','fuel-osm']) {
  const data = decodeFuel(Uint8Array.from(readFileSync('public/data/'+name+'.bin')).buffer);
  const points = [[0,0],[-190000,350000],[320000,70000]];
  for (let i=0;i<data.n;i+=17) points.push([data.s[i*D]+71,data.s[i*D+1]-999]);
  check(data,points);
  console.log(name,data.n,points.length);
}
