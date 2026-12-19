import { PI, TEX } from './model-kit.mjs';
const pale=0xe4e1d3, silver=0xc6d2d5;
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

export { science, atom } from './science-hall.mjs';
