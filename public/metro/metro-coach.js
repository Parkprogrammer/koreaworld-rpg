import { railKit, toGeometry } from '../props-ext/rail-kit.js';

// Inside of the coach and the driving cab. Same axes as metro-train: x along
// the train towards the front cab, y up from the floor, z across. Everything
// here is drawn about the coach centreline (z=1.7 on the cabin group).
// Sizes follow common Korean stock: 2+2 seats at a 0.92 m pitch on the
// expresses, longitudinal benches on the metro. The desk layouts are
// estimates of the usual equipment, not a copy of one numbered set.
const { sin, cos, min, max, abs, PI }=Math;
export const rows=[-.92,0,.92], bays=[-12,-2.4,2.4,12], racks=[-14.4,-4.8,4.8,14.4];
// Seat centres across the coach: aisle seat, then window seat.
export const seatAcross=[.675,1.135];

export function interiorKit(T,material) {
  const k=railKit({fine:true}), c=new T.Color();
  // The fourth channel carries the finish code of metro-finish.
  const paint=(hex,finish=0)=>{c.setHex(hex);return [c.r,c.g,c.b,finish,0,0];};
  // A closed outline in x and y drawn out across the coach, with the last
  // few centimetres drawn in so the edge of a cushion looks stuffed.
  function pad(outline,z0,z1,edge,m) {
    const n=outline.length,ox=outline.reduce((s,p)=>s+p[0],0)/n,oy=outline.reduce((s,p)=>s+p[1],0)/n;
    const ring=(z,d)=>outline.map(([x,y])=>{
      const l=Math.hypot(x-ox,y-oy)||1,q=max(0,1-d/l);
      return [ox+(x-ox)*q,oy+(y-oy)*q,z];
    });
    const rings=edge?[ring(z0,edge),ring(z0+edge,0),ring(z1-edge,0),ring(z1,edge)]:[ring(z0,0),ring(z1,0)];
    k.grid(rings,m,{closed:true,crease:50});
    k.fan(rings[0],m); k.fan(rings.at(-1).slice().reverse(),m);
  }
  function mesh(name,place) {
    const data=k.data(), geometry=toGeometry(T,data), n=data.position.length/3, uv=new Float32Array(n*2);
    for(let i=0;i<n;i++) uv[i*2]=data.aF[i*2];
    geometry.deleteAttribute('aE'); geometry.deleteAttribute('aF');
    geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
    const m=place?new T.InstancedMesh(geometry,material,place.length):new T.Mesh(geometry,material);
    if(place) {
      const at=new T.Matrix4();
      place.forEach(([x,y,z],i)=>m.setMatrixAt(i,at.makeTranslation(x,y,z)));
      m.computeBoundingSphere();
    } else geometry.translate(0,0,1.7);
    m.name=name;
    return m;
  }
  return {k,paint,pad,mesh};
}

// One reclining seat facing +x, its origin on the floor below the cushion.
export function expressSeat(T,material,cloth) {
  const {k,paint,pad,mesh}=interiorKit(T,material);
  const fabric=paint(cloth,5), dark=paint(new T.Color(cloth).multiplyScalar(.55).getHex(),5),
    shell=paint(0x8d959b,8), pale=paint(0xd9dcda,8), linen=paint(0xe9e7de), black=paint(0x23282d), steel=paint(0x8394a0,3);
  // Cushion with a rolled front, back leaning about 17 degrees.
  pad([[-.2,.33],[.2,.33],[.262,.37],[.25,.435],[.19,.465],[-.2,.435]],-.215,.215,.02,fabric);
  pad([[-.235,.4],[-.16,.42],[-.17,.62],[-.215,.86],[-.262,1.0],[-.32,.985],[-.29,.7]],-.215,.215,.024,fabric);
  // Headrest with side wings under a white cover.
  pad([[-.268,.98],[-.225,1.0],[-.25,1.17],[-.3,1.215],[-.35,1.19],[-.33,.985]],-.185,.185,0,dark);
  pad([[-.256,1.015],[-.216,1.03],[-.241,1.165],[-.29,1.222],[-.352,1.205],[-.34,1.13],[-.29,1.18]],-.15,.15,0,linen);
  for(const s of [-1,1]) {
    pad([[-.27,1.0],[-.17,1.01],[-.2,1.15],[-.27,1.18]],s*.2-.018,s*.2+.018,0,dark);
  }
  // Hard back shell, folded table and its latch, magazine net, footrest.
  pad([[-.24,.36],[-.3,.62],[-.336,.985],[-.36,1.19],[-.385,1.17],[-.365,.9],[-.325,.6],[-.275,.36]],-.2,.2,0,shell);
  pad([[-.352,.665],[-.366,.665],[-.396,.935],[-.38,.935]],-.18,.18,0,pale);
  pad([[-.3,.44],[-.335,.44],[-.36,.61],[-.33,.61]],-.17,.17,0,black);
  k.box(-.02,.17,.1,.3,.32,.05,steel,0);
  k.box(-.02,.02,.0,.36,.03,.34,steel,0);
  k.tube([[-.24,.2,-.17],[-.4,.13,-.17],[-.4,.13,.17],[-.24,.2,.17]],.013,steel,4);
  const place=[];
  for(const x of bays) for(const dx of rows) for(const s of [-1,1]) for(const z of seatAcross) place.push([x+dx,0,1.7+s*z]);
  return mesh('express-seats',place);
}

// Everything fixed to the floor, walls and ceiling of the saloon.
export function saloon(T,material,{brand,accent}) {
  const {k,paint,pad,mesh}=interiorKit(T,material);
  const steel=paint(0x8394a0,3), ivory=paint(0xe4eaec,8), grey=paint(0x9aa4aa,8), dark=paint(0x343c43),
    black=paint(0x181c21), red=paint(0xb3241d), white=paint(0xf1f2ee), yellow=paint(0xe3b32c), colour=paint(accent);
  const across=fn=>{for(const s of [-1,1]) k.at({sz:s},()=>fn(s));};
  const along=fn=>{for(const s of [-1,1]) k.at({sx:s},()=>fn(s));};
  // Extinguisher in a clip on the wall, with hose and pressure gauge.
  function extinguisher(x,z) {
    k.at({x,z},()=>{
      k.lathe([0,.33,0],[0,1,0],[[0,.02],[.012,.066],[.33,.066],[.375,.045],[.4,.02],[.43,.02]],red,12);
      k.box(0,.775,.012,.03,.035,.1,black,0);
      k.tube([[0,.755,.03],[.05,.72,.075],[.062,.56,.07],[.05,.46,.066]],.011,black,5);
      k.box(0,.55,-.06,.15,.035,.03,steel,0);
      k.box(0,.5,.0665,.085,.12,.004,white,0);
    });
  }
  // Emergency intercom beside a door: speaker slots, call button, label.
  function intercom(x,z) {
    k.at({x,y:1.36,z},()=>{
      k.box(0,0,0,.15,.24,.03,ivory,0);
      k.box(0,.09,-.017,.15,.05,.006,red,0);
      for(let i=0;i<4;i++) k.box(0,.045-i*.014,-.017,.08,.005,.004,black,0);
      k.lathe([0,-.06,-.012],[0,0,-1],[[0,.03],[.012,.03],[.016,.022],[.016,0]],i=>i<1?steel:red,12);
    });
  }
  across(side=>{
    // Kick strip and a joint every wall panel: plain walls read as paper.
    for(const x of [-9.6,0,9.6,...(brand?[]:[-4.8,4.8])]) {
      // Emergency door release behind a small cover next to the header.
      k.box(x+1.16,2.0,1.352,.13,.17,.03,ivory,0);
      k.box(x+1.16,2.045,1.334,.11,.035,.008,red,0);
      k.box(x+1.16,1.975,1.334,.07,.045,.008,steel,0);
    }
  });
  along(sx=>{
    // Car ends: extinguisher, intercom, camera dome.
    k.at({sz:sx},()=>{
      extinguisher(6.62,1.28);
      intercom(6.22,1.355);
    });
    for(const x of [6.3,8.1,15.7]) k.lathe([x,2.338,-sx*.18],[0,-1,0],[[0,.07],[.018,.07],[.03,.055],[.062,.035],[.072,0]],i=>i<2?ivory:black,14);
    // Partition beside the cab: handle, lock, hinges, cabinet and louvre.
    k.tube([[16.19,1.0,.33],[16.155,1.0,.33],[16.155,1.16,.33],[16.19,1.16,.33]],.011,steel,6);
    k.box(16.2,.92,.33,.016,.06,.05,steel,0);
    for(const y of [.3,1.0,1.75]) k.box(16.21,y,-.42,.02,.11,.03,steel,0);
    k.box(16.25,1.35,.93,.06,1.5,.62,ivory,0);
    k.box(16.216,1.35,.93,.008,1.46,.58,grey,0);
    k.box(16.21,1.35,.69,.012,.1,.03,steel,0);
    k.box(16.25,1.2,-.93,.06,1.8,.62,ivory,0);
    k.box(16.216,1.62,-.93,.008,.86,.55,grey,0);
    for(let i=0;i<9;i++) k.box(16.214,.42+i*.045,-.93,.014,.014,.5,dark,0);
  });
  if(brand) {
    // A smooth ceiling: lit coves at the sides and one shallow centre raft.
    const raft=[[-.56,2.292],[-.5,2.268],[-.25,2.256],[0,2.252],[.25,2.256],[.5,2.268],[.56,2.292]];
    const span=(a,b)=>k.grid([a,b].map(x=>raft.map(([z,y])=>[x,y,z])),ivory,{crease:60});
    span(-6.88,6.88); along(()=>span(7.5,16.3));
    const lines=[];
    for(let x=-6;x<=6;x+=2.4) lines.push(x);
    for(const x of [...lines,...[8.6,11,13.4,15.8].flatMap(v=>[v,-v])]) k.box(x,2.255,0,.012,.006,1.0,grey,0);
    for(const [bay,x] of bays.entries()) {
      across(side=>{
        // Overhead shelf: brackets, slatted glass deck, rounded nose and a
        // reading lamp panel below each row.
        pad([[x-1.42,1.80],[x+1.42,1.80],[x+1.42,1.822],[x-1.42,1.822]],.83,1.36,0,grey);
        k.tube([[x-1.42,1.822,.82],[x+1.42,1.822,.82]],.024,steel,5);
        k.tube([[x-1.42,1.885,.835],[x+1.42,1.885,.835]],.009,steel,3);
        for(const dx of [-1.38,-.46,.46,1.38]) {
          k.box(x+dx,1.855,1.09,.022,.09,.52,steel,0);
        }
        for(const dx of rows) {
          // Shared armrests, open below so the row does not look solid.
          for(const z of [.445,.905,1.35]) {
            k.at({x:x+dx},()=>pad([[-.21,.628],[.12,.625],[.15,.645],[.12,.672],[-.2,.672]],z-.021,z+.021,0,black));
            if(z<1) k.box(x+dx-.13,.53,z,.05,.2,.022,grey,0);
          }
          k.box(x+dx-.05,1.79,1.0,.3,.02,.2,ivory,0);
          for(const z of [.95,1.05]) k.box(x+dx+.02,1.778,z,.04,.006,.04,black,0);
          // Row number on the shelf nose and a socket below the window.
          k.box(x+dx-.05,1.835,.794,.1,.045,.006,white,0);
        }
        // Roller blinds, each drawn down a different amount.
        for(const [i,dx] of [-.63,.63].entries()) {
          const drop=.07+.12*((bay*3+i*2+(side>0?1:0))%5);
          k.box(x+dx,1.955,1.345,1.24,.05,.05,grey,0);
          k.quad([x+dx+.6,1.94-drop,1.352],[x+dx-.6,1.94-drop,1.352],[x+dx-.6,1.94,1.352],[x+dx+.6,1.94,1.352],paint(0xb9b2a2,5));
          k.box(x+dx,1.94-drop,1.35,1.2,.022,.02,steel,0);
        }
        // Floor duct along the wall.
        k.box(x,.09,1.33,2.86,.14,.07,grey,0);
      });
    }
    for(const x of racks) across(()=>{
      // Three-tier luggage stand at the end of each seating bay.
      for(const y of [.12,.72,1.28]) {
        k.box(x,y,1.1,1.16,.02,.5,grey,0);
        k.tube([[x-.58,y+.07,.86],[x+.58,y+.07,.86]],.011,steel,3);
      }
      for(const dx of [-.58,.58]) for(const z of [.86,1.34]) k.tube([[x+dx,0,z],[x+dx,1.78,z]],.015,steel,4);
      k.box(x,1.79,1.1,1.2,.03,.52,ivory,0);
      // A few cases, as on any daytime service.
      const n=Math.round(abs(x*7))%3;
      k.box(x-.24,.33,1.1,.5,.36,.36,paint([0x3e4a5c,0x6b3036,0x32584f][n]),.04);
      k.box(x+.28,.87,1.1,.42,.26,.34,paint([0x7a6a52,0x2d3138,0x55607a][n]),.0);
    });
    // Runner down the whole aisle, a shade darker than the floor.
    for(const [x,l] of [[0,13.6],[-11.95,8.7],[11.95,8.7]]) {
      k.box(x,.008,0,l,.006,.78,paint(0x566070,4),0);
      for(const z of [-.4,.4]) k.box(x,.0085,z,l,.006,.02,dark,0);
    }
    // Screens hang over the aisle at the ends of the bays.
    for(const x of [-6.0,6.0,-9.6,9.6]) {
      k.box(x,2.13,0,.05,.26,.44,black,0);
      k.box(x,2.27,0,.04,.05,.08,steel,0);
    }
  } else {
    for(const x of bays) across(()=>{
      // Heater grille in the seat plinth, and the lit lip under the bench.
      for(let i=0;i<5;i++) k.box(x,.11+i*.045,.864,2.5,.012,.006,black,0);
      for(const dx of [-1.24,1.24]) k.box(x+dx,.217,.862,.05,.3,.008,steel,0);
      // Lower sill trim of the wide window with two tip-in catches.
      k.box(x,1.02,1.345,2.5,.02,.05,steel,0);
      for(const dx of [-.9,.9]) k.box(x+dx,1.9,1.348,.09,.03,.03,black,0);
    });
    // Tactile door marks and darker pads where people stand at the doors.
    for(const x of [-9.6,-4.8,0,4.8,9.6]) across(()=>{
      k.box(x,.005,1.02,1.7,.006,.46,paint(0x68727a,4),0);
      for(const dx of [-.3,.3]) k.box(x+dx,.0065,1.13,.05,.006,.2,yellow,0);
    });
  }
  return mesh('metro-saloon-fittings');
}

// The driving cab at the front end. dx moves desk, seat and driver forward
// into the long nose of the expresses. A handle is returned on its own pivot.
export const cabEye=express=>express?{x:17.0,y:1.68,z:.338}:{x:16.45,y:1.58,z:.338};
export function drivingCab(T,parent,material,{express,wheel}) {
  const {k,paint,pad,mesh}=interiorKit(T,material);
  const D=express?.55:0, W=.338;
  const desk=paint(0x8b949a), top=paint(0x6b757c), panel=paint(0x444c53), black=paint(0x14181c), hood=paint(0x1d2226),
    lining=paint(0xc6ccca,8), trim=paint(0x7c868c), steel=paint(0x8394a0,3), red=paint(0xb3241d), green=paint(0x2f7d4c),
    amber=paint(0xc98a24), white=paint(0xe9eae5), blue=paint(0x2d5f93), cloth=paint(0x2e353d,5);
  const smooth=t=>{t=max(0,min(1,t));return t*t*(3-2*t);};
  // Plan of the desk: the wings turn back towards the driver.
  const lip=z=>17.06+D-.2*smooth((abs(z-W*.6)-.62)/.5);
  const half=express?1.36:1.35, far=express?18.96:17.6;
  const section=z=>{
    const x=lip(z), wing=smooth((abs(z-W*.6)-.62)/.5), h=1-.35*wing;
    const taper=express?1.0:1;
    return [[x+.05,.3],[x+.03,.78],[x,.80],[x-.005,.835],[x+.02,.862],[x+.27,.915],[x+.3,.925],
      [x+.415,.925+.215*h],[x+.4,.945+.225*h],[x+.44,.955+.228*h],[17.52+D*taper,.95+.228*h],[far,.95+.2*h]];
  };
  const zs=[-1,-.86,-.7,-.55,-.4,-.25,-.1,.05,.2,.35,.5,.65,.8,.93,1].map(t=>t*half);
  // Rows run to the driver's left so the outside of the skin faces up.
  k.grid(zs.slice().reverse().map(z=>section(z).map(([x,y],i,a)=>{
    // Follow the narrowing nose under the windscreen.
    const pull=express&&i>=a.length-2?(i===a.length-1?.72:.93):1;
    return [x,y,z*pull];
  })),(i,j)=>j<2?desk:j<4?hood:j<6?top:j<7?panel:hood,{crease:34});
  // Bezels stand a little proud of the instrument slope.
  const slope=.49, face=(z,u,out)=>[17.06+D+.3575+u*sin(slope)-out*cos(slope),1.0325+u*cos(slope)+out*sin(slope),z];
  for(const d of [-.25,.25]) {
    const ring=(w,h,o)=>[[-w,-h],[w,-h],[w,h],[-w,h]].map(([z,u])=>face(W+d+z,u,o));
    k.grid([ring(.247,.119,0),ring(.247,.119,.026),ring(.232,.106,.026),ring(.229,.103,.012)].map(r=>[...r,r[0]]),black,{crease:20});
    k.fan(ring(.24,.112,.01),black);
  }
  // Two pressure gauges on the left, a dark monitor on the right wing and
  // rows of guarded switches between them.
  const normal=[-cos(slope),sin(slope),0];
  for(const [i,z] of [W-.735,W-.58].entries()) {
    const o=face(z,.02,0);
    k.lathe(o,normal,[[0,.074],[.022,.074],[.024,.066],[.012,.063],[.012,0]],i=>i<2?steel:i<3?black:white,24);
    for(let j=0;j<9;j++) {const a=(j/8*1.5-.25)*PI;const p=face(z-cos(a)*.052,.02+sin(a)*.052,.0135);k.lathe(p,normal,[[0,.004],[.001,0]],black,5);}
    const a=(i?.62:.95)*PI*.9;
    k.tube([face(z,.02,.016),face(z-cos(a)*.047,.02+sin(a)*.047,.016)],.0028,red,4);
    k.lathe(face(z,.02,.013),normal,[[0,.007],[.006,.006],[.007,0]],black,8);
  }
  {
    const box=(z,u,w,h,o,m)=>{const v=[[-w,-h],[w,-h],[w,h],[-w,h]].map(([a,b])=>face(z+a,u+b,o)), r=[[-w,-h],[w,-h],[w,h],[-w,h]].map(([a,b])=>face(z+a,u+b,0));k.grid([[...r,r[0]],[...v,v[0]]],m,{crease:20});k.fan(v,m);};
    box(W+.65,.0,.125,.1,.03,black); box(W+.65,.004,.108,.08,.032,paint(0x24313a));
    for(let i=0;i<4;i++) {
      box(W-.74+i*.055,-.082,.018,.012,.014,[green,white,amber,black][i]);
    }
  }
  // Work surface: buttons, radio handset, key, deadman pedal.
  const surface=(x,z,h=0)=>[x,.862+(x-lip(z)-.02)*.212+h,z];
  const button=(u,z,r,m)=>{const p=surface(lip(z)+u,z);k.lathe(p,[-.2,1,0],[[0,r*1.35],[.006,r*1.35],[.007,r],[.02,r*.94],[.022,0]],i=>i<2?steel:m,10);};
  for(const [i,m] of [red,amber,green,white,blue].entries()) {
    button(.21,W+.36+i*.062,.017,m);
    if(i<4) button(.13,W+.39+i*.062,.013,[black,white,black,amber][i]);
  }
  for(let i=0;i<6;i++) button(.22,W-.4-i*.058,.014,[white,black,green,black,amber,black][i]);
  // Large mushroom: emergency stop on the driver's right.
  { const p=surface(lip(W+.34)+.07,W+.34); k.lathe(p,[-.2,1,0],[[0,.034],[.014,.034],[.02,.02],[.036,.02],[.04,.037],[.055,.034],[.062,.018],[.063,0]],i=>i<2?amber:red,16); }
  { const [x,y,z]=surface(lip(W-.55)+.12,W-.5);
    k.box(x,y+.012,z,.21,.024,.075,black,0);
    pad([[x-.1,y+.03],[x+.1,y+.045],[x+.1,y+.068],[x+.06,y+.074],[x-.06,y+.058],[x-.1,y+.056]],z-.022,z+.022,0,black);
    k.tube([[x-.1,y+.02,z],[x-.15,y+.01,z-.04],[x-.13,y+.01,z-.1],[x-.05,y+.005,z-.13]],.006,black,4); }
  // Timetable holder with a sheet of paper, lit by a small gooseneck.
  { const x=lip(W)+.13,y=.925;
    pad([[x-.085,y-.02],[x+.09,y+.026],[x+.09,y+.03],[x-.085,y-.016]],W-.11,W+.11,0,white);
    for(let i=0;i<5;i++) k.box(x-.05+i*.03,y+.0035+i*.0078-.008,W-.01,.004,.002,.16,trim,0);
  }
  k.tube([[17.37+D,1.18,W-.62],[17.33+D,1.27,W-.62],[17.24+D,1.31,W-.6],[17.18+D,1.29,W-.58]],.008,black,5);
  k.lathe([17.19+D,1.295,W-.583],[-.7,-.6,.2],[[0,.012],[.02,.022],[.05,.026],[.051,0]],black,10);
  // Knee space, foot rest and pedal; floor and linings.
  k.box(17.3+D,.16,W,.24,.03,.7,steel,0);
  k.box(17.22+D,.2,W+.12,.16,.02,.12,black,0);
  k.box((16.38+far)/2,-.01,0,far-16.38,.03,2.7,paint(0x59626a,4),0);
  for(const s of [-1,1]) k.at({sz:s},()=>{
    k.box(17.0+D/2,.42,1.375,1.2+D,.8,.03,lining,0);
    k.box(16.62,1.5,1.375,.06,1.36,.03,lining,0);
    k.tube([[16.72,.95,1.31],[16.72,1.0,1.28],[16.72,1.55,1.28],[16.72,1.6,1.31]],.013,steel,6);
    k.box(17.12,.82,1.35,.84,.03,.07,trim,0);
  });
  // Over the windscreen: lined header, switch row, speaker and a sun blind.
  const hx=express?17.6:17.5;
  k.box(hx,2.18,0,.05,.36,2.72,lining,0);
  k.box(hx-.04,2.23,W-.05,.04,.17,.92,panel,0);
  for(let i=0;i<11;i++) k.box(hx-.072,2.255,W-.45+i*.08,.03,.036,.02,[white,white,black,black,amber,black,black,red,black,white,black][i],0);
  for(let i=0;i<11;i++) k.box(hx-.0625,2.2,W-.45+i*.08,.004,.012,.05,white,0);
  for(let i=0;i<6;i++) k.box(hx-.028,2.17+i*.02,-.72,.006,.008,.26,black,0);
  k.box(hx-.04,2.03,W+.02,.02,.06,.9,paint(0x4c575e),0);
  k.tube([[hx-.04,1.995,W-.43],[hx-.04,1.995,W+.47]],.007,steel,5);
  if(express) {
    // Lined pillars either side of the wide windscreen, and the wiper parked
    // along its foot.
    for(const s of [-1,1]) k.at({sz:s},()=>pad([[18.64,1.05],[18.78,1.05],[17.84,2.44],[17.66,2.44]],1.08,1.17,0,hood));
    k.tube([[18.93,1.165,-.72],[18.9,1.19,-.1],[18.86,1.2,.62]],.011,black,5);
    k.tube([[18.96,1.1,-.1],[18.9,1.195,-.1]],.013,black,5);
  }
  k.box(16.75+D/2,2.312,0,.7,.012,2.0,lining,0);
  // Rear wall: breaker cabinet with rows of switches.
  k.box(16.4,1.35,-.85,.05,1.3,.8,panel,0);
  for(let j=0;j<4;j++) for(let i=0;i<9;i++) k.box(16.43,1.75-j*.17,-1.16+i*.077,.02,.055,.03,j===1&&i===4?red:black,0);
  // Driver's chair: only its front edge is in view when looking down.
  const x=16.62+D;
  pad([[x-.24,.5],[x+.2,.5],[x+.245,.54],[x+.225,.6],[x+.15,.625],[x-.24,.6]],W-.24,W+.24,.03,cloth);
  if(express) pad([[x-.3,.6],[x-.24,.6],[x-.26,.9],[x-.33,1.24],[x-.39,1.22],[x-.36,.8]],W-.23,W+.23,.03,cloth);
  k.lathe([x-.02,.02,W],[0,1,0],[[0,.2],[.03,.19],[.05,.06],[.46,.06],[.48,.15],[.482,0]],black,16);
  // Folding second seat on the other side.
  pad([[x-.18,.52],[x+.12,.52],[x+.14,.55],[x+.12,.58],[x-.18,.57]],-1.05,-.67,.02,cloth);
  parent.add(mesh('metro-driving-cab'));

  // Power and brake handle. Forward is power, back is brake.
  const h=interiorKit(T,material), {k:q}=h;
  const grip=h.paint(0x15191d), chrome=h.paint(0xb9c3c8,3);
  const pivot=new T.Group(), hz=wheel?W-.3:W-.34;
  pivot.name='metro-cab-handle';
  pivot.position.set(lip(hz)+.15,.875,1.7+hz);
  if(wheel) {
    // The first high-speed sets set the traction effort with a small wheel.
    const r=.088;
    q.tube(Array.from({length:21},(_,i)=>{const a=i/20*2*PI;return [r*cos(a),.1,r*sin(a)];}),.012,grip,7);
    for(let i=0;i<3;i++) {const a=i*2*PI/3;q.tube([[0,.092,0],[r*cos(a),.1,r*sin(a)]],.008,chrome,5);}
    q.lathe([0,-.02,0],[0,1,0],[[0,.045],[.03,.043],[.045,.02],[.1,.018],[.125,.022],[.13,0]],i=>i<2?grip:chrome,14);
    q.lathe([r,.1,0],[0,1,0],[[0,.01],[.02,.012],[.05,.018],[.066,.012],[.068,0]],grip,10);
  } else {
    q.lathe([0,-.02,0],[0,1,0],[[0,.05],[.025,.048],[.035,.018],[.14,.014],[.142,0]],i=>i<2?grip:chrome,14);
    q.lathe([0,.145,-.075],[0,0,1],[[0,0],[.004,.017],[.02,.022],[.075,.018],[.13,.022],[.146,.017],[.15,0]],grip,12);
  }
  const handle=h.mesh('metro-cab-grip');
  handle.geometry.translate(0,0,-1.7);
  pivot.add(handle);
  parent.add(pivot);
  let last=0,lean=0;
  function drive(speed) {
    const d=speed-last; last=speed;
    const goal=abs(d)<.004?0:d>0?1:-1;
    lean+=(goal-lean)*.14;
    if(wheel) pivot.rotation.y=-lean*1.5; else pivot.rotation.z=-lean*.42;
    return lean;
  }
  return {plates:[-.25,.25].map(d=>face(W+d+1.7,0,.013)),slope,drive};
}
