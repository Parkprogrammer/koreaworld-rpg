import { railLines } from './intercity.js';
import { platformTrain } from './metro-rail.js';

// A consistent pair of faces per service in the game, including terminal
// arrivals. These identifiers are not live operator track assignments.
export function platformNumber(station,line,run) {
  const reverse=run.order[0].id!=='rail-'+line.indices[0];
  return 1+2*station.lines.indexOf(line.id)+Number(reverse);
}

export function furnishTerminal({root,face,station,path,shell,lights,H,mid,back,half}) {
  const {style}=station.hub;
  const dark=0x253647,steel=0xa6b1b9,warm=0xad7649;
  const seoul=style==='seoul';
  const timber=style==='timber' || style==='mall';
  const accent=timber?warm:style==='srt'?0x613651:0x164d83;
  const {hall}=path;
  // Recess services along the rear of each wing. The straight axis,
  // central cross aisle and both paths to the transfer door stay open.
  for(const side of [-1,1]) {
    const w=seoul?11:half-7.2,x=side*(4.7+w/2),z=back-.27;
    if(seoul) {
      // Alternate shop fronts and glazed office bays along the gallery.
      for(let i=0;i<3;i++) {
        const u=side*(19.5+i*6.9),tone=[0x754b36,0x23515a,0x42495c][i];
        shell.push([6.76,3.61,.34,u,H+1.81,z,tone],[6.54,2.63,.18,u,H+1.36,z-.2,0x4f6c7a],
          [6.82,.13,.85,u,H+3.47,z-.33,steel],[6.7,.23,.24,u,H+.13,z-.28,steel]);
        for(let j=-2;j<=2;j++) shell.push([.065,2.63,.19,u+j*1.28,H+1.36,z-.31,steel]);
        lights.push([6.55,.05,.073,u,H+2.65,z-.36,0xffdcaa]);
        const [name,en]=[['카페','Coffee'],['약국','Pharmacy'],['물품보관함','Lockers'],
          ['종합안내','Information'],['매표소','Tickets'],['여행센터','Travel Center']][i+(side<0?3:0)];
        face(root,'office',3.42,.57,u,H+3.08,z-.19,Math.PI).paint(name,en);
      }
    }
    const tickets=side<0;
    shell.push([w,3.19,.23,x,H+1.59,z,dark],[w-.25,1.62,.11,x,H+1.79,z-.15,0x496574],
      [w,.95,.74,x,H+.48,z-.21,tickets?steel:warm],
      [w,.075,.87,x,H+.98,z-.22,0xe1ddce],[w,.48,.16,x,H+2.79,z-.21,accent]);
    lights.push([w,.034,.11,x,H+2.48,z-.3,0xffebcb]);
    face(root,'office',Math.min(4,w-.2),.47,x,H+2.8,z-.305,Math.PI)
      .paint(tickets?'승차권':'편의점',tickets?'Tickets':'Convenience store');
    const bays=Math.floor(w/1.45);
    for(let i=0;i<bays;i++) {
      const u=x+w*((i+.5)/bays-.5);
      shell.push([.055,1.51,.08,u-w/(2*bays),H+1.77,z-.23,steel]);
      if(tickets) {
        shell.push([.51,.32,.12,u,H+1.29,z-.42,dark],[.085,.17,.08,u,H+1.08,z-.4,steel]);
        lights.push([.45,.25,.02,u,H+1.29,z-.49,0x659ccc]);
      } else {
        for(let j=0;j<3;j++) {
          const y=H+1.08+j*.44;
          shell.push([1.32,.045,.29,u,y,z-.3,steel]);
          for(let k=0;k<6;k++) shell.push([.15,.22+.05*(k%3),.14,u-.53+k*.21,y+.15,z-.31,
            [0xe9bc3b,0xd8e8e5,0xa54632,0x397b72][(k+i+j)%4]]);
        }
      }
    }
    // Wall-facing banks of waiting seats with individual frames.
    for(let i=0;i<Math.min(6,Math.floor(w/.68));i++) {
      const u=side*(5.5+i*.68),v=back-1.93;
      shell.push([.6,.09,.52,u,H+.46,v,accent],[.59,.62,.09,u,H+.78,v+.26,accent,-.13],
        [.07,.45,.27,u,H+.22,v,steel],[.046,.046,.56,u+.32,H+.67,v,steel]);
    }
  }
  // Exposed diagonals on glazed halls, timber soffits on the shopping
  // concourses and a double ribbon of lights in the SRT halls.
  for(let z=hall+1.7;z<back-1;z+=3.4) {
    if(style==='truss' || style==='vault' || style==='arch' || style==='arc') {
      for(let i=0;i<half;i++) {
        const x=2*i+1-half,drop=style==='truss'?0:.32*(x/half)**2;
        shell.push([2.06,.078,.1,x,H+3.32-drop,z,steel,0,0,(i%2?1:-1)*.195],
          [2.01,.084,.11,x,H+3.11-drop,z,dark]);
      }
    } else if(timber) {
      for(let k=0;k<6;k++) shell.push([half*2,.093,.095,0,H+3.35,z+k*.21,warm]);
    } else if(style==='srt') {
      for(const x of [-3,3]) lights.push([.28,.065,3.4,x,H+3.27,z,0xb388da]);
    }
  }
  // A live departures board mounted just off the main sight line.
  const x=seoul?0:half>12?6.3:5.4,z=mid+1.08;
  const width=seoul?10.7:5.22,height=seoul?2.91:1.22,y=H+(seoul?5.29:2.81);
  const drop=seoul?8.9:.28;
  shell.push([width+.16,height+.11,.17,x,y,z,0x172a3a]);
  for(const side of [-1,1]) shell.push([.065,drop,.065,x+side*width*.46,y+(height+drop)/2,z,steel]);
  const board=face(root,'departures',width,height,x,y,z-.095,Math.PI);
  if(seoul) {
    const sign=face(root,'office',width,1.12,x,y,z+.096);
    sign.paint('나가는 곳   서울역광장','Exit   /   Seoul Station Square');
    // Inlaid granite seams and bronze perimeter strips on the main floor.
    for(let u=-39;u<40;u+=2) shell.push([.018,.008,back-hall,u,H+.003,(hall+back)/2,0x70777c]);
    for(let v=hall+1;v<back;v+=2) shell.push([80,.008,.018,0,H+.003,v,0x737c82]);
    for(const side of [-1,1]) {
      const u=side*11;
      shell.push([.25,.009,back-hall,u,H+.005,(hall+back)/2,0x887358],
        [1.04,15.58,.98,u,H+7.75,mid+4,0xb8bfc5],
        [1.18,.98,1.12,u,H+.49,mid+4,steel]);
      for(const z of [mid-2,mid+7]) {
        shell.push([3.65,6,.125,u,H+9.3,z,side<0?0x10496a:0x4f807d]);
        for(const dx of [-1.4,1.4]) shell.push([.039,3.42,.039,u+dx,H+13.98,z,steel]);
        face(root,'banner',3.58,5.87,u,H+9.3,z-.07,Math.PI).paint('서울역','Seoul Station',{color:side<0?'#145686':'#246766'});
      }
    }
  }
  let second,services;
  return (table,now)=>{
    if(second===Math.floor(now/1000)) return;
    second=Math.floor(now/1000);
    services ||= station.lines.flatMap(id=>table.platforms(station,id).map(p=>{
      const run=table.runs(p)[0],line=railLines[id];
      return {run,name:line.name,dest:run.order.at(-1).name,number:platformNumber(station,line,run)};
    }));
    const rows=services.map(s=>{
      const train=platformTrain(s.run,now);
      return {...s,wait:train.canBoard?0:train.wait};
    });
    rows.sort((a,b)=>a.wait-b.wait || a.number-b.number);
    board.paint(rows.slice(0,6));
  };
}
