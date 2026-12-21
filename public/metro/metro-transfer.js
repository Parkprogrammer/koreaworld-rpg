import { DECK, measure, passage, shift } from './metro-rail.js';

const {PI,abs,ceil,hypot}=Math;
export const WALL=13.6;
export const HALF=1.15;

// Leave all transfers accessible even at a five-line station. The near
// and far lanes also serve other directions and branch platforms.
export function portals(lines,here,alternatives=[],islandFace=null) {
  const targets=lines.filter(id=>id!==here).map(id=>({id}));
  // The other face of this island is reached across the platform floor.
  // A separate branch platform on the same line still needs stairs.
  for (const platform of alternatives) {
    if (platform!==islandFace) targets.push({id:here,platform});
  }
  if (targets.length===1) targets.push({...targets[0]});
  return targets.map((target,i)=>{
    const inset=targets.length>2+i%2 ? 2.69+2.55*Math.floor(i/2) : 3.4;
    return {...target,side:i%2===0?1:-1,inset,half:HALF};
  });
}

export function mouth(deck,portal) {
  const p=shift(deck,portal.side*WALL,-portal.inset-1.7);
  p.yaw+=portal.side*PI/2;
  return p;
}

function stairs(a,rise) {
  const points=[a];
  const run=d=>{
    const p=shift(points.at(-1),0,d);
    points.push(p);
    return p;
  };
  run(2);
  const flights=ceil(abs(rise)/3);
  const steps=ceil(abs(rise)/flights/.1667);
  for(let j=0;j<flights;j++) {
    for(let i=0;i<steps;i++) {
      const p=run(.30);
      p.y+=rise/(steps*flights);
      p.step=true;
    }
    run(1.7);
  }
  return points;
}

export function approachSteps(deck,portal,rise) {
  return measure(stairs(mouth(deck,portal),rise));
}

function reverse(points) {
  return points.slice().reverse().map((p,i)=>({...p,yaw:p.yaw+PI,step:!!points[points.length-i]?.step}));
}

// The connecting passage runs halfway between two rail decks. Longer
// transfers use another flight parallel to (and outside) each intervening
// pair of bores. Both ends land exactly on a real platform threshold.
export function transferPath(a,b,intermediate=[]) {
  const rise=b.y-a.y;
  const dir=Math.sign(rise);
  intermediate=intermediate.filter((d,i,all)=>(d.y-a.y)*dir>0 && (b.y-d.y)*dir>0 &&
    !all.slice(0,i).some(prev=>prev.y===d.y));
  const decks=[a,...intermediate,b];
  const points=stairs(a,rise?(decks[1].y-a.y)/2:DECK/2);
  const end=reverse(stairs(b,rise?(decks.at(-2).y-b.y)/2:DECK/2));
  function join(part) {
    const turn=passage(points.at(-1),part[0]).points;
    points.push(...turn.slice(1,-1),...part);
  }
  for(const [i,deck] of intermediate.entries()) {
    let best,score=Infinity;
    for (const side of [-1,1]) {
      const landing=mouth(deck,{side,inset:4.5});
      landing.y=(deck.y+decks[i].y)/2;
      const flight=stairs(landing,(decks[i+2].y-decks[i].y)/2);
      const prev=points.at(-1),next=end[0],last=flight.at(-1);
      const d=hypot(prev.x-landing.x,prev.z-landing.z)+hypot(last.x-next.x,last.z-next.z);
      if (d<score) { score=d; best=flight; }
    }
    join(best);
  }
  join(end);
  return measure(points);
}

export function otherDoor(start,deck,options) {
  let best,dist=Infinity;
  for (const p of options) {
    const end=mouth(deck,p);
    const d=hypot(end.x-start.x,end.z-start.z);
    if (d<dist) { best=p;dist=d; }
  }
  return best;
}

export function nearestPortal(doors,side,inset) {
  let best;
  for(const p of doors) if(p.side===side && (!best || abs(inset-p.inset)<abs(inset-best.inset))) best=p;
  return best;
}
