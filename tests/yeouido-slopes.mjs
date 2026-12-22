import assert from 'node:assert/strict';
import fs from 'node:fs';
import {heightAt} from '../scripts/bake-props.mjs';
import {setHanRiverData} from '../src/hanriver.js';
import {HAN_BRIDGE_PROFILES, deckYAt} from '../src/han-geo.js';
setHanRiverData(JSON.parse(fs.readFileSync(new URL('../public/data/han-river.json',import.meta.url))));
const b=HAN_BRIDGE_PROFILES[8],d=b.decks[0];
const road=(s,l)=>s>=d.sA ? deckYAt(d,s) :
  heightAt(b.x1+s*b.ux-l*b.uz,b.z1+s*b.uz+l*b.ux)+.135;
for(const [s,y] of [[-30,20.035],[299,20.523],[437,21.255],[570,21.61],[684,21.225],[898,20.755]])
  assert(Math.abs(road(s,11)-y)<.01);
for(const lateral of [-16,-9,9,16]){
  for(let s=-210;s<1000;s++){
    const slope=road(s+1,lateral)-road(s,lateral);
    assert(Math.abs(slope)<.05,'Mapo grade '+[s,lateral,slope]);
    if(s<100)assert(slope>-.01,'sag at '+[s,lateral,slope]);
  }
}
console.log('PASS Mapo approach, deck survey heights and longitudinal grade');
