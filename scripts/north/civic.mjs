// Western court buildings and the two low galleries by the river.
// The fronts are based on the 2014 to 2019 views. Signs are fixed features of
// those particular buildings. Fittings, heights without tags and colours are estimates.
import { PI, sin, cos, TEX, tint } from './model-kit.mjs';

const trim=0xebe7d9, limestone=0xd6cbb6, granite=0x9b9281, bronze=0x636157;
const sides=[-1,1], blue=0x233969, red=0xbd2937, gold=0xe7bb56, light=0xf9f6eb;

function disk(m,x,y,z,r,color,n=28,star=false) {
  const p=i=>{
    const a=i*2*PI/n, d=star && i%2 ? r*.382 : r;
    return [x+sin(a)*d,y+cos(a)*d,z];
  };
  for(let i=0;i<n;i++)m.tri([x,y,z],p(i+1),p(i),color);
}

function crest(m,x,y,z,r) {
  // A metal relief in three planes. The tapered brush sits in front of the tools.
  const beam=(x1,y1,x2,y2,t,c=gold,d=0)=>{
    m.beam([x+r*x1,y+r*y1,z+d],[x+r*x2,y+r*y2,z+d],t*r,c);
  };
  beam(-.73,-.78,.7,.58,.105);
  beam(.73,-.78,-.65,.55,.105);
  beam(-.91,.29,-.48,.79,.23);
  for(let i=0;i<12;i++){
    const a=i*.21,b=a+.225;
    beam(.42+sin(a)*.44,.42+cos(a)*.43,.42+sin(b)*.44,.42+cos(b)*.43,.048+i*.009);
  }
  beam(.7,.07,.89,.39,.1);
  beam(0,-1,0,.61,.14,0xf4d67c,.14);
  m.tri([x-.14*r,y+.56*r,z+.24],[x+.14*r,y+.56*r,z+.24],[x,y+r*1.12,z+.24],gold);
}
function medallion(m,x,y,z,r) {
  for(const s of sides)for(let i=0;i<7;i++){
    const t=i/7, dx=s*(.19+.82*Math.sin(t*1.6));
    m.beam([x+r*dx,y+r*(t*1.45-.94),z],[x+r*(dx+.17*s),y+r*(t*1.42-.62),z],.13*r,0xddd7bb);
  }
  for(const [radius,d,c] of [[1.08,0,0xf1dc99],[.83,.04,red],[.56,.08,light],[.33,.12,red]])
    disk(m,x,y,z+d,r*radius,c,10,true);
  m.beam([x-r*.82,y-r,z],[x+r*.82,y-r,z],.13*r,0xdeb38a);
}

// Painted metal boards on steel triangles, with the fixed wave of the top
// and bottom edges visible in profile. No wind motion on these roof signs.
function standard(m,type,y,w,h) {
  const state=type===0, x0=-w/2;
  const wave=t=>sin(2*PI*t+(state?.1:3.2))*.08;
  const p=(t,a)=>[w*(t-.5)+(state?-.22:type===1?.09:-.13)*h*a,
    y+h*((1-a)*.11+a*.91+wave(t)*(.56+.44*a)),.25];
  const rows=state ? [[0,.164,blue],[.164,.194,light],[.194,.806,red],[.806,.836,light],[.836,1,blue]] : [[0,1,0xa42534]];
  for(let i=0;i<18;i++){
    const a=i/18,b=(i+1)/18;
    for(const [v,q,c] of rows)m.face(p(a,v),p(b,v),p(b,q),p(a,q),tint(c,1-.09*sin(5*a)));
    if(m.near)m.beam(p(a,1),p(b,1),.12,0xc5945c);
  }
  const pole=type===1?1:0, foot=p(pole,0),head=p(pole,1);
  m.beam([foot[0],y,0],[head[0],head[1]+.4,0],.24,bronze);
  m.disc(head[0],0,.21,head[1]+.4,head[1]+.88,gold,8);
  for(let i=1;i<6;i++){
    const x=x0+i*w/6;
    m.beam([x,y,0],[x,y+h*.77,0],.21,bronze);
    if(m.near)m.beam([x,y,-5.8],[x,y+h*.77,0],.18,bronze);
  }
  if(state){
    disk(m,-w*.224,y+h*.56,.33,h*.215,light);
    disk(m,-w*.224,y+h*.56,.38,h*.204,red,10,true);
  } else if(type===1)crest(m,w*.04,y+h*.53,.72,h*.341);
  else medallion(m,-w*.17,y+h*.5,.58,h*.306);
}
function lettering(m,x,y,z,w,h,row) {
  // Reuse the unoccupied part of the capital's luminous texture. The
  // corresponding text rows occupy the first six 36-pixel strips.
  const a=x-w*.5,b=x+w*.5,v=1-row*36/256,u=v-36/256;
  m.box(x,z-.17,w,.27,y,y+h,0xb9b8b0);
  m.face([a,y,z],[b,y,z],[b,y+h,z],[a,y+h,z],0xffffff,TEX.billboard,
    [[0,u],[1,u],[1,v],[0,v]]);
  if(m.near)for(const q of [a+.36,x,b-.36])m.beam([q,y-.45,z-1.26],[q,y+h,z-.35],.11,bronze);
}
function border(m,w,y) {
  m.box(0,0,w+1.3,3.8,y-1.37,y-.95,granite);
  m.box(0,.2,w+1.8,4.4,y-.95,y-.33,trim);
  m.box(0,.36,w+2.25,4.65,y-.33,y,bronze);
  if(m.near) {
    const n=Math.round(w/1.65);
    for(let i=0;i<n;i++) {
      const x=-w*.5+w*(i+.5)/n;
      m.box(x,1.62,.44,.75,y,y+.55,bronze);
      m.box(x,2,.38,.06,y+.13,y+.48,0xfff8db,TEX.flame);
    }
  }
}

// A recessed arched opening in a light stone surround. The same geometry
// appears above the narrow windows of the upper floor and over the entry.
function arch(m,x,z,y,r,color) {
  const n=m.near?10:6;
  const a=(i,t)=>[x+cos(i*PI/n)*t,y+sin(i*PI/n)*t,z];
  for(let i=0;i<n;i++){
    m.tri([x,y,z],a(i,r),a(i+1,r),color);
    m.face(a(i,r),a(i,r+.22),a(i+1,r+.22),a(i+1,r),i%2?limestone:trim);
  }
}
function pane(m,x,z,y,w,h,color) {
  const a=x-w*.5,b=x+w*.5,t=y+h;
  m.face([a,y,z],[b,y,z],[b,t,z],[a,t,z],color);
}
function arcade(m,width,h,n,projecting,flags) {
  const pitch=(width-2)/n, top=h-3.7;
  const base=projecting?3.7:1.5;
  m.box(0,.03,width+.22,.62,-2,base,granite,TEX.stone,3.5,1.3);
  m.box(0,.06,width+.67,.74,base-.26,base+.14,trim);
  m.box(0,.16,width,.82,top+.98,h-1.18,limestone);
  for(let i=0;i<n;i++){
    const x=(i-(n-1)/2)*pitch, middle=Math.abs(i-(n-1)/2);
    const door=middle<=1, sides=flags && middle===Math.floor(n/2)-3;
    const w=pitch*.44, floors=4, floor=(top-base)/floors;
    if(sides) {
      m.box(x,.18,pitch*1.13,.51,base+.1,top+1.21,0xad2337);
      if(x<0) {
        for(const [a,w,c] of [[0,1,blue],[.128,.744,light],[.166,.668,red]])
          pane(m,x,.48+a,base+.24,pitch*w,top+.85-base,c);
        disk(m,x,top-3.4,.68,1.08,light);
        disk(m,x,top-3.4,.74,1.01,red,10,true);
      } else crest(m,x,top-5,.78,1.28);
      continue;
    }
    if(door && projecting) {
      m.box(x,.31,2.9,.62,-.12,2.8,0x593a31);
      arch(m,x,.66,2.73,1.42,0x433b36);
      m.box(x,.67,.085,.06,0,2.76,granite);
    } else if(m.near && projecting) {
      pane(m,x,.39,1.17,1.64,.93,0x373a39);
      arch(m,x,.39,2.1,.82,0x4c4b47);
    }
    for(let j=0;j<floors;j++) {
      const y=base+j*floor+1,t=base+(j+1)*floor;
      const glass=door && !projecting && j===0?0x503e31:[0x43454a,0x424b50,0x626668][(i+2*j)%3];
      pane(m,x,.09,y-.14,w+.23,t-y+.19,trim);
      pane(m,x,.14,y,w,t-y,glass);
      if(m.near){
        pane(m,x,.18,y,.079,t-y,0xada695);
        pane(m,x,.18,t-.71,w,.096,0xb6af9d);
        m.box(x,.24,w+.55,.25,y-.21,y-.07,limestone);
      }
      if(j===floors-1)arch(m,x,.16,t,w*.5,glass);
    }
  }
  for(let i=0;i<=n;i++) {
    const x=(i-n/2)*pitch;
    if(!projecting && Math.abs(x)<width*.249) {
      m.disc(x,1.46,.93,-1,top+.34,0xb8a991,m.near?12:6);
      m.disc(x,1.46,1.13,-1,.94,granite,8);
      m.rect(x,1.46,1.86,1.86,top+.34);
      if(m.near)m.box(x,1.46,2.37,2.38,top,top+.6,limestone);
    } else {
      const w=projecting?.82:1.14;
      m.box(x,.01,w,.94,base,top+.48,0xd9ccba);
      if(m.near) {
        m.box(x,.52,w*.71,.19,base,top+.34,0xb8ae99);
        m.box(x,.39,w+.36,.81,top+.22,top+.71,trim);
      }
    }
  }
}
function office(m,x,z,w,d,h,south) {
  m.frame(x,z,south?PI:0,()=>{
    const shell=(x,z,w,d,c=0xe0dace,facade=TEX.office)=>{
      m.box(x,z,w,d,-8,h-1.6,c,facade,4.15,4.7);
      m.box(x,z,w+.77,d+.74,h-1.68,h-.63,limestone);
      m.box(x,z,w+.95,d+.81,h-.63,h,0x8c9287,0,1,1,0x779087);
      m.rect(x,z,w,d,h);
    };
    const f=south?20.8:18.2, b=south?13.4:15.6, wing=south?18.9:17.4;
    shell(0,-f*.5,w,f,south?0xf0eee4:0xd2c0a2,0);
    for(const s of sides)shell(s*(w-wing)*.5,-(f+d-b)/2,wing,d-f-b);
    shell(0,-d+b/2,w,b);
    if(south) {
      shell(24,-82,14,51);
      shell(1,-83,16,21);
      shell(13,-64,9,18);
    }
    for(const s of sides)m.frame(w*.5*s,-f*.5,-s*PI/2,()=>{
      m.wall([-f/2,-1,.04],[f/2,-1,.04],[-f/2,h-2,.04],[f/2,h-2,.04],trim,TEX.office,5,5);
    });
    m.wall([w/2,-1,-f-.07],[-w/2,-1,-f-.07],[w/2,h-2,-f-.07],[-w/2,h-2,-f-.07],trim,TEX.office,w/4,5);
    border(m,w,h);
    arcade(m,w,h,south?23:17,south,south);
    standard(m,south?1:0,h,south?22:19,south?12.4:10.7);
    for(const s of sides) {
      const a=south?(s<0?17:24):(s<0?19:21);
      lettering(m,s*((south?11:10)+1.75+a/2),h+.32,1.35,a,3.14,(south?2:0)+(s>0));
    }
    if(m.near && south) {
      for(let i=-11;i<=11;i++)disk(m,i*4.34,h-1.67,.64,.39,trim,10);
      for(let i=0;i<6;i++){
        m.box(0,1+i*.53,15+i*.48,1.6,-1,.78-i*.15,0xb5ae9d);
        m.tread(0,1+i*.53,15+i*.48,1.6,.78-i*.15);
      }
    }
  });
}

// Freestanding silhouette above the north colonnade. Flat painted cut-out
// with a bugle, a dark uniform, a raised arm and the white field at left.
function bugler(m,h) {
  const ink=0x212933, blue=0x273640, jacket=0x30404a, skin=0xb78260, face=0xe1b48d;
  const at=(x,y,z)=>[x,h+y,z];
  const poly=(z,c,...v)=>{
    const p=i=>at(v[i*2],v[i*2+1],z);
    for(let i=1;i<v.length/2-1;i++)m.tri(p(0),p(i),p(i+1),c);
  };
  poly(-.9,0xd1d4cb,-14,.1,-5,12.4,5.6,15.1,1.6,.1);
  poly(-.7,0x8c9c94,-14,.1,-5,12.4,-10,.1);
  poly(-.4,ink,-3.8,.1,-2.1,10.5,3.7,14.9,10.1,11.8,13.5,.1);
  poly(-.25,jacket,-2,.1,1.6,9,5.4,13.7,8.5,.1);
  poly(-.16,blue,-.7,5.7,2,12.5,5.3,13.2,3.4,7.4);
  poly(-.12,ink,5,13.7,3.9,17.9,5.3,19.4,8.2,19,9.4,15.8,8.1,13.2);
  poly(-.08,skin,5.6,13.7,5.9,17.1,8.8,18.4,9.7,16,8.1,14.6,7.4,13);
  poly(.01,face,6.7,16.7,8.8,18.5,9.45,17.6,9.98,17.4,9,16.7,9.49,16.2,7.7,15.3);
  poly(.07,ink,3.4,17.6,6.8,20.35,9.2,20,10.4,18.9,5.1,17.18);
  poly(.08,blue,6,18.9,9.2,20,10.8,19,7.4,18.4);
  poly(.11,ink,7.3,18.32,9.1,18.95,10.9,18.97,8.76,18.3);
  poly(.16,ink,9.6,8.7,8.61,13.1,15.2,15.96,17.1,14.11,15.3,11.36);
  poly(.23,jacket,13.6,12,11.88,16.82,13.9,17.74,17.1,14.11);
  poly(.28,face,11.89,16.62,11.13,18.28,12.24,19.27,13.9,18.9,13.9,17.74);
  poly(.33,gold,9.19,16.2,9.12,16.54,14.29,19.14,14.65,18.31);
  poly(.4,0xe5af57,14.2,18.33,13.98,19.12,15.1,20.86,16.5,18.3);
  poly(.46,0x805331,15.1,20.86,16.4,20.23,16.5,18.3);
  poly(.47,0xb23325,6.17,13.53,7.53,12.82,6.89,11.95);
  if(m.near){
    disk(m,8.5,h+17.44,.12,.125,ink,7);
    disk(m,8,h+19.35,.21,.22,gold,10,true);
    for(let i=0;i<4;i++)disk(m,7+i*.58,h+10-i*2,.36,.15,gold,8);
    for(const x of [-4,3,8])m.beam([x,h,-6],[x,h+10,-1.13],.17,bronze);
  }
}
function gallery(m,x,z,w,d,art) {
  m.frame(x,z,art?PI:0,()=>{
    const h=art?17:18, f=4.85, n=16, pitch=(w-6)/n;
    m.box(0,-(d+f)/2,w,d-f,-7,h-1.42,0xd6c8b3,TEX.office,4.3,5.52);
    m.box(0,-d/2,w+.8,d+1,h-1.52,h-.32,trim);
    m.box(0,-d/2,w,d,h-.32,h,art?0x8eb8b5:0x80ae96);
    m.rect(0,-(d+f)/2,w,d-f,h);
    m.box(0,-1.44,w,8,h-3.52,h-1.35,0xdfd5bf);
    m.box(0,-.18,w+1.6,6.4,h-1.74,h-1.39,0x7c9b93);
    m.box(0,-.87,w,8,-4,.87,0xb6afa0,TEX.stone,1.78,1.1);
    m.tread(0,-.87,w,8,.87);
    border(m,w,h);
    for(let i=0;i<=n;i++){
      const u=(i-n/2)*pitch;
      m.disc(u,0,.93,.83,h-4.54,art?0xb4a391:0xb9ad96,8);
      m.disc(u,0,1.1,h-4.54,h-3.49,0x524d46,8);
      m.rect(u,0,1.86,1.86,h-3.49);
      if(m.near){
        m.box(u,0,2.44,2.32,h-3.73,h-3.37,0x56524f);
        m.disc(u,0,1.03,.87,1.29,0x93897d,8);
        for(const y of [h-4.76,h-4.19])m.disc(u,0,1.13,y,y+.11,0x82796b,8);
      }
      if(i===n)continue;
      const v=u+pitch*.5;
      if(i===7||i===8||i===3||i===12){
        m.box(v,-f+.21,3.7,.48,.65,5.39,0x58483a);
        m.box(v,-f+.39,3.21,.34,.84,4.98,0x374146);
        if(m.near){
          for(const dx of [-1.47,0,1.47])m.box(v+dx,-f+.64,.14,.17,.87,5,granite);
          m.box(v,-f+.66,3.1,.17,4.07,4.28,granite);
        }
      }
    }
    if(m.near)for(let i=0;i<5;i++){
      const z=3.28+i*.51,h=.76-i*.163;
      m.box(0,z,w+.38*i,.83,-1.2,h,limestone);
      m.tread(0,z,w+.38*i,.83,h);
    }
    if(art)standard(m,2,h,36,17);
    else bugler(m,h);
    lettering(m,art?4:-3,h+.2,1.76,art?29:34,4.19,art?5:4);
  });
}

// Four mapped 2 m sloping structures. Keep the entry gaps open and
// collidable steps at walking height, including at the central aisles.
function stands(m,x,z,width,angle) {
  m.frame(x,z,angle,()=>{
    for(let j=0;j<11;j++){
      const h=2-j*.18, d=-2.35+j*.47;
      m.box(0,d,width,.48,-1,h,j%2?0xc1bfb6:0xbab8af);
      m.tread(0,d,width,.47,h);
    }
    if(!m.near)return;
    for(const s of sides){
      const end=s*(width*.5-.08);
      m.beam([end,2.88,-2.36],[end,1.13,2.34],.08,bronze);
      for(let j=0;j<3;j++)m.box(end,2.34*(j-1),.093,.093,1.99-j*.88,2.88-j*.87,bronze);
    }
    m.box(0,-2.38,width,.088,2.84,2.92,bronze);
    for(let j=0;j<=12;j++)m.box((j/12-.5)*(width-.16),-2.38,.088,.088,1.99,2.88,bronze);
  });
}
export function perimeter(m) {
  stands(m,-81.25,-77.26,34.7,-.012);
  stands(m,-36.2,-77.86,34.6,-.022);
  stands(m,-36.2,118.2,44.2,PI-.012);
  stands(m,-94.5,118.75,45.5,PI-.007);
  office(m,-57.5,-86.2,68.4,82.4,25,false);
  office(m,-66.7,124.5,101.3,123.1,28.6,true);
  gallery(m,93,-38,94,53,false);
  gallery(m,90.5,80.5,89.2,49.6,true);
}
