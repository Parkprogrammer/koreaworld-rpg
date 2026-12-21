import { measure, passage, shift } from './metro-rail.js';

// The first stair defines one station coordinate frame. Other entrances
// fan into numbered openings along the unpaid side of the same room.
export function concourse(exits,surfaceAt) {
  const mouths=exits.map((exit,i)=>{
    const lip=shift(exit,0,-2.6*exit.scale);
    lip.y=exit.y ?? surfaceAt(lip.x,lip.z);
    const x=5.2*Math.ceil(i/2)*(i%2?1:-1);
    return {exit,lip,x};
  });
  const origin=mouths[0].lip;
  const half=Math.max(5.4,...mouths.map(m=>Math.abs(m.x)+2.7));
  return {origin,half,mouths};
}

// Secondary stairs have the same two flights as the street opening.
// Measure the walk from the real lip, around bends, to its hall opening.
// Store only the active branch and a straight preview at the other doors.
export function entranceRoute(path,room,mouth) {
  if(!mouth.x) return null;
  const {lip,x}=mouth;
  const points=[{...lip}];
  for(const f of path.flights.slice(0,2)) {
    if(f.z) points.push({...shift(lip,0,f.z),y:lip.y+f.y});
    for(let i=1;i<=f.count;i++) points.push({...shift(lip,0,f.z+.30*i),
      y:lip.y+f.y-i*f.step,step:true});
  }
  const end=shift(room.origin,x,path.hall);
  end.y-=5.1;
  const approach=shift(end,0,-5);
  const curve=passage(points.at(-1),approach);
  points.push(...curve.points.slice(1),end);
  return measure(points);
}

export function joinConcourse(path,room) {
  const {hall,frame,floor,width}=path;
  const result={...path,room,lip:0,
    use(mouth) {
      result.mouth=mouth;
      result.route=entranceRoute(path,room,mouth);
      result.lip=result.route?hall-result.route.length:0;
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
      if(z>=hall && z<path.gate-4.32) return room.half-.37;
      return width(z);
    }
  };
  result.use(room.mouths[0]);
  return result;
}
