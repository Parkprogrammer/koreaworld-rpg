// Exercise the ordinary worker inputs used by the PC world baker. Include
// the buildings: a roads-only build cannot detect an obstructed passage.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {localWorker} from '../tools/pc/world/local-worker.mjs';
import {manifest,openMap} from '../tools/pc/world/terrain.mjs';
import {ChunkCollider} from '../src/streamer.js';
import {decodeChunk} from '../src/chunk-format.js';
import {aewoljeong} from '../public/structs/aewoljeong.js';

const key='11,-13';
const file=new URL('../public/chunks/'+manifest.chunks[key].file,import.meta.url);
const {buildings,roads}=decodeChunk(readFileSync(file));
const {abs,hypot,ceil}=Math;
const index=buildings.findIndex(b=>abs(b.pts[0]-5679.7)<.1 && abs(b.pts[1]+6146.5)<.1);
assert.ok(index>=0,'Check the mapped pavilion in Dream Forest');
const footprint=buildings[index].pts;
assert.equal(aewoljeong(footprint),false,'Old worker keeps the building');
for(let i=0;i<footprint.length;i++) {
  const shifted=footprint.slice();
  shifted[i]+=.1;
  assert.equal(aewoljeong(shifted,{},{}),false,'Changed footprint '+i);
}

const map=await openMap();
try {
  const build=await localWorker(manifest);
  const run=async lod=>build({type:'build',id:1,...await map.cell(11,-13,lod),lod},'built');
  const near=await run('near'),mid=await run('mid');
  const world=new ChunkCollider();
  world.setChunk(key,near.coll,near.bounds);
  world.setRoad(key,near.road,near.roadSegs);
  assert.ok(near.archVeto?.includes(index) && mid.archVeto?.includes(index),'Remove the closed shell at both distances');
  assert.equal(mid.coll,null);

  // Follow the original path into the pavilion, across it and out onto
  // dry land. Check the full radius even at the bend beside the handrail.
  const walk=[];
  for(const [X,Z] of [[5677.7,-6143.2],[5681.1,-6146.7],[5684.9,-6149.2]]) {
    const r=roads.find(r=>r.c===7 && abs(r.pts[0]-X)<.1 && abs(r.pts[1]-Z)<.1);
    assert.ok(r,'Missing path from '+X+','+Z);
    walk.push(r.pts);
  }
  let samples=0,prev;
  for(const path of walk)for(let i=2;i<path.length;i+=2) {
    const dx=path[i]-path[i-2],dz=path[i+1]-path[i-1],n=ceil(20*hypot(dx,dz));
    for(let j=0;j<=n;j++) {
      const x=path[i-2]+dx*j/n,z=path[i-1]+dz*j/n;
      const y=world.roadAt(x,z,40,39);
      assert.ok(Number.isFinite(y),'Missing floor '+x+','+z);
      // The walking player uses .35 m and the pedestrian path test .4 m.
      for(const radius of [.35,.4])assert.ok(!world.push({x,z},radius,y+.5),'Passage blocked at '+x+','+z);
      if(prev!=null)assert.ok(abs(y-prev)<.17,'Step height '+abs(y-prev));
      prev=y;
      samples++;
    }
  }
  assert.ok(samples>275);

  const u=8/hypot(8,6.2),v=6.2/hypot(8,6.2);
  const at=(a,b)=>({x:5683.8+a*u-b*v,z:-6147+a*v+b*u});
  const floor=(a,b)=>{
    const {x,z}=at(a,b);
    return world.roadAt(x,z,40,39);
  };
  for(const side of [-1,1]) {
    assert.ok(world.push(at(side*1.74,0),.05,39.56),'Missing handrail');
    for(const end of [-1,1]) {
      assert.ok(world.push(at(side*1.25,end*1.08),.05,40.4),'Missing column');
    }
    for(let j=-16;j<=16;j++) {
      const x=side*.6,z=j/10;
      assert.ok(!world.push(at(x,z),.4,39.56),'Narrow passage');
      assert.ok(abs(floor(x,z)-39.06)<.001,'Floorboards');
    }
  }
  for(let j=0;j<4;j++)assert.ok(abs(floor(-.5,1.9+.4*j)-(38.92-.14*j))<.001,'Tread '+j);
  assert.ok(abs(floor(-.5,-1.9)-38.94)<.001,'Landward step');

  const above=(a,b,h)=>{
    const {x,z}=at(a,b);
    return world.roofAt(x,z,h);
  };
  assert.equal(above(0,0,39.06),-Infinity,'Open space under the roof');
  assert.ok(abs(above(0,0,Infinity)-43.05)<.001,'Land at the crown');
  assert.ok(abs(above(0,2.8,Infinity)-41.72)<.06,'Sloping eave');
  assert.equal(world.push(at(0,0),.4),null,'Ground queries ignore the roof');

  // The walking surface stays on the regular pavement layer. Encoded
  // local coordinates separate the wood and stone from street paving.
  function checkFinish({wall:{pos,norm,idx,detail},road}) {
    let boards=0,steps=0;
    for(let i=0;i<road.detail.length;i++) {
      const u=road.uv[i*2];
      if(road.detail[i]!==1 || u>=-8)continue;
      const j=i*3;
      assert.ok(hypot(road.pos[j]-5683.8,road.pos[j+2]+6147)<4.5,'Unexpected deck finish');
      if(u> -24) {
        assert.ok(abs(road.pos[j+1]-39.06)<.001,'Board height');
        boards++;
      } else steps++;
    }
    assert.ok(boards && steps,'Missing plank or step material');
    let high=-Infinity,count=0,painted=0;
    for(let k=0;k<idx.length;k+=3) {
      const i=idx[k]*3;
      if(abs(pos[i]-5683.8)>4.5 || abs(pos[i+2]+6147)>4.5)continue;
      count++;
      if(detail[idx[k]]===5000)painted++;
      for(let j=k;j<k+3;j++) {
        const a=idx[j]*3;
        high=Math.max(high,pos[a+1]);
        assert.ok(abs(hypot(norm[a],norm[a+1],norm[a+2])-1)<.001);
      }
    }
    assert.ok(high>43 && high<44,'Roof height '+high);
    assert.ok(painted>0,'Missing painted timber');
    return count;
  }
  const detail=checkFinish(near),simple=checkFinish(mid);
  assert.ok(simple>0 && simple<500 && simple<detail/3 && detail<8500,[simple,detail]);
  console.log('Wolyeongji pavilion',samples,'walk samples, wall triangles',detail,simple);
} finally {
  map.restore();
}
