// Exercise the real reader, train door and exit on the loopback client.
// Only the test clock advances between trains. World coordinates after
// entering the station come from the passenger controller.
export async function metroTrip() {
  const g=window.__game, {subway,st}=g;
  const [cities,q]=await Promise.all([g.loadCities(),g.ensureQuests()]);
  const check=(ok,message)=>{ if(!ok)throw Error(message); };
  const origin=st.pos.clone();
  const station=subway.stations.find(s=>s.name==='서울역');
  check(station && subway.rideTo(station)===station,'Seoul Station must be selectable');
  let fare;
  // Archived clients can still travel directly from the line map.
  if(subway.walkable) {
    check(origin.equals(st.pos) && !st.metro,'Selecting a stop on the map moved the player');
    const from=subway.stations.find(s=>s.name==='남영');
    const hour=g.hour,real=Date.now;
    check(from,'Missing Namyeong entrance');
    try {
      g.hour=12;
      const dx=Math.sin(from.exitYaw),dz=Math.cos(from.exitYaw);
      const lip=2.6*(from.exits[0][4]||1)-.12;
      const x=from.exitX-lip*dx,z=from.exitZ-lip*dz;
      st.pos.set(x,g.surfaceAt(x,z),z);
      st.onGround=true;
      g.velVec.set(2*dx,0,2*dz);
      subway.refreshHeights(st.pos);
      subway.update(.05,st.pos);
      const t=st.metro;
      check(t?.station===from,'Could not enter Namyeong');
      const departure=st.pos.clone();
      const forward=(until,n)=>{
        for(let i=0;i<n && st.metro && !until();i++)st.metro.step(.05,[1,0,true]);
        check(until(),'Passenger did not reach the next stage at '+st.metro?.station.name);
      };
      const settle=async reader=>{
        // Both the account and the quest store are already loaded.
        // Let the actual charge and its promise chain complete.
        for(let i=0;i<64 && reader.pending;i++)await Promise.resolve();
        check(reader.ticket,'Metro fare was not settled');
      };
      const run=t.runs[0],start=run.start;
      check(run.order[start+1]===station,'Wrong platform for Seoul Station');
      const cycle=Math.ceil((real()/1000-run.times[start])/run.headway);
      const arrival=i=>(cycle*run.headway+run.times[i])*1000;
      let now=arrival(start)-3000;
      Date.now=()=>now;
      const before=q.stats().won,quote=g.interact.metroQuote(from);
      forward(()=>t.barrier.pending,1200);
      await settle(t.barrier);
      fare=before-q.stats().won;
      check(fare>0 && fare===quote.sf,'Metro fare and wallet disagree');
      forward(()=>t.z>=t.path.edge-.5,1200);
      check(!t.ride,'Boarded before the train arrived');
      now=arrival(start)+1700;
      forward(()=>t.ride,8);
      now=arrival(start)+10000+run.tracks[start].duration*500;
      t.step(.05,[0,0,false]);
      check(t.ride.speed>0 && !t.ride.doors,'Train did not move with closed doors');
      now=arrival(start+1)+1600;
      t.step(.05,[0,0,false]);
      check(t.ride.index===start+1 && t.ride.doors===1,'Train did not stop at Seoul Station');
      st.camYaw=t.yaw;
      forward(()=>st.metro!==t,12);
      const dest=st.metro;
      check(dest?.station===station && dest.transfer,'Wrong metro stop');
      now+=1500;
      dest.step(.05,[0,0,false]);
      forward(()=>dest.settle.pending,1200);
      await settle(dest.settle);
      forward(()=>!st.metro,1200);
      check(departure.distanceTo(st.pos)>200,'Did not travel between stations');
    } finally {
      Date.now=real;
      g.hour=hour;
    }
  }
  // Settle the railway stamp before the taxi, receipt and phone gift.
  const stamped=Boolean(cities.rail.saved['서울역']),before=q.stats().won;
  cities.checkRail(st.pos.x,st.pos.z);
  await g.ensureQuests();
  const credit=stamped?0:cities.guideFacts().reward.rail[1];
  check(cities.rail.saved['서울역'] && q.stats().won-before===credit,'Rail stamp and wallet disagree at Seoul Station');
  cities.checkRail(st.pos.x,st.pos.z);
  await g.ensureQuests();
  check(q.stats().won-before===credit,'Repeated railway reward');
  return {name:station.name,fare,distance:origin.distanceTo(st.pos),
    error:Math.hypot(station.spawnX-st.pos.x,station.spawnZ-st.pos.z)};
}
