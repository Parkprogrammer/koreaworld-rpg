import { bends, measure, passage, platformFlight, shift } from './metro-rail.js';

export const vestibule=3.2;
const {sin,cos,abs,hypot,PI}=Math;

// Work backwards from the last platform flight. A single curved landing
// joins it to the paid stairs. Pick the bearing once per station, using
// all the street stairs, including the ones opposite the main entrance.
export function concourse(exits,surfaceAt,path,dock) {
  const mouths=exits.map(exit=>{
    const lip=shift(exit,0,-2.6*exit.scale);
    lip.y=exit.y ?? surfaceAt(lip.x,lip.z);
    const foot=shift(lip,0,path.hall);
    return {exit,lip,foot,direct:hypot(foot.x-dock.x,foot.z-dock.z)};
  });
  const station=exits[0].s;
  const height=station.y ?? surfaceAt(station.x,station.z);
  const {top}=platformFlight(path,height,dock);
  const end=shift(top,0,-.9);
  // A shared hall should not force a long detour from the principal
  // staircase. Compare against an inline bank below that entrance.
  const main=mouths[0];
  const inline=bends(shift(main.lip,0,path.platform),top,4.6,false).total;
  let score=Infinity,origin;
  const approachSpan=path.gate-path.hall-2.6;
  function candidate(base) {
    const inlineEntry=base===main.lip;
    const paid=bends(shift(base,0,path.platform),top,2.6).total;
    const row=shift(base,0,path.hall-vestibule);
    const lateral=p=>(p.x-row.x)*cos(row.yaw)-(p.z-row.z)*sin(row.yaw);
    const sorted=mouths.slice().sort((a,b)=>lateral(a.foot)-lateral(b.foot));
    if(inlineEntry) {
      sorted.splice(sorted.indexOf(main),1);
      sorted.splice(Math.floor(mouths.length/2),0,main);
    }
    const offset=inlineEntry?Math.floor(mouths.length/2):(mouths.length-1)/2;
    let sum=0,worst=0,over=0;
    for(const [j,m] of sorted.entries()) {
      const x=(j-offset)*4.4;
      const approach=base===m.lip ? 0 : vestibule+bends(m.foot,shift(row,x,0),2.6).total;
      const walk=paid+approach+hypot(x,approachSpan);
      // Reserve six metres for entering the vestibule and aligning
      // with a lane. Give priority to preserving a short main approach.
      if(m===main) over=Math.max(0,walk-approachSpan-inline+6);
      sum+=walk;
      worst=Math.max(worst,walk-m.direct);
    }
    // The mean rewards all doors. Also limit the worst detour above
    // straight-line distance and long shared walks after the gates.
    const cost=sum/mouths.length+.55*worst+28*over+Math.max(0,paid-24);
    if(cost>=score) return;
    score=cost;
    origin={...base,y:height};
    sorted.forEach((m,j)=>{
      m.x=(j-offset)*4.4;
      m.straight=base===m.lip;
    });
  }
  for(let i=-8;i<=8;i++) {
    const angle=i*PI/8,r=-Math.sign(i)*2.6;
    const centre=shift(end,r,0);
    const turn=shift({...centre,yaw:top.yaw+angle},-r,0);
    const base=shift(turn,0,-path.platform-.9);
    candidate(base);
    // Slide the landing back along the same tangent if this brings
    // the public side closer to the main stairs.
    const dx=main.foot.x-base.x,dz=main.foot.z-base.z;
    const run=path.hall-vestibule-dx*sin(base.yaw)-dz*cos(base.yaw);
    if(run>3) candidate(shift(base,0,-run));
  }
  candidate(main.lip);
  const half=Math.max(8.6,...mouths.map(m=>abs(m.x)+3.25));
  return {origin,half,mouths};
}

// The street coordinates and stair bearings are independent of the hall.
// Only the active passage needs a mesh behind its recessed doorway.
export function entranceRoute(path,room,mouth) {
  if(mouth.straight) return null;
  const {lip,x}=mouth;
  const points=[{...lip}];
  for(const f of path.flights.slice(0,2)) {
    if(f.z) points.push({...shift(lip,0,f.z),y:lip.y+f.y});
    for(let i=1;i<=f.count;i++) points.push({...shift(lip,0,f.z+.30*i),
      y:lip.y+f.y-i*f.step,step:true});
  }
  const end=shift(room.origin,x,path.hall);
  end.y-=5.1;
  const approach=shift(end,0,-vestibule);
  const curve=passage(points.at(-1),approach,2.6,true);
  points.push(...curve.points.slice(1),end);
  return measure(points);
}

export function joinConcourse(path,room) {
  const {hall,frame,floor,width}=path;
  const result={...path,room,
    use(mouth) {
      result.mouth=mouth;
      result.route=entranceRoute(path,room,mouth);
      result.lip=result.route ? hall-result.route.length : 0;
    },
    frame(z) {
      if(!result.route || z>=hall) return frame(z);
      const p=result.route.at(z-result.lip);
      return shift(p,0,Math.min(0,z-result.lip));
    },
    floor(z) {
      return result.route && z<hall ? result.frame(z).y-room.origin.y : floor(z);
    },
    width(z) {
      if(z>=hall && z<path.gate-1.3) return room.half-.37;
      return width(z);
    }
  };
  result.use(room.mouths[0]);
  return result;
}
