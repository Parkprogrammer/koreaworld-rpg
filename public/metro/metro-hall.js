import { createArchitecture } from './metro-architecture.js';
import { buildScreen } from './metro-screen.js';
import { createReaders } from './metro-readers.js';
import { buildElevator } from './metro-elevator.js';
import { makePlate } from './metro-signs.js';
import { buildTrain } from './metro-train.js';
import { profiles } from './metro-profiles.js';
import { createCrowd, footShadows } from './metro-passengers.js';
import { vestibule } from './metro-concourse.js';
import { PLATFORM_SPAN } from './metro-path.js';
import { createTunnels, transferMesh } from './metro-tunnel.js';
import { approachSteps, WALL } from './metro-transfer.js';
import { tagFinish } from './metro-finish.js';
import { shift, HALF_TRACKS } from './metro-rail.js';

function tread(specs,f,i) {
  const b=f.y-(i+1)*f.step,z=f.z+i*.30;
  specs.push([3.5,f.step+.015,.303,0,b-f.step/2,z+.15,i%2?0x9da6ac:0xa3afb8],
    [3.47,.012,.046,0,b+.008,z+.266,i===0||i===f.count-1?0xffc32c:0x434e59]);
}

// Only the occupied station is built. The street stays loaded behind this
// scene so a cut in the terrain never exposes the backs of road meshes.
export function createHall(T, boxes, path, station, line, finishes,exitNumber=1) {
  const scene=new T.Scene(), root=new T.Group(), platformRoom=new T.Group(), train=new T.Group();
  const tunnels=createTunnels(T,scene,finishes);
  let building=root;
  train.name='metro-carriage';
  scene.add(root,platformRoom,train);
  scene.background = new T.Color(0x101927);
  const overhead = new T.HemisphereLight(0xf5faff, 0xc6c0b6, 2.85);
  const key = new T.DirectionalLight(0xfff9ee, 1.23);
  key.position.set(-3, 8, -4);
  const fill=new T.DirectionalLight(0xdbeaff,.67);
  fill.position.set(4,3,-6);
  scene.add(key, overhead, fill);
  const standard = finishes.coat(new T.MeshStandardMaterial({vertexColors:true, roughness:.62}),path.stairEnd+PLATFORM_SPAN/2);
  const lit = new T.MeshBasicMaterial({vertexColors:true, toneMapped:false});
  const lamps = lit.clone();
  lamps.color.setScalar(2.35);
  const glass = finishes.coat(new T.MeshStandardMaterial({color:0x577990, transparent:true, depthWrite:false}),0);
  const steel = 0x8394a0, tile = 0xdbe1e3, white = 0xf7fbff, navy = 0x14293d, ink = 0x252f37;
  const yellow = 0xffc32c, floor = 0x969fa5, stripe = Number.parseInt(line.color.slice(1),16);
  const {flights, hall, gate, landing, bottom} = path;
  const platform=path.stairEnd, edge=platform+PLATFORM_SPAN;
  const y = -bottom, H = -5.1;
  const mesh = (parent, specs, mat = standard, screenPane=false) => {
    const geo=boxes(specs);
    if (mat===standard || mat===glass) {
      const base=parent===root ? H : parent===platformRoom || parent.parent===platformRoom ? y : 0;
      tagFinish(geo,specs,screenPane ? y : base,screenPane ? 14 : mat===glass ? 9 : 0);
    }
    const m = new T.Mesh(geo, mat);
    parent.add(m);
    return m;
  };
  const shell=[], lights=[];
  const glazing=[], transoms=[], islandSigns=[];
  const face=(parent,kind,w,h,x,b,z,angle=0)=>makePlate(T,parent,kind,w,h,x,b,z,angle);
  // Place the light box behind the printed face and fix it to the soffit.
  function suspended(parent,kind,w,h,x,b,z,ceiling,toward=true) {
    const dir=toward?1:-1, center=z-dir*.081;
    shell.push([w+.042,h+.04,.15,x,b,center,0x333b41],
      [w+.048,.025,.164,x,b-h/2-.01,center,steel]);
    const drop=ceiling-b-h/2;
    if(drop>0) for(const side of [-1,1]) {
      const mount=x+side*w*.37;
      shell.push([.044,drop,.045,mount,ceiling-drop/2,center,steel],
        [.15,.052,.126,mount,ceiling-.021,center,ink]);
    }
    return face(parent,kind,w,h,x,b,z,toward ? 0 : Math.PI);
  }
  function tactile(x,b,z,length,along) {
    const w=along ? .36 : length, d=along?length:.36;
    shell.push([w,.022,d,x,b+.012,z,0xf9bc33]);
    for (const s of [-.1,0,.1]) shell.push([along ? .032 : length,.012,along?length:.032,x+(along?s:0),b+.028,z+(along?0:s),0xd59424]);
  }
  function corridor(z,end,b,rise=0,x=0) {
    const first=shell.length, lamp=lights.length;
    const span=end-z, a=Math.atan2(rise,span), len=Math.hypot(span,rise), mid=(z+end)/2, cy=b-rise/2;
    if (!rise) shell.push([3.6,.2,span,0,b-.1,mid,floor]);
    for (const s of [-1,1]) {
      shell.push([.16,5.6,span,s*1.8,cy+1.75,mid,tile],
        [.06,.2,len,s*1.71,cy+1.51,mid,stripe,a],
        [.05,.12,len,s*1.7,cy+.14,mid,steel,a],
        [.065,.075,len,s*1.56,cy+.91,mid,steel,a]);
      for (let u=.14;u<span;u+=1.18) {
        const v=b-rise*u/span;
        shell.push([.2,.055,.055,s*1.63,v+.86,z+u,steel],[.012,3.9,.018,s*1.714,v+1.7,z+u,0xa8b1b9]);
      }
      lights.push([.15,.035,len,s*.94,cy+3.25,mid,white,a]);
    }
    shell.push([3.64,.18,len+.06,0,cy+3.38,mid,0x6e7d87,a]);
    if(x) {
      for(let i=first;i<shell.length;i++) shell[i][3]+=x;
      for(let i=lamp;i<lights.length;i++) lights[i][3]+=x;
    }
  }
  const direct=path.room.mouths[0].straight;
  if(direct) {
    corridor(-3,0,0);
    corridor(flights[0].length,flights[1].z,flights[1].y);
    for(const f of flights.slice(0,2)) {
      corridor(f.z,f.z+f.length,f.y,f.count*f.step);
      for(let i=0;i<f.count;i++) tread(shell,f,i);
    }
    lights.push([3.48,3.6,.08,0,1.65,-2.96,0xe3f1ff]);
    face(building,'exit',2.36,.52,0,2.46,-2.89).paint(path.room.mouths[0].exit.number);
  }
  let last=landing;
  for (const f of flights.slice(2)) {
    if (f.z>last) corridor(last,f.z,f.y);
    corridor(f.z,f.z+f.length,f.y,f.count*f.step);
    for (let i=0;i<f.count;i++) tread(shell,f,i);
    last=f.z+f.length;
  }
  function room(start,end,b,half) {
    const mid=(start+end)/2, span=end-start;
    shell.push([half*2,.25,span,0,b-.125,mid,floor]);
    if(end!==edge) shell.push([half*2,.22,span,0,b+3.73,mid,0x68747c]);
    if(end!==edge) for (let z=start+.5;z<end;z+=.9) {
      shell.push([half*2,.08,.04,0,b+3.57,z,0x33414a]);
    }
    for (const s of [-1,1]) {
      if (end!==edge) shell.push([.15,4,span,s*half,b+1.85,mid,tile],[.11,.3,span,s*(half-.06),b+1.55,mid,stripe]);
      for (const z of [start,end]) {
        if (z===edge || (z===start && end===landing) || (z===landing && s>0)) continue;
        if (end===edge) {
          shell.push([half-1.72,.44,.21,s*(half+1.72)/2,b+3.43,z,0x5c666a]);
          const marker=face(building,'passage',2.45,.55,s*4.8,b+2.935,z+.135);
          islandSigns.push(marker);
          const span=half-1.72,mid=s*(half+1.72)/2;
          transoms.push([span,1.04,.16,mid,b+.52,z,0xcbd3c8],
            [span,.175,.198,mid,b+.088,z,0x454949],[span,.088,.34,mid,b+1.04,z,steel],
            [span,.046,.1,mid,b+1.15,z,0x3c484c],
            [span,.16,.064,mid,b+1.68,z+.059,stripe],
            [span,.058,.12,mid,b+2.81,z,0x384044]);
          for(let j=0;j<=12;j++) {
            const u=s*(1.72+span*j/12);
            transoms.push([.051,2.25,.115,u,b+2.14,z,0x334048],
              [.016,2.24,.021,u-s*.023,b+2.14,z+.062,steel]);
          }
          glazing.push([span,2.23,.032,mid,b+2.14,z-.018,white]);
          continue;
        }
        shell.push([half-1.72,4,.12,s*(half+1.72)/2,b+1.86,z,tile],
          [half-1.72,.17,.15,s*(half+1.72)/2,b+1.58,z,stripe],
          [half-1.72,.24,.15,s*(half+1.72)/2,b+.12,z,steel]);
      }
      const strip=mid+s*1.87;
      if (end===edge) continue;
      shell.push([half*2,.12,.32,0,b+3.55,strip,ink]);
      lights.push([half*2-.2,.055,.18,0,b+3.48,strip,white]);
      for (let x=-half+.6;x<half;x+=2.4)
        shell.push([.034,.072,.265,x,b+3.48,strip,0x606771]);
    }
    if(end!==edge) tactile(0,b,mid,span,true);
  }
  // Keep the hall open right up to the fare line. All fixtures are
  // recessed behind the walking zone or in the piers between stairs.
  const maps=[];
  const {mouths,half}=path.room;
  const back=gate-1.3, span=back-hall, mid=hall+span/2, bay=back-.19;
  const stone=0xbebaab, trim=0x46515b;
  shell.push([half*2,.25,span,0,H-.125,mid,floor],[half*2,.18,span,0,H+3.73,mid,0x68747c]);
  for(let z=hall+.16;z<back;z+=.32)
    shell.push([half*2,.085,.073,0,H+3.59,z,0x53606a]);
  for(const side of [-1,1]) {
    const far=half-4.55;
    shell.push([.16,3.8,span,side*half,H+1.85,mid,tile],
      [.19,.22,span,side*half,H+1.57,mid,stripe],
      [.055,.17,span,side*(half-.08),H+.085,mid,trim],
      [far,3.8,.15,side*(half+4.55)/2,H+1.85,back,stone],
      [far,.18,.19,side*(half+4.55)/2,H+.09,back,trim],
      [far,.54,.26,side*(half+4.55)/2,H+3.29,back,trim],
      [far,.098,.269,side*(half+4.55)/2,H+3.13,back,stripe]);
    for(let x=4.55;x<half;x+=1.22)
      shell.push([.022,2.97,.18,side*x,H+1.5,back,0x767675]);
    // Contrasting stone borders keep the public walkway legible.
    shell.push([.39,.014,span,side*(half-.27),H+.008,mid,0x535e68],
      [far,.014,.51,side*(half+4.55)/2,H+.008,back-.44,0x58646a],
      [far,.012,.071,side*(half+4.55)/2,H+.008,back-.83,steel]);
    // Flush service boards and a stainless ledge in each wing.
    for(let x=6.25;x<half-(side>0 && half>11?6.45:3.65);x+=8.8) {
      const u=side*x;
      shell.push([3.28,1.81,.13,u,H+1.89,bay,trim],[3.16,1.67,.14,u,H+1.89,bay,0xe3e6e2],
        [3.4,.087,.52,u,H+.945,bay,steel],[3.2,.84,.21,u,H+.49,bay,0x9faaa9]);
      face(root,'station',2.84,.6,u,H+2.29,bay-.076,Math.PI)
        .paint(station.name,station.signEn,line,station.codes?.[line.id]);
      const stops=face(root,'route',3,.63,u,H+1.56,bay-.077,Math.PI);
      maps.push(stops);
    }
    for(const dz of [-2.1,2.1]) {
      const z=mid+dz+side*.21;
      shell.push([half*2,.09,.21,0,H+3.47,z,trim]);
      lights.push([half*2-.16,.032,.145,0,H+3.405,z,white]);
    }
  }
  // Ceiling ribs and lights point from each bay towards the fare bank.
  for(let x=0;x<half-.1;x+=4.4) for(const u of x?[-x,x]:[0]) {
    shell.push([.23,.12,span,u,H+3.52,mid,ink]);
    for(let j=0;j<3;j++) lights.push([.138,.03,2.48,u,H+3.44,mid+(j-1)*2.81,white]);
  }
  const sorted=mouths.slice().sort((a,b)=>a.x-b.x);
  let boundary=-half;
  function partition(to) {
    const w=to-boundary,x=(to+boundary)/2;
    shell.push([w,3.8,.16,x,H+1.85,hall,tile],[w,.23,.18,x,H+1.55,hall,stripe],
      [w,.15,.2,x,H+.08,hall,steel]);
  }
  const exits=[];
  for(const {x,exit,straight} of sorted) {
    partition(x-1.73);
    boundary=x+1.73;
    shell.push([3.46,.55,.19,x,H+3.48,hall,steel]);
    for(const s of [-1,1]) {
      const u=x+s*1.92;
      shell.push([.38,3.58,.52,u,H+1.79,hall,stone],[.406,.19,.54,u,H+.095,hall,trim],
        [.39,.16,.53,u,H+1.55,hall,stripe],[.392,.046,.538,u,H+2.24,hall,steel]);
    }
    suspended(building,'exit',2.36,.51,x,H+2.75,hall+.31,H+3.4).paint(exit.number);
    tactile(x,H,hall+1.5,3,true);
    face(building,'platform',2.36,.51,x,H+2.75,hall+.13,Math.PI)
      .paint('타는 곳','Platforms',line,Math.abs(x)>2 ? Math.sign(x) : 0);
    // Studs at each tactile junction and a narrow metal threshold.
    for(let i=-2;i<=2;i++) for(let j=-2;j<=2;j++)
      shell.push([.044,.021,.044,x+i*.073,H+.041,hall+3+j*.073,0xf3b22a]);
    shell.push([3.45,.013,.11,x,H+.007,hall,steel]);
    if(straight) continue;
    corridor(hall-vestibule,hall,H,0,x);
    tactile(x,H,hall-vestibule/2,vestibule,true);
    // Light the short return behind each portal. Only the selected
    // stair carries a full world-space approach beyond this recess.
    const z=hall-vestibule;
    const end=mesh(root,[[3.55,.22,1.9,x,H-.11,z-.95,floor],
      [3.55,.2,1.94,x,H+3.36,z-.96,0x6e7d87],[3.66,3.5,.15,x,H+1.62,z-1.92,tile],
      [3.65,.21,.19,x,H+1.56,z-1.92,stripe],[3.64,.16,.18,x,H+.08,z-1.92,steel],
      [3.3,.052,.21,x,H+3.21,z-.7,white],
      [.36,.02,1.04,x,H+.01,z-.52,0xf9bc33],[3.6,.022,.36,x,H+.012,z-1.04,0xf9bc33]]);
    exits.push({x,end});
  }
  partition(half);
  if(sorted.length>1) tactile((sorted.at(-1).x+sorted[0].x)/2,H,hall+3,sorted.at(-1).x-sorted[0].x,false);
  tactile(0,H,(hall+3+back)/2,back-hall-3,true);
  room(back,landing,H,4.55);
  suspended(building,'platform',3.06,.62,0,H+2.68,gate-.59,H+3.58,false)
    .paint('타는 곳','Platforms',line);
  const exitSign=suspended(building,'exit',2.76,.59,0,H+2.68,gate+.59,H+3.58);
  exitSign.paint(exitNumber);
  for(const side of [-1,1]) {
    const u=side*4.28;
    shell.push([.47,3.6,.56,u,H+1.8,gate,tile],[.48,.18,.57,u,H+.09,gate,trim],
      [.48,.38,.57,u,H+2.41,gate,stripe],[.06,1.28,1.22,side*3.93,H+.64,gate,steel]);
    for(const dx of [-.56,.56]) lights.push([.044,.039,3.89,u+dx,H+3.33,gate+.79,white]);
  }
  // Glazed station office alongside the bank in a wider concourse.
  if(half>11) {
    const x=half-3.48;
    shell.push([2.66,2.79,.21,x,H+1.39,bay,navy],[2.51,1.28,.23,x,H+1.62,bay,0x456575],
      [2.75,.09,.64,x,H+.97,bay,steel],[2.49,.69,.24,x,H+.5,bay,0x9faaa9]);
    for(const dx of [-.79,.79]) shell.push([.048,1.32,.26,x+dx,H+1.62,bay,steel]);
    face(root,'office',2.58,.44,x,H+2.54,bay-.117,Math.PI).paint('고객안전실','Station Office');
    lights.push([2.38,.04,.022,x,H+2.17,bay-.13,white]);
  }
  const kiosks=new T.Group();
  root.add(kiosks);
  const kioskFirst=shell.length,kioskLamp=lights.length;
  // Ticket hall wall niches. Keep the reader lanes clear.
  for(const side of [-1,1]) {
    const x=side*(half-.99),z=back-.34;
    if(side===1) {
      for(const dx of [-.443,.443]) {
        const u=x+dx;
        shell.push([.86,1.97,.49,u,H+.985,z,steel],[.82,.119,.521,u,H+.068,z,ink],
          [.803,.895,.089,u,H+1.207,z+.239,navy],[.566,.446,.043,u-.049,H+1.305,z+.307,ink],
          [.23,.048,.068,u-.143,H+.937,z+.311,steel],[.139,.085,.054,u+.191,H+.932,z+.321,yellow],
          [.434,.186,.048,u,H+.527,z+.266,ink],[.41,.045,.126,u,H+.447,z+.297,steel]);
        lights.push([.509,.391,.019,u-.049,H+1.304,z+.338,0x7ab7d1],
          [.452,.033,.021,u-.049,H+1.412,z+.35,white],[.328,.071,.021,u-.097,H+1.216,z+.35,0x235890]);
      }
      face(kiosks,'ticket',1.775,.34,x,H+1.849,z+.298).paint('교통카드 충전','Card Reload');
      continue;
    }
    shell.push([1.68,2.36,.39,x,H+1.18,z,navy],[1.51,1.48,.05,x,H+1.39,z+.21,steel],
      [1.42,.24,.05,x,H+.37,z+.21,ink]);
    for(let i=0;i<6;i++) for(let j=0;j<4;j++) {
      const c=[0x5fc7e2,0xfcb73d,0xf7f5ed,0x78a764,0xd85a4f][(i+j)%5];
      shell.push([.15,.24,.07,x+(i-2.5)*.232,H+.86+j*.35,z+.24,c]);
    }
    face(kiosks,'shop',1.49,.29,x,H+2.15,z+.23).paint('음료','Drinks');
  }
  mesh(kiosks,shell.splice(kioskFirst));
  mesh(kiosks,lights.splice(kioskLamp),lamps);
  kiosks.rotation.y=Math.PI;
  kiosks.position.z=2*(back-.34);
  const readers=createReaders({T,root,mesh,shell,lights,station,line,H,gate});
  const elevator=buildElevator({T,root,mesh,face,shell,lights,lamps,path});
  // Common lower landing with the return passage from the elevator on +X.
  shell.push([6.19,.23,2.64,1.31,y-.115,platform-1.32,floor],
    [6.19,.2,2.64,1.31,y+3.36,platform-1.32,0x6e7d87],
    [.15,3.39,2.64,-1.8,y+1.68,platform-1.32,tile]);
  tactile(0,y,platform-1.32,2.64,true);
  lights.push([5.84,.04,.2,1.31,y+3.21,platform-1.32,white]);
  mesh(building,shell); mesh(building,lights,lamps);
  shell.length=lights.length=0;
  building=platformRoom;
  room(platform,edge,y,WALL);
  const clerestory=mesh(building,glazing,glass), frames=mesh(building,transoms);
  const exitBox=suspended(building,'exit',2.69,.57,0,y+2.69,platform+.36,y+3.55);
  // Steel jambs and a recessed lintel around the exit, with warning strips.
  for (const s of [-1,1]) shell.push([.115,3.2,.27,s*1.75,y+1.60,platform+.036,steel],
    [.026,3.18,.035,s*1.68,y+1.59,platform+.168,ink]);
  shell.push([3.5,.27,.28,0,y+3.115,platform+.04,0x35434a]);
  for(let j=-16;j<=16;j++) shell.push([.069,.096,.018,j*.099,y+2.35,platform+.317,
    j%2 ? yellow:ink,0,0,-.39]);

  // Stop the directional ribs at the warning surface, clear of the sill.
  const warning=edge-.914;
  tactile(0,y,(platform+warning-.18)/2,warning-.18-platform,true);
  for(let i=-2;i<=2;i++) {
    const x=i*4.8;
    shell.push([2.097,.023,.36,x,y+.013,warning,0xf9bc33],
      [2.115,.016,.374,x,y+.01,edge-.513,0xb6b3a9]);
    const spot=face(building,'boarding',1.99,.283,x,y+.022,edge-.513);
    spot.panel.rotation.set(-Math.PI/2,Math.PI,0,'YXZ');
    spot.paint(['1-2','2-1','2-2','2-3','3-1'][i+2]);
    if(i<2) tactile(x+2.4,y,warning,2.7,false);
    for(const s of [-1,1]) {
      const u=x+s*1.264;
      shell.push([.277,.019,.287,u,y+.011,edge-1.289,steel],
        [.246,.022,.257,u,y+.012,edge-1.289,0x495157],
        [.231,.024,.238,u,y+.013,edge-1.289,0x80888b],
        [.047,.026,.016,u,y+.014,edge-1.21,ink]);
    }
  }
  for(const side of [-1,1]) tactile(side*11.95,y,warning,2.6,false);
  const bed=1.7+HALF_TRACKS;
  shell.push([27,.05,.19,0,y,edge-.13,0xf7df84],[30.81,.17,bed,0,y-1.335,edge+bed/2,ink],
    [30.81,.23,bed,0,y+3.87,edge+bed/2,ink]);
  // Continue the pair of railheads and sleepers through the station.
  const iron=[];
  for(const s of [-1,1]) {
    const z=edge+1.7+s*.72;
    iron.push([30.81,.16,.064,0,y-1.07,z,0x565f66],[30.81,.045,.11,0,y-.986,z,0xc8cfd5]);
  }
  for(let i=-11;i<=11;i++) iron.push([.23,.17,2.44,1.35*i,y-1.174,edge+1.7,0x615a54]);
  mesh(building,iron).name='metro-station-rails';
  const wall=mesh(building,[[31,5,.18,0,y+1.3,edge+4.23,0x303b45]]);
  const daylight=mesh(building,[[31,1,.15,0,y-.12,edge+4.23,tile],
    ...Array.from({length:9},(_,i)=>[.16,4.2,.19,(i-4)*3.8,y+1.75,edge+4.23,steel])]);
  // A single nameplate above the bench. On an island both centre bays
  // are walk-throughs, so the furnishings move out by one column span.
  const furniture=new T.Group(), hydrant=new T.Group();
  platformRoom.add(furniture,hydrant);
  const seats=[],safety=[];
  const benchMaterial=finishes.coat(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}),0);
  const exitPost=line.id==='신림' || line.id==='우이신설'
    ? face(platformRoom,'exitPost',.399,2.414,2.282,y+1.435,platform+.137) : null;
  const stationPlate=face(furniture,'station',3.17,.864,4.8,y+1.72,platform+.227);
  const cabinet=face(hydrant,'fire',.55,.157,-4.8,y+1.06,platform+.344);
  cabinet.paint('소화전','FIRE HYDRANT');
  safety.push([.854,1.29,.286,-4.8,y+.851,platform+.18,0x394449],
    [.825,1.268,.038,-4.8,y+.85,platform+.305,steel],
    [.738,.852,.018,-4.8,y+.693,platform+.329,0xbbc4c5],
    [.738,.239,.018,-4.8,y+1.303,platform+.329,0x949fa3],
    [.06,.127,.03,-5.08,y+.721,platform+.357,0x28353c],
    [.15,.15,.043,-4.98,y+1.302,platform+.36,0x344147],
    [.102,.102,.04,-4.98,y+1.302,platform+.39,0xf83018],
    [.19,.062,.05,-4.65,y+1.302,platform+.358,ink]);
  for(let i=0;i<4;i++) safety.push([.285,.012,.016,-4.8,y+.344+.036*i,platform+.343,ink]);
  mesh(hydrant,safety);

  for (const s of [-1,1]) {
    const x=s>0 ? 4.8 : -9.6;
    shell.push([31,.15,.09,0,y-1,edge+1.69+s*.72,steel]);
    const parts=s>0 ? seats : shell;
    parts.push(
      [3.18,.094,.25,x,y+.31,platform+.46,0x3b4343],
      [3.22,.057,.51,x,y+.39,platform+.47,steel]);
    for (const offset of [-1.18,1.18]) {
      parts.push([.14,.36,.32,x+offset,y+.18,platform+.49,steel],
        [.32,.041,.49,x+offset,y+.023,platform+.49,0x414843]);
      if(s>0) parts.push([.048,1.24,.049,x+offset,y+1.15,platform+.183,steel]);
    }
    const bench=profiles(T);
    if(line.id==='우이신설' || line.id==='신림') {
      for(let j=0;j<6;j++) parts.push([3.16,.047,.074,x,y+.447,platform+.255+j*.086,
        j%2?0xae784b:0xb78255]);
    } else {
      for(let j=-2;j<=2;j++) bench.seat(j*.609,-1,false,true);
    }
    for(const u of [-1.51,1.51]) {
      bench.tube([[u,.335,.82],[u,.599,.829],[u,.644,.782],[u,.647,.431],
        [u,.613,.383],[u,.354,.383]],.024,steel);
    }
    const moulding=new T.Mesh(bench.bake(),benchMaterial);
    moulding.name='metro-waiting-seats';
    moulding.position.set(x,y,platform-.146);
    (s>0?furniture:building).add(moulding);
    if(s>0) mesh(furniture,seats);
  }
  const architecture=createArchitecture({T,parent:platformRoom,standard,mesh,lamps,y,platform,line,stripe});
  const board=suspended(building,'led',2.62,.406,-2.4,y+2.917,edge-2.16,y+3.55,false);
  mesh(building,shell);
  let screen;
  const coach=buildTrain(T,train,line,mesh,finishes,glass,lamps);
  const shadows=footShadows(T,scene);
  const crowd=createCrowd(train,platformRoom,edge,y);
  function interior(destination,detail,hour,age,closed,run,index) {
    coach.update(destination,detail,run,index);
    screen.route(run,index);
    crowd.update(hour,age,closed,run,index);
  }
  // End walls are generated for the actual interchange. Leave a clear
  // opening at each signed threshold, including branch-to-branch changes.
  const ends=new T.Group(),previews=new T.Group();
  platformRoom.add(ends);
  scene.add(previews);
  function clearEnds() {
    for (const group of [ends,previews]) {
      group.traverse(m=>{
        if (!m.isMesh) return;
        m.geometry.dispose();
        if (m.material!==standard && m.material!==lit) {
          m.material.map?.dispose();
          m.material.dispose();
        }
      });
      group.clear();
    }
  }
  function sideDoors(deck,doors) {
    clearEnds();
    const walls=[], trim=[];
    for (const side of [-1,1]) {
      const x=side*WALL;
      let last=0;
      function wall(to) {
        const d=to-last;
        if (d>.001) walls.push(architecture.endPanel(.15,4,d,x,y+1.85,edge-last-d/2),
          [.18,.3,d,x,y+1.55,edge-last-d/2,stripe],[.19,.17,d,x,y+.1,edge-last-d/2,steel]);
      }
      const openings=doors.filter(p=>p.side===side).sort((a,b)=>a.inset-b.inset);
      for (const p of openings) {
        const half=p.half,z=edge-p.inset, accent=Number.parseInt(p.line.color.slice(1),16);
        wall(p.inset-half);
        last=p.inset+half;
        walls.push([.26,1.05,half*2,x,y+3.22,z,navy]);
        for(const k of [-1,1]) {
          walls.push([.22,2.76,.095,x,y+1.38,z+k*half,steel]);
          trim.push([.045,2.64,.074,x-side*.13,y+1.32,z+k*half,accent]);
        }
        trim.push([.3,.06,2*half-.02,x,y+2.68,z,white]);
        const next=p.platform.next;
        const main=p.hint || p.line.name;
        const english=p.hint && next?.signEn ? next.signEn : p.hint ? '' : 'Transfer';
        face(ends,'passage',2*half-.08,.546,x-side*.17,y+3.025,z,-side*Math.PI/2)
          .paint(main,english,p.line);
        const stub=transferMesh(T,approachSteps(deck,p,p.rise),p.line.color,finishes,station);
        stub.userData.portal=p;
        previews.add(stub);
      }
      wall(PLATFORM_SPAN);
    }
    mesh(ends,walls);
    if (trim.length) mesh(ends,trim,lit);
  }
  let lastStop,lastDeck,approach,outer;
  function entrance(route) {
    for(const part of [approach,outer]) if(part) {
      part.removeFromParent();
      part.geometry.dispose();
      part.material.dispose();
    }
    approach=outer=null;
    if(!route) return;
    // The vestibule is already in the hall. Separate the bend
    // from the long approach, which can double back under the room.
    let split=route.points.length-2;
    while(split>1 && route.points[split].d>route.length-13) split--;
    function corridorPart(first,last) {
      const points=route.points.slice(first,last+1);
      const start=points[0].d;
      const curve={accent:stripe,points:points.map(p=>({...p,d:p.d-start})),
        at:d=>route.at(start+d),length:points.at(-1).d-start};
      const mesh=transferMesh(T,curve,null,finishes);
      mesh.name='metro-stair-link';
      scene.add(mesh);
      return mesh;
    }
    approach=corridorPart(split,route.points.length-2);
    outer=corridorPart(0,split);
  }
  return {
    scene,root,train,tunnels,entrance,sideDoors,architecture,interior,platformRoom,readers,elevator,crowd,shadows,dashboard:coach.dashboard,
    pair(p) {
      if(!p.island) wall.visible=daylight.visible=false;
    },
    hasEntrance() {return !!outer || path.mouth.straight;},
    destination(number) {exitNumber=number;exitSign.paint(number);lastStop=null;},
    rear(text) {
      for(const marker of islandSigns) {
        marker.panel.visible=!!text;
        if(text) marker.paint(text,'Opposite platform',line);
      }
    },
    passage(portal) {
      for (const m of previews.children) m.visible=m.userData.portal!==portal;
    },
    layers(path,z,riding,transferDistance=0) {
      // The platform view includes partial stairs behind every doorway.
      // They end inside the active gallery on tightly folded routes.
      if(transferDistance>10) {
        root.visible=previews.visible=train.visible=platformRoom.visible=false;
        if(outer) outer.visible=approach.visible=false;
        tunnels.visible(false,false);
        return;
      }
      const rail=riding || z>path.platform-16;
      const inApproach=outer && z<path.hall-9;
      if(outer) {
        outer.visible=!!inApproach;
        approach.visible=!riding && z<path.hall+3;
      }
      for(const {x,end} of exits) end.visible=!approach?.visible || path.mouth.x!==x;
      root.visible=!inApproach && !riding && z<path.stairEnd+9;
      previews.visible=train.visible=platformRoom.visible=rail;
      tunnels.visible(riding || z>path.stairEnd-12,rail);
    },
    dock(p,run,index) {
      if(run.order[index]===station && maps.length) {
        const start=Math.max(0,Math.min(index-2,run.order.length-5));
        const labels=run.order.slice(start,start+5).map(s=>s.labelName || s.name);
        for(const map of maps) map.paint(labels,index-start,line);
      }
      lastDeck=p;
      // Gangbyeon has waist-high gates. Keep the full screen elsewhere.
      const low=p.openAir && p.name==='강변';
      if(!screen || screen.low!==low) {
        screen?.dispose();
        screen=buildScreen(T,platformRoom,mesh,glass,line,y,edge,low);
      }
      screen.route(run,index);
      furniture.position.x=p.island?4.8:0;
      hydrant.visible=!p.island;
      architecture.dock(run.order[index],p);
      clerestory.visible=frames.visible=!!p.openAir;
      // Sinchon and Unyeon have daylight at the ends but run under
      // station buildings. Keep the solid wall opposite the platform.
      const exposed=p.openAir && !p.covered;
      overhead.color.setHex(exposed?0xe0efff:0xfff7e8);
      key.intensity=exposed?1.72:p.covered?1.36:1.17;
      wall.visible=!exposed; daylight.visible=!!exposed;
      const v=shift(p,0,-edge-1.7);
      platformRoom.position.set(v.x,v.y+bottom,v.z);
      platformRoom.rotation.y=v.yaw;
    },
    update(open, pose, message, canBoard, stop) {
      screen.move(open,canBoard);
      const current=stop.labelName;
      board.paint(current+'역',message);
      if (lastStop!==stop) {
        const number=stop===station ? exitNumber : stop.exits?.[0]?.[3] || 1;
        exitBox.paint(number);
        if(exitPost) {
          exitPost.panel.visible=['ov-073','ov-222'].includes(stop.id);
          if(exitPost.panel.visible) exitPost.paint(number,stop.id==='ov-222'?'yellow':'dark');
        }
        stationPlate.paint(stop.name==='서울역'?stop.name:current,stop.signEn || '',line,
          stop.codes?.[line.id]);
        lastStop=stop;
      }

      for(const leaf of coach.doors) {
        leaf.position.x=leaf.userData.side===(lastDeck.island?1:-1)?leaf.userData.dx*open*.96:0;
      }

      train.position.set(pose.x,pose.y,pose.z);
      train.rotation.y=pose.axis?.yaw ?? pose.yaw;
    },
    dispose() {
      clearEnds();
      if (this.other) {
        this.other.scene.add(this.other.train,this.other.platformRoom);
        this.other.dispose();
      }

      entrance(null);
      screen?.dispose();
      benchMaterial.dispose();
      shadows.dispose();
      coach.dispose();
      tunnels.dispose();
      scene.traverse(o=>{ if(o.isMesh) { o.geometry.dispose(); o.material.map?.dispose(); if(o.material.map)o.material.dispose(); } });
      standard.dispose(); lit.dispose(); lamps.dispose(); glass.dispose();
    }
  };
}

// The pavement and terrain are streamed independently. Draw the real first
// flights through an opening in the canopy floor with the street camera.
// A single, nearby stairwell is enough, even in a district with many exits.
export function createOpening(T, boxes, world, renderer, camera, path, holes, pavement) {
  const stairs=new T.Scene(), specs=[], trim=[];
  stairs.background=new T.Color(0x172839);
  for (const f of path.flights.slice(0,2)) {
    for (let i=0;i<f.count;i++) tread(specs,f,i);
    const end=f.z+f.length, b=f.y-f.count*f.step;
    specs.push([3.55,.15,1.68,0,b-.075,end+.83,0x748795]);
    for(const s of [-1,1]) {
      const a=Math.atan2(f.step,.3), len=f.length/Math.cos(a), mid=f.z+f.length/2;
      const h=.16-b, depth=f.length+1.65;
      // Cut off the wall at pavement height. A wall protruding above
      // the portal obscures the treads from oblique street views.
      specs.push([.18,h,depth,1.8*s,b+h/2,f.z+depth/2,0xd0d3cc]);
      for(let u=.6;u<depth;u+=.6)
        specs.push([.015,h,.012,1.709*s,b+h/2,f.z+u,0x939994]);
      for(let u=.3;u<h;u+=.3)
        specs.push([.014,.012,depth,1.709*s,b+u,f.z+depth/2,0x939994]);
      for(const height of [.19,.88]) {
        specs.push([.062,.062,len,s*1.55,(b+f.y)/2+height,mid,0x707b82,a],
          [.068,.062,1.65,s*1.55,b+height,end+.825,0x707b82]);
      }
      for(let j=0;j<4;j++) {
        const u=.43+1.18*j;
        specs.push([.19,.051,.058,s*1.633,f.y-u*f.step/.3+.86,f.z+u,0x808993]);
      }
      trim.push([.038,.145,len,s*1.69,(b+f.y)/2+1.48,mid,0xffffff,a],
        [.038,.145,1.65,s*1.69,b+1.48,end+.825,0xffffff]);
    }
  }
  specs.push([3.55,3.65,.18,0,-3.36,path.hall+1.62,0x827e77],
    [3.55,.25,.18,0,-3.54,path.hall+1.5,0x40474a],
    [3.6,.14,7.11,0,-.17,8.975,0x555e65]);
  for (const z of [5.55,7.2,9.3,11.4]) {
    specs.push([3.6,.08,.25,0,-.25,z,0x414a50],[2.97,.047,.15,0,-.302,z,0xf5faff]);
  }
  const stripe=new T.Mesh(boxes(trim),new T.MeshStandardMaterial({roughness:.38}));
  const steps=new T.Mesh(boxes(specs),new T.MeshStandardMaterial({vertexColors:true}));
  const sun=new T.DirectionalLight(0xfff8e9,1.48);
  sun.position.set(-3,6,-4);
  steps.add(stripe);
  stairs.add(steps,sun,new T.HemisphereLight(0xe7f3ff,0x9fadb8,2.35));
  const target=new T.WebGLRenderTarget(768,512);
  const surface=new T.Mesh(new T.PlaneGeometry(3.14,5.02),new T.ShaderMaterial({
    uniforms:{ image:{value:target.texture} },
    vertexShader:`
      varying vec4 projected;
      void main() {
        projected=projectionMatrix * modelViewMatrix * vec4(position,1.);
        gl_Position=projected;
      }`,
    fragmentShader:`
      varying vec4 projected;
      uniform sampler2D image;
      void main() {
        gl_FragColor=texture2D(image, .5+.5*projected.xy/projected.w);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  surface.rotation.order='YXZ';
  surface.rotation.x=-Math.PI/2;
  // Reserve a terrain slot only while looking at this entrance.
  let slot=-1;
  function release() {
    if(pavement) pavement[4]=0;
    if (slot>=0 && holes[slot+7]===1) holes.fill(0,slot,slot+8);
    slot=-1;
  }
  world.add(surface);
  return {
    hide(){surface.visible=false;release();},
    render(exit,person,peers) {
      const {yaw,x,z,scale,y}=exit, width=scale*(exit.width??1);
      if (holes) {
        release();
        for (let j=0;j+7<holes.length;j+=8) if (!holes[j+4]) {
          slot=j;
          holes.set([x,z,Math.sin(yaw),Math.cos(yaw),2.44*scale,1.52*width,0,1],j);
          break;
        }
      }
      surface.position.set(x-Math.sin(yaw)*.04*scale,y+.186,z-Math.cos(yaw)*.04*scale);
      if(pavement) pavement.set([surface.position.x,surface.position.z,Math.sin(yaw),Math.cos(yaw),
        2.51*scale,1.57*width,y,0]);
      surface.rotation.y=yaw;
      surface.scale.set(width,scale,1);
      surface.visible=true;
      steps.position.set(x-Math.sin(yaw)*2.6*scale,y,z-Math.cos(yaw)*2.6*scale);
      steps.rotation.y=yaw;
      stripe.material.color.set(exit.s?.primaryColor || 0x256687);
      steps.scale.set(width,1,1);
      const last=renderer.getRenderTarget(), parent=person?.parent;
      const owner=peers?.parent;
      if (peers) stairs.add(peers);
      if (person) stairs.add(person);
      try {
        renderer.setRenderTarget(target);
        renderer.render(stairs,camera);
      } finally {
        renderer.setRenderTarget(last);
        if (person) parent.add(person);
        if (peers) owner.add(peers);
      }
    },
    dispose(){
      release();
      world.remove(surface);
      target.dispose();
      for(const m of [steps,stripe,surface]) {m.geometry.dispose();m.material.dispose();}
    }
  };
}
