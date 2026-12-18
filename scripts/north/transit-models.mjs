// Original tram models. Red and ivory articulated cars (Pyongyang 2019),
// short cream/red and green cars from the station photographs. Approximate
// dimensions. Local +X is forward. Z is positive on the door side.
import { writeFileSync } from 'node:fs';
import { packModels, PI, sin, cos } from './model-kit.mjs';

const cream=0xf2eadd, red=0xc62936, deep=0x971b27, black=0x212933;
const green=0x518567, silver=0xbec4c0, dark=0x36424b, sides=[-1,1];

function wheel(m, x, side) {
  const z=side*.81;
  m.beam([x,.34,z],[x,.34,z-side*.19],.69,black,10);
  if(!m.near) return;
  const pt=(t,r,z)=>[x+cos(t)*r,.34+sin(t)*r,z];
  for(let i=0;i<12;i++) {
    const a=i*PI/6,b=a+PI/6;
    m.tri([x,.34,z],pt(a,.34,z),pt(b,.34,z),black);
    m.tri([x,.34,z+.01*side],pt(a,.23,z+.01*side),pt(b,.23,z+.01*side),0x68737a);
    m.tri([x,.34,z+.03*side],pt(a,.094,z+.03*side),pt(b,.094,z+.03*side),0x9b988d);
  }
}

function pickup(m,x,h) {
  m.box(x,0,2.5,1.24,h,h+.21,0x666f78);
  for (const s of sides) {
    const z=s*.46;
    m.beam([x+1,h+.22,z],[x-1,h+(5.35-h)*.5,z],.075,black);
    m.beam([x-1,h+(5.35-h)*.5,z],[x+.69,5.36,z],.056,black);
    if (m.near) {
      m.beam([x+.71,h+.3,z],[x-1,h+(5.35-h)*.5,-z],.041,dark);
      m.disc(x+s*.9,z,.09,h+.2,h+.32,0x854932,6);
    }
  }
  m.box(x+.69,0,.14,1.78,5.34,5.43,dark);
}

function car(m,classic,front,tail,body) {
  const len=classic?13.9:8.32, half=len/2, end=classic?.61:.85;
  const a=-half+(tail?end:0), b=half-(front?end:0);
  const h=classic?3.14:3.26, width=classic?2.42:2.5;
  const pane=classic?1.57:1.46, sill=2.9;
  const centre=(a+b)/2, length=b-a;
  m.box(0,0,len-.5,1.86,.42,.86,dark);
  m.box(centre,0,length,width,.69,h,cream);
  m.box(centre,0,length,width+.021,.62,classic?1.46:.92,body);
  m.box(centre,0,length,width+.035,pane-.19,pane-.07,body);
  m.box(centre,0,length,width-.13,h,h+.12,0xd0cfc5);
  m.box(centre-.45,0,length*.54,1.4,h+.08,h+.31,0x8d989e);
  for(const s of sides) {
    const z=(width/2+.035)*s;
    m.box(centre,z,length,.045,pane,sill,black);
    const n=classic?10:6, size=length/n;
    for(let j=0;j<n;j++) {
      const x=a+j*size, u=x+.078, v=x+size-.065, f=z+s*.04;
      const door=s===1 && (classic?j===1||j===5||j===8:j===(front?4:2));
      if(door) {
        m.box((u+v)/2,z,v-u+.12,.12,.33,sill,black);
        for(const offset of [.25,.75]){
          const dx=x+size*offset;
          m.box(dx,z+.07,size*.44,.046,.38,sill-.1,body);
          m.box(dx,z+.11,size*.33,.03,1.18,sill-.2,0x2c4752);
        }
        if(m.near) m.box(x+size/2,z+.045,size,.19,.28,.35,0xe4b849);
      } else {
        m.face([u,pane+.06,f],[v,pane+.06,f],[v,sill-.07,f],[u,sill-.07,f],0xffffff,1+j%3);
        if(m.near) {
          m.box(x,z+s*.02,.043,.06,pane,sill,classic?cream:silver);
          m.box((u+v)/2,z+s*.048,v-u,.04,sill-.36,sill-.325,dark);
        }
      }
    }
  }
  // Separate bogies under the shoulders of each rigid section.
  for(const t of sides) {
    const x=t*(classic?3.98:2.15);
    m.box(x,0,2.1,1.47,.33,.64,black);
    for (const e of sides) for(const s of sides) wheel(m,x+e*.69,s);
  }
  for(const t of sides) {
    if(!(t===1?front:tail))continue;
    const x=t*half, c=t*(half-end);
    // A rounded, raked cab. Two light clusters sit in the lower fascia.
    const profile=[[c,-width/2],[x-.2*t,-1.075],[x,-.73],[x,.73],[x-.2*t,1.075],[c,width/2]];
    const point=(i,y)=>[profile[i][0]-t*Math.max(0,y-1.72)*.185*(i>0&&i<5?1:0),y,profile[i][1]];
    for(let j=0;j<5;j++) {
      const inset=(lo,hi,colour,tex=0)=>m.face(point(j,lo),point(j+1,lo),point(j+1,hi),point(j,hi),colour,tex);
      inset(.6,1.17,body);
      inset(1.17,pane,classic?body:cream);
      inset(pane,2.84,0x233c49);
      inset(2.84,h,cream);
      m.tri([c,h,0],point(j,h),point(j+1,h),silver);
      if(m.near)m.beam(point(j,pane),point(j,2.89),.06,cream);
    }
    const sign=(y,z)=>[x-t*(.185*Math.max(0,y-1.72)-.022),y,z];
    m.face(sign(2.84,-.69*t),sign(2.84,.69*t),sign(3.15,.69*t),sign(3.15,-.69*t),0xffffff,4);
    m.box(x-.055*t,0,.15,1.84,.56,.68,dark);
    m.box(x+.05*t,0,.14,.26,.38,.57,black);
    for(const s of sides) {
      m.box(x+.018*t,.68*s,.09,.32,.86,1.065,0xffffff,t===1?5:6);
      if(m.near) {
        m.beam([x,1.62,s*.08],[x-.14*t,2.37,s*.51],.043,black);
        m.beam([c,2.72,1.17*s],[c+.21*t,2.85,1.55*s],.042,dark);
        m.box(c+.21*t,1.55*s,.11,.21,2.5,2.85,black);
      }
    }
  }
  if(front) pickup(m,classic?1:-.88,h+.24);
  if(!tail) {
    // The next car pivots about the centre of the flexible bellows.
    m.box(-half-.26,0,.6,2.14,.66,h,dark);
    for(let i=0;i<6;i++)m.box(-half-.052-i*.094,0,.046,2.25,.62,h+.03,black);
  }
}

const recipes={
  nose:m=>car(m,false,true,false,red),
  middle:m=>car(m,false,false,false,red),
  rear:m=>car(m,false,false,true,red),
  cream:m=>car(m,true,true,true,deep),
  green:m=>car(m,true,true,true,green),
};
const cars=packModels(Object.keys(recipes).map(key=>({key})),recipes);
writeFileSync(new URL('../../public/north/cars.bin',import.meta.url),cars);
console.log('Tram model bytes',cars.length);
