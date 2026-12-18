import { sin, cos, PI, TAU, TEX, tint, mix } from './model-kit.mjs';
import { nameboard, pictures } from './stations.mjs';
const cream=0xeee8d9, trim=0xf9f4df, shadow=0x797368, stone=0xc6bfac, ochre=0xd7b789;
const signs=[-1,1];

// A vaulted passage cut through the mass of the monument, with continuous soffit.
function vault(m, width, spring, top, halfDepth, color) {
  const r=width/2, count=m.near?28:16;
  const arc=(i,z,offset=0)=>[(r+offset)*cos(i*PI/count),spring+(r+offset)*sin(i*PI/count),z];
  for(let i=0;i<count;i++){
    const a=arc(i,halfDepth),b=arc(i+1,halfDepth),c=arc(i+1,-halfDepth),d=arc(i,-halfDepth);
    m.face(a,b,c,d,i%2?0x989181:0x9c9587);
    for(const s of signs) {
      const l=arc(i,halfDepth*s),q=arc(i+1,halfDepth*s);
      m.face(l,q,[q[0],top,q[2]],[l[0],top,l[2]],color);
      const z=(halfDepth+.08)*s;
      m.face(arc(i,z),arc(i+1,z),arc(i+1,z,1.25),arc(i,z,1.25),i%2?stone:cream);
      if(m.near)m.beam(arc(i,z,1.5),arc(i+1,z,1.5),.37,shadow);
    }
  }
}

export function arch(m) {
  for(const s of signs) {
    m.box(s*17,0,14,31,-4,43,0xd0c9bb,TEX.stone,2,1.7);
    m.box(s*17,0,15,32,0,3,stone);
    m.rect(s*17,0,14,31,45);
    m.box(s*17,0,16,34,33,34.5,0xe2d7c6);
    m.box(s*17,0,16.6,34.6,34.5,35.2,shadow);
    m.box(s*17,0,16.9,34.9,35.2,35.9,cream);
    for(const d of signs){
      for(const x of [-4.5,4.5]){
        m.box(s*17+x,d*15.5,3.1,3,2.8,33.4,0xe4dac6,TEX.stone,2.4,1.8);
        m.box(s*17+x,d*15.5,3.65,3.8,31,32,shadow);
        m.box(s*17+x,d*15.5,3.9,4.1,32,33,cream);
      }
      m.box(17*s,d*15.65,5.3,.6,4.2,19,0x937761);
      m.box(17*s,d*15.7,5,.59,37,41,0x938577);
      if(m.near){
        for(let i=0;i<4;i++)m.box(17*s-1.9+i*1.23,d*16,1.04,.64,5,11+i,0x654e40);
        const z=d*15.9;
        const year=s*d<0?0:.5;
        m.face([17*s-2.5*d,23,z],[17*s+2.5*d,23,z],[17*s+2.5*d,25,z],[17*s-2.5*d,25,z],
          0xffffff,TEX.arch,[[0,year],[1,year],[1,year+.5],[0,year+.5]]);
      }
    }
  }
  vault(m,20,17.5,42,13.8,0xe6decd);
  m.box(0,0,24,29,33.9,34.9,cream);
  m.box(0,0,48,32,41,45,cream);
  m.box(0,0,54,37,43,44.6,stone);
  if(m.near)for(const s of signs){
    for(let i=-20;i<=20;i++)m.beam([i*1.2,42,14*s],[i*1.3,46.3,22*s],.52,0xb6ab99);
    for(let i=-10;i<=10;i++)m.beam([23*s,42,i*1.3],[30*s,46.3,i*1.4],.52,0xb6ab99);
  }
  for(const [y,a,b,h] of [[45,66.2,48.3,5],[50,51,45.5,5],[55,44,36.7,5]]){
    m.box(0,0,a,b,y,y+.8,0x9f9688);
    m.box(0,0,a-.3,b-.3,y+.8,y+1.2,cream);
    m.box(0,0,a-1,b-1,y+1.2,y+h,0xd7cdb9,TEX.rim,2.3,5);
  }
  m.rect(0,0,20,28,45,26);
}

export function station(m) {
  m.box(-2,0,31,112,-4,13.7,0xe3cead,TEX.office,4,5.2);
  m.rect(-2,0,31,112,14);
  m.box(0,0,36,113,13.4,14.3,cream);
  m.box(0,0,25,38,13,23,ochre,TEX.stone,1.6,1.15);
  m.box(0,0,26.2,39,22.4,23.5,trim);
  for(const s of signs){
    for(let i=0;i<9;i++){
      const z=s*(17+i*4);
      m.box(16.3,z,1.26,1.25,.4,12.9,cream,TEX.stone,1.5,1.2);
      m.box(16.3,z,1.75,1.72,12,13.28,0xe8c992);
      m.box(16.3,z,1.56,1.54,-1,.62,0xa69886);
    }
    m.box(15,s*34,6,37,13,14,0xbfb29c);
    m.box(16.1,s*34,6.2,37,14,14.7,trim);
    m.box(15,s*11,6.8,10,-1,19,0xefdfbc,TEX.stone,2,1);
  }
  m.frame(16,0,-PI/2,()=>vault(m,12,7.5,19,2.3,0xefe0c4));
  m.box(15,0,1,11,0,12,0x76919c,TEX.glass,2,4);
  m.box(15.9,0,1.4,9,-1,4,0x414443);
  m.box(16.7,0,4,10,4,4.6,trim);
  m.frame(0,0,-PI/2,()=>{
    nameboard(m,18.57,6.1,15,2.17);
    // A blue glass fan above the clock hall doors, with an arched transom.
    if(m.near) {
      for(let i=0;i<17;i++){
        const a=i*PI/16,b=(i+1)*PI/16;
        const at=t=>[5.91*cos(t),7.5+5.91*sin(t),15.85];
        if(i<16)m.tri([0,7.5,15.85],at(a),at(b),i%2?0x557984:0x486b76);
        m.beam([0,7.5,15.97],at(a),.092,0x36474d);
        if(i<16)m.beam(at(a),at(b),.17,cream);
      }
      m.box(0,15.75,11.7,.14,4.4,7.5,0x456879);
      for(let i=-6;i<=6;i++)m.box(i*.94,15.92,.1,.12,4.5,7.6,0xafb3ac);
      for(const y of [5.6,7.45])m.box(0,15.91,11.7,.12,y,y+.14,cream);
      for(let i=-3;i<=3;i++){
        m.box(i*1.32,16.65,1.29,.16,.1,3.96,0xb5b3a1);
        m.box(i*1.32,16.78,1.06,.15,.38,3.5,0x4d6163);
        m.box(i*1.32,16.89,1.09,.06,2.66,2.8,trim);
        m.box(i*1.32+.43,16.88,.06,.08,1,1.61,0xf1d49f);
      }
      m.rect(0,15.45,9.4,2.85,4);
      for(const s of signs)for(let i=0;i<9;i++){
        const x=s*(17+i*4);
        for(let j=-2;j<=2;j++)m.box(x+j*.235,16.95,.092,.14,.71,11.96,0xcbb695);
        for(const y of [1,11.55,12.91])m.box(x,16.3,1.85,1.85,y,y+.18,trim);
        m.rect(x,16.3,1.4,1.4,12.9);
      }
      for(const s of signs)for(let i=0;i<2;i++)m.box(s*(7+i*8.2),18.48,.57,.27,7,10.37,0xa89060);
    }
    m.box(0,9.2,8.9,6.1,23.3,28.86,cream);
    pictures(m,12.48,23.76,4.86);
    for(const s of signs) {
      m.box(s*4.52,12,.25,.76,23.35,29.1,stone);
      m.disc(s*4.52,12,.25,29.12,29.5,0x99815a,8);
    }
    m.box(0,11.3,9.8,3.2,28.96,29.28,trim);
  });
  m.ring(0,0,10.6,10.6,23,10.2,10.2,28.9,0xd7b98f,8,cream,PI/8);
  m.ring(0,0,8.5,8.5,28.86,8.5,8.5,36.8,cream,8,cream,PI/8);
  for(let i=0;i<8;i++)m.frame(0,0,i*PI/4,()=>{
    m.face([7.91,30.15,2.85],[7.91,30.15,-2.85],[7.91,35.85,-2.85],[7.91,35.85,2.85],0xffffff,i%2?TEX.glass:TEX.clock);
    m.box(7.91,3.12,.66,.72,29.12,36.8,trim);
    m.box(8.1,0,.72,6.69,29.25,29.87,0xcba061);
    m.box(8.1,0,.66,6.69,36,36.56,trim);
    m.box(8.45,0,1,7,36.73,37,0x8c8173);
    if(i%2) for(const v of [-1,0,1])m.box(7.98,1.41*v,.14,.16,29.84,35.96,cream);
    m.disc(8.7,3.5,.18,36.88,37.92,0x8e7965,7);
  });
  m.ring(0,0,9.8,9.8,36.86,7,7,37.7,0x969284,8,cream,PI/8);
  m.ring(0,0,7,7,37.7,1.5,1.5,39.6,0x675d50,8);
  m.disc(0,0,.37,39.5,40.65,0x9d7141);
  m.disc(0,0,.21,40.5,41.8,0x63584a);
}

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
