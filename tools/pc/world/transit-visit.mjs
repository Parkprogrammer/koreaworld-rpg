// Browser test in a disposable solo game. Older packs still support map
// travel. Current ones highlight a station, then use actual readers and
// train doors. A railway stamp and a paid subway trip are distinct events.
export async function transitVisit() {
  const g=window.__game;
  const [cities,q]=await Promise.all([g.loadCities(),g.ensureQuests()]);
  const {subway,st}=g;
  const station=subway.stations.find(s=>s.name==='서울역'),start=st.pos.clone();
  const check=(ok,message)=>{if (!ok) throw Error(message);};
  check(station,'Missing Seoul Station');
  const saved=!!cities.rail.saved[station.name],initial=q.stats().won;
  const target=subway.rideTo(station);
  check(target===station,'Rail map lost destination');
  if (subway.walkable) {
    check(st.pos.equals(start) && !st.metro && initial===q.stats().won &&
      saved===!!cities.rail.saved[station.name],'Map selection moved the player or paid a reward');
    // Arrive by the ordinary city travel action before testing the station.
    check(await g.safeTeleport(target.spawnX,target.spawnZ,target.name)!==false,'Station travel failed');
  }
  const result={name:target.name,distance:start.distanceTo(st.pos),
    error:Math.hypot(target.spawnX-st.pos.x,target.spawnZ-st.pos.z)};
  const stamped=!!cities.rail.saved[station.name],before=q.stats().won;
  cities.checkRail(st.pos.x,st.pos.z);
  await g.ensureQuests();
  const reward=stamped?0:cities.guideFacts().reward.rail[1];
  check(cities.rail.saved[station.name] && q.stats().won-before===reward,'Rail stamp and wallet disagree at Seoul Station');
  cities.checkRail(st.pos.x,st.pos.z);
  await g.ensureQuests();
  check(q.stats().won-before===reward,'Repeated railway reward');
  if (!subway.walkable) return result;

  const controls=await g.ensureInteract();
  const originalHour=g.hour,wall=Date.now;
  const forward=count=>{
    for (let i=0;i<count && st.metro;i++) st.metro.step(.05,[1,0,true]);
  };
  try {
    g.hour=13;
    const quote=controls.metroQuote(station);
    check(!quote.closed && quote.sf>0,'Expected an open reader and a paid trip');
    if (q.stats().won<quote.sf) q.addWon(quote.sf);
    const balance=q.stats().won;
    const {mx,mz,yaw}=g.scene.userData.mxSeoul()[station._i];
    const dx=Math.sin(yaw),dz=Math.cos(yaw);
    st.pos.set(mx+.12*dx,0,mz+.12*dz);
    st.pos.y=g.surfaceAt(st.pos.x,st.pos.z);
    st.onGround=true;
    g.velVec.set(2*dx,0,2*dz);
    subway.update(.05,st.pos,g.env.tod);
    const t=st.metro;
    check(t?.station===station,'Walking across the mouth did not open the station');
    const first=t.runs[0],i=first.start;
    // Hold wall time between simulation steps, then advance it according
    // to the actual first service. No synthetic ticket or boarding method.
    const cycle=1+Math.ceil((wall()/1000-first.times[i])/first.headway);
    const arrival=index=>(cycle*first.headway+first.times[index])*1000;
    let at=arrival(i)-3000;
    Date.now=()=>at;
    const limit=Math.ceil((t.path.gate-t.path.lip+t.room.half+2)*4);
    for (let k=0;k<limit && !t.barrier.pending;k++) forward(1);
    check(t.barrier.pending,'Missed entry reader');
    for (let k=0;k<24 && t.barrier.pending;k++) await Promise.resolve();
    check(t.barrier.ticket && balance-q.stats().won===quote.sf,'Entry reader must charge the quoted fare once');
    forward(Math.ceil(t.path.edge*4)+10);
    check(!t.ride && Math.abs(t.z-t.path.edge+.49)<.01,'Platform did not stop at closed doors');
    at=arrival(i)+1300;
    forward(5);
    check(t.ride && t.ride.cycle===cycle && t.ride.doors===1,'Missed the advertised train');
    const from=st.pos.clone();
    at+=900;
    t.step(.05,[0,1,false]);
    at=arrival(i)+10000+t.run.tracks[i].duration*500;
    t.step(.05,[0,0,false]);
    check(t.ride.speed>0 && !t.ride.doors && st.pos.distanceTo(from)>20,'Carriage failed to leave');
    at=arrival(i+1)+1300;
    t.step(.05,[0,0,false]);
    const to=t.run.order[i+1];
    check(t.ride.index===i+1 && t.ride.doors===1 && !t.ride.speed,'Expected next stop with open doors');
    st.camYaw=t.yaw;
    for (let k=0;k<10 && st.metro===t;k++) forward(1);
    check(st.metro?.station===to && !st.metro.ride,'Failed to alight');
    at+=1400;
    const exit=st.metro;
    exit.step(.05,[0,0,false]);
    const steps=Math.ceil(exit.path.edge*4)+10;
    forward(steps);
    check(exit.settle.pending,'Missed exit reader');
    for (let k=0;k<24 && exit.settle.pending;k++) await Promise.resolve();
    forward(steps+Math.ceil((exit.room.half-exit.path.lip)*4));
    check(!st.metro && balance-q.stats().won===quote.sf,'Short ride charged twice or failed to exit');
    return {...result,arrival:to.name,fare:quote.sf,trainDistance:st.pos.distanceTo(from)};
  } finally {
    Date.now=wall;
    g.hour=originalHour;
    st.metro?.cancel();
  }
}
