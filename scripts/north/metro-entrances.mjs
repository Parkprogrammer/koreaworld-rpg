// Pyongyang Metro, three different street approaches. Measurements of the
// ground plans come from OSM. Heights and the unseen sides are estimates.
import { ShapeUtils, Vector2 } from 'three';
import { TEX, PI, TAU, cos, sin, hypot } from './model-kit.mjs';

const stone=0xbab7ae, white=0xebe9e1, metal=0x8e9698, aluminium=0xc1c6c5;
const dark=0x2a3236, blue=0x13508c, red=0xd03329, sign=TEX.ryomyong;
const sides=[-1,1];
const uv=(x,y)=>[(x-2.3)/251.4,1-(y-2.3)/251.4];

function label(m,x,z,w,y,t,u,v,r,b) {
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,t,z],[x-w/2,t,z],0xffffff,sign,
    [uv(u,b),uv(r,b),uv(r,v),uv(u,v)]);
}

// Cylinders facing the street, with a true circular silhouette at both LODs.
function medallion(m,x,z,y,r,depth,edge,u,v,half,single=false) {
  const n=m.near?40:16;
  function p(a,w){return [x+r*cos(a),y+r*sin(a),z+w];}
  const q=a=>uv(u+half*cos(a),v-half*sin(a));
  for(let i=0;i<n;i++){
    const a=i*TAU/n,b=(i+1)*TAU/n;
    m.face(p(a,0),p(b,0),p(b,depth),p(a,depth),edge);
    for(const d of [0,depth]){
      const tex=t=>q(d?t:PI-t);
      if(!d && single)m.tri([x,y,z],p(a,0),p(b,0),edge);
      else m.tri([x,y,z+d],p(a,d),p(b,d),0xffffff,sign,[uv(u,v),tex(a),tex(b)]);
    }
  }
}
function emblem(m,x,z,y,s) {
  for(const side of sides) {
    const a=[x,y-.89*s,z],b=[x+side*.89*s,y-.08*s,z];
    m.beam(a,b,s*.28,blue);
    for(const k of sides)m.beam([a[0],a[1],z+k*.145*s],[b[0],b[1],z+k*.145*s],s*.182,red);
  }
  medallion(m,x,z-.103*s,y+.32*s,s*.68,s*.206,blue,43,105,38.2);
}
function paving(m,x,z,w,d,low,top,shade=stone,scale=1.45) {
  m.box(x,z,w,d,low,top-.035,shade);
  const l=x-w/2,r=x+w/2,a=z-d/2,b=z+d/2;
  m.wall([l,top,b],[r,top,b],[l,top,a],[r,top,a],shade,m.near?TEX.paving:0,w/scale,d/scale);
  for(const k of sides){
    const y=top-.04;
    m.face([l,y,z+k*d/2],[r,y,z+k*d/2],[r,top,z+k*d/2],[l,top,z+k*d/2],shade);
    m.face([x+k*w/2,y,a],[x+k*w/2,y,b],[x+k*w/2,top,b],[x+k*w/2,top,a],shade);
  }
  m.tread(x,z,w,d,top);
}
function flight(m,x,z,w,count,run,low,high) {
  for(let i=0;i<count;i++){
    const v=z+run*(i+.5),t=high-(high-low)*(i+1)/(count+1);
    m.box(x,v,w,run,low-.24,t,0xa5a296,0,1,1,0xc3c0b6);
    m.tread(x,v,w,run,t);
    if(m.near)m.box(x,v+run/2,w+.012,.043,t-.052,t,0xd2cfc5);
  }
}
function sill(m,x,z,w,b,t,cols=2,doors=false) {
  m.box(x,z,w,.13,b,t,aluminium);
  for(let i=0;i<cols;i++){
    const u=x-w/2+(i+.5)*w/cols,span=w/cols-.084;
    m.box(u,z+.076,span,.05,b+.07,t-.092,doors?dark:0x506064,TEX.glass,span,3.4);
    if(!m.near)continue;
    if(doors){
      m.box(u,z+.129,span,.065,b+.02,b+.41,metal);
      m.box(u,z+.11,span,.063,b+2.31,b+2.415,aluminium);
      m.box(u+(i%2?-1:1)*(span/2-.16),z+.19,.05,.07,b+.82,b+1.4,white);
      if(i===0||i===cols-1)label(m,u,z+.125,Math.min(span*.78,.72),b+1.16,b+2.18,i?213:175,155,i?245:207,201);
    }else {
      m.box(u,z+.11,span,.05,t-.68,t-.62,aluminium);
      m.box(u,z+.14,span+.15,.22,b-.07,b+.035,white);
    }
  }
}
function grille(m,x,z,b,w,h) {
  m.box(x,z,w,.14,b,b+h,white);
  m.box(x,z+.085,w-.12,.07,b+.064,b+h-.064,0x69493e);
  if(m.near)for(let j=0;j<7;j++)m.box(x,z+.137,w-.12,.07,b+.076+h*j*.12,b+.114+h*j*.12,0xc4a08a);
}
function light(m,x,z,b) {
  m.box(x,z,.22,.17,b,b+.5,metal);
  m.box(x,z+.114,.168,.206,b+.06,b+.47,0xfff4d6);
  m.box(x,z+.08,.3,.32,b+.47,b+.56,dark);
}
function barrier(m,x,z,w,base) {
  m.box(x,z,w,.08,base+.9,base+1,0x2d7dab);
  m.rect(x,z,w,.14,base+1);
  const n=m.near?Math.ceil(w/.19):3;
  for(let i=0;i<=n;i++)m.box(x+w*(i/n-.5),z,.054,.064,base,base+.92,0x2576a9);
}

const hex=[[10.3,18.1],[21,-1.1],[9.4,-20.2],[5.4,-20.2],[3.3,-16.4],[-10.8,-16.4],
  [-16.3,-6.5],[-20.4,-6.5],[-23.4,-1.1],[-11.9,18.1]];
function edges(m,shape,fn) {
  shape.forEach(([x,z],i)=>{
    const [u,v]=shape[(i+1)%shape.length];
    m.frame((x+u)/2,(z+v)/2,Math.atan2(v-z,u-x),()=>fn(hypot(u-x,v-z),i));
  });
}
function shell(m,shape,b,t,shade,roof=shade) {
  const points=shape.map(([x,z])=>[x,t,z]);
  for(const [i,j,k] of ShapeUtils.triangulateShape(shape.map(([x,z])=>new Vector2(x,z)),[])) {
    m.tri(points[i],points[j],points[k],roof);
    if(b>0)m.tri(...[i,j,k].map(a=>[shape[a][0],b,shape[a][1]]),shade);
  }
  edges(m,shape,w=>m.wall([-w/2,b,0],[w/2,b,0],[-w/2,t,0],[w/2,t,0],shade,m.near?TEX.panel:0,w/.584,(t-b)/.327));
}

function kaesonFront(m,z,b) {
  for(const s of sides) {
    sill(m,s*4.42,z,2.17,b,b+3.68,2,true);
    sill(m,s*8.8,z,1.06,b+1.02,b+3.78,1);
    grille(m,s*.77,z,b+4.22,1.47,.63);
    light(m,s*2.83,z+.12,b+2.8);
    barrier(m,s*3.63,z+1.63,2.63,b);
  }
  sill(m,0,z,4.51,b,b+3.68,4,true);
  m.box(0,z+.067,11.43,.236,b+3.68,b+3.91,white);
  stationName(m,z+1.266,b);
}
function stationName(m,z,b) {
  for(let j=0;j<3;j++){
    const x=(j-1)*3.53;
    m.box(x,z,1.67,.23,b+5.57,b+6.95,metal);
    label(m,x,z+.144,1.61,b+5.58,b+6.93,5+j*56,5,56+j*56,57);
  }
  m.box(0,z-.526,.128,.134,b+6.6,b+8.14,blue);
  emblem(m,0,z-.516,b+7.99,.522);
}

function conifer(m,x,z,y,h,k) {
  const n=m.near?9:5;
  m.disc(x,z,.16,y-.28,y+h*.71,0x574e40,7);
  m.rect(x,z,.35,.35,y+h*.6);
  for(let i=0;i<n;i++){
    const a=i/n,b=Math.min(1,a+.363);
    const r=h*(1-a)*(.202+.048*sin(28*i+k));
    m.ring(x+sin(i+k)*.12,z,r,r*.9,y+h*(.18+a*.74),.064,.053,y+h*b,
      [0x395e40,0x456949,0x365d43,0x527651][(i+k)%4],m.near?9:6,null,i*.4);
  }
}

export function kaesonMetro(m) {
  // The basement rises towards the rear court. The stair and the second
  // entrance face opposite sides of the chamfered hall.
  const b=2.04, upper=[[6.72,13.34],[13.38,-.55],[5.74,-12.7],[-8.4,-12.7],[-14.06,-.55],[-6.57,13.34]];
  shell(m,hex,-.52,b+.58,0xb5a993);
  shell(m,hex,b+.58,b+5.42,0xe0e3e0);
  m.block(hex,b+6.5);
  const roof=hex.map(([x,z])=>[x*1.067,z*1.065]);
  shell(m,roof,b+5.39,b+6.44,0xd6d8d6,0x9b9f9a);
  shell(m,upper,b+6.44,b+9.72,0xe3e5e7);
  shell(m,upper.map(([x,z])=>[x*1.076,z*1.085]),b+9.72,b+10.36,white,0x858888);
  m.block(upper,b+10.36);
  edges(m,hex,(w,i)=>{
    if(i===9||i===4)return;
    const n=Math.floor((w-2)/2.34);
    for(let j=0;j<n;j++){
      const x=(j+.5-n/2)*2.34;
      sill(m,x,0,.83,b+2.88,b+4.49,1);
      if(j%3!==1)sill(m,x,0,.82,b+.89,b+2.19,1);
    }
    if(m.near){
      m.box(-w/2+.36,.18,.104,.133,b,b+5.47,metal);
      m.box(0,.036,w,.13,b+4.91,b+5.01,white);
    }
  });
  edges(m,upper,w=>{
    const n=Math.floor(w/2.3);
    for(let j=0;j<n;j++)sill(m,(j+.5-n/2)*2.27,0,1.33,b+6.92,b+9.33);
  });
  edges(m,roof,w=>{
    m.box(0,0,w+.072,.126,b+6.32,b+6.47,white);
    m.box(0,0,w+.08,.097,b+7.13,b+7.22,metal);
    if(!m.near)return;
    for(let j=.48;j<w;j+=1.31)m.box(j-w/2,0,.071,.114,b+6.43,b+7.14,metal);
    m.box(0,0,w,.06,b+6.93,b+6.99,aluminium);
    for(let j=1;j<w;j+=2.27)m.box(j-w/2,-.62,.386,.338,b+5.31,b+5.405,0x676662);
  });
  m.frame(-.8,0,0,()=>kaesonFront(m,18.1,b));
  // A clock looks out over each of the two photographed approaches.
  // Hand positions are computed by stationClock in pyongyang.js.
  for(const s of sides)m.frame(0,s>0?13.34:-12.7,s>0?0:PI,()=>{
    m.box(0,0,.21,.24,12.12,13.72,metal);
    medallion(m,0,-.15,13.61,1.15,.3,dark,211,46,39.5,true);
  });
  m.frame(-3.75,-16.4,PI,()=>{
    stationName(m,1.195,b);
    sill(m,0,0,4.21,b,b+3.65,4,true);
    for(const s of sides){
      sill(m,s*4.12,0,2.12,b,b+3.65,2,true);
      light(m,s*2.74,.16,b+2.91);
      grille(m,s*.76,0,b+4.16,1.37,.72);
    }
    paving(m,0,2.3,13.87,4.6,-.4,b,0xc6c0b4);
    flight(m,0,4.6,13.87,11,.39,0,b);
  });
  paving(m,-.8,24.8,22.2,13.4,-.31,b,0xb9b6ac);
  flight(m,2.14,31.5,14.34,11,.444,0,b);
  for(const s of sides){
    const x=2.14+7.33*s;
    m.beam([x,b+.18,31.31],[x,.19,36.59],.31,0x938f82);
    for(let i=0;i<11;i++){
      const y=b*(11-i)/12;
      m.box(x,31.71+.444*i,.314,.46,-.02,y,0x9a9a8e);
      m.rect(x,31.71+.444*i,.314,.46,y+.18);
    }
    m.box(-.8+11.01*s,24.91,.2,13.67,b,b+.21,0xbebdb2);
    m.rect(-.8+11.01*s,24.91,.2,13.67,b+.21);
  }
  for(const [i,x] of [-13.5,-15.9,-12.6,12.4,15.54,14.94].entries())
    conifer(m,x,21.65+(i%3)*4.49,0,6.45+2*cos(i),i);
}

function lintel(m,x,z,y,w) {
  const cream=0xdad3c6;
  m.box(x,z,w,.21,y,y+1.43,cream);
  if(!m.near)return;
  for(const s of sides){
    m.box(x,z+.133,w,.065,y+(s>0?1.32:.034),y+(s>0?1.393:.106),white);
    // Radial petals and the two carved sprays over the transom.
    for(let i=0;i<3;i++){
      const a=.31+i*.46;
      const other=[x+s*.54*cos(a),y+.68+.43*sin(a),z+.173];
      m.beam([x,y+.43,z+.138],other,.098,white,5);
      m.beam(other,[x+s*.12,y+.6,z+.15],.082,0xbeb6a3);
      const dx=x+s*(.64+i*.318);
      m.beam([dx,y+.44,z+.156],[dx+s*.32,y+.84-i*.073,z+.156],.118,white);
    }
    m.beam([x,y+.27,z+.19],[x+s*w*.38,y+.47,z+.2],.063,0xb9b3a7);
  }
}
function niche(m,x,z,y) {
  m.box(x,z,2.59,.132,y,y+4.53,0xc2b9a8);
  m.box(x,z+.091,2.24,.16,y+.05,y+4.47,0xddd6cb);
  m.box(x,z+.145,1.87,.173,y+.1,y+4.34,0xd1cabd);
  for(const s of sides) {
    m.box(x+s*1.172,z+.237,.19,.164,y+.019,y+4.48,white);
    if(m.near)for(let i=0;i<15;i++)m.box(x+s*1.186,z+.33,.16,.084,y+.2+i*.284,y+.39+i*.284,stone);
  }
  for(let j=0;j<16;j++){
    const p=i=>[x+1.18*cos(i*PI/16),y+4.44+1.18*sin(i*PI/16),z+.249];
    m.tri([x,y+4.44,z+.19],p(j),p(j+1),0xd4cdbf);
    m.beam(p(j),p(j+1),.179,j%2?white:0xddd8cc);
  }
}

export function puhungMetro(m) {
  const face=15.89, base=.8, top=9.21, x0=-.88;
  // The service wing is set in from the south wall. Keep the eastern
  // abutting building, which has its own footprint and elevation.
  m.box(-.2,-1.23,42.96,34.24,-.3,top,0xe0dbd3,TEX.panel,1.57,1.02);
  m.rect(-.2,-1.23,42.96,34.24,top);
  m.box(-1.81,-19.87,27.94,3.52,-.3,8.28,0xd8d2c4,TEX.panel,1.41,.97);
  m.rect(-1.81,-19.87,27.94,3.52,8.29);
  m.box(-.21,-1.28,43.51,34.89,9.12,9.67,0xd7d0c1);
  m.box(-.21,-1.28,43.68,35.08,9.66,9.84,0x9c9b94);
  m.box(-.21,-.22,24.72,18.13,9.79,11.16,0xbab8b2);
  m.box(-.21,-.22,25.41,18.65,11.14,11.43,0xd1d0cd);
  m.rect(-.21,-.22,25.41,18.65,11.43);
  for(const s of sides){
    m.frame(-.2+21.48*s,-1.16,-s*PI/2,()=>{
      for(let i=-4;i<=4;i++){
        const x=i*3.34;
        if(s===1 && x<-8)continue;
        sill(m,x,0,1.63,2.41,6.48,2);
        if(m.near)grille(m,x,.01,7.1,1.63,.77);
      }
    });
    m.frame(-.2,s*9.065-.22,s===1?0:PI,()=>{
      for(let i=-4;i<=4;i++)grille(m,i*2.55,0,10.01,2.23,.83);
    });
  }
  m.frame(-1.81,-21.63,PI,()=>{
    sill(m,0,0,3.64,.16,3.51,4,true);
    for(const s of sides)for(let j=0;j<3;j++)sill(m,s*(3.95+j*3.26),0,1.81,2.01,5.22);
    m.box(0,1.16,5.4,2.72,3.71,4,0xc1bdae);
    m.rect(0,1.16,5.4,2.72,4,3.71);
  });
  // Six projecting marble piers with recessed overhead lighting.
  m.frame(x0,face,0,()=>{
    paving(m,0,2.91,34.18,5.82,-.18,base,0xb6ada4);
    flight(m,0,5.82,25.36,4,.364,0,base);
    for(const s of sides){
      m.box(s*14.95,6.41,4.54,1.37,-.24,1.08,0xbdb7a8,TEX.stone,1.4,.5,0xe1dbce);
      m.rect(s*14.95,6.41,4.54,1.37,1.08);
      niche(m,s*12.25,.02,base);
      niche(m,s*15.47,.02,base);
    }
    for(let j=-2;j<=2;j++){
      const x=j*4.38;
      sill(m,x,0,3.77,base,base+3.78,4,true);
      lintel(m,x,.029,base+3.81,3.83);
      m.box(x,2.49,3.65,4.98,7.73,8.03,0xe3dcd0);
      if(m.near) {
        m.box(x,2.42,.22,2.78,7.63,7.74,white);
        for(const side of sides)m.box(x+side*1.62,2.41,.139,4.91,7.61,7.74,0xc4bfb4);
      }
    }
    for(let i=-2.5;i<=2.5;i++){
      const x=i*4.38;
      m.box(x,4.69,.802,.98,base,9.64,0xe7e1d6,m.near?TEX.panel:0,1.19,1.33);
      m.rect(x,4.69,.802,.98,9.64);
      m.box(x,4.69,.924,1.09,base,base+.41,0xc3bcaf);
      m.box(x,.093,.632,.23,base,7.77,0xebe4d8);
      light(m,x,.26,3.45);
    }
    m.box(0,2.41,34.16,5.33,8.14,9.66,0xddd7cb,TEX.panel,1.35,1.54);
    m.box(0,2.63,34.56,5.8,9.53,9.91,0xe1dcd1);
    m.box(0,2.61,34.72,5.98,9.88,10.019,0xb1afa9);
    m.rect(0,2.6,34.72,5.98,10.01,7.57);
    for(const s of sides){
      m.box(s*16.88,2.42,.473,4.95,base,8.19,0xddd8cb);
      m.rect(s*16.88,2.42,.473,4.95,8.19);
    }
  });
}

function rail(m,x,z,y,end,t) {
  m.beam([x,y+.97,z],[x,t+.97,end],.079,aluminium,m.near?8:4);
  if(m.near)m.beam([x,y+.49,z],[x,t+.49,end],.042,metal);
  const n=Math.ceil(Math.abs(end-z)/1.31);
  for(let j=0;j<=n;j++) {
    const k=j/n,v=z+(end-z)*k,b=y+(t-y)*k;
    m.box(x,v,.067,.082,b-.12,b+.975,aluminium);
  }
}

function yonggwangStair(m,depth,poster) {
  // Two curb cuts, both ending at a shadowed first landing. The apron
  // surrounding them covers the relieved ground triangles below the walk.
  const span=4.56,b=.06,low=-2.76,run=.364,n=16,foot=depth-run*n;
  const stoneWall=0x989487;
  paving(m,0,foot/2,span,foot,-4.13,low,0x656665);
  m.frame(0,depth,PI,()=>flight(m,0,0,span,n,run,low,b));
  m.box(0,-.103,span,.21,-3.19,b,0x272c30);
  // A narrow beam with inset soffit and the glazed barrier in deep shade.
  m.box(0,.194,span,.423,-.49,b,0x8b8981);
  m.box(0,.062,span,.21,-.588,-.46,0x575651);
  m.rect(0,.18,span,.45,b,-.54);
  m.rect(0,-.104,span,.21,b);
  m.box(0,.041,span-.074,.08,-2.45,-.728,0x121a21);
  if(m.near)for(let j=-2;j<=2;j++)m.box(j*.835,.107,.05,.08,low,-.64,0x303c42);
  for(const s of sides){
    const x=s*(span/2+.18);
    m.box(x,depth*.5,.405,depth+.4,-3.42,.46,stoneWall,TEX.panel,1,.61);
    m.box(x,depth*.5,.467,depth+.46,.432,.542,0xc1bdb3);
    m.rect(x,depth*.5,.46,depth+.42,1.12);
    rail(m,x-.055*s,0,.13,depth,.13);
    rail(m,x-.423*s,.52,low,foot,low);
    rail(m,x-.423*s,foot,low,depth,b);
    if(m.near) {
      for(let j=0;j<=4;j++)m.box(x-s*.209,depth/2,.055,depth,.4-.53*j,.443-.53*j,0x9a968a);
      m.box(x-.32*s,1.122,.24,1.07,-.79,-.66,0xb5b4a3);
    }
  }
  m.box(0,-.114,5.39,.402,b,.53,stoneWall);
  m.rect(0,-.114,5.39,.402,1.18);
  m.frame(0,-.118,PI/2,()=>rail(m,0,-2.4,.13,2.4,.13));
  if(poster) {
    m.box(0,-.18,.177,.17,.46,3.19,metal);
    m.box(0,-.16,2.48,.22,1.163,4.634,metal);
    m.rect(0,-.16,2.49,.22,4.636,1.16);
    label(m,0,-.02,2.31,1.25,4.54,91,68,163,171);
  }
  // Blue post, route emblem with a red Ji and the green street bin.
  const px=3.621;
  m.box(px,depth-.94,1.19,.76,b,.49,blue);
  m.box(px,depth-.94,.27,.28,.47,3.61,blue);
  m.rect(px,depth-.94,1.19,.76,3.52);
  emblem(m,px,depth-.94,3.77,.95);
  if(!m.near)return;
  m.box(px,depth+.52,.728,.491,b,.947,0x316545);
  m.box(px,depth+.52,.798,.542,.93,1.075,0x447358);
  m.box(px,depth+.52,.56,.36,1.065,1.091,0x162c28);
  m.rect(px,depth+.52,.79,.54,1.08);
  for(const s of sides){
    m.box(px+s*.354,depth+.52,.082,.459,.95,1.29,0x34674f);
    m.box(px,depth+.52+s*.261,.271,.054,.54,.679,0xd2cab4);
  }
  m.box(px,depth+.52,.797,.585,1.27,1.34,0x316545);
}
export function yonggwangMetro(m) {
  const u=.75,w=2.28,t=.06,slab=(x,z,dx,dz)=>paving(m,x,z,dx,dz,-4.48,t,0xa6a39b,2.22);
  slab(u+11.85,-2.15,19.14,61.3);
  // Leave room for the neighbouring corner building on the west.
  slab(u-11.85,-20.4,19.14,24.8);
  slab(-6.015,10.25,8.97,36.5);
  slab(u,21.9,2*w,13.2);
  slab(u,-25.25,2*w,15.1);
  slab(u,-3.85,2*w,12.5);
  m.frame(u,2.4,0,()=>yonggwangStair(m,12.9,true));
  m.frame(u,-10.1,PI,()=>yonggwangStair(m,7.6,false));
  for(let i=0;i<5;i++){
    const z=15-i*8.31;
    m.box(11.77,z,3.4,5.1,t,.238,0xb4b0a2);
    m.box(11.77,z,3.11,4.86,.22,.271,0x72794d);
    m.tread(11.77,z,3.4,5.1,.261);
    conifer(m,11.77,z,.23,6.1+cos(i),i+1);
  }
}
