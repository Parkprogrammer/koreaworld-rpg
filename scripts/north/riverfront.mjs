import { PI, sin, cos, TAU, DEG, TEX, abs, tint, turn } from './model-kit.mjs';

import { promenade } from './embankment.mjs';

const white=0xe5dfd0, edge=0xf7efdd, shade=0xb7b6ab, bronze=0x6c4d3e, recess=0x374755;
const side=[-1,1];

// Curved hip, raised corners, hip ridges, eave shadow and a separate under-eave frieze.
export function roof(m,x,z,w,d,y,rise,paint=0x277978,lip=0xc8d2c5) {
  const n=m.near?14:8, rows=m.near?6:3;
  const a=w/2,b=d/2,dx=Math.max(0,a-b)*.88,dz=Math.max(0,b-a)*.88;
  const corners=[[a,b],[a,-b],[-a,-b],[-a,b]];
  const crown=[[dx,dz],[dx,-dz],[-dx,-dz],[-dx,dz]];
  function point(i,u,v) {
    const j=(i+1)%4, q=u*2-1;
    const mix=k=>(1-v)*((1-u)*corners[i][k]+u*corners[j][k])+v*((1-u)*crown[i][k]+u*crown[j][k]);
    const curve=(.35*v+.65*v*v);
    const h=rise*(curve+Math.pow(q,6)*(.19*(1-v)*(1-v)+.07*v*v));
    return [x+mix(0),y+h,z+mix(1)];
  }
  m.box(x,z,w*.85,d*.85,y-1.25,y+.15,0x254c4e);
  for(let i=0;i<4;i++){
    for(let k=0;k<n;k++){
      const u=k/n,v=(k+1)/n,p=point(i,u,0),q=point(i,v,0);
      const down=([x,y,z],h)=>[x,y-h,z];
      m.face(p,q,down(q,.65),down(p,.65),0x224b4d);
      m.face(p,q,down(q,.16),down(p,.16),lip);
      for(let t=0;t<rows;t++){
        const l=t/rows,r=(t+1)/rows;
        m.face(point(i,u,l),point(i,v,l),point(i,v,r),point(i,u,r),
          tint(paint,.84+l*.22+(k%2)*.025),TEX.tile);
      }
      if(m.near && k%2===0) m.beam(down(p,.26),[x+(p[0]-x)*.80,p[1]-1.2,z+(p[2]-z)*.80],.29,0x944c38);
    }
    for(let j=0;j<rows;j++) m.beam(point(i,0,j/rows),point(i,0,(j+1)/rows),.46,lip);
    if((i%2===0 && dz>0)||(i%2===1 && dx>0))
      for(let j=0;j<n;j++)m.beam(point(i,j/n,1),point(i,(j+1)/n,1),.61,lip);
  }
}

function colonnade(m,x,z,count,span,r,y,t,c=white) {
  for(let i=0;i<count;i++){
    const a=z-span/2+i*span/(count-1);
    m.box(x,a,r,r,y,t,c);
    if(m.near) {
      m.box(x,a,r*1.36,r*1.36,y,y+.58,shade);
      m.box(x,a,r*1.41,r*1.41,t-.65,t,edge);
    }
  }
}

export function study(m) {
  // Long axis of the facade faces the tower across the river, not due east.
  const jade=0x247b78;
  m.box(-8,0,130,151,-6,3,shade);
  m.rect(-8,0,130,151,24);
  m.box(-6,0,124,142,3,24,white,TEX.office,5.1,5.4);
  m.box(-6,0,132,153,21,22,white);
  m.box(-6,0,132,152,23,24.2,edge);
  roof(m,-8,0,132,152,25,8,jade);
  for(const s of side) {
    for(const dx of [-53,40]) {
      m.box(dx,s*60,33,34,1,25,white,TEX.office,5.6,5.7);
      m.box(dx,s*60,36,38,13,14.4,edge);
      m.box(dx,s*60,37,38,19,20,edge);
      roof(m,dx,s*60,41,43,25,8.2,jade);
      if(dx>0){
        colonnade(m,57.7,s*60,6,29,1.48,2.6,13);
        colonnade(m,57.8,s*60,6,29,1.15,14,19);
        m.box(58,s*60,1.8,6,1,9.5,recess);
      }
    }
    roof(m,-6,s*52,68,34,28,7.5);
  }
  m.box(5,0,89,86,23,39,white,TEX.office,5.2,5);
  m.box(10,0,89,89,30,31.1,white);
  m.box(10,0,91,92,37,38,edge);
  roof(m,6,0,93,100,39,9);
  m.box(14,0,46,62,37,48,white,TEX.office,5.1,5.65);
  m.box(15,0,51,68,44,45,edge);
  roof(m,14,0,55,74,49,11);
  colonnade(m,39.5,0,12,60,1,38,44);
  colonnade(m,52,0,15,77,1.25,27.5,37.3);
  m.box(60,0,7,80,0,20,white,TEX.office,5,5);
  m.box(61,0,10,82,10,11.1,white);
  colonnade(m,65,0,16,76,1.33,1,11);
  m.box(64,0,9,82,18.3,19.5,edge);
  roof(m,59,0,24,84,21.5,6.1);
  m.box(69,0,10,34,1,7,recess,TEX.glass,2.8,3);
  m.box(72,0,11,40,6.9,7.65,white);
  m.box(64,0,30,156,-3,1.1,0xd5d3c8);
  for(let i=0;i<10;i++)m.box(79+i*.77,0,.81,110,-2,1.1-i*.31,0xb6b4af);
}

function muse(m,x,z,w,d,y,s) {
  m.box(x,z,w,d,-12,y-.8,0xdccfb6,TEX.office,4.1,4.9);
  m.box(x,z,w+3,d+3,y-1.2,y,white);
  m.box(x,z,w-2,d-2,y,y+.28,0x6a9892);
  const face=z-s*(d/2+1.8);
  m.box(x,face,w+1,5,y-4,y-2,0xddcfb2);
  for(let j=-5;j<=5;j++){
    const dx=x+j*(w-5)/10;
    m.box(dx,face,1.9,2,-.5,y-4,0xf5edd7);
    if(m.near) {
      m.box(dx,face,2.5,2.6,y-5.2,y-4,0xd2c2a2);
      m.box(dx,face,2.4,2.6,-1,.6,0xb4aba1);
    }
  }
  m.rect(x,z,w,d,y);
}

export function square(m) {
  promenade(m);
  const grey=0xb1ada1;
  const pavement=(a,b,z,c)=>{
    m.wall([a,.10,c],[b,.10,c],[a,.10,z],[b,.10,z],0xcac3b8,TEX.paving,12,16);
  };
  // Avoid lifting the roads that cross the west and mid-square axes.
  if(m.near) {
    for(let x=-135;x<0;x+=15) for(let z=-55;z<95;z+=15)pavement(x,x+15,z,z+15);
    for(let x=33;x<123;x+=15) for(let z=-25;z<65;z+=15)pavement(x,x+15,z,z+15);
  }
  // Low stepped viewing terrace between the library hill and the square.
  m.box(-195,21,44,124,-10,8,grey,TEX.stone,4,2.7);
  m.box(-201,21,24,73,8,12.5,0x4f5351,TEX.glass,3.7,4);
  m.box(-199,21,32,79,12,13.3,edge);
  m.box(-199,21,27,77,13.3,13.9,0xaeb2a8);
  for (const sign of side) {
    for(let i=0;i<10;i++)m.box(-173+i*1.15,21+sign*41,2,42,-4,7.2-i*.68,0xbeb9a9);
    m.box(-162,21+sign*29,5,36,-3,.95,0x48673e);
  }
  for(let i=0;i<16;i++)m.box(-174+i*.76,21,.8,24,-6,4.25-i*.26,0xccc5b5);
  m.rect(-195,21,44,124,8);
  muse(m,91,-65,88,50,18,-1);
  muse(m,90,105,86,47,18,1);
  // Lamp standards along the two margins of the square.
  if (m.near) for (const s of side) for(let i=0;i<6;i++){
    const x=-120+i*21, z=21+s*87;
    m.box(x,z,.25,.25,-1,7.6,0x5e6866);
    m.beam([x,7.55,z],[x,8.6,z-s*2.8],.2,0x667273);
    m.box(x,z-s*3,.52,1.1,8.4,8.74,0xfffae3);
  }
}

export function juche(m) {
  const ash=0xbeb7ae, stone=0xe2dcd2;
  m.box(0,0,49,48,-7,.55,shade);
  for(let i=0;i<7;i++)m.box(0,0,47-i*2.5,46-i*2.5,.45+i*.63,1.1+i*.63,0xbab5ac);
  m.box(0,0,26,26,4.75,8.5,ash,TEX.stone,2.2,1);
  m.box(0,0,27,27,8,9.25,stone);
  m.rect(0,0,22,22,151);
  // OSM part widths 18.9 m at the base, 9.9 m at the flame.
  for(let k=0;k<18;k++){
    const w=18.9-k*.405, y=9+k*7.55;
    m.box(0,0,w,w,y,y+7.5,stone,TEX.stone,2.8,1.15);
    m.box(0,0,w+.6,w+.6,y+7.08,y+7.54,0x9a9389);
    for(const s of side){
      m.box(s*w*.5,0,1.45,w*.51,y,y+7.44,stone,TEX.stone,2,1);
      m.box(0,s*w*.5,w*.51,1.45,y,y+7.44,stone,TEX.stone,2,1);
    }
  }
  m.box(0,0,10.5,10.5,144.9,150,0x837f7b,TEX.glass,1,3);
  for(const s of side){
    const x=s*7.15;
    m.face([x,113,-3.15],[x,113,3.15],[x,135,3.15],[x,135,-3.15],0xffffff,TEX.tower);
  }
  m.disc(0,0,6.8,149,150.5,0xfac757,32);
  // Asymmetric, twisting red glass crown.
  const profile=[[150,4.8,0,0],[153,6.1,.2,0],[157,5.6,-.8,-.3],[161,4.5,.2,.5],[165,2.6,1,0],[170,.12,-1.5,-1]];
  const count=18;
  for(let j=0;j<profile.length-1;j++) for(let k=0;k<count;k++){
    const p=(t,i)=>{
      const [y,r,x,z]=profile[t], a=i*TAU/count+t*.34, radius=r*(1+.09*sin(i*2.1));
      return [x+radius*cos(a),y+(t>0&&t<5?.8*sin(i*1.6):0),z+radius*sin(a)];
    };
    m.face(p(j,k),p(j,k+1),p(j+1,k+1),p(j+1,k),[0xcf2818,0xf65127,0xbf2811,0xec4222][k%4],TEX.flame);
  }
  m.box(-24,0,12,14,-3,4.2,ash,TEX.stone,2,1);
  // Simplified bronze group in front, with three raised arms.
  for(const s of [-1,0,1]){
    const x=-25+abs(s)*2,z=s*3.1,y=18-abs(s)*1.1;
    for(const d of side)m.beam([x+d*.9,4.2,z+d*.75],[x,10,z+d*.37],1.27,bronze,7);
    m.ring(x,z,1.1,1.7,9,1.35,1.9,y-2,bronze,9);
    m.ring(x,z,1,1,y-2,1.07,.91,y-.35,bronze,9);
    m.ring(x,z,1.07,.91,y-.35,.39,.4,y,bronze,9);
    m.beam([x,y-3,z],[x-1.1,20.5,s*.49],.77,bronze,7);
    m.beam([x+.3,y-3.4,z+(s||1)*1.6],[x-.4,9.9,z+(s||1)*2.1],.71,bronze,6);
  }
}

export function taedong(m) {
  const granite=0xc6ba9f, red=0x974c39, tiles=0x455356;
  for(const s of side){
    m.box(0,s*8.4,14,9.1,-4,6.8,granite,TEX.stone,2.6,1.1);
    m.rect(0,s*8.4,14,9.1,6.8);
    for(let j=-2;j<=2;j++){
      m.disc(s*4.3,j*4.65,.31,7,12,red,10);
      m.disc(s*3.3,j*3.64,.25,12,16.5,red,10);
    }
  }
  m.box(0,0,14.2,26,6,7.1,shade);
  m.box(0,0,8.4,19,8,11.5,0x904331,TEX.screen,2.1,4);
  m.box(0,0,6.2,14,12,16.5,0xa54631,TEX.screen,1.8,3);
  roof(m,0,0,13.6,25,11.8,2.8,tiles);
  roof(m,0,0,12,21,16.1,3,tiles);
}

export function theatre(m) {
  m.box(0,-7,71,111,-4,15,0xe2d4b9,TEX.office,4.8,4.6);
  m.rect(0,-7,71,111,22);
  m.box(0,23,49,55,12,29,0xdfd2b0,TEX.office,5,5);
  roof(m,0,24,57,62,29,10,0x358477);
  for(const s of side){
    m.box(0,s*54,65,23,-4,16,white,TEX.office,3,4);
    roof(m,0,s*54,74,29,17,7);
  }
  m.box(0,-47,72,26,14,21,0xe4d7bc,TEX.office,4,5);
  roof(m,0,-47,82,39,22,9);
  m.box(0,-59,56,12,-2,12,0x916956,TEX.screen,4,5);
  m.box(0,-66,60,10,12,13,white);
  roof(m,0,-65,65,16,14,4);
  for(let i=-5;i<=5;i++)m.disc(i*5.5,-69,.67,0,12,0xbf4939,12);
}
