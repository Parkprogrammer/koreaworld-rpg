const pale=0xe4e1d3, silver=0xc6d2d5;

export { ryugyong } from './pyramid.mjs';

export { koryo, yanggakdo } from './city-hotels.mjs';

export { unha } from './mirae.mjs';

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
