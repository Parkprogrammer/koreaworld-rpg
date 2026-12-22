import { grade, lineup, nearby, pavementLevel } from './layout.js';

export function airfields(THREE,scene,collider) {
  collider.lineup = lineup;
  let current, pending, active, retry = 0;
  // Start well outside the approach. Do not build a stale destination
  // if the player has already jumped to a different airfield.
  function update(pos) {
    const field = nearby(pos.x,pos.z,5800);
    if (field!==current) {
      active?.dispose();
      active = null;
      current = field;
      retry = 0;
    }
    if (!current || active || pending || performance.now()<retry) return;
    pending = import('./render.js').then(m=>{
      if(!current)return;
      const model=active=m.buildAirport(THREE,scene,collider,current);
      if(model.standsAt.length)import('./stands.js').then(async s=>{
        const pack=await s.loadParkedJets();
        if(active===model)model.fill(THREE,pack,s.parkedJets);
      }).catch(e=>console.warn('Parked aircraft',e));
    }).catch(e=>{
      retry = performance.now()+5000;
      console.warn('Airport scenery',e);
    }).finally(()=>{pending=null;});
  }
  return {update,grade,pavementLevel};
}
