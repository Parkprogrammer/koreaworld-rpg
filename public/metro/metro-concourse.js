import { bends, passage, measure, shift, platformFlight } from './metro-rail.js';
import { structure } from './metro-surface.js';

export const vestibule=2;
const {sin,cos,abs,hypot,PI}=Math;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

// Separate fare halls by *entrance*, not just the height of the rails.
// Each row is the line serving the listed exits and the line serving
// the remainder. Sources and estimated splits: docs/metro-platforms.
const halls={
  konkuk:['2','7',[1,2,5,6]],
  nowon:['4','7',[1,2,9,10]],
  dangsan:['2','9',[1,2,3,4,5,6]],
  'ov-069':['2','7',[1,2,3,4,5,6,7,8]],
  'ov-111':['4','9',[1,2,3,4]],
  'ov-028':['1','2',[4,5,6,7]],
  'ov-010':['1','7',[1,3,7,8]],
  gasan:['1','7',[1,10,11]],
  noryangjin:['1','9',[1,2]],
  'ov-033':['1','5',[1]],
  'ov-243':['1','6',[1,6]],
  'osm-355172843':['1','인천2',[1,2,3,4]],
  'osm-355172827':['1','서해',[1,2,3,4]],
  'osm-5909960761':['용인','수인분당',[8,9]],
  'osm-5807729379':['수인분당','인천1',[5,6]],
  'osm-5921531579':['4','서해',[1,2]],
  dmc:['경의중앙','6',[6]],
  'ov-055':['경의중앙','4',[4]],
  'ov-253':['경의중앙','7',[7,8]],
  'osm-355173646':['경의중앙','8',[1,2]],
  'osm-5884250514':['경춘','8',[2]],
  wangsimni:['경의중앙','2',[6,12,13]],
  cheongnyangni:['경의중앙','1',[1,2,3]],
  'seoul-stn':['경의중앙','1',[15]]
};
// These concourses span the tracks. The last flight goes DOWN even
// though the first one goes up. Qualify names by the surface flag to
// avoid applying a mainline layout to an underground namesake.
const overTrack=new Set((
  '연천 전곡 동두천 의정부 회룡 도봉산 창동 녹천 월계 신이문 외대앞 회기 용산 노량진 신길 영등포 신도림 구로 개봉 오류동 온수 '+
  '역곡 부천 중동 송내 부개 백운 간석 주안 도화 제물포 도원 가산디지털단지 독산 금천구청 석수 관악 안양 명학 금정 군포 당정 '+
  '의왕 성균관대 화서 수원 병점 서동탄 오산대 오산 진위 송탄 서정리 평택지제 평택 성환 직산 두정 천안 봉명 '+
  '문산 금릉 운정 야당 탄현 일산 풍산 백마 곡산 대곡 능곡 행신 강매 수색 디지털미디어시티 경의선신촌 서울역 서빙고 응봉 '+
  '왕십리 청량리 망우 양원 도농 덕소 양수 아신 양평 원덕 용문 지평 한대앞 안산 신길온천 오이도'
).split(' '));
export function hallLine(station,line) {
  const pair=halls[station.id];
  if(!pair) return station.lines?.[0];
  return structure(station,line) ? pair[0] : pair[1];
}
export function entryLine(station,ref,pin) {
  const pair=halls[station.id];
  // Cheongnyangni repeats numbers 1 to 3 at two different entrances.
  // The mainline set is east of the station pin. Compare raw longitude
  // so a local map shift or a sidewalk adjustment cannot swap halls.
  if(station.id==='cheongnyangni' && pin && pin[1]<station.lon) return '1';
  if(pair) return pair[2].includes(Number(ref))?pair[0]:pair[1];
  return station.lines?.[0];
}
function approach(station,line) {
  const kind=structure(station,line);
  if(!kind) return -1;
  if(kind===2) return station.id==='ov-198' ? 0 : 1;
  return overTrack.has(station.name) ? 1 : 0;
}
export const levelGate=exit=>exit.s.id==='ov-028' && +exit.number===7;
export function entrySlope(exit) {
  const {s,number}=exit;
  // Korail's south gate at Sindorim connects at platform level.
  if(levelGate(exit)) return 0;
  return approach(s,entryLine(s,number,exit.pin));
}

// A rectangular public floor with numbered openings on its ends and
// long face. Keep street pins in world space and project the landings
// along the railway, independently of which entrance is used first.
export function concourse(exits,surfaceAt,path,dock) {
  const up=path.approach>=0;
  const lips=exits.map(exit=>{
    const p=shift(exit,0,-2.6*exit.scale);
    p.y=exit.y ?? surfaceAt(p.x,p.z);
    return p;
  });
  const {top}=platformFlight(path,path.datum,dock);
  // A return flight only fits when there is a full storey between
  // the hall and the platform. Shallow approaches continue straight.
  const straight=abs(top.y-dock.y)<2;
  const origin=straight ? shift(top,0,-path.platform-4)
    : shift({...top,yaw:dock.yaw+PI},4.9,-path.platform);
  origin.y=path.datum;
  const depth=path.gate-path.hall-1.3;
  const mouths=exits.map((exit,i)=>{
    const lip=lips[i],foot=shift(lip,0,path.hall);
    const dx=foot.x-origin.x,dz=foot.z-origin.z;
    const along=dx*cos(origin.yaw)-dz*sin(origin.yaw);
    const across=dx*sin(origin.yaw)+dz*cos(origin.yaw)-path.hall;
    return {exit,lip,foot,along,across,up,slope:entrySlope(exit)};
  });
  const half=path.levelGate ? 6 : Math.max(12,Math.min(up && dock.id==='konkuk'?54:82,Math.max(...mouths.map(m=>abs(m.along)))*.74),
    2.4*mouths.length+2);
  // Fit the end pairs in street order. Spread additional openings along
  // the long wall without piling several doorways on top of each other.
  for(const side of [-1,1]) {
    const end=mouths.filter(m=>m.along*side>half*.63)
      .sort((a,b)=>side*(b.along-a.along)).slice(0,Math.floor(depth/4.6));
    if(!end.length && mouths.length>1 && mouths.every(m=>abs(m.along)<half*.63)) {
      const m=mouths.filter(m=>!m.side).sort((a,b)=>side*(b.along-a.along))[0];
      if(m) end.push(m);
    }
    end.sort((a,b)=>a.across-b.across);
    end.forEach((m,i)=>{
      m.side=side;
      m.x=side*half;
      m.z=path.hall+2.5+(depth-5.6)*(end.length===1 ? .5 : i/(end.length-1));
    });
  }
  const front=mouths.filter(m=>!m.side).sort((a,b)=>a.along-b.along);
  let next=-half+3;
  front.forEach((m,i)=>{
    m.side=0;
    m.x=clamp(m.along,next,half-3-4.4*(front.length-i-1));
    next=m.x+4.4;
    m.z=path.hall;
  });
  return {origin,half,mouths,depth,up};
}

// Straight flights, then a level landing to the nearest numbered doorway.
// Short tangent sections keep turns out of the treads and avoid loopbacks.
export function entranceRoute(path,room,mouth) {
  const {lip,x,z,side}=mouth;
  const end=shift(room.origin,x,z);
  end.y=room.origin.y-5.1;
  end.yaw-=side*PI/2;
  const points=[{...lip}], rise=end.y-lip.y;
  // The first flight continues the geometry visible from the sidewalk.
  const first=mouth.slope>0?2.25:mouth.slope<0?-2.55:0;
  const remaining=mouth.slope?rise-first:0;
  const flights=mouth.slope?1+Math.ceil(abs(remaining)/2.65):0;
  const count=flights>1?Math.ceil(abs(remaining)/(flights-1)/.17):0;
  // Climb the first flight on the surveyed entrance bearing. Turn on
  // the landing, then use the straight run towards the hall for the
  // remaining flights. Never turn on a tread or double back into a wall.
  function flight(j) {
    const steps=j?count:Math.ceil(abs(first)/.17);
    for(let i=0;i<steps;i++) {
      const p=shift(points.at(-1),0,.30);
      p.y=lip.y+(j ? first+remaining*(j-1+(i+1)/count)/(flights-1) : first*(i+1)/steps);
      p.step=true;
      points.push(p);
    }
  }
  if(flights) flight(0);
  else points.push(shift(lip,0,3));
  const b=shift(end,0,-vestibule);
  const run=(flights-1)*count*.30+Math.max(0,flights-2)*1.65;
  const radius=2.1;
  const a=points.at(-1);
  const join=bends(a,b,radius,true);
  if(run && join.straight>run+1.65) {
    const arc=(c,r,yaw,len)=>{
      const n=Math.ceil(len/.45);
      for(let i=1;i<=n;i++) points.push(shift({...c,y:points.at(-1).y,yaw:yaw+len*i/n/r},-r,0));
    };
    arc(join.c,join.r,a.yaw,join.first);
    points.push(shift(points.at(-1),0,1.65));
    for(let j=1;j<flights;j++) {
      if(j>1) points.push(shift(points.at(-1),0,1.65));
      flight(j);
    }
    const flat=join.straight-run-1.65;
    for(let d=0;d<flat;d+=2)
      points.push(shift(points.at(-1),0,Math.min(2,flat-d)));
    arc(join.e,join.q,join.angle,join.last);
  } else {
    for(let j=1;j<flights;j++) {
      points.push(shift(points.at(-1),0,1.65));
      flight(j);
    }
    points.push(...passage(points.at(-1),b,radius,true).points.slice(1));
  }
  if(!mouth.slope) {
    // Ease residual differences between pavement samples and the common
    // floor across a ramp. Keep both the threshold and vestibule level.
    const total=measure(points).length;
    for(const p of points) p.y=lip.y+rise*clamp((p.d-2)/(total-2),0,1);
  }
  points.push(end);
  return measure(points);
}

export function joinConcourse(path,room) {
  const {hall,frame,floor,width}=path;
  const result={...path,room,
    use(mouth) {
      result.mouth=mouth;
      result.route=entranceRoute(path,room,mouth);
      result.lip=hall-result.route.length;
    },
    frame(z) {
      if(z>=hall) return frame(z);
      const p=result.route.at(z-result.lip);
      return shift(p,0,Math.min(0,z-result.lip));
    },
    floor(z) {
      return z<hall ? result.frame(z).y-room.origin.y : floor(z);
    },
    width(z) {
      if(z>=hall && z<path.gate-1.3) return room.half-.37;
      return width(z);
    }
  };
  result.use(room.mouths[0]);
  return result;
}
