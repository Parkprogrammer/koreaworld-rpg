// A native trip holds one explicit local slot. No account, browser profile
// or system storage is opened here. One commit includes position, active
// wallet, player XP, stamps and souvenirs, preserving the other records.
import { ACTIVE,RESUME,QUEST,parseGameRecord as read } from '../life-state.mjs';
import { JOURNEY,FLIGHT } from './progress.mjs';
import { locate, manifest } from './terrain.mjs';
import { residentBody } from './nation.mjs';
import { fleetStorage } from './energy.mjs';
import { localResident } from './wardrobe.mjs';
import { createCityCore } from '../../../public/journey/city-core.js';
import { CITY_DATA } from '../../../public/journey/city-data.js';
import { FOOD_DATA } from '../../../public/journey/food-data.js';
import { discoveryPay } from '../../../public/journey/city-discovery.js';
import { createSouvenirs } from '../../../public/journey/souvenir.js';
import { seoulHour } from '../../../src/session-time.js';

const o=manifest.origin;
const toXZ=(lat,lon)=>[(lon-o.lon)*o.kx,(o.lat-lat)*o.kz];
const validTime=t=>Number.isSafeInteger(t)&&t>0&&Number.isFinite(new Date(t).getTime());

export function openTrip(slot,clock=Date.now) {
  const rows=slot.rows;
  if (!rows[ACTIVE] || !rows[RESUME]) throw Error('Start a resident in pc:local before continuing in pc:drive');
  const before=read(rows[RESUME]), now=clock();
  const {x,z}=locate(before.lat,before.lon);
  if (!validTime(now) || before.u!==rows[ACTIVE]) throw Error('Invalid local continuation');
  const utcMs=Math.round(now+(before.h-seoulHour(now))*3600000);
  const core=createCityCore(CITY_DATA,toXZ,read(rows[JOURNEY]||'{}'),FOOD_DATA);
  const gifts=createSouvenirs(core.saved);
  const wallet=read(rows[QUEST]||'{}');
  const energy=fleetStorage(rows);
  const balance=()=>({won:wallet.won??0,xp:wallet.xp??0});
  let latest,failed=false,busy=false,lastCheck=-Infinity,lastSave=-Infinity;
  const flush=async()=>{
    if (failed || busy) throw Error('Reopen the local trip before saving again');
    if (!latest) return false;
    const {lat,lon,sky,frame,player}=latest;
    const t=clock();
    if (!validTime(t)) throw Error('Invalid local clock');
    const fix={lat:+lat.toFixed(6),lon:+lon.toFixed(6)};
    rows[RESUME]=JSON.stringify({...before,...fix,h:+sky.hour.toFixed(3),pl:core.current?.name||before.pl,t});
    // Resume hovering, never replay a stale thrust key or a cruise target.
    if (player.mode==='fly') {
      const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
      rows[FLIGHT]=JSON.stringify({v:1,u:before.u,...fix,alt:player.position[1],
        yaw:angle(player.yaw),camYaw:angle(player.camYaw),camPitch:player.camPitch});
    } else delete rows[FLIGHT];
    busy=true;
    try {
      energy.snapshot();
      const changed=await slot.save(rows);
      latest=null;
      lastSave=frame;
      return changed;
    } catch(e) {
      failed=true;
      throw e;
    } finally { busy=false; }
  };
  async function update(frame) {
    if (failed || busy) throw Error('Trip unavailable');
    const {lat,lon,sky}=frame;
    if (!Number.isSafeInteger(frame.frame) || frame.frame<lastCheck || !(sky?.hour>=0&&sky.hour<=24))
      throw Error('Invalid trip frame');
    latest=frame;
    // Native simulation is 60 Hz. The game polls for discoveries at 2 Hz.
    if (frame.frame-lastCheck<30) return;
    lastCheck=frame.frame;
    const pos=locate(lat,lon);
    const now=clock();
    if (!validTime(now)) throw Error('Invalid local clock');
    const event=core.step(pos.x,pos.z,now);
    const {xp,won}=discoveryPay(event);
    if (event.first) gifts.grant(event.arrive.id,now);
    const found=event.first||event.found.length||event.foodFound.length;
    if (found) {
      const prev=balance();
      wallet.xp=prev.xp+xp;
      wallet.won=prev.won+won;
      rows[QUEST]=JSON.stringify(wallet);
      rows[JOURNEY]=JSON.stringify(core.saved);
    }
    // No teleport is available in a slot-bound drive. Previously held web
    // payments stay with the web session until its own release condition.
    if (found || frame.frame-lastSave>=300) await flush();
    return found?{xp,won}:undefined;
  }
  const flight=rows[FLIGHT] && read(rows[FLIGHT]);
  const body=residentBody(before.u,utcMs,localResident(rows,before.u),before);
  return {start:{x,z,street:false,utcMs,flight,body,energy},balance,update,flush};
}
