import { PI, TAU, sin, cos, TEX } from './model-kit.mjs';
const pale=0xe4e1d3, silver=0xc6d2d5, beam=0xecf2ea, teal=0x597d89;
const signs=[-1,1];

export { ryugyong } from './pyramid.mjs';

export { koryo, yanggakdo } from './city-hotels.mjs';

export function unha(m) {
  const blue=0x6bb0ce;
  m.disc(0,0,25,-7,9,pale);
  m.ring(0,0,17,17,6,9,9,206,0x4798bd,24,pale,0,TEX.glass,52);
  for(let j=0;j<3;j++)m.frame(0,0,j*PI/3,()=>{
    for(const s of signs) {
      const height=[190,204,197][j];
      m.box(11*s,0,22,13,5,height,0xc3e4f0,TEX.glass,2.6,3.75);
      m.rect(11*s,0,22,13,height);
      for(let i=0;i<4;i++){
        const y=i*45;
        m.box((26-i*1.5)*s,0,9-i*.85,13.6,y+1,y+48,blue,TEX.dorm,2.3,3.8);
        m.box((30-i*1.8)*s,0,1.8,14.25,y+1,y+46,pale);
      }
      for(let i=1;i<height/3.75;i+=m.near?1:3){
        const y=i*3.75, r=31-Math.floor(i/12)*1.9;
        m.box((r-9)*s,0,18,14.25,y,y+.61,0xebf8fa);
      }
    }
  });
  m.disc(0,0,7.6,205,210,blue,24);
  m.ring(0,0,6,6,210,.6,.6,229,0xe9dfb1);
  m.disc(0,0,.92,229,230,0xedc460);
}

export function tv(m) {
  m.ring(0,0,6.2,6.2,-4,3.12,3.12,15,0xbdc1c1,16);
  m.rect(0,0,9,9,94);
  m.disc(0,0,3.05,15,94,0xb0b8b7,16);
  for(const y of [35,65,68,85])m.disc(0,0,3.9,y,y+1,pale);
  m.ring(0,0,2.8,2.8,94,8.3,8.3,97,silver);
  m.disc(0,0,8.3,97,101,0x4b6374);
  m.disc(0,0,8.6,101,102,pale);
  m.disc(0,0,5.7,102,105.9,0xa59076);
  for(let i=0;i<10;i++)m.disc(0,0,i===9?.32:.68,106+i*4.4,106+(i+1)*4.4,i%2?0xb73d36:0xe7e2cf,10);
}

function dome(m,x,z,r,y,h){
  for(let i=0;i<7;i++){
    const a=i/7*PI/2,b=(i+1)/7*PI/2;
    m.ring(x,z,r*cos(a),r*cos(a),y+h*sin(a),r*cos(b),r*cos(b),y+h*sin(b),0x537787,32,null);
  }
}

export function science(m){
  function pod(x,z,r,base,y,head) {
    m.ring(x,z,r*.78,r*.78,base,r,r,y,0x8baeb5,44,beam,0,TEX.glass,7);
    m.ring(x,z,r*1.09,r*1.09,y,r*.81,r*.81,y+2.6,pale,44);
    m.ring(x,z,r*.91,r*.91,y-1,r*1.08,r*1.08,y,teal,44);
    for(let i=0;i<28;i++)for(const s of signs){
      const a=i*TAU/28,b=a+s*.09;
      m.beam([x+r*.8*cos(a),base,z+r*.8*sin(a)],[x+r*1.012*cos(b),y,z+r*1.012*sin(b)],1.04,beam);
    }
    dome(m,x,z,r*.44,y+2.6,head);
  }
  for(let j=0;j<3;j++){
    const x=61*cos(j*TAU/3+.4), z=61*sin(j*TAU/3+.4);
    pod(x,z,34,0,23,7);
    m.rect(x,z,46,46,24);
  }
  m.disc(0,0,51,-5,19,0xb9c7c8,42);
  pod(0,0,51,17,46,16.4);
  m.rect(0,0,69,69,46);
}

export function atom(m){
  m.box(0,0,57,39,-5,7,0xd6d5cf,TEX.office,4,4);
  m.rect(0,0,36,28,98);
  m.ring(0,0,20,15,5,20,15,96,0x718b94,24,silver,0,TEX.glass,24);
  for(let j=0;j<24;j++)m.ring(0,0,21,16,6+j*3.8,21,16,6+j*3.8+1,pale,24);
  m.ring(0,0,22,17,93,22,17,96.5,pale,24);
  for(const s of signs) m.box(8*s,0,1.5,31,5,99,pale);
  m.ring(0,0,23,18,99,23,18,100,pale,24);
  dome(m,0,0,9,100,10);
}
