import { sin, cos, TAU } from './model-kit.mjs';
export { arch } from './arch-gate.mjs';
export { station } from './py-station.mjs';
const signs=[-1,1];

function arena(m,rx,rz,h) {
  const n=m.near?128:64;
  const p=(u,dx,dz,y)=>[dx*cos(u),y,dz*sin(u)];
  const segment=(a,b,r1,d1,y1,r2,d2,y2,col)=>{
    m.face(p(a,r1,d1,y1),p(b,r1,d1,y1),p(b,r2,d2,y2),p(a,r2,d2,y2),col);
  };
  const ix=49,iz=87, outerX=rx*.85,outerZ=rz*.85;
  const bands=m.near?24:9;
  for(let j=0;j<n;j++){
    const a=j*TAU/n,b=(j+1)*TAU/n;
    const grass=0x5a8d54;
    m.tri([0,.55,0],p(b,37,61,.55),p(a,37,61,.55),grass);
    segment(a,b,37,61,.55,ix,iz,.55,0xb86750);
    for(let i=0;i<bands;i++){
      const r=(outerX-ix-9)/bands,d=(outerZ-iz-9)/bands;
      const y=1+.93*h*i/bands;
      segment(a,b,ix+r*i,iz+d*i,y,ix+r*(i+1),iz+d*(i+1),y+.93*h/bands,
        j%(n/16)===0?0xc5bbb0:[0x4283ac,0x8ebacf,0xe2dad1,0x994445][Math.floor(i/bands*4)]);
    }
    segment(a,b,outerX,outerZ,-4,outerX,outerZ,h,0x777d7c);
    for(let i=0;i<4;i++){
      const y=i*h/4;
      segment(a,b,outerX+.3,outerZ+.3,y,outerX+.3,outerZ+.3,y+h*.146,0xe9e3da);
    }
    if(m.near)m.beam(p(a,outerX+1,outerZ+1,-1),p(a,outerX+1,outerZ+1,h),1.53,0xe7e8e1);
    if(j%2===0)m.block([p(a,ix,iz,0),p(a,outerX,outerZ,0),p(b+TAU/n,outerX,outerZ,0),p(b+TAU/n,ix,iz,0)].map(q=>[q[0],q[2]]),h);
    segment(a,b,outerX,outerZ,h,rx,rz,h-3,0xc9ccd0);
    segment(a,b,outerX,outerZ,h,outerX*.82,outerZ*.82,h+2,0xf2eee8);
  }
  for(let i=0;i<10;i++)m.box(0,-46.8+i*10.4,68,10.4,.53,.69,i%2?0x689653:0x709e5d);
  for(const z of [-52,0,52])m.box(0,z,68,.4,.68,.76,0xf0eee4);
  for(const s of signs)m.box(s*34,0,.34,104,.68,.76,0xf0eee4);
}

export { rungrado } from './rungrado.mjs';
export const island = m => arena(m,92,116,15);
export const park = m => arena(m,109,133,22);
