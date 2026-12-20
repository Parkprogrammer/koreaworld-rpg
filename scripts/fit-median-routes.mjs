// Offline geometry. Regenerate road paint after moving the shared knots.
import fs from 'node:fs';
import {busLaneCoverage,decodeBusLanes,enoughLane} from './lib/seoul-bus-lanes.mjs';
import {RFLAG_BUSLANE,RFLAG_CURBBUS,RFLAG_ONEWAY} from '../src/chunk-decode.js';
import assert from 'node:assert/strict';
import { survey,sections } from './lib/median-sections.mjs';
import { editSeoulRoads } from './lib/edit-seoul-roads.mjs';

const write=process.argv.includes('--write');
assert.ok(write!==process.argv.includes('--check'),'Use --write or --check');
const root=process.argv.find(a=>a.startsWith('--root='))?.slice(7);
const {round,abs,hypot,max}=Math,dm=v=>round(v*10)/10;
const {tile,map,save}=editSeoulRoads();
const before=structuredClone(map);
const measure=busLaneCoverage(decodeBusLanes(fs.readFileSync('data/roads/seoul-bus-lanes-oa22396.bin')));
const changed=[];
function graph(index,paths) {
  const line=map.mapRoads[index];
  assert.equal(map.mapOW[index],'1');
  assert.deepEqual(line.slice(0,2),[1,18]);
  const pts=[];
  for(const r of paths) {
    assert.equal(r.flags&~(RFLAG_BUSLANE|RFLAG_CURBBUS),RFLAG_ONEWAY);
    const {total,median,curb}=measure(r.pts,dm(r.w)/2+2);
    r.flags=RFLAG_ONEWAY | (enoughLane(median,total,.45,20) ? RFLAG_BUSLANE :
      enoughLane(curb,total,.45,20) ? RFLAG_CURBBUS : 0);
    if(pts.length)assert.deepEqual(pts.splice(-2),r.pts.slice(0,2));
    pts.push(...r.pts);
  }
  map.mapRoads[index]=[1,18,...pts.map(round)];
  map.mapW[index]=dm(paths[0].w);
  changed.push(index);
}

// Saemunan-ro. Both bus links are numbered 1, followed by lanes 1 to 3.
const {lanes,paired}=survey(-517,-389,183,root);
const ids=a=>a.map(n=>'A2248H00'+n);
const east=[[5031,5703,5032],[5692,5704,5719],[5693,5705,5720],[5694,5706,5721]];
const west=[[5033,5749,5034],[5746,5750,5696],[5747,5751,5697],[5748,5752,5698]];
const routes=a=>a.map((link,i)=>lanes(ids(link),i||1));
const sample=sections([routes(east),routes(west)],paired(ids(east[0]),ids(west[0])));
// Keep the longitudinal position of shared vertices. Solve for where the
// normal from the measured axis meets that station on each carriageway.
// Leave room for the platform between the bus and general lanes. It is
// the outermost through lane that determines the edge of the pavement.
function fit(x,dir) {
  let t=x;
  for(let i=0;i<8;i++) {
    const s=sample(t),lanes=dir>0?s.right:s.left;
    // 6.23 m is the half span of the observed four-lane group.
    // The normal lane margin is 1.65 m at the right edge. Only the
    // section with the raised stop needs extra space on the inside.
    const d=dir*max(6.23,lanes.at(-1)+1.65-(dir>0?6.7:6.75));
    const diff=x-(t-s.v*d);
    if(abs(diff)<.005)return [x,dm(s.z+s.u*d)];
    t+=diff;
  }
  throw Error('No section at '+x);
}
function road(tx,c,x,X) {
  const found=tile(tx,-1).roads.filter(r=>r.c===c && !(r.flags&1) && dm(r.pts[0])===x && dm(r.pts.at(-2))===X);
  assert.equal(found.length,1,[tx,c,x,X].join());
  return found[0];
}

const a=road(-2,1,-633.2,-518),b=road(-1,1,-518,-481),c=road(-1,1,-481,-312.8);
const d=road(-2,1,-481,-784.7),e=road(-1,1,-265.2,-481);
const right=xs=>xs.flatMap(x=>fit(x,1));
const left=xs=>xs.flatMap(x=>fit(x,-1));
a.pts=[-633.2,-313.9,...right([-605,-590,-580,-570,-562,-554,-546,-538,-531,-524,-518])];
b.pts=right([-518,-510,-497,-481]);
c.pts=[...right([-481,-462,-417.5,-382,-361]),-312.8,-396.9];
const cut=Array.from(d.pts).findIndex((t,i)=>!(i%2) && dm(t)===-647.5);
assert.ok(cut>=0);
d.pts=[...left([-481,-505,-513,-521,-527,-533.3,-540,-548,-556,-564,-572,-580,-589,-599,-609.9]),
  ...Array.from(d.pts.slice(cut),dm)];
e.pts=[-265.2,-413.3,-289.9,-410.8,...left([-365.1,-417.5,-462,-481])];
graph(70,[a,b]);
graph(74,[c]);
graph(71,[d]);
graph(73,[e]);
const south=fit(-481,1),north=fit(-481,-1);
road(-1,4,-481,-481).pts=[...south,...north];
function move(r,pt,end=0) {
  const i=end?r.pts.length-2:0;
  assert.ok(hypot(r.pts[i]-pt[0],r.pts[i+1]-pt[1])<5);
  r.pts.set(pt,i);
}
move(road(-1,4,-481,-477.2),north);
move(road(-1,4,-468.2,-481),south,1);
for(const [x,ty]of [[-533.3,5],[-609.9,7],[-417.5,5],[-365.1,7]]) {
  const first=x<-500;
  const roads=tile(first?-2:-1,-1).roads.filter(r=>r.c===ty && dm(r.pts.at(first?0:-2))===x);
  assert.equal(roads.length,1,x+' m side road');
  move(roads[0],fit(x,-1),!first);
}
// All four routes meet at the two ends of the same connector.
assert.deepEqual(map.mapRoads[70].slice(-2),map.mapRoads[74].slice(2,4));
assert.deepEqual(map.mapRoads[73].slice(-2),map.mapRoads[71].slice(2,4));
save(write,{before,maxMove:5,ids:changed});
