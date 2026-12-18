// Kaesong Folk Hotel and the adjoining lanes, in metres from OSM n2249846066.
// The arms of each courtyard follow the mapped roof outlines. Doors, roof
// intersections, the stream section and garden planting are photo estimates.
import { PI, DEG, TEX, cos, sin, tint } from './model-kit.mjs';

const both=[-1,1], stone=0xa69b89, slab=0xc0b5a1, timber=0x4a3529;
const tile=0x545556, plaster=0xe4d9c6, earth=0xb9a98b, dark=0x312823;
const art={
  brick:[4,4,126,74], sign:[131,4,252,36], ends:[131,42,252,73],
  paper:[4,78,50,167], window:[53,78,102,167], door:[107,79,158,167],
  blocks:[164,79,252,166], ivy:[4,172,124,252], joists:[130,172,252,252]
};
function mapped(m,a,b,c,d,cell,col=0xffffff){
  const [x,y,u,v]=art[cell];
  const uv=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
  m.face(a,b,c,d,col,TEX.rim,[uv(x,v),uv(u,v),uv(u,y),uv(x,y)]);
}
function panel(m,x,z,w,y,h,cell,col){
  const a=x-w/2,b=x+w/2;
  mapped(m,[a,y,z],[b,y,z],[b,y+h,z],[a,y+h,z],cell,col);
}
function along(m,x,z,a,b,build){
  const d=Math.hypot(a-x,b-z);
  m.frame((x+a)/2,(z+b)/2,Math.atan2(b-z,a-x),()=>build(d));
}
function floor(m,x,z,w,d,h,c=slab){
  m.box(x,z,w,d,-.17,h,c);
  m.tread(x,z,w,d,h);
}
function path(m,x,z,a,b,w,col=0xb8b2a3,y=.03){
  along(m,x,z,a,b,d=>{
    const left=-d/2,right=d/2;
    m.wall([left,y,w/2],[right,y,w/2],[left,y,-w/2],[right,y,-w/2],col,
      m.near?TEX.paving:0,d/.49,w/.47);
  });
}
function steps(m,x,z,width,n){
  for(let i=0;i<n;i++){
    floor(m,x,z+i*.36+.18,width,.36,(n-i)*.16,i%2?stone:slab);
  }
}
function roof(m,w,d,y,h,hip=false) {
  const a=w/2,b=d/2,r=hip?Math.max(a*.38,a-b*.53):a;
  if(!m.near){
    for(const s of both){
      m.face([-a,y,s*b],[a,y,s*b],[r,y+h,0],[-r,y+h,0],tile);
      m.tri([s*a,y,b],[s*a,y,-b],[s*r,y+h,0],hip?tile:timber);
    }
    return;
  }
  const lift=Math.min(.42,h*.15),colour=tint(tile,1.02+.087*sin(2*w+d));
  const point=(s,u,t)=>[u*(a+(r-a)*t),y+h*(t*.5+t*t*.5)+lift*Math.pow(u,4)*(1-.57*t),b*s*(1-t)];
  const lower=([x,y,z],d)=>[x,y-d,z];
  const side=([x,y,z],s,h)=>[x+s*.035,y-h,z];
  const n=Math.max(4,2*Math.ceil(w/6));
  for(const s of both){
    for(let i=0;i<n;i++){
      const u=2*i/n-1,v=2*(i+1)/n-1;
      const p=point(s,u,0),q=point(s,v,0),l=point(s,u,.5),k=point(s,v,.5);
      m.face(p,q,k,l,colour,TEX.tile);
      m.face(l,k,point(s,v,1),point(s,u,1),tint(colour,1.115),TEX.tile);
      mapped(m,lower(p,.23),lower(q,.23),q,p,'ends');
      mapped(m,lower(p,.23),lower(q,.23),[v*a,y-.24,s*b*.65],[u*a,y-.24,s*b*.65],'joists');
    }
    const end=point(1,s,1);
    for(const f of both){
      const p=point(f,s,0),q=point(f,s,.5),e=[s*a,y-.28,0];
      m.tri(e,p,q,hip?tile:timber);
      m.tri(e,q,end,hip?tile:timber);
      m.tri(e,p,lower(p,.25+lift),dark);
      if(hip){
        m.beam(p,q,.16,0x949184);
        m.beam(q,end,.17,0x848379);
      }else{
        m.face(side(p,s,.13),side(q,s,.13),side(q,s,0),side(p,s,0),plaster);
        m.face(side(q,s,.13),side(end,s,.13),side(end,s,0),side(q,s,0),plaster);
      }
    }
    m.beam(end,[0,y+h,0],.178,0x484946);
  }
  m.face([-a,y-.24,-b*.66],[a,y-.24,-b*.66],[a,y-.24,b*.66],[-a,y-.24,b*.66],dark);
}

function chimney(m,x,z,y) {
  m.box(x,z,.49,.59,y-1.78,y,0x834736);
  if(!m.near)return;
  for(const s of both)for(let i=0;i<6;i++){
    const k=y-i*.164;
    m.face([x-.25,k,z+s*.31],[x+.25,k,z+s*.31],[x+.25,k-.027,z+s*.31],[x-.25,k-.027,z+s*.31],slab);
  }
  m.box(x,z,.63,.73,y,y+.1,timber);
  m.ring(x,z,.21,.21,y+.1,.18,.18,y+.31,0x5c473b,6);
}
// Each bar is one roof run. Type 1 fronts the river, 2 has an open
// maru and paper doors, 3 is part of the taller north dining compound.
function house(m,w,d,type=0){
  const port=type===2&&d>=3.85,main=type===3;
  const h=main?3.97:2.95+.17*cos(w*5.3),t=main?2.45:Math.min(2.1,.74+d*.154);
  const width=w-.85,depth=d-.93,back=-depth/2,front=depth/2-(port?1.13:0);
  const z=(front+back)/2,room=front-back;
  m.box(0,z,width,room,-.29,h,port?0xc48e61:plaster);
  m.rect(0,z,width,room,h+.25);
  roof(m,w,d,h+.16,t,main);
  if(!m.near)return;
  const n=Math.max(2,Math.round(width/2.85)),bay=width/n;
  if(port){
    floor(m,0,front+.53,width,1.27,.16,timber);
    for(let i=0;i<=n;i++){
      const x=i*bay-width/2;
      m.beam([x,.16,depth/2-.11],[x,h,depth/2-.11],.17,timber);
      m.rect(x,depth/2-.11,.17,.17,h);
    }
  }
  for(const f of both){
    const p=f>0?front:back;
    const ht=port&&f>0?.38:main?.83:.97;
    for(let i=0;i<n;i++){
      const x=bay*(i+.5)-width/2;
      panel(m,x,p+f*.04,bay,0,ht,'brick');
      if(i===Math.floor(n/2)&&f>0&&type===0){
        const leaf=Math.min(.71,bay*.46);
        for(const s of both)panel(m,x+s*leaf*.5,p+.098,-s*leaf,.12,2.15,'door');
      }else if(f>0||i%2){
        const sh=port&&f>0?.41:1.14;
        const panelW=bay*(port?.44:.33);
        for(const s of both)panel(m,x+s*panelW/2,p+f*.075,panelW,sh,h-sh-.47,
          port||main?'paper':'window');
      }
    }
    m.beam([-width/2,h-.23,p],[width/2,h-.23,p],.22,timber);
    for(let i=0;i<=n;i++){
      const x=i*bay-width/2,v=p+.11*f;
      m.face([x-.065,0,v],[x+.065,0,v],[x+.065,h,v],[x-.065,h,v],timber);
    }
    const e=f*(width/2+.034);
    mapped(m,[e,0,back],[e,0,front],[e,.84,front],[e,.84,back],'brick');
    m.beam([e,h-.23,back],[e,h-.23,front],.17,timber);
    if(room>4.46){
      const r=e+f*.027;
      mapped(m,[r,1.23,z-.57],[r,1.23,z+.57],[r,h-.49,z+.57],[r,h-.49,z-.57],'window');
    }
    if(type===1&&f>0)for(let j=0;j<n;j++){
      if((j+Math.round(w))%5===3)continue;
      panel(m,bay*(j+.5)-width/2,p+.14,bay,0,1.21+.41*sin(j+width),'ivy');
    }
  }
  if(type===1||main)chimney(m,-width*.32,-depth*.22,h+t*.97);
  if(port&&width>6){
    // Exterior heat pump below the lattice, set clear of the threshold.
    const x=width*.29;
    m.box(x,front+.34,.87,.42,.19,.77,0xc6c2ad);
    m.frame(x,front+.58,0,()=>{
      for(let i=0;i<8;i++){
        const disk=a=>[cos(a)*.22,.48+sin(a)*.22,0];
        m.tri([0,.48,0],disk(i*PI/4),disk((i+1)*PI/4),i%2?0x6c7774:0x87938f);
      }
    });
    m.rect(x,front+.34,.87,.42,.77);
  }
}

function portal(m,w,d,main=false){
  const h=main?4.15:2.61,gap=main?4.03:Math.min(2.21,w-.86);
  roof(m,w,d,h+.18,main?2.33:1.13,main);
  for(const s of both){
    const u=s*(w+gap-.73)/4,b=(w-gap-.73)/2;
    if(b>.1){
      m.box(u,0,b,d-.74,-.34,h,plaster);
      m.rect(u,0,b,d-.74,h);
      if(m.near)for(const f of both){
        panel(m,u,f*(d*.5-.34),b,0,h*.42,'brick');
        if(main)panel(m,u,f*(d*.5-.31),b*.54,h*.44,1.4,'window');
      }
    }
    for(const f of both){
      const x=s*gap*.5,z=f*(d*.5-.55);
      m.beam([x,.03,z],[x,h,z],main?.28:.2,timber);
      m.rect(x,z,.21,.21,h);
      if(m.near)m.box(x,z,.34,.34,0,.3,stone);
    }
    if(m.near){
      const x=s*(gap*.5-.09);
      m.box(x,-gap*.2,.14,.46*gap,.02,h-.2,timber);
      m.rect(x,-gap*.2,.14,.46*gap,h-.2);
      mapped(m,[x-s*.1,.07,.02],[x-s*.1,.07,-gap*.43],[x-s*.1,h-.32,-gap*.43],[x-s*.1,h-.32,.02],'door');
    }
  }
  for(const s of both)m.beam([-w*.48,h-.21,s*(d*.5-.5)],[w*.48,h-.21,s*(d*.5-.5)],.29,timber);
  if(main&&m.near){
    m.box(0,d/2-.36,3.14,.19,h-.95,h-.07,timber);
    panel(m,0,d/2-.23,3.1,h-.92,.82,'sign');
  }
}

// Isolated court groups use local [x,z,roof length,depth,yaw,style] runs.
// Negative style selects an open timber gate through a riverside wing.
function group(m,x,z,angle,runs){
  m.frame(x,z,angle*DEG,()=>{
    for(const [u,v,w,d,r=0,k=0] of runs)m.frame(u,v,r*DEG,()=>k<0?portal(m,w,d):house(m,w,d,k));
  });
}
function west(m){
  // Entrance w1080006380 over service way w1110058838. The forecourt
  // covers the canal culvert. The taller rooms turn back along its north edge.
  m.frame(-17.86,-1.3,94.34*DEG,()=>portal(m,10.1,6.41,true));
  group(m,-17.34,-8.12,4.34,[[0,0,3.94,6.38,90]]);
  group(m,-10.04,-18.06,4.75,[[0,-3.75,31.15,10.26,0,3],[-11,5.3,8.1,8.73,-90,3],[19,-4.83,6.8,8.21,0,2]]);
  group(m,-21.24,19.1,.24,[[0,0,24.31,10.23,-90,2]]);
  group(m,-18.68,40.14,.24,[[0,-4.4,15.42,9.1,0,2],[-3.4,4.38,9.1,8.6,-90]]);
  group(m,-15.67,49.62,.84,[[0,4.94,19.55,7.95,180],[2.38,-4.22,9.74,8.36,-90,2]]);
  // Joined roofs of w1080006376 and the long river-facing row beyond.
  group(m,-8.62,73.9,.83,[[-13.02,0,30.43,8.24,-90,1],[-.17,10.61,34.05,9.29,180,3],
    [.09,-6.61,17.72,9.41,0,2],[.6,-12.42,9,5.82,180],[8.23,3.04,10.69,5.77,180]]);
  group(m,4.55,100.69,.37,[[0,0,22.57,7.31,-90,1]]);
  group(m,3.71,128.93,7.44,[[-.04,-9.83,14.19,5.68,-85,1],[.72,7.39,19.72,5.81,-90,1]]);
  group(m,-23.78,106.77,3.11,[[0,-2.8,7.83,5.56,180],[-1.89,2.48,5.91,4.21,-90]]);
  group(m,-13.07,108.21,6.29,[[0,0,12.65,6.7,0,2]]);
  group(m,-22.47,139.62,.32,[[0,0,18.29,8.09,-90,1]]);
  group(m,-8.48,138.89,7.47,[[0,0,9.65,8.96,0,2]]);
  group(m,-6.48,159.08,5.35,[[0,0,18.86,5.18,180,2]]);
  group(m,-11.63,173.46,-3.45,[[0,0,10.83,7.5]]);
  group(m,-10.44,188.9,-5.34,[[0,-3.65,11.84,4.21,0,2],[-3.87,1.11,5.84,4.08,-90],[3.78,2.06,7.28,4.38,90]]);
  group(m,-8.39,198.04,-1.65,[[0,-1.46,12.78,3.81],[3.27,1.75,4.28,3.1,180]]);
  group(m,-8.96,210.66,-5.61,[[4.01,.12,15.78,4.7,-90,1],[-1.72,-5.5,6.9,5.21],[-2.37,1.8,8.14,6.04,0,2]]);
  group(m,-7.19,225.22,-9.24,[[0,-2.71,11.1,5.41],[3.4,2.57,5.54,4.26,-90]]);
  group(m,-7.07,236.36,-3.75,[[0,0,14.23,11.16,0,2]]);
  // The separate street houses on the other side of the rear lane.
  group(m,-22.06,178.77,-5.64,[[0,-2.3,8.91,4.62,180],[2.89,2.23,4.62,3.26,-90]]);
  group(m,-21.94,200.59,-4.49,[[-3.41,0,12.09,4.12,-90],[1.9,-3.5,7,5],[1.8,3.67,6.29,4.81]]);
  group(m,-21.82,212.84,-4.27,[[0,-2.16,8.49,4.63,180],[2.55,2.12,4.4,3.43,-90]]);
  group(m,-23.94,222.86,-1.43,[[0,0,11.1,5,-90]]);
  group(m,-22.3,236.66,-2.66,[[0,-4.72,12.39,5.01,0],[-4.04,2.48,9.64,4.36,-90],[.23,5.18,4.09,4.1]]);
}
function east(m){
  group(m,22.04,-19.07,8.15,[[0,-3.92,9.98,5.33],[2.12,2.61,7.54,5.72,90]]);
  group(m,19.03,-2.7,3.23,[[0,-5.05,13.48,5.42,0,2],[-4.63,2.67,10.08,4.13,90],
    [4.51,.49,5.65,4.38,-90],[.97,5.71,7.01,4.08,180]]);
  group(m,8.84,15.15,-10.6,[[0,0,4.46,3.27,180]]);
  group(m,17.11,10.28,3.7,[[0,-2.8,11.14,4.92,180],[3.15,2.35,5.67,4.38,90]]);
  group(m,11.91,19.69,-1.99,[[0,0,11.74,5.61,180,2]]);
  group(m,11.52,30.26,-4.47,[[0,0,9.06,4.42]]);
  // Two inward-turning guest courts along the first bend.
  group(m,20.04,44.82,-19.97,[[0,-10.08,12.09,5.73,0,2],[-3.95,-5.73,3.2,4.13,90],
    [-3.95,-2.76,2.96,4.14,90,-1],[-3.95,3.19,9.01,4.06,90,1],
    [4.05,-3.02,8.21,4.06,90,2],[.09,4.92,10.93,6.08,180,2],[3.46,10.38,5.12,5.16,90]]);
  group(m,19.14,58.18,-21.58,[[0,0,6.61,3.75]]);
  group(m,27.74,66.37,-26.41,[[0,-6.87,16.72,3.72],[-6.76,-3.47,3,3.41,90],
    [-6.76,-.43,3.17,3.34,90,-1],[-6.76,2.49,2.75,3.43,90],
    [-4.41,6.01,7.83,5.08,180,2],[6.21,.12,10.44,4.41,90,2],[2.31,1.54,4.81,3.11,180]]);
  group(m,28.57,81.32,-26.45,[[0,0,10.13,4.95,90,1]]);
  group(m,35.43,114.04,5.56,[[0,0,13.08,4.23,90,1]]);
  group(m,38.52,138.25,12.35,[[0,-9.39,21.68,7.16],[-2,3.54,18.68,8.23,90,2]]);
  group(m,29.65,155.17,9.51,[[0,0,11.6,5.61,0,2]]);
  group(m,29.57,166.09,6.16,[[0,0,9.62,5.33,180]]);
  group(m,25.2,175.5,8.79,[[0,-3.27,9.9,5.15],[-2.91,2.51,6.66,4.09,90]]);
  group(m,25.05,191.82,2.03,[[-1.97,-5.42,9.51,5.29],[-4.21,-.12,5.54,4.99,90,-1],
    [0,5.33,13.4,5.26,180,2],[4.46,.34,4.76,4.65,90]]);
  group(m,25.95,213.57,-.19,[[0,-5.43,14.88,6.84,0,2],[-5.28,.9,5.9,4.53,90,-1],
    [-1.03,6.32,12.91,4.98,180],[5.16,-.18,4.6,3.46,90]]);
  group(m,24.96,226.78,.25,[[0,-2.01,12.97,4.53],[-4.06,2.14,4.92,4.27]]);
}

// Stations along O stream w1097382896. Each gives local south, west and east
// water edges and the outside edge of the east bank, short of the street.
const banks=[
  [20,-8.8,1.54,20.3],[32,-5.1,3.94,21.9],[44.7,-.58,6.8,24.4],
  [60.8,4.81,13.36,31.5],[68.4,7.76,16.49,35.4],[81,12.26,21.83,43],
  [90,16.22,24.87,42],[105,17.19,27.16,42],[115,16.4,26.13,40],
  [132,13.78,23.53,40],[146,11.4,21.03,40],[156,10.07,18.97,37],
  [175,7.2,14.63,36],[190,5.82,12.54,35],[205,4.59,11.5,34],
  [219,4.68,10.76,33],[235,5.78,11.81,33],[239,6.11,12.3,33]
];
const crossings=[[4.4,61.9,13.9,60.2],[16,106.2,28.1,106.2],[9.5,155.3,19.7,156.6],[4,234.9,13.9,233.7]];
const walkWest=[[-12.3,-1],[-12.9,17],[2,62.4],[13.1,89.5],[14.3,105.6],[8.3,151.7],[2.5,182.5],[-.2,202.3],[1.4,227.5],[2.9,235.1]];
const walkEast=[[-12.3,-1],[3,15.9],[3.3,20.2],[5.9,34.7],[8.9,45.4],[26.4,89.4],[29.5,101.4],[28,119.1],[26.4,126.8],[16.2,188.1],[16.1,233.4]];
const lerp=(a,b,t)=>a+(b-a)*t;
function interpolate(z,list,index,axis){
  for(let i=1;i<list.length;i++){
    const a=list[i-1],b=list[i];
    if(z<=b[axis])return lerp(a[index],b[index],(z-a[axis])/(b[axis]-a[axis]));
  }
  return list.at(-1)[index];
}
const bank=(z,i)=>interpolate(z,banks,i,0);
function stream(m){
  const edge=-28.66;
  // The north forecourt lies on a covered section of the channel.
  floor(m,-4.18,-4.55,48.96,49.1,0,earth);
  for(let i=1;i<banks.length;i++){
    const [p,a,b,c]=banks[i-1],[q,x,u,v]=banks[i];
    const land=(l,r,h,k)=>m.face([l,0,p],[r,0,p],[k,0,q],[h,0,q],earth);
    land(edge,a,edge,x);
    land(b,c,u,v);
    for(const [s,t,f] of [[a,x,1],[b,u,-1]]) {
      const l=s+.54*f,r=t+.54*f;
      m.wall([l,-1.57,p],[r,-1.57,q],[s,0,p],[t,0,q],stone,m.near?TEX.stone:0,(q-p)/.73,4);
      if(m.near){
        m.face([s,.02,p],[t,.02,q],[t-.48*f,.02,q],[s-.48*f,.02,p],slab);
        m.face([s-.48*f,.026,p],[t-.48*f,.026,q],[t-1.04*f,.026,q],[s-1.04*f,.026,p],0x798145);
      }
    }
    // The sand bars leave the shallow ribbon of water off centre.
    const l=lerp(a,b,.69+.05*cos(i)),r=lerp(x,u,.69+.05*cos(i+1));
    const k=lerp(a,b,.36+.08*sin(i)),h=lerp(x,u,.36+.08*sin(i+1));
    m.face([a,-1.2,p],[b,-1.2,p],[u,-1.2,q],[x,-1.2,q],0x9a8065);
    m.face([k,-1.15,p],[l,-1.15,p],[r,-1.15,q],[h,-1.15,q],0x667266);
    if(!m.near)continue;
    for(const s of both){
      const x0=s<0?a:b,x1=s<0?x:u;
      const k=s<0?walkWest:walkEast;
      const w0=interpolate(p,k,0,1)+s*1.68,w1=interpolate(q,k,0,1)+s*1.68;
      m.face([x0+1.04*s,.02,p],[x1+1.04*s,.02,q],[w1,.02,q],[w0,.02,p],0x85874c);
    }
    const n=Math.ceil((q-p)/2.56);
    for(let j=0;j<n;j++){
      const lo=j/n,hi=(j+1)/n,t=(lo+hi)*.5;
      const z=lerp(p,q,t),left=lerp(a,x,t),right=lerp(b,u,t),outer=lerp(c,v,t),dz=(q-p)/n;
      m.tread((left+edge)*.5,z,left-edge,dz,0);
      m.tread((right+outer)*.5,z,outer-right,dz,0);
      if(!crossings.some(([,z1,,z2])=>Math.abs(z-(z1+z2)*.5)<dz*.5+1.76)){
        const l=Math.abs(z-78.61)>dz*.5+3.36?left:15.23;
        if(right-l>.64)m.rect((l+right)/2,z,right-l-.52,dz,1.13);
      }
      const tx=lerp(k,h,t)+.58*sin(z),sz=Math.cos(z)*.18;
      m.tri([tx-.45,-1.12,z],[tx+.7,-1.12,z+sz],[tx,-1.12,z+.16],0x889083);
    }
  }
  for(const [z,a,b] of [banks[0],banks.at(-1)]){
    m.box((a+b)/2,z,b-a,.3,-1.9,-.17,stone,TEX.stone,.79,.39);
    m.rect((a+b)/2,z,b-a,.3,.82);
  }
  for(const [route,width] of [[walkWest,2.77],[walkEast,2.03]]){
    for(let i=1;i<route.length;i++) {
      const [x,z]=route[i-1],[u,v]=route[i];
      path(m,x,z,u,v,width,0xbcb4a4);
      if(route===walkWest&&i>1)path(m,x+.81,z,u+.81,v,.43,0xa66b57,.054);
    }
  }
}

function bridge(m,x,z,u,v,rail){
  along(m,x,z,u,v,w=>{
    const span=w+1.14,width=rail?2.02:1.87;
    m.box(0,0,span,width,-.23,.106,rail?stone:0xb4a993);
    m.tread(0,0,span,width,.106);
    for(const f of both){
      m.box(f*w*.21,0,.62,width,-1.52,-.32,stone);
      m.box(f*w*.21,0,.88,width+.15,-.32,-.23,slab);
    }
    if(!m.near)return;
    if(rail)for(const s of both){
      const z=s*(width/2-.08),railWidth=w-1.03;
      m.beam([-railWidth/2,.91,z],[railWidth/2,.91,z],.105,timber);
      m.beam([-railWidth/2,.41,z],[railWidth/2,.41,z],.085,timber);
      m.rect(0,z,railWidth,.13,.96);
      for(let i=0;i<=14;i++){
        const x=railWidth*(i/14-.5);
        m.beam([x,.1,z],[x,i%7?.91:1.1,z],i%7?.06:.16,timber);
      }
    }
    m.wall([-span/2,.13,width/2],[span/2,.13,width/2],[-span/2,.13,-width/2],[span/2,.13,-width/2],slab,TEX.paving,w/.56,3);
  });
}

function fence(m,x,z,u,v,ivy=false){
  along(m,x,z,u,v,w=>{
    m.box(0,0,w,.29,-.25,1.92,plaster);
    m.rect(0,0,w,.29,2.07);
    for(const f of both){
      m.face([-w/2,1.91,f*.31],[w/2,1.91,f*.31],[w/2,2.13,0],[-w/2,2.13,0],tile);
      if(!m.near)continue;
      const n=Math.ceil(w/3.8);
      for(let i=0;i<n;i++){
        const a=w*((i+.5)/n-.5);
        panel(m,a,.17*f,w/n,0,1.25,'brick');
        if(ivy&&i%4!==3)panel(m,a,.2*f,w/n,0,1.57+.22*sin(a),'ivy');
      }
      m.beam([-w/2,1.82,.13*f],[w/2,1.82,.13*f],.14,timber);
    }
  });
}

// One closed low-poly crown per bough, with no hidden caps between rings.
function crown(m,x,z,r,low,mid,top,c){
  const node=(i,k,y)=>[x+k*cos(i*PI*.4),y,z+k*sin(i*PI*.4)];
  for(let i=0;i<5;i++){
    const a=node(i,r,mid),b=node(i+1,r,mid),h=node(i,.55*r,top),k=node(i+1,.55*r,top);
    if(low>0){
      const bottom=j=>node(j,r*.48,low+(mid-low)*(.16+.09*sin(z+2*j*PI*.4)));
      const p=bottom(i),q=bottom(i+1);
      m.tri([x,low,z],p,q,tint(c,.78));
      m.face(p,q,b,a,tint(c,.88));
    }else m.tri([x,low,z],a,b,tint(c,.86));
    m.face(a,b,k,h,c);
    m.tri([x,top+.08*r,z],h,k,tint(c,1.06));
  }
}
function tree(m,x,z,h,willow=false){
  const c=willow?0x516d40:0x647a43;
  if(!m.near){
    m.ring(x,z,h*.33,h*.31,h*.48,h*.16,h*.15,h*.91,c,5);
    return;
  }
  m.beam([x,-.4,z],[x,h*.66,z],h*.043,0x5d4937,5);
  m.rect(x,z,.27,.27,h*.53);
  m.beam([x,0,z],[x,.85,z],h*.054,0xdedacc,5);
  const leaves=4;
  for(let i=0;i<leaves;i++){
    const a=z+2.4*i,r=(willow?.216:.184)*h,u=x+(i?r*cos(a):0),v=z+(i?r*sin(a):0);
    const t=i?h*.72:h*.86;
    if(i)m.beam([x,h*.37,z],[u,t,v],.11,0x665443);
    const hue=tint(c,1+cos(a)*.092);
    if(willow&&i){
      const tip=Math.max(2.12,t-r*2.04);
      for(const s of both){
        const a=z+i*2.4+s*.42,dx=cos(a)*r,dz=sin(a)*r;
        m.tri([u+dx*.55,t,v+dz*.55],[u+dx*.91,tip,v+dz*.91],[u+dx*.75-dz*.51,t-r*.41,v+dz*.75+dx*.51],tint(hue,.96));
      }
    }
    crown(m,u,v,r,t-r*(willow?1.74:1.21),t,t+r*.68,hue);
  }
}
function shrub(m,x,z,r){
  const c=tint(0x4e6538,1+sin(x*.9)*.1);
  crown(m,x,z,r,-.49,r*.48,r*1.09,c);
}
function seat(m,x,z,angle){
  m.frame(x,z,angle*DEG,()=>{
    for(const s of both)m.box(s*.69,0,.19,.4,0,.39,stone);
    m.box(0,0,1.99,.47,.39,.53,slab);
    m.rect(0,0,1.99,.47,.54);
  });
}
function basin(m,x,z){
  const p=(i,r,h)=>{
    const a=i*PI/8,k=(1+sin(3*a)*.16)*r;
    return [x+k*cos(a),h,z+1.36*k*sin(a)];
  };
  for(let i=0;i<16;i++){
    m.face(p(i,.64,.19),p(i+1,.64,.19),p(i+1,.75,.2),p(i,.75,.2),i%2?stone:slab);
    m.face(p(i,.79,.01),p(i+1,.79,.01),p(i+1,.75,.2),p(i,.75,.2),stone);
    m.tri([x,.18,z],p(i,.65,.18),p(i+1,.65,.18),0x6f8474);
  }
  m.ring(x,z-.76,.24,.26,.15,.13,.16,.56,0x898572,6);
  m.rect(x,z,1.47,1.92,.58);
}
function patio(m,x,z,angle,w,d) {
  m.frame(x,z,angle*DEG,()=>{
    mapped(m,[-w/2,.04,d/2],[w/2,.04,d/2],[w/2,.04,-d/2],[-w/2,.04,-d/2],'blocks');
    for(let i=0;i<3;i++){
      const u=w*.29-i*.51,r=.16+(i%2)*.064,v=d*.36;
      m.ring(u,v,r*.76,r*.76,.04,r,r,.29,0x583c2c,8,null);
      m.ring(u,v,r,r,.29,r*.75,r*.75,.48,0x654738,8,null);
      m.disc(u,v,r*.86,.48,.53,0x442d23,8);
    }
  });
}

// Six-sided waterside pavilion and remnants of piles across the channel.
function pavilion(m){
  m.frame(12.79,78.61,-20.1*DEG,()=>{
    const node=(i,r,h)=>[r*cos(i*PI/3+PI/6),h,r*sin(i*PI/3+PI/6)];
    m.ring(0,0,1.88,1.88,-1.52,1.88,1.88,.03,stone,6,stone,PI/6);
    m.ring(0,0,2.14,2.14,.03,2.22,2.22,.17,slab,6,slab,PI/6);
    m.tread(-.22,0,4.19,2.14,.17);
    m.tread(0,0,2.02,3.55,.17);
    for(let i=0;i<6;i++){
      const [x,,z]=node(i,1.76,0);
      m.disc(x,z,.23,.17,.49,stone,7);
      m.beam([x,.48,z],[x,2.93,z],.213,timber,6);
      m.rect(x,z,.39,.39,2.94);
      m.beam(node(i,1.87,2.79),node(i+1,1.87,2.79),.21,0x315e55);
      const a=node(i,2.74,3.24),b=node(i+1,2.74,3.24),c=node(i+.5,2.33,2.96);
      const e=node(i,1.43,3.53),f=node(i+1,1.43,3.53),g=node(i+.5,1.21,3.45);
      const tip=[0,4.6,0];
      m.face(a,c,g,e,0x436563,TEX.tile);
      m.face(c,b,f,g,0x426560,TEX.tile);
      m.tri(e,g,tip,0x467269,TEX.tile);
      m.tri(g,f,tip,0x507672,TEX.tile);
      if(m.near){
        m.beam(a,e,.13,0x84735a);
        m.beam(e,tip,.13,0x84735a);
        m.beam(a,c,.12,timber);m.beam(c,b,.12,timber);
        m.beam([x,2.58,z],a,.14,0x385d52);
      }
    }
    m.ring(0,0,.18,.18,4.49,.047,.047,4.93,0x756c5c,8);
    for(const x of [2.76,4.28,5.8])m.box(x,0,.39,.37,-1.28,-.23,baseStone);
  });
}
const baseStone=0x857d70;

function gardens(m){
  // Paved entrance court with a narrow stripe of red setts on the main way.
  for(let i=0;i<6;i++)for(let j=0;j<7;j++){
    const x=-12.56+i*4,z=-13.45+4.34*j;
    mapped(m,[x,.024,z],[x+4,.024,z],[x+4,.024,z+4.34],[x,.024,z+4.34],'blocks');
  }
  path(m,-28.65,0,-10.6,-1.02,3.23,0xbeb5a3,.062);
  path(m,-12.26,-1.37,2.76,15.11,.51,0xa96051,.069);
  for(const f of both) {
    const x=f*6;
    floor(m,x,-7.05,3.2,2.59,.13,0x7e8951);
    tree(m,x,-7.07,6.29);
    seat(m,x,-4.66,0);
    for(let i=0;i<5;i++){
      const a=x+i*.53-1.08;
      shrub(m,a,-6.24,.25);
      m.disc(a,-6.24,.126,.21,.36,i%2?0xb54232:0xd8b04c,6);
    }
  }
  tree(m,-5,13.2,6.79,true);
  tree(m,8.4,7.4,6.2);
  seat(m,-6.2,11.3,0);
  seat(m,6.75,9.3,90);
  path(m,-8.5,-11.3,8,-11.3,3.05,slab,.08);
  floor(m,-1.8,-15.34,4.36,1.02,.48,stone);
  steps(m,-1.8,-14.83,4.36,3);
  patio(m,19.68,44.13,-19.97,4.04,8.6);
  m.frame(20.04,44.82,-19.97*DEG,()=>{
    basin(m,.69,-.68);
    tree(m,.97,-5.67,4.31);
  });
  patio(m,27.24,65.48,-26.41,6.8,7.07);
  tree(m,28.72,64.4,4.79);
  patio(m,25.19,191.52,2.03,4.66,5.5);
  patio(m,25.89,214.32,-.19,5.61,5.72);
  patio(m,-9.89,189.87,-5.34,3.5,5.22);
  // A planted courtyard off the long western row.
  patio(m,-9.6,124.6,1,10.2,8.56);
  basin(m,-8.59,124.84);
  seat(m,-13.29,125.1,-90);
  tree(m,-11.62,121.59,5.29);
  tree(m,-21,118.5,8.44,true);
  tree(m,34.9,93,6.67,true);
  tree(m,35.7,100.3,7.71);
  tree(m,-3.91,150.7,7.06,true);
  tree(m,-4.9,165.1,6.46);
  for(let i=0;i<2;i++)seat(m,1.69+i*2.3,151.5,0);
  for(const [x,z] of [[-8,29],[-5.2,34],[4,82],[6.3,92],[-2.1,178],[19.5,141.1]]) {
    const u=x<bank(z,1)?bank(z,1)-1.13:bank(z,2)+1.13;
    tree(m,u,z,5.9+sin(z)*1.1,z<80||z>160);
  }
  for(let z=22;z<232;z+=z<88?1.58:2.48) {
    if(crossings.some(([,a,,b])=>Math.abs(z-(a+b)/2)<2.7)||Math.abs(z-78.61)<3.6)continue;
    if(z>88&&z<149&&z%2<1.06)continue;
    for(const f of both){
      if(f>0&&z>45&&z<126)continue;
      const x=bank(z,f<0?1:2),vx=x+f*.55;
      if(Math.abs(interpolate(z,f<0?walkWest:walkEast,0,1)-vx)>1.18)
        shrub(m,vx,z,.64+.13*cos(x+z));
    }
  }
}

function lanes(m){
  // Leave both ends of the service passage and every cross-alley clear.
  for(const [a,b] of [[-26,-5.11],[4.02,45],[45,87],[100,113],[130,149],[174,207],[210,228]])
    fence(m,-28.13,a,-28.13,b);
  for(const [x,z,a,b] of [[-28.13,-5.11,-20.8,-5.11],[-28.13,4.02,-20.8,4.02],[-13.29,2,-14.04,23.81],
    [6.32,1.09,6.17,12.51],[23.7,74.29,28.02,84.57],[31.32,91.36,32.58,104.85],
    [30.24,119.53,25.4,146.19],[24.52,151.33,34.88,152.95],[20.68,174.89,19.49,181.23],
    [-15.15,26.1,-14.97,30.04],[-9.47,35.62,-9.46,39.81],[-2.18,53.9,.25,59.52],
    [10.22,109.47,8.63,138.74],[-7.5,167,-3.52,178.11],[-2.97,181.3,-3.02,193.62],[-19,114,-19,132]])
    fence(m,x,z,a,b,true);
  for(const [x,z,a,b] of [[-27.87,94.72,-1.08,94.72],[-4.11,94.73,-4.46,116.81],
    [-4.46,116.81,-16.2,116.81],[-16.2,116.81,-16.31,149.09],[-16.31,149.09,-18.1,153.62],
    [-18.1,153.62,-18.72,166.78],[-18.72,166.78,-28.53,166.78],
    [-23.58,124.4,-.65,124.49],[-25.76,152.76,-.99,152.75],[7.45,155.1,20.8,156.88]])
    path(m,x,z,a,b,1.88,0xb9ae94);
}

export function folkhotel(m) {
  stream(m);
  for(let i=0;i<crossings.length;i++)bridge(m,...crossings[i],i===0||i===2);
  pavilion(m);
  west(m);
  east(m);
  lanes(m);
  // Whitewashed trunks flank the older street. The river willows sit off
  // the two mapped footways and leave clear approaches to all four bridges.
  for(let i=0;i<9;i++)tree(m,-29.62,11+i*24,6.1+.8*sin(i*2.4));
  for(const [x,z,h] of [[-9.41,25.4,6.71],[-8.62,46.76,7.74],[-3.5,52.85,8.1],
    [6.18,75.3,6.25],[27.2,97.08,6.42],[12.06,112.83,7.6],[10.49,130,6.74],
    [4.08,169.37,7.86],[.7,190.6,6.22],[12.92,208,7.34],[14.21,225,7.1]])tree(m,x,z,h,true);
  if(m.near)gardens(m);
}
