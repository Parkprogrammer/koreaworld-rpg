// Ryomyong Street. Heights, storey counts and centres follow the six OSM footprints.
// Rib depths, crown patterns, paint and floor spacing are visual estimates.
import { PI, TAU, sin, cos, TEX, tint } from './model-kit.mjs';
import { rim, cruise, ferry } from '../../public/app-ext/north-land.js';
const sides = [-1, 1];
const white = 0xeae9de, concrete = 0xcccac0, dark = 0x2e484e, green = 0x6ab398;
function lobby(m, w, d, h, color) {
  m.box(0,0,w,d,-5,h,0xaababe,TEX.glass,2.6,h/2);
  m.box(0,0,w+1,d+1,h-.8,h,white);
  for (const s of sides) {
    m.box(0,d*.5*s,w+1,1.2,4.9,5.6,color);
    if (m.near) {
      m.box(0,d*.5*s,12,8,4.3,4.95,concrete);
      m.box(0,(d+3)*.5*s,14,6,-2,.17,concrete);
      for(const x of sides) m.disc(5.1*x,(d*.5+3.2)*s,.3,0,4.4,white,8);
    }
  }
}
export function ryomyong(m) {
  const h=m.site.h, bottom=10, t=h-9;
  lobby(m,39,38,bottom,green);
  m.box(0,0,33.5,33,-2,t,0xe1ede1,TEX.ryomyong,2.8,3.18);
  // Four round corners with white balcony lips and vertical white blades in between.
  for (const a of sides) for(const b of sides) {
    const x=a*16.2,z=b*15.9;
    m.ring(x,z,5.95,5.9,-2,5.95,5.9,t,0xe8f1e5,m.near?16:10,white,0,TEX.ryomyong,79);
    m.ring(x,z,6,6,t,4.7,4.7,t+6,white,12,white,0,TEX.office,2);
    if(m.near) for(let k=0;k<8;k++) {
      const dx=cos(k*PI/4)*5.84,dz=sin(k*PI/4)*5.84;
      m.box(x+dx,z+dz,.4,.4,bottom,t,white);
    }
    m.block(Array.from({length:10},(_,i)=>[x+5.96*cos(i*TAU/10),z+5.96*sin(i*TAU/10)]), t+6);
  }
  m.rect(0,0,39,38,t);
  for(let k=0;k<4;k++)m.frame(0,0,PI*k/2,()=>{
    m.box(0,16.85,15,1.35,bottom,t-3,0xa9d4c3,TEX.ryomyong,2.5,3.13);
    for(const i of [-10,-7.6,7.6,10])m.box(i,17.6,1.13,2.45,bottom,t+5,white);
    for(let i=1;i<6;i++){
      const y=bottom+i*(t-bottom)/6;
      m.box(0,17.54,17,2.3,y,y+1.7,white);
      if(m.near)m.box(0,18.62,17,.16,y-.35,y,0x377e68);
    }
    if(m.near)for(let i=-3;i<=3;i++)m.box(i*2.2,17.71,.24,.58,bottom,t-3,white);
    for (let i=-4;i<=4;i++)m.box(i*1.6,15.8,.76,1.8,t-7,t+8,white);
  });
  m.box(0,0,31,31,t-2,h-3,0x9fabab,TEX.panel,2.2,3);
  m.box(0,0,27,27,h-3,h,concrete);
}

function roundTower(m, floors, color) {
  const top=m.site.h, t=top-6, r=floors===35||floors===50?18.25:17.8, n=m.near?24:14;
  m.ring(0,0,r,r,-5,r,r,t,0xedf2eb,n,white,.02,TEX.ryomyong,floors);
  m.ring(0,0,r+.18,r+.18,-3,r+.18,r+.18,8.4,0xb8c3c4,n,white,0,TEX.glass,2);
  m.block(Array.from({length:n},(_,i)=>[r*cos(i*TAU/n),r*sin(i*TAU/n)]), t);
  for(let i=0;i<6;i++)m.frame(0,0,i*TAU/6,()=>{
    m.box(r-.5,0,1.52,3.6,6,t+1,color);
    if(m.near) for(const s of sides)m.box(r+.1,s*1.9,1.1,.48,6,t+1.7,white);
  });
  for(let i=0;i<=4;i++){
    const y=8.35+(t-8.35)*i/4;
    m.disc(0,0,r+.62,y,y+1,i===4?color:white,n);
  }
  m.ring(0,0,r-1,r-1,t,r-1,r-1,t+3.8,dark,n,white,0,TEX.office,1);
  m.disc(0,0,r+.15,t+3.8,t+4.4,white,n);
  m.disc(0,0,r-3,t+4.4,top,color,n);
}
export const ryomyong70 = m => roundTower(m,70,0x6c9c87);
export const ryomyong55 = m => roundTower(m,55,0xcead6a);
export const ryomyong50 = m => roundTower(m,50,0x99bcb5);
export const ryomyong40 = m => roundTower(m,40,0xcba65c);
export const ryomyong35 = m => roundTower(m,35,0x92b3a9);

// Two mapped moored vessels. Hull lengths and bearings follow w979388166 and w304526013.
// The superstructures are estimates. They do not simulate scheduled services.
function vessel(m, p, decks) {
  const {length,beam}=p;
  const w=length/2, d=beam/2, large=decks>1, deck=p.deck-m.site.y;
  const outline=rim.concat(rim.slice(1,-1).reverse().map(([x,z])=>[x,-z]));
  const band=(y0,y1,scale0,scale1,c,cap)=>{
    for(let i=0;i<outline.length;i++) {
      const pt=(j,y,k)=>{const [x,z]=outline[j%outline.length]; return [x*w*k,y,z*d*k];};
      const a=pt(i,y1,scale1),b=pt(i+1,y1,scale1);
      m.face(pt(i,y0,scale0),pt(i+1,y0,scale0),b,a,c);
      if(cap)m.tri([0,y1,0],a,b,cap);
    }
  };
  band(-1.5,.38,.88,.96,0x823d34);
  band(.38,deck,.96,1,0x1b414e,0xb1a798);
  band(deck-.25,deck,1.002,1.002,white);
  const floor=large?3.35:2.42;
  for(let j=0;j<decks;j++) {
    const y=deck+floor*j,l=length*(.712-.115*j),b=beam*(large?.76:.65);
    const x=large?-5+4*j:-1;
    m.box(x,0,l,b,y,y+floor,0xdce4e3,TEX.glass,2.1,floor);
    m.box(x,0,l+3,b+1,y+floor-.5,y+floor,white);
    m.box(x,0,l+2.8,b+1.15,y+floor-.69,y+floor-.51,j===1?0xc2673e:0x35828c);
    if (m.near) for(const s of sides) {
      for(let k=-l*.48;k<l*.5;k+=4.4)m.box(x+k,b*.505*s,.27,.45,y,y+floor,white);
      if(!j && s>0)for(const at of large?[-33,29]:[-5.92])boardingDoors(m,at,b*.5,y);
      else for(const u of [.5,1.06])m.box(x,(b*.5+.52)*s,l+2,.09,y+u,y+u+.085,white);
    }
    m.rect(x,0,l,b,y+floor);
  }
  const roof=deck+decks*floor;
  if(large){
    m.box(18,0,13,14,roof,roof+2.92,0x96b3be,TEX.glass,2.5,3);
    m.box(18,0,14,15,roof+2.9,roof+3.43,white);
    for(const s of sides)m.box(-18,4.9*s,6,2.3,roof,roof+2.74,0x4e7a82);
    m.disc(16,0,.17,roof+3,17,white,8);
    if(m.near){
      rail(m,-49,44,-d+.28,deck);
      rail(m,-49,-35.17,d-.28,deck);
      rail(m,-30.75,26.92,d-.28,deck);
      rail(m,31.32,44,d-.28,deck);
      for(const x of [-36.4,-29.2,25.5,32.64])lifebuoy(m,x,d-.21,deck+.69);
      for(let i=0;i<4;i++)m.box(-27+i*4.1,-4.9,3.5,4,roof,roof+.48,concrete);
    }
  }else launchPier(m,d,deck,roof);
  m.block(outline.map(([x,z])=>[x*w,z*d]),deck);
}
export const ship = m=> vessel(m,cruise,3);
export const launch = m=> vessel(m,ferry,1);

function rail(m,a,b,z,y) {
  const n=Math.ceil((b-a)/2.64);
  for(let i=0;i<=n;i++)m.box(a+(b-a)*i/n,z,.078,.096,y,y+1.12,white);
  for(const h of [.49,1.07])m.box((a+b)/2,z,b-a,.092,y+h,y+h+.068,white);
  m.rect((a+b)/2,z,b-a,.11,y+1.14,y);
}

function lifebuoy(m,x,z,y) {
  const at=i=>[x+.325*cos(i*PI/8),y+.325*sin(i*PI/8),z];
  for(let i=0;i<16;i++)m.beam(at(i),at(i+1),.128,i%4?0xdc542b:white);
  m.box(x,z-.04,.04,.036,y+.339,y+.47,white);
}

function boardingDoors(m,x,z,y) {
  m.box(x,z+.118,1.92,.28,y,y+2.13,0x1f5663);
  for(const s of sides){
    const u=x+.439*s;
    m.box(u,z+.263,.83,.06,y+.052,y+1.99,white);
    m.box(u,z+.299,.704,.03,y+.49,y+1.89,0x49757f);
    m.box(x+s*.122,z+.318,.046,.089,y+.754,y+1.064,0xb9ab81);
  }
}

function launchPier(m,d,y,roof) {
  // A float bridges the gap between the bank steps and the narrow side deck.
  const z=d+1.4;
  m.box(.22,z,18.24,2.8,y-1.41,y-.25,0x41616a);
  m.box(.22,z,18.24,2.8,y-.25,y,0xaba393);
  m.tread(.22,z,18.24,2.8,y);
  if(!m.near)return;
  for(let i=0;i<34;i++)m.box(-8.78+i*.54,z,.038,2.78,y,y+.013,0x8d806f);
  rail(m,-8.9,-8.22,d+2.69,y);
  rail(m,-3.79,9.34,d+2.69,y);
  rail(m,-10.84,9.52,-d+.12,y);
  for(const x of [-8.84,9.28])m.frame(x,z,PI/2,()=>rail(m,-1.35,1.35,0,y));
  for(const x of [-1.96,8.12])lifebuoy(m,x,d+2.77,y+.67);
  for(const x of [-7.78,-2.26,3.26,7.64]){
    m.disc(x,1.59,.18,roof,roof+.093,white,9);
    m.box(x,0,1.55,1.35,roof,roof+.16,0x829da0);
    m.box(x,0,1.25,1.07,roof+.15,roof+.22,0x668589);
  }
  for(const x of [-11.85,10.93])for(const s of sides){
    m.disc(x,1.18*s,.205,y,y+.4,dark,8);
    m.disc(x,1.18*s,.262,y+.39,y+.47,0x526566,8);
  }
}
