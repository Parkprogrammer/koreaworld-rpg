import { createRailway, platformTrain } from './metro-rail.js';

// A platform is defined by the track through the station. Two trains on
// a shared trunk use the same platform even if their termini differ.
export function createTimetable(stations,services,ground) {
  const railway=createRailway(stations,services,ground);
  const byId=new Map(stations.map(s=>[s.id,s]));
  const groups=new Map(stations.map(s=>[s,new Map()]));
  for (const {line,stops} of services) {
    const path=stops.map(id=>byId.get(id));
    const loop=line==='6' ? path.lastIndexOf(path[0]) : -1;
    function add(i,step) {
      const station=path[i], next=path[i+step];
      const map=groups.get(station);
      if(!map.has(line)) map.set(line,[]);
      const platforms=map.get(line);
      const split=station.id==='ov-090' && line==='경의중앙';
      let platform=!split && platforms.find(p=>p.next===next ||
        (p.previous && p.previous===path[i-step] && p.service!==stops));
      if (!platform) {
        platform={line,next,previous:path[i-step],service:stops,trains:[]};
        platforms.push(platform);
      }
      platform.trains.push({line,service:stops,from:station,to:next,stops:[station,next]});
    }
    for(let i=1;i<path.length;i++) {
      add(i-1,1);
      if(i>loop) add(i,-1);
    }
  }
  const platforms=(s,line)=>groups.get(s)?.get(line) || [];
  const lines=s=>[...groups.get(s).keys()];
  function runs(platform) {
    return platform.trains.map(leg=>railway.plan(leg));
  }
  function locate(run,i,line) {
    return platforms(run.order[i],line).find(p=>p.trains.some(l=>l.to===run.order[i+1] &&
      (run.order[i].id!=='ov-090' || l.service.includes('sinchon-rail')===run.local)));
  }
  return {lines,platforms,runs,locate,plan:railway.plan};
}

export function trainAtPlatform(runs,now) {
  let first, upcoming, best=Infinity, wait=Infinity;
  for(const run of runs) {
    // Keep the departing car visible while the board already counts
    // down to the next train, which may be on the other branch.
    const train=platformTrain(run,now);
    const arrival=train.arrival+(train.age>15 ? run.headway*1000 : 0);
    if (train.wait<wait) { wait=train.wait; upcoming=run; }
    if (arrival<best) { best=arrival; first={...train,run}; }
  }
  first.wait=wait;
  first.advertised=first.canBoard ? first.run : upcoming;
  return first;
}

// Match the original collector index even if an exit is unavailable.
export function regionalServices(data,stations) {
  const ids=new Map(stations.map(s=>[s._i-1000,s.id]));
  return data.services.map((indices,i)=>({
    line:data.lines[i][2].replace(' ','').replace('호선',''),
    stops:indices.map(j=>ids.get(j)).filter(Boolean)
  })).filter(s=>s.stops.length>1);
}
