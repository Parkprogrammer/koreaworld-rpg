// Exercise the real reader, train door and exit on the loopback client.
// Only the test clock advances between trains. World coordinates after
// entering the station come from the passenger controller.
export async function transitVisit() {
  const g=window.__game, {subway,st}=g;
  const [cities,q]=await Promise.all([g.loadCities(),g.ensureQuests()]);
  const check=(ok,message)=>{ if(!ok)throw Error(message); };
  const origin=st.pos.clone();
  const station=subway.stations.find(s=>s.name==='서울역');
  const saved=!!cities.rail.saved['서울역'],initial=q.stats().won;
  check(station && subway.rideTo(station)===station,'Seoul Station must be selectable');
  let fare;
  // Archived clients can still travel directly from the line map.
  if(subway.walkable) {
    check(origin.equals(st.pos) && !st.metro && initial===q.stats().won &&
      saved===!!cities.rail.saved['서울역'],'Map selection moved the player or paid a reward');
    const from=subway.stations.find(s=>s.name==='남영');
    const controls=await g.ensureInteract();
    const hour=g.hour,real=Date.now;
    try {
      g.hour=12;
      const {mx,mz,yaw}=g.scene.userData.mxSeoul()[from._i];
      const dx=Math.sin(yaw),dz=Math.cos(yaw);
      const x=mx+.12*dx,z=mz+.12*dz;
      st.pos.set(x,g.surfaceAt(x,z),z);
      st.onGround=true;
      g.velVec.set(2*dx,0,2*dz);
      subway.refreshHeights(st.pos);
      subway.update(.05,st.pos,g.env.tod);
      const t=st.metro;
      check(t?.station===from,'Could not enter Namyeong');
      const forward=(until,n)=>{
        for(let i=0;i<n && st.metro && !until();i++)st.metro.step(.05,[1,0,true]);
        check(until(),'Passenger stopped before '+until);
      };
      const settle=async reader=>{
        for(let i=0;i<64 && reader.pending;i++)await Promise.resolve();
        check(reader.ticket,'Metro fare was not settled');
      };
      const run=t.runs[0],start=run.start;
      check(run.order[start+1]===station,'Wrong platform for Seoul Station');
      const cycle=1+Math.ceil((real()/1000-run.times[start])/run.headway);
      const arrival=i=>(cycle*run.headway+run.times[i])*1000;
      let now=arrival(start)-3000;
      Date.now=()=>now;
      const before=q.stats().won,quote=controls.metroQuote(from);
      check(!quote.closed && quote.sf>0 && before>=quote.sf,'Cannot pay the quoted fare with the taxi earnings');
      const steps=trip=>Math.ceil((trip.path.edge-trip.path.lip+trip.room.half+4)*4);
      forward(()=>t.barrier.pending,steps(t));
      await settle(t.barrier);
      fare=before-q.stats().won;
      check(fare===quote.sf,'Metro fare and wallet disagree');
      forward(()=>t.z>=t.path.edge-.5,steps(t));
      t.step(.05,[1,0,true]);
      check(Math.abs(t.z-t.path.edge+.49)<.01,'Passenger crossed a closed door');
      check(!t.ride,'Boarded before the train arrived');
      now=arrival(start)+1700;
      forward(()=>t.ride,8);
      check(t.ride.cycle===cycle && t.ride.doors===1,'Missed the advertised train');
      const platform=st.pos.clone();
      now=arrival(start)+10000+run.tracks[start].duration*500;
      t.step(.05,[0,0,false]);
      check(t.ride.speed>0 && !t.ride.doors && st.pos.distanceTo(platform)>20,'Train did not move with closed doors');
      now=arrival(start+1)+1600;
      t.step(.05,[0,0,false]);
      check(t.ride.index===start+1 && !t.ride.speed && t.ride.doors===1,'Train did not stop at Seoul Station');
      st.camYaw=t.yaw;
      forward(()=>st.metro!==t,12);
      const dest=st.metro;
      check(dest?.station===station && !dest.ride && dest.transfer,'Wrong metro stop');
      now+=1500;
      dest.step(.05,[0,0,false]);
      forward(()=>dest.settle.pending,steps(dest));
      await settle(dest.settle);
      forward(()=>!st.metro,steps(dest));
      check(before-q.stats().won===fare,'Short ride charged twice');
    } finally {
      Date.now=real;
      g.hour=hour;
      st.metro?.cancel();
    }
  }
  // Settle the railway stamp before the receipt and phone gift.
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
