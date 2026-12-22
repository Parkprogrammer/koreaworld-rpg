// Both helipads share the same datum. Check the upper roof and each
// step of the wings from the collision world and from the rendered GLB.
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {heightAt} from '../scripts/bake-props.mjs';
import {checkFittedTowers} from './helpers/fitted-towers.mjs';

const pair={detail:true,meshes:3,floors:40,tile:'-5_4'};
const sites=new Map([
  ['gongdeok-president-101',{...pair,index:216,center:[-2446.048,2409.306],address:[-2446,2409],
    landing:[2.761,2.573,152.5],inward:[-1,-.013]}],
  ['gongdeok-president-102',{...pair,index:214,center:[-2393.692,2375.171],address:[-2394,2375],
    landing:[0.979,0.393,148.56],inward:[.0064,-1]}],
]);
await checkFittedTowers(sites,'-3_2',({u,v,h,roof,dest,close,site,point,ray})=>{
  // Look at the rendered trim under each leaf, not just the search pin.
  // The pavement used to miss the lower end by more than 1.6 metres.
  const [,,,,x,z]=site.pin;
  const inward=point(...site.inward).sub(point(0,0)).normalize();
  const side=new Vector3(-inward.z,0,inward.x);
  const door=new Vector3(x,heightAt(x,z)+.77,z);
  const down=new Vector3(0,-1,0);
  for(let j=-2.5;j<3;j++){
    const pane=ray(door.clone().addScaledVector(side,.94*j),inward);
    const sill=ray(pane.addScaledVector(inward,-.015),down);
    close(sill.y,heightAt(sill.x,sill.z)+.121,.047);
  }
  close(dest.y,163.5);
  for(const sign of [-1,1]){
    for(const [radius,top] of [[22,43.1+25*(163.5-6.7-43.1)/32],
      [18,43.1+29*(163.5-6.7-43.1)/32],[15,156.8],[11,162.48]]){
      roof(u+sign*radius,v,h+top-163.5);
      roof(u,v+sign*radius,h+top-163.5);
    }
  }
  assert.equal(dest.y.toFixed(1),'163.5');
});
console.log('[PASS] Gongdeok: two entrances and a level pair of crowns');
