import { PI, TAU, sin, cos, DEG, turn, TEX, tint } from './model-kit.mjs';
const pale=0xe4e1d3, silver=0xc6d2d5, beam=0xecf2ea, graphite=0x455469, teal=0x597d89;
const signs=[-1,1];

export function ryugyong(m) {
  // The peak of w1279878058 sits 19.3 m east and 13.3 m south of the building's bounds centre.
  m.frame(0,0,-m.site.angle*DEG,()=>{
    m.frame(19.3,13.3,0,()=>{
      m.disc(0,0,54,-6,9.7,0xb5b5ad,24);
      m.disc(0,0,28,9.7,18,0x748d9a,24);
      for(let k=0;k<3;k++)m.frame(0,0,(k*120-12.71)*DEG,()=>{
        const base=99, high=311, y=11;
        const reach=t=>base-(base-11.4)*(t-y)/(high-y);
        m.box(65,0,116,46,-7,9.5,0xcfd0cb,TEX.office,5,4);
        m.box(69,0,107,49,9.5,11.1,0xd4d5cf);
        m.box(74,0,52,32,11,20,0xb7c6c8,TEX.glass,4,3.6);
        m.rect(64,0,115,46,12);
        for(let i=0;i<9;i++) {
          const end=reach((i+1)*33+11),start=i?reach(11+i*33):102;
          m.rect((start+end)/2,0,start-end,18,11+(i+1)*33);
        }
        m.rect(0,0,24,19,311);
        for(const s of signs) {
          const width=9.2*s;
          const p=(x,h,d=0)=>[x,h,width+d*s];
          // Continuous inclined glass face. Each strip preserves horizontal floors and straight mullions.
          const floors=m.near?96:24;
          for(let i=0;i<floors;i++){
            const l=y+i*300/floors,t=l+300/floors,a=reach(l),b=reach(t);
            const shade=tint(0x9cc5e0,.79+.25*i/floors+(i%4)*.007);
            m.wall(p(.5,l),p(a,l),p(.5,t),p(b,t),shade,TEX.glass,(a-.5)/(m.near?2.5:4.4),96/floors);
          }
          m.beam(p(base,y),p(11.4,high),.59,0xc6dbe7);
          m.beam(p(12,y,.3),p(12,263,.3),1.13,silver);
          if(m.near) {
            for(const l of [64,68,144,148,229,233])for(let x=17;x<reach(l)-2;x+=3.85)
              m.face(p(x,l,.12),p(x+2.4,l,.12),p(x+2.4,l+1.85,.12),p(x,l+1.85,.12),0x294054);
            for(let j=0;j<3;j++)m.beam(p(14+2*j,12,.25),p(14+2*j,253,.25),.48,0xc2d4dd);
          }
        }
        // Narrow metallic edges of the three wings are interrupted by a dark service strip.
        for(let j=-2;j<=2;j++){
          const a=j*3.68-1.84,b=a+3.68;
          m.wall([base,y,a],[base,y,b],[11.4,high,a],[11.4,high,b],j===0?0x4d7395:0xc4d8e4,TEX.glass,2,94);
          m.beam([base+.37,y,a],[11.77,high,a],.52,0xc1cbd2);
        }
        m.frame(97,0,0,()=>{
          m.box(0,0,6,23,11,29,0xbcc5c8);
          for(const s of signs)m.face([-3,29,11.5*s],[3,29,11.5*s],[-2,47,9.5*s],[-9,47,9.5*s],0xbbc1c8);
        });
        m.frame(-5,82,0,()=>{
          m.box(0,0,47,89,-8,10,0xb2b4b5,TEX.office,4.8,4);
          m.box(0,0,49,90,9,10.4,0xdedbcf);
          m.rect(0,0,47,89,11);
        });
      });
      for(let i=0;i<13;i++){
        const a=244+i*5, r=25.6-i*1.09;
        m.ring(0,0,r,r,a,r-1.09,r-1.09,a+5,0x667e90,36,null);
        m.ring(0,0,r+.12,r+.12,a,r-.19,r-.19,a+1.28,silver,36,null);
      }
      m.disc(0,0,12,308.5,311,0x899cae);
      m.disc(0,0,1.2,311,329.6,graphite,14);
      for(let j=0;j<3;j++)m.disc(0,0,4-j,316+j*4,318+j*4,silver,18);
      m.disc(0,0,.83,329.2,330,0xede8dc,12);
    });
  });
}

export function koryo(m) {
  const red=0xbc8d78;
  m.box(0,0,62,96,-6,10,0xcebcb1,TEX.office,3.8,4.8);
  m.box(0,0,63,97,9.4,10.6,0xe2dbd2);
  m.box(-4,36,65,31,9,15,0xb0917e,TEX.glass,3,3);
  m.rect(0,0,62,96,10);
  for(const s of signs){
    const z=-4.4+s*18, x=-9.4;
    m.box(x,z,35.8,20.8,9,128,0xb9907e,TEX.dorm,2.2,3.1);
    m.rect(x,z,36,21,128);
    for(const d of signs){
      m.box(x,z+10.42*d,7.8,1.3,10,126,0xb4c8d2,TEX.glass,2.2,3.1);
      for(const w of signs) {
        m.box(x+w*13,z+d*10.35,6.8,1.54,10,128,red,TEX.office,3.3,3.1);
        m.box(x+w*17.65,z+d*9.8,.85,2.4,10,129,0xa9816c);
        m.box(x+w*4.8,z+d*10.4,1.16,2,10,128,0xad7960);
      }
      m.box(x+17.94*d,z,1,6.6,10,121,0x93adbd,TEX.glass,1.5,3.1);
    }
    m.disc(x,z,10.4,127,129.5,0xb69886,28);
    m.disc(x,z,5,129.5,134,0x7b6257,24);
    m.disc(x,z,9.6,133,134.1,0xc7bab0,32);
    m.disc(x,z,9.1,134,138.5,0x354453,32);
    m.disc(x,z,9.45,138.4,139.6,0xb6a591,32);
    m.disc(x,z,5.7,139.6,143,0x977563,24);
    if(m.near)for(let i=0;i<18;i++)m.disc(x+9*cos(i*TAU/18),z+9*sin(i*TAU/18),.12,134,140.5,0xab9a8b,6);
  }
}

export function yanggakdo(m) {
  m.box(4,24,150,58,-7,7.7,silver,TEX.office,4,4);
  m.box(4,24,153,60,7.7,8.3,0xb7babb);
  m.rect(4,24,150,58,8);
  m.frame(20.5,35,0,()=>{
    m.box(0,0,55,19,7,155,0xc5d0d4,TEX.dorm,2.84,3.15);
    m.rect(0,0,55,20,155);
    for(const s of signs){
      m.box(s*24,0,11,23,7,155,0xb8cdd0,TEX.panel,2.2,3.15);
      m.box(0,s*10,5.6,1.7,8,155,0x5d717e,TEX.glass,2.6,3.15);
      m.box(s*2.8,0,.55,23,7,155,0x536574);
      m.box(s*16.8,0,.47,20,7,155,0xc3cdcf);
    }
    m.box(0,5,15,23,9,156,0xd6dce1,TEX.office,3,3.2);
    m.disc(11,-5,10,155,159,graphite);
    m.disc(11,-5,15.1,158,159.3,pale,32);
    m.disc(11,-5,14.6,159.3,164,0x4a626e,32);
    m.disc(11,-5,15.2,164,165.5,pale,32);
    m.disc(11,-5,8.95,165,170,0x9da8a7,26);
  });
}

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
