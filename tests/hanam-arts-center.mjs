import assert from 'node:assert/strict';
import fs from 'node:fs';
import {checkCivic} from './helpers/civic-landmark.mjs';

const atlas=JSON.parse(fs.readFileSync('public/data/korea-atlas.json'));
const ref=47*105+24;
const pads=atlas.cfg.pads.filter(([tx,tz,k])=>tx===20&&tz===2&&k===ref);
assert.equal(pads.length,1);
const rows=pads[0][3],cells=new Map(rows);
assert.ok(rows.length>64&&cells.size===rows.length);
assert.ok(!cells.has(0),'preserve the central height sample');
for(const [k,rise] of cells)assert.ok(k+ref>=0&&k+ref<105**2&&Number.isInteger(rise));

const y=.32;
const c=Math.cos(1.0795),s=Math.sin(1.0795);
const foyer=(x,v)=>[-46.91+c*x+s*v,-11.76-s*x+c*v];
const path=(...P)=>P.map(([u,v,h=y])=>[u,v,h]);
await checkCivic({
  id:'hanam-arts-center',x:20220,z:2450,ry:-.659,h:32.24,dem:27,
  hidden:[4,12,12],excludeYards:true,fallback:31.5,
  clearance:3.2,meshClearance:3.2,
  check({wall,walk,roof,sight,floor}){
    // The five roof lights follow the large hall, not the axis of
    // the forecourt. The court must stay open directly below the sky.
    for(let i=0;i<5;i++){
      const u=-15.91+i*5.82+2.04;
      roof?.(...foyer(u,-5.15),25.2,.006);
      if(i===0)roof?.(u,-5.15,5.463,.047);
      if(i===2||i===3)roof?.(u,-5.15,y,.047);
    }
    // A diagonal across each return should hit the same plane on
    // foot and in the mesh, including the two short side approaches.
    for(const [u,v,h]of [
      [73.68,-29.712,.32-.965*.5-.372],
      [75.19,37.51,.32-1.73*.5-1.75*.25],
      [-41.65,37.51,.32-1.01*.25-1.75*.25],
      [73.68,-27.12,.32-1.93*.25]
    ]){
      roof?.(u,v,h,.019,h+1.123);
      floor?.(u,v,h);
    }
    roof?.(-19.84,30.55,y,.047);
    for(const shift of [-1.842,0,1.842]){
      walk(path([72.77,12.91+shift,y-.6*1.254/6.04],[72.17,12.91+shift],[-15.41,12.91+shift]));
      walk(path([31.87+shift,12.91],[31.87+shift,26.32]));
      walk(path([20.21+shift,-24.72],[20.21+shift,-14.62]));
      walk(path([20.58+shift,12.91],[20.58+shift,8.632],[20.58+shift,2.68,-2.4],[20.58+shift,-10.58,-2.4]));
      for(const u of [-10.27+shift,-.57+shift]){
        walk(path(foyer(u,27.88),foyer(u,37.54)));
        wall(...foyer(u,26.88),y+1.33,true);
        roof?.(...foyer(u,30.07),5.463,.06,6.128);
      }
    }
    for(const offset of [-3.07,-1.842,-.614,.614,1.842,3.07]){
      for(const u of [-10.27+offset,-.57+offset])
        sight?.(...foyer(u,28.91),y+1.428,...foyer(u,26.957));
      sight?.(20.21+offset,-23.672,y+1.411,20.21+offset,-25.622);
      sight?.(31.87+offset,25.274,y+1.411,31.87+offset,27.221);
    }
    // Check the closing jambs past the transparent sidelights. The
    // transom rails used to end without an upright on either side.
    for(const k of [-4.572,4.572]){
      sight?.(20.21+k,-23.672,y+.994,20.21+k,-25.543,.006);
      sight?.(31.87+k,25.274,y+.994,31.87+k,27.142,.006);
    }
    for(const [u,v,h] of [[20.21,-23.91,y],[31.87,25.82,y],[21.41,-5.5,-2.4],[66.18,9.16,y]]){
      floor?.(u,v,h,Infinity);
      roof?.(u,v,h,.055,h+1.59);
    }
    for(let k of [-1,1]){
      wall(20.21+k*6.738,-22.66,1.72,true);
      walk(path([20.21+k*3.75,-24.881],[20.21+k*5.13,-21.71]));
    }
    roof?.(20.21,-22.61,9.937,.011);
    // The two gallery roofs carry the inner row of colonnade posts.
    // Cross the shaft above each roof, below the walk's upper beam.
    for(const [v,h] of [[-17.476,10.053],[-10.064,5.363]]){
      wall(49.478,v,h+.672,true);
      wall(50.332,v,h+.672,false);
      roof?.(49.478,v,12.204,.015);
      roof?.(49.478,v,h+.436,.015,h+.658);
    }
    // The tree beds keep a straight path on either side. A camera
    // above the coping must still see the trunk as a solid obstacle.
    for(const [u,v] of [[-7.461,1.14],[.986,-3.18],[10.846,23.256],[66.712,-2.753]]){
      wall(u,v,y+1.76,true);
      wall(u+1.947,v,y+.55,false);
    }
    // Both rows of columns interrupt the east-west line. Walk around
    // them, keeping the fascia and the pier beside the foyer solid.
    walk(path([71.79,19.52],[61.063,19.52],[59.463,20.84],[47.465,20.84],[45.89,19.52],[35.75,19.52]));
    walk(path(foyer(11.8,30.45),foyer(17.5,30.45),[-9.47,-16.49],[-1.56,-18.65],[3.615,-18.28],[3.615,16.74]));
    for(const [u,v] of [[49.478,4.76],[57.617,12.172],[9.62,-8.11],[31.511,-1.76],
      [49.478,19.52],[57.617,19.52],[-16.86,-9.05]])
      wall(u,v,y+.555,true);
  }
});
