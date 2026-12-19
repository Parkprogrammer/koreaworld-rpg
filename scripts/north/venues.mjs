import { sin, cos, PI, TAU, tint } from './model-kit.mjs';
export { arch } from './arch-gate.mjs';
export { station } from './py-station.mjs';
const signs=[-1,1];

function arena(m,rx,rz,h,petals) {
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
    if(!petals) {
      segment(a,b,outerX,outerZ,h,rx,rz,h-3,0xc9ccd0);
      segment(a,b,outerX,outerZ,h,outerX*.82,outerZ*.82,h+2,0xf2eee8);
    }
  }
  for(let i=0;i<10;i++)m.box(0,-46.8+i*10.4,68,10.4,.53,.69,i%2?0x689653:0x709e5d);
  for(const z of [-52,0,52])m.box(0,z,68,.4,.68,.76,0xf0eee4);
  for(const s of signs)m.box(s*34,0,.34,104,.68,.76,0xf0eee4);
  if(!petals)return;
  // The sixteen scalloped canopies have tall open trusses at the perimeter and a smaller inner ring.
  const na=m.near?12:8, nr=m.near?6:3;
  for(let k=0;k<16;k++){
    const at=(i,j)=>{
      const u=i/na,v=j/nr,a=(k+u)*TAU/16;
      const arch=sin(u*PI), x=58+(rx-58)*v,z=94+(rz-94)*v;
      return p(a,x,z,45*(1-v)+2.1*v+arch*(3+v*47)+12*sin(v*PI));
    };
    for(let i=0;i<na;i++){
      for(let j=0;j<nr;j++){
        const a=at(i,j),b=at(i+1,j),c=at(i+1,j+1),d=at(i,j+1);
        m.face(a,b,c,d,tint(0xe3e2db,.89+.11*sin(i*PI/na)));
        if(i===0||m.near&&i%4===0)m.beam(a,d,1.55,0xfaf6e9);
        if(m.near&&i===0) m.beam(a,[d[0],d[1]-2,d[2]],.4,0xabb1af);
      }
      m.beam(at(i,nr),at(i+1,nr),1.87,0xfefcf3);
      m.beam(at(i,0),at(i+1,0),1.2,0xe9e6dd);
    }
    if(m.near)for(let i=0;i<na;i++){
      const a=at(i,nr),b=at(i+1,nr);
      const lift=([x,y,z])=>[x*.944,y-.8,z*.944];
      m.beam(a,lift(b),.53,0xb7c3bb);
      m.beam(b,lift(a),.53,0xb7c3bb);
      m.beam(lift(a),lift(b),.82,0xc4cec5);
    }
  }
}

export const rungrado = m => arena(m,174,201,34,true);
export const island = m => arena(m,92,116,15,false);
export const park = m => arena(m,109,133,22,false);
