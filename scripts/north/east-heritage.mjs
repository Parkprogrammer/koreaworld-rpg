// East coast exteriors. OSM plan coordinates in metres, local +Z at the entrance.
// The original atlas paintings occupy cell 9 of the heritage pack only.
import { PI, sin, cos, DEG, TEX, tint, hypot, mix } from './model-kit.mjs';

const both = [-1,1];
const white=0xe4ded0, granite=0xbdb7a9, ash=0x8a887f, slate=0x454a4a;
const jade=0x2e6860, ochre=0xc39f63, red=0x8d3e31, wood=0x5c332b;
const crops = {
  left:[4,4,76,193], right:[84,4,156,193], lattice:[164,4,251,109],
  flower:[164,119,251,194], pavilion:[5,204,123,251], hall:[133,204,251,251],
};
function picture(m,name,x,z,w,b,t,color=0xffffff) {
  const [l,y,r,v]=crops[name];
  m.face([x-w/2,b,z],[x+w/2,b,z],[x+w/2,t,z],[x-w/2,t,z],color,TEX.clock,
    [[l,v],[r,v],[r,y],[l,y]].map(([u,q])=>[(u-2.304)/251.392,1-(q-2.304)/251.392]));
}

// A strip of stairs descending towards +Z. Each rise has its own walk plane.
function stairs(m,x,z,w,d,y,h,n,color) {
  const count=m.near?n:Math.min(4,n);
  for(let i=0;i<count;i++) {
    const top=y+h*(1-i/count), zz=z+(i+.5)*d/count;
    m.box(x,zz,w,d/count,y-.14,top,i%2?tint(color,.94):color);
    m.tread(x,zz,w,d/count,top);
  }
}
function deck(m,x,z,w,d,b,t,color=granite,top=color) {
  m.box(x,z,w,d,b,t,color,0,1,1,top);
  m.tread(x,z,w,d,t);
}
function line(m,[x,z],[u,v],fn) {
  m.frame((x+u)/2,(z+v)/2,Math.atan2(v-z,u-x),()=>fn(hypot(u-x,v-z)));
}

// The main entrance of r5143297 bows out over the steps. The colonnade,
// balcony, suspended soffit and upper lantern follow the same radial divisions.
function theatreFront(m) {
  const sector=.0364, pane=0x697884;
  const arc=(i,r,fn)=>m.frame(r*sin(i*sector),r*cos(i*sector)-126,-i*sector,fn);
  function band(i,r,depth,y,t,color,tex=0,top=color) {
    arc(i,r,()=>m.box(0,0,(r+depth/2)*sector+.07,depth,y,t,color,tex,2.4,3.6,top));
  }
  for(let i=-5.5;i<=5.5;i++) {
    band(i,184.7,10.6,5,29.5,pane,TEX.glass);
    band(i,186.2,4.8,29.5,39,0x7c888c,TEX.glass);
    band(i,191,9.6,29.4,31.8,white,TEX.stone);
    band(i,190,17,38,39.3,0xbebdb5,0,white);
    band(i,198.2,.66,38.3,40.9,0xd9d6cb,TEX.panel);
    if(Math.abs(i)<5) {
      band(i,172,23,38.8,49.5,0x8f9390,TEX.glass);
      band(i,178.6,17,48.1,51.2,granite,TEX.stone);
      band(i,185.7,4.4,51,52.3,white);
    }
    if(!m.near)continue;
    arc(i,190.1,()=>{
      const glass=0x2d444d;
      m.box(0,0,6.86,.33,5.2,10.8,glass,TEX.glass,2.7,3.4);
      m.box(0,.1,6.92,.46,10.8,14.1,ash);
      m.box(0,.4,3.2,.16,11.05,13.88,white);
      // Embossed square plaques above the doorways.
      m.frame(0,.51,0,()=>{
        for(const s of both) {
          m.beam([s*.93,12.38,0],[0,13.46,0],.17,granite);
          m.beam([s*.93,12.38,0],[0,11.35,0],.17,granite);
        }
        m.box(0,0,.8,.25,12,12.78,granite);
      });
      for(const x of [-2.7,0,2.7])m.box(x,.22,.18,.25,5.2,10.78,granite);
      for(const y of [10.54,14.04,22.8,26.5,28.35])m.box(0,.12,6.96,.34,y,y+.25,white);
      m.box(0,-1.45,6.79,.44,32.05,33.1,ash);
      m.box(0,5.72,5.46,.64,29.65,32.5,0xf6eddd,TEX.stone);
      m.box(0,3.7,5.45,4.2,29,29.65,granite);
      m.box(0,6,.85,.71,30.2,32.02,0xf2efe2);
      m.box(0,8.78,6.98,.25,38.08,40.83,granite,TEX.panel,.74,2.8);
      m.box(0,0,.37,16.81,37.75,38.11,ash);
    });
  }
  for(let i=-6;i<=6;i++) {
    arc(i,194,()=>{
      m.box(0,0,1.92,2.3,5.16,29.92,granite,TEX.stone,2,2.4);
      m.rect(0,0,1.96,2.4,29.92);
      m.box(0,-4.42,1.56,1.75,31.77,38.12,granite);
      if(!m.near)return;
      m.box(0,1.12,1.21,.42,5.24,29.44,white);
      m.box(0,1.24,.21,.47,5.24,29.44,0xf1ebdb);
      m.box(0,0,2.3,2.68,5.2,5.62,ash);
      m.box(0,.1,2.04,2.67,28.7,29.42,white);
      for(const s of both)m.box(s*.96,1.13,.37,.77,11.8,13.11,0xf8eed8);
      m.box(0,-3.39,.44,2.1,31.55,37.99,white);
      m.box(0,4.4,.56,.94,38,41.17,white);
    });
    if(Math.abs(i)<=5)arc(i,183.52,()=>{
      m.box(0,0,.65,1.14,40.9,48.12,granite);
      if(m.near)m.box(0,.47,1.07,.65,45.61,46.52,white);
    });
  }
}

// Relief depth above the bronze panels. Each figure uses the same local
// coordinates as the drawing beneath it, so the far silhouette is identical.
function bronzeRelief(m,s) {
  const pt=(u,v,h=.1)=>[s*(u-40)*8.3/72,28.55-(v-4)*19.55/189,8.4+h];
  const bronze=0x754536, dark=0x533024, burnish=0x995e3e;
  m.beam(pt(8,44),pt(72,10),.36,dark);
  m.beam(pt(20,38,.34),pt(24,60,.36),.66,bronze,6);
  m.beam(pt(24,60,.36),pt(37,71,.24),.92,burnish,6);
  m.beam(pt(54,70),pt(67,81),.91,bronze,6);
  m.beam(pt(67,81),pt(67,100),.67,bronze,6);
  const [x,y,z]=pt(44,52,.18);
  m.ring(x,z,.56,.37,y-.86,.93,.68,y+.45,bronze,8);
  m.ring(x,z,.97,.71,y+.45,.61,.39,y+.94,dark,8);
  m.tri(pt(41,51,.85),pt(45,56,1.07),pt(47,51,.85),burnish);
  const chest=pt(45,76,.95);
  const edges=[pt(33,65),pt(55,64),pt(50,96),pt(33,96)];
  for(let i=0;i<4;i++)m.tri(edges[i],edges[(i+1)%4],chest,i%2?bronze:burnish);
  m.beam(pt(33,96,.26),pt(51,95,.25),.37,dark);
  if(s<0) {
    for(let i=0;i<5;i++) {
      const end=j=>pt(11+j*12,148+7*sin(j*PI/5),j%2?.33:.1);
      m.tri(pt(42,96,.42),end(i),end(i+1),i%2?burnish:bronze);
    }
  } else {
    m.beam(pt(38,103,.29),pt(20,136,.49),1.12,bronze,6);
    m.beam(pt(20,136,.49),pt(13,157,.2),.91,dark,6);
    m.beam(pt(47,102,.21),pt(64,166,.26),1.03,bronze,6);
  }
}
function theatreTower(m,s) {
  m.frame(55.8*s,56.3,-s*16*DEG,()=>{
    m.box(0,0,14.8,16,5.18,31.2,granite,TEX.stone);
    m.rect(0,0,14.8,16,31.2);
    m.box(0,8.12,9,.48,8.42,28.61,0x765138);
    picture(m,s<0?'left':'right',0,8.4,8.3,9,28.55);
    if(m.near)bronzeRelief(m,s);
    m.box(0,0,17.95,19.8,30.25,32.88,white,TEX.stone);
    m.box(0,.4,12,13.7,32.88,38.5,slate,TEX.glass);
    m.box(0,.4,13.74,16,38.15,39.53,granite,0,1,1,white);
    for(const j of both) {
      m.box(5.82*j,8.19,2.38,2.38,5.19,30.26,white,TEX.stone);
      m.box(4.62*j,7.51,.78,.75,32.8,38.15,white);
    }
    if(!m.near)return;
    m.box(0,8.62,9.2,1.77,7.9,8.95,ash);
    m.box(0,8.4,9,1,28.56,29.58,ash);
    m.box(0,0,16.91,19.15,29.66,30.25,ash);
    m.box(0,.1,18.2,20,32.83,33.18,ash);
    m.box(0,7.4,11.97,.42,34.18,34.78,white);
    for(let i=-4;i<=4;i++)m.box(i*1.2,8.33,.26,.52,39.5,39.93,slate);
    for(const j of both) {
      m.box(5.83*j,9.41,.81,.41,5.2,29.91,granite);
      m.box(5.83*j,9.14,2.88,1.82,28.68,29.91,white);
      m.box(5.83*j,10.02,.61,.68,31.49,33.56,ash);
    }
    // The narrow strip adjoining each tower is an openwork screen.
    const x=-8.47*s;
    m.box(x,7.52,2.35,.3,5.2,29.4,slate);
    for(let k=0;k<9;k++) {
      const y=5.48+2.62*k;
      for(const j of both) {
        m.beam([x+j*1.04,y,7.81],[x-j*1.04,y+2.62,7.81],.32,white);
      }
    }
  });
}

function gateLamp(m,x,z) {
  const iron=0x495052;
  m.disc(x,z,1.5,-.33,.6,granite,8);
  m.ring(x,z,.91,.91,.6,.54,.54,5.9,granite,8);
  m.ring(x,z,.67,.67,5.8,2,2,6.6,iron,10);
  m.rect(x,z,2.3,2.3,6.6);
  const n=m.near?10:6;
  m.ring(x,z,1.1,1.1,6.59,2.62,2.62,9.1,iron,n,null);
  m.ring(x,z,2.62,2.62,9.1,.61,.61,11.7,iron,n);
  if(m.near) {
    m.disc(x,z,.19,11.65,13.15,ochre,6);
    for(let i=0;i<n;i++) {
      const a=i*2*PI/n;
      m.disc(x+2.52*sin(a),z+2.52*cos(a),.27,8.94,9.39,white,6);
    }
  }
}

export function hgrand(m) {
  m.box(0,-9,78,136,-1,29.5,0xb3afa5,TEX.stone,6,4);
  m.rect(0,-9,78,136,29.5);
  m.box(0,19,75,79,29.5,39.08,0xc8c6bb,TEX.panel,6,6);
  m.box(0,19,75.6,79.5,39,39.5,granite);
  // Rear stage house and loading towers. The western service lane runs
  // under the projecting side canopy, outside the walls of the auditorium.
  m.box(2,-49,57,49,29.45,42.26,granite,TEX.panel,6,6);
  m.box(2,-49,58.3,50.3,41.32,42.93,white);
  m.box(2,-63,68,33,-.95,23.6,0xb4b0a7,TEX.office);
  m.rect(2,-63,68,33,23.6);
  if(m.near) {
    // Loading access is estimated from the rear service court.
    for(let i=-2;i<=2;i++) {
      const x=2+i*9;
      m.box(x,-79.64,6.63,.45,-.24,5.94,ash);
      m.box(x,-79.96,5.98,.27,.08,5.48,0x526068,TEX.panel,1.5,1.12);
      m.box(x,-80.78,7.8,2.98,5.8,6.13,white);
      m.rect(x,-79.82,6.5,.61,5.84);
      m.box(x,-61,4.23,7.81,42.9,43.81,ash,TEX.panel);
    }
  }
  for(const s of both) {
    const xs=s===1?46.3:-38.6;
    m.box(xs,-54,16,59,-1,24,granite,TEX.office);
    m.rect(xs,-54,16,59,24);
    m.box(xs,-54,17,60,24,25.36,white);
    m.box(xs,-53,12.6,43,25.36,28.4,ash,TEX.panel);
    m.frame(s*50.9,-15.6,-s*20*DEG,()=>{
      m.box(0,0,13.3,15.4,9.2,11.1,white);
      m.rect(0,0,13.3,15.4,11.1,9.2);
    });
    // Faceted wings follow the splayed ends of the theatre footprint.
    const a=[s*36.3,-24.8], b=[s*67,57.2];
    line(m,a,b,len=>{
      m.box(0,0,len,13,-1,26.7,granite,TEX.office,4.5,4.85);
      m.rect(0,0,len,13,26.7);
      m.box(0,0,len+1,15,26.67,28,white);
      if(m.near)for(let i=-5;i<=5;i++) {
        m.box(i*7.65,-s*6.64,1.07,1.06,.12,26.85,white);
      }
    });
    const fill=[[s*37,-4],[s*64,58],[s*37,58]];
    m.block(fill,26.58);
    m.tri(...fill.map(([x,z])=>[x,26.58,z]),0x88847d);
    m.box(48*s,47,22,22,4.4,26.55,granite,TEX.glass);
    m.frame(s*58.6,59.3,-s*16*DEG,()=>{
      deck(m,0,0,30.3,19.1,-.53,5.18,ash,granite);
      m.box(0,9.42,30.9,.37,5.13,5.44,white);
      m.box(0,9.4,30.78,.19,6.19,6.4,white);
      m.rect(0,9.42,30.6,.29,6.4);
      if(m.near)for(let i=-7;i<=7;i++)m.box(i*2.13,9.4,.17,.23,5.42,6.2,white);
    });
    theatreTower(m,s);
    gateLamp(m,s*79,76.2);
  }
  deck(m,0,64.38,94,16.04,-.54,5.2,ash,0xc8c5bc);
  stairs(m,0,72.4,89,10.66,0,5.2,26,0xb3afa5);
  for(const s of both) {
    m.beam([45.4*s,5.22,72.7],[45.4*s,-.06,83.3],1.68,white);
    m.rect(45.4*s,77.9,1.6,11.4,5.8);
    m.box(s*45.4,72.53,2.34,2.9,-.17,5.89,white);
    m.box(s*45.4,83.28,2.21,2.44,-.2,.76,granite);
    if(m.near) {
      crown(m,s*45.4,72.53,6.39,1.18,0x43573f);
      crown(m,s*45.4,83.28,1.36,1.12,0x496035);
    }
    if(m.near)for(let j=-2;j<=2;j++) {
      const x=s*(57+j*4.72), z=74-j*1.48;
      m.disc(x,z,.075,0,26.4,0xaaa79d,5);
      m.disc(x,z,.15,26.31,26.67,ochre,5);
    }
  }
  theatreFront(m);
}

// Hamhung. The two principal halls have half-hipped gables, while the lower
// courtyard walls use a single continuous pitch. Separate curves for each
// roof edge keep the white ridge caps seated on the upturned tile courses.
function tiledRoof(m,w,d,y,h,hip=true,light=0xd2c9ac) {
  const a=w/2,b=d/2,cut=.4,dx=hip?Math.min(d*.24,w*.22):0;
  const tile=hip?0x545858:0x656565;
  function slope(u,v,side) {
    const end=u*2-1;
    const lift=h*(.39*v+.61*v*v+end**6*(.196-.118*v)*(hip?1:.25));
    return [end*(a-dx*Math.min(1,v/cut)),y+lift,side*b*(1-v)];
  }
  function flank(u,v,side) {
    const p=slope(1,v,1), end=u*2-1;
    return [side*p[0],p[1]-h*.13*(1-end**4)*(1-v/cut),end*p[2]];
  }
  const skin=(edge,side,n,levels,len,section,lip)=>{
    const p=(i,j)=>edge(i/n,levels[j],side);
    for(let i=0;i<n;i++) {
      for(let j=1;j<levels.length;j++) {
        const r=p(i,j-1),s=p(i+1,j-1),u=p(i,j),v=p(i+1,j);
        const c=tint(tile,.94+.04*j+.024*(i%2));
        if(m.near)m.wall(r,s,u,v,c,TEX.tile,len/n/.27,hypot(r[0]-u[0],r[2]-u[2])/.55);
        else m.face(r,s,v,u,c);
      }
      const low=([x,r,z])=>[x,r-lip,z], inner=([x,r,z])=>[x*.68,r-lip-h*.14,z*.64];
      const r=p(i,0),s=p(i+1,0);
      m.face(r,s,low(s),low(r),0x373b37);
      if(m.near)m.face(low(r),low(s),inner(s),inner(r),0x28473f);
      if(m.near) {
        for(const t of [.22,.74]) {
          const e=mix(low(r),low(s),t);
          const core=inner(e);
          m.beam(e,core,Math.min(.16,lip*.65),0x9b9d7a);
          // Painted rafter ends facing out from below the dark fascia.
          const [x,y,z]=mix(e,core,-.018), u=section?0:.08, v=section?.08:0;
          m.face([x-u,y,z-v],[x,y-.085,z],[x+u,y,z+v],[x,y+.085,z],0xdec894);
        }
      }
      if(m.near&&!section&&side===1) {
        const k=levels.length-1;
        m.beam(p(i,k),p(i+1,k),hip?.39:.2,light);
      }
    }
  };
  const n=m.near?Math.ceil(w/1.32):4, q=m.near?Math.ceil(d/1.32):2;
  const levels=hip?(m.near?[0,.21,cut,.68,1]:[0,cut,1]):[0,.52,1];
  m.box(0,0,w*.8,d*.79,y-h*.28,y+.04,0x3c473c);
  if(!m.near)m.box(0,0,2*(a-dx),.34,y+h-.02,y+h+.25,light);
  for(const s of both) {
    skin(slope,s,n,levels,w,false,hip?.27:.16);
    const peak=slope((1+s)/2,1,1), mid=slope((1+s)/2,hip?cut:0,1);
    const back=[mid[0],mid[1],-mid[2]];
    if(hip)skin(flank,s,q,m.near?[0,.21,cut]:[0,cut],d,true,.25);
    m.tri(mid,back,peak,wood);
    if(!m.near)continue;
    if(hip)m.beam(mid,back,.21,tile);
    for(const t of both) {
      for(let j=1;j<levels.length;j++){
        const e=slope((1+s)/2,levels[j-1],t), f=slope((1+s)/2,levels[j],t);
        m.beam(e,f,hip?.27:.14,light);
      }
      if(hip) {
        const e=slope((1+s)/2,0,t);
        m.beam([e[0]*.96,e[1]-.03,e[2]*.96],[e[0],e[1]+.38,e[2]],.23,tile);
      }
    }
  }
}

function post(m,x,z,b,t,r) {
  if(!m.near) {
    m.box(x,z,r*1.9,r*1.9,b,t+.41,red);
    return;
  }
  const n=9;
  m.box(x,z,r*2.54,r*2.54,b,b+.26,ash);
  m.ring(x,z,r,r,b+.26,r*.84,r*.84,t,red,n,null);
  m.rect(x,z,2*r,2*r,t);
  m.box(x,z,r*2.8,r*2.8,t-.25,t+.14,wood);
  m.box(x,z,r*3.1,1.54,t-.18,t+.04,0x366e67);
  m.box(x,z,r*2.8,1.96,t+.04,t+.19,ochre);
  m.box(x,z,r*2.5,2.37,t+.19,t+.51,0x2e5950);
  m.box(x,z-.02,1.27,r*2.76,t+.13,t+.42,0x7d4035);
  picture(m,'flower',x,z+1.216,.34,t+.16,t+.5);
}

function balustrade(m,w,y,n,opening=false) {
  const redwood=0x883e33;
  const rails=(x,len)=>{
    if(!m.near) {
      m.box(x,0,len,.17,y+.25,y+.77,redwood);
      return;
    }
    m.box(x,0,len,.2,y+.08,y+.24,redwood);
    m.box(x,0,len,.12,y+.35,y+.44,jade);
    m.box(x,0,len,.13,y+.82,y+.93,wood);
    m.rect(x,0,len,.18,y+.92,y>2?y:undefined);
    const count=Math.ceil(len*n/w);
    for(let i=0;i<=count;i++) {
      const u=x-len/2+len*i/count;
      m.box(u,0,.096,.13,y,y+.98,redwood);
      m.box(u,0,.17,.17,y+.77,y+.87,ochre);
    }
  };
  if(opening)for(const s of both)rails(s*(w+1.74)/4,(w-1.74)/2);
  else rails(0,w);
}

function partition(m,w,n,b,t,inset,open) {
  const span=w/n, lower=b+inset;
  if(!m.near) {
    picture(m,'lattice',0,.06,w,lower,t-.53,0xe1d9c6);
    return;
  }
  for(let i=0;i<n;i++) {
    const x=(i-(n-1)/2)*span;
    if(open && (i===(n>>1)||n%2===0&&i===n/2-1)) {
      m.box(x,0,span,.08,b,t-.45,0x282928);
      picture(m,'lattice',x,.058,span-.29,b+.11,t-.52,0xa9a89e);
      if(n%2===1) {
        m.box(x,.08,1.08,.09,b,t-.5,0x272424);
        for(const s of both)m.box(x+s*.73,.14,.34,.12,b+.17,t-.53,white);
      }
    } else {
      picture(m,'lattice',x,.06,span*.77,lower,t-.64,0xd9d9c8);
      for(const s of both)m.box(x+s*span*.384,.11,.09,.065,lower,t-.6,wood);
    }
    m.box(x,.11,span,.08,lower-.1,lower,wood);
    m.box(x,.13,span,.12,t-.66,t-.56,wood);
  }
  for(let i=0;i<=n;i++)m.box(i*span-w/2,0,.18,.27,b,t,wood);
}
function frieze(m,w,y,n) {
  m.box(0,0,w+.57,.43,y,y+.4,0x41766c);
  m.box(0,0,w+.86,.48,y+.38,y+.59,wood);
  if(m.near)for(let i=0;i<n;i++) {
    const span=w/n,x=(i-(n-1)/2)*span;
    m.box(x,.24,span-.44,.11,y+.03,y+.35,0x9fa880);
    for(let j=-2;j<=2;j++)picture(m,'flower',x+(span-.44)*j/5,.316,(span-.44)*.19,y+.02,y+.37);
  }
}

// Each dimension below denotes the centres of the outer timber posts,
// not the wider outline of the tiles. The stone steps meet the open porch.
function timberHall(m,w,d,n,k,kind) {
  const governor=kind==='governor', shrine=kind==='shrine';
  const porch=governor||shrine;
  const base=governor?.96:shrine?.84:.72;
  const frame=governor?4.68:shrine?4.19:3.55;
  const eave=frame+.97, h=governor?4.63:shrine?3.52:2.72;
  const x=w/2, z=d/2;
  deck(m,0,0,w+1.75,d+1.74,-.53,base,governor?0xbd915e:0xbfa588,0xbbab90);
  stairs(m,0,z+.87,governor?3.36:2.22,1.88,0,base,governor?6:5,granite);
  const innerW=governor?w-2*w/n:w-.18, innerD=d-(porch?3.65:.21);
  m.box(0,0,innerW,innerD,base,frame+.31,0xdad1b9);
  m.rect(0,0,innerW+.16,innerD+.24,frame+.31);
  for(const s of both) {
    const offset=s===1?0:PI;
    m.frame(0,s*innerD/2,offset,()=>partition(m,innerW,governor?n-2:n,base,frame,porch?.44:.96,s===1&&shrine));
    m.frame(s*innerW/2,0,-s*PI/2,()=>partition(m,innerD,porch?k-1:k,base,frame,.93,false));
    m.frame(0,s*z,offset,()=>frieze(m,w,frame,n));
    m.frame(s*x,0,-s*PI/2,()=>frieze(m,d,frame,k));
    for(let i=0;i<=n;i++)post(m,-x+i*w/n,z*s,base,frame,governor?.25:.215);
    for(let i=1;i<k;i++)post(m,s*x,-z+i*d/k,base,frame,.205);
    if(shrine)m.frame(0,s*(z+.25),offset,()=>balustrade(m,w,base,21,s===1));
  }
  if(governor) {
    m.box(0,z+.41,3.72,.18,frame-.52,frame+.71,wood);
    picture(m,'hall',0,z+.53,3.58,frame-.48,frame+.65);
  }
  tiledRoof(m,w+(governor?5.5:4.1),d+(governor?4.88:4.1),eave,h);
}

// Phungphae Pavilion. Open lower bays, enclosed stair at the back, projecting
// timber floor and a shallow painted balcony immediately below the sign.
function pondPavilion(m) {
  const w=9.3,d=6.9,y=3.57;
  deck(m,0,0,11,8.1,-.27,.24,granite,0xc4b390);
  deck(m,0,0,w,d,.24,.46,wood,0xa88967);
  m.box(0,0,10.52,7.96,y-.44,y,wood);
  m.rect(0,0,10.52,7.96,y,y-.44);
  m.box(.84,-2.23,7.48,2.42,.46,y-.42,0xd2c7ae);
  m.rect(.18,-2.23,9.18,2.45,y);
  if(m.near)m.frame(-3.79,-2.56,-PI/2,()=>{
    for(let i=0;i<9;i++)m.box(-1.42+i*.32,0,.34,1.35,.48+i*.29,.61+i*.29,wood);
    for(const s of both) {
      m.beam([-1.57,.31,.65*s],[1.35,2.99,.65*s],.18,wood);
      m.beam([-1.57,.88,.65*s],[1.47,3.32,.65*s],.1,0x41382e);
    }
  });
  for(const s of both) {
    for(let i=0;i<=3;i++)post(m,w*(i/3-.5),d*s/2,.24,6.18,.215);
    post(m,w*s/2,0,.24,6.18,.215);
    m.frame(0,s*d/2,s===1?0:PI,()=>frieze(m,w,6.21,3));
    m.frame(s*w/2,0,-s*PI/2,()=>frieze(m,d,6.21,2));
    m.frame(0,s*3.95,0,()=>balustrade(m,10.52,y,11));
    m.frame(s*5.21,0,PI/2,()=>balustrade(m,7.95,y,9));
  }
  m.box(0,3.82,2.97,.21,5.73,6.81,wood);
  picture(m,'pavilion',0,3.96,2.84,5.76,6.78);
  tiledRoof(m,13.26,10.18,7.12,3.36,true,0x5a6261);
}

function gardenWall(m,len,h=1.77) {
  m.box(0,0,len,.52,-.62,h,0xd9cfba,TEX.stone,2.35,.72);
  m.rect(0,0,len,.54,h+.35);
  m.box(0,0,len,.65,h-.09,h+.11,granite);
  m.box(0,0,len+.12,1.03,h+.11,h+.3,slate);
  m.box(0,0,len+.19,.35,h+.29,h+.46,0x777871);
}

function courtyardGate(m) {
  for(const s of both) {
    m.frame(s*3.26,0,0,()=>{
      m.box(0,0,3.42,.38,-.23,3.64,red);
      m.rect(0,0,3.42,.42,3.64);
      m.box(0,.17,.12,.28,.02,3.48,wood);
      if(m.near)for(let j=-2;j<=2;j++)for(let i=0;i<3;i++)
        m.box(j*.55,.24,.092,.11,.64+i*1.02,.73+i*1.02,slate);
    });
    // The middle door leaves are folded back against the jambs.
    m.box(s*1.52,-.86,.21,1.59,.14,3.33,red);
    m.rect(s*1.52,-.86,.24,1.59,3.33);
    const len=s<0?5.4:10.6;
    m.frame(s*(4.88+len/2),0,0,()=>{
      m.box(0,0,len,2.81,-.37,3.18,0xd6cdb9);
      m.rect(0,0,len,2.81,3.18);
      for(const j of both) {
        m.box(0,1.44*j,len,.13,.02,.31,red);
        m.box(0,1.44*j,len,.13,2.13,2.56,jade);
        for(let i=0;i<=3;i++)m.box(len*(i/3-.5),1.43*j,.16,.16,.03,2.97,red);
      }
      tiledRoof(m,len+.87,4.42,3.24,1.18,false);
    });
    for(const j of both)for(const x of [1.62,4.91])post(m,s*x,1.17*j,.03,3.7,.22);
    m.frame(0,s*1.24,s===1?0:PI,()=>frieze(m,9.9,3.68,3));
  }
  m.box(0,0,3.21,.46,-.04,.14,wood);
  m.tread(0,0,3.21,.46,.14);
  tiledRoof(m,11.64,5.78,4.6,1.74,false);
}

// Faceted clumps of needles. Old pines in the palace garden retain a kinked
// trunk, in contrast to the tightly spaced windswept crowns on Jangdok.
function crown(m,x,z,y,r,c) {
  const n=m.near?7:5;
  m.ring(x,z,r*.34,r*.32,y-r*.39,r,r*.89,y,c,n,null);
  m.ring(x,z,r,r*.89,y,r*.46,r*.41,y+r*.54,tint(c,1.13),n);
}
function pine(m,x,z,y,h,lean,old=false) {
  const base=[x,y-.35,z], fork=[x+lean*.74,y+h*.49,z+.43], top=[x+lean,y+h*.84,z];
  const bark=0x5f5347;
  if(!m.near) {
    m.beam(base,top,h*.087,bark);
    m.ring(top[0],top[2],h*.41,h*.38,y+h*.49,h*.17,h*.16,y+h,0x36533b,5);
    return;
  }
  if(old) {
    const elbow=[x+1.21,y+h*.31,z-.48];
    m.beam(base,elbow,.81,bark,7);
    m.beam(elbow,fork,.69,bark,7);
    m.beam(fork,[x+3.38,y+h*.54,z-.74],.31,bark,6);
    crown(m,x+3.4,z-.72,y+h*.61,2.61,0x42583e);
  } else m.beam(base,fork,h*.074,bark,5);
  m.beam(fork,top,h*.061,bark,5);
  crown(m,top[0],top[2],top[1],h*.334,0x304c3c);
  for(const s of both) {
    const p=[fork[0]+s*h*.216,fork[1]+h*(s===1?.21:.08),fork[2]+s*h*.1];
    m.beam(fork,p,h*.034,bark);
    crown(m,p[0],p[2],p[1],h*.28,s===1?0x465e42:0x294437);
  }
}
function hedge(m,x,z,len) {
  m.box(x,z,1.43,len,-.22,.74,0x43572f);
  if(m.near)for(let i=0;i<len;i+=1.41) {
    crown(m,x+.14*sin(i*3),z-len/2+i+.62,.67+.08*cos(i),1.11,tint(0x536c37,.98+.06*sin(i)));
  }
}

export function hpalace(m) {
  // OSM w253225231/232, w253225228 and w253225229 respectively.
  m.frame(-4.8,-16,0,()=>timberHall(m,15,9.15,5,3,'shrine'));
  m.frame(11.65,-37.22,0,()=>timberHall(m,8.9,6.3,3,2,'side'));
  m.frame(-4.8,16.8,0,()=>courtyardGate(m));
  m.frame(6.95,33.02,0,()=>pondPavilion(m));
  for(const x of [-23.6,23.6])m.frame(x,-16,PI/2,()=>gardenWall(m,65.6));
  m.frame(0,-48.8,0,()=>gardenWall(m,47.2));
  m.frame(-19.4,16.8,0,()=>gardenWall(m,8.4));
  m.frame(17.11,16.8,0,()=>gardenWall(m,12.98));
  m.box(-4.8,20.52,3.36,57.92,-.14,.075,0xbeb8a5);
  if(m.near)m.wall([-6.48,.102,49.48],[-3.12,.102,49.48],[-6.48,.102,-8.44],[-3.12,.102,-8.44],
    0xcfc6ad,TEX.paving,6,86);
  m.tread(-4.8,20.52,3.36,57.92,.075);
  m.box(.47,32.4,7.52,2.64,-.14,.071,0xafa995);
  m.tread(.47,32.4,7.52,2.64,.071);
  for(const s of both) {
    m.box(-4.8+s*1.72,20.52,.19,57.9,-.11,.09,granite);
    hedge(m,-4.8+s*3.24,25.05,10.56);
    hedge(m,-4.8+s*3.18,41.28,12.6);
    hedge(m,-4.8+s*3.04,2.94,16.68);
  }
  // The pond and small planted island sit in front of Phungphae.
  m.ring(13.1,44.39,11.51,4.88,-.22,11.51,4.88,.15,granite,22);
  m.ring(13.1,44.39,11.03,4.53,.14,11.03,4.53,.18,0x567472,22);
  m.ring(16.9,44.42,2.64,1.96,.14,1.98,1.31,.54,0x62764a,9);
  pine(m,16.44,44.28,.53,4.82,1.2);
  if(m.near)for(let i=0;i<16;i++) {
    const x=6.8+4.2*cos(i*2.4),z=44.4+2.04*sin(i*2.37);
    m.disc(x,z,.22,.19,.234,0x708755,6);
    if(i%4===0)m.disc(x,z,.12,.227,.36,0xe5ccc0,5);
  }
  m.disc(4.52,4.62,2.64,-.23,.14,0xb19a77,17);
  if(m.near)for(let i=0;i<24;i++)m.disc(4.52+2.72*cos(PI*i/12),4.62+2.72*sin(PI*i/12),.36,.05,.26,white,5);
  pine(m,4.52,4.62,.09,6.8,-1.6,true);
  for(const [x,z,h] of [[-18,6,7.4],[-14,26,9.5],[18,25,9.8],[-16,44,7.2],[15,-13,7.8],[-12,-34,8.5]])
    pine(m,x,z,0,h,1.35);
  if(m.near)for(const [x,z] of [[-13,9],[-13,13],[-14,22],[-17,25],[-16,31],[-11,43],
    [13,13],[18,19],[8,-5],[9,-10],[14,-22],[-18,-11]]) {
    crown(m,x,z,1.34,2.49,0x425836);
    crown(m,x-.53,z+.57,2.73,1.76,0x485d36);
  }
}

export function sonhwa(m) {
  // w398051839 has eight bays. The smaller office w398051841 sits at
  // an angle to it on the western side of the old provincial compound.
  m.frame(-.78,-21.8,0,()=>timberHall(m,24.25,13.28,8,4,'governor'));
  m.frame(-29.02,-8.6,-9.72*DEG,()=>timberHall(m,14.34,7.44,6,3,'side'));
  m.box(-.8,.16,3.56,24.52,-.44,.082,0xbcad90);
  m.tread(-.8,.16,3.56,24.52,.082);
  m.box(-11.07,-.05,28,1.98,-.34,.073,0xac9a7c);
  m.tread(-11.07,-.05,28,1.98,.073);
  for(const s of both) {
    m.frame(s*8.55-.78,-7.5,0,()=>{
      m.box(0,0,12.74,3.93,-.4,.24,granite,0,1,1,0x8a905e);
      for(let i=-2;i<=2;i++)crown(m,i*2.57,.67,.88,i%2?.86:1.14,0x496039);
    });
    m.frame(s*8.55-.78,3.78,0,()=>{
      m.box(0,0,12.84,.42,-.19,.18,granite);
      for(let i=-1;i<=1;i++)crown(m,i*3.48,-1.25,.67,.94,0x596b35);
    });
  }
  m.frame(21,-15,PI/2,()=>gardenWall(m,37,1.45));
  m.frame(-7.52,-33.4,0,()=>gardenWall(m,57,1.48));
  m.box(13.97,-9.92,1.47,.27,.85,1.98,white);
  for(const s of both)m.box(13.97+s*.65,-9.92,.086,.17,-.41,2.02,slate);
  pine(m,17.9,-15.3,0,7.85,-1.42);
  pine(m,-23,-24,0,9.44,1.28);
}

// Wonsan. The first point is the end of the existing w301136627 deck in
// lighthouse coordinates. The next span and breakwater follow w300974598,
// w300974597 and w301136625. A flattened curb leaves the fishing bays open.
const blue=0x428595, concrete=0xbdb9b0, metal=0x394951;
const approach=[[-476.84,-71.78],[-431.03,-61.87],[-90.13,-14.67],[-22.95,-5.67]];
function rail(m,x,z,len,y,step=2.72) {
  m.box(x,z,len,.114,y+.98,y+1.1,blue);
  m.rect(x,z,len,.14,y+1.1);
  if(!m.near)return;
  m.box(x,z,len,.072,y+.51,y+.58,blue);
  const n=Math.ceil(len/step);
  for(let i=0;i<n;i++)m.box(x+len*(i/n-.5),z,.108,.126,y,y+1.1,blue);
}
function seabridge(m,len) {
  deck(m,0,0,len+.34,4.16,-.47,0,ash,concrete);
  for(const s of both) {
    const x=s*len*.326;
    rail(m,0,s*1.98,len+.36,0,2.25);
    m.box(x,0,1.92,5.41,-5.31,-.36,ash);
    m.box(x,0,.82,5.21,5.48,6.12,metal);
    for(const j of both)m.box(x,2.28*j,.82,.61,-.6,6.04,metal);
    const z=s*2.13;
    const at=i=>[len*.326*i/6,3.42+2.56*(i/6)**2,z];
    for(let i=-6;i<6;i++) {
      m.beam(at(i),at(i+1),.116,metal);
      if(m.near)m.beam(at(i),[at(i)[0],.17,z],.071,metal);
    }
    for(const j of both)m.beam(at(j*6),[len*j*.49,.42,z],.13,metal);
  }
}
function seawall(m) {
  line(m,approach[0],approach[1],len=>seabridge(m,len));
  for(let i=2;i<approach.length;i++)line(m,approach[i-1],approach[i],len=>{
    deck(m,0,0,len+.26,4.64,-4.46,0,ash,concrete);
    m.box(0,0,len+.19,4.9,-.51,-.04,granite,TEX.stone,5.3,1);
    // Widenings in the OSM pier outline.
    const bays=i===2?[[0,14.7,2.65],[81.2,90.1,3.18]]:[];
    for(const [a,b,d] of bays)deck(m,(a+b-len)/2,2.22+d/2,b-a,d+.2,-4.4,0,ash,concrete);
    for(const s of both) {
      const curb=(a,b)=>{
        if(b<=a)return;
        const x=(a+b-len)/2;
        m.box(x,s*2.21,b-a,.23,-.04,.2,granite);
        m.rect(x,s*2.21,b-a,.18,.94);
      };
      let end=0;
      if(s===1)for(const [a,b,d] of bays) {
        curb(end,a);
        rail(m,(a+b-len)/2,2.25+d,b-a,0);
        for(const j of [a,b])m.frame(j-len/2,2.23+d/2,PI/2,()=>rail(m,0,0,d,0));
        end=b;
      }
      curb(end,len-1.7);
    }
    if(m.near) {
      const n=Math.ceil(len/19);
      for(let j=0;j<n;j++) {
        const x=len*((j+.5)/n-.5);
        m.disc(x,-1.95,.091,0,3.18,blue,6);
        m.disc(x,-1.95,.22,.03,.41,blue,6);
        m.ring(x,-1.95,.16,.16,3.04,.34,.34,3.37,0xe7debb,7);
        m.ring(x,-1.95,.34,.34,3.37,.17,.17,3.64,0xf7edd3,7);
      }
    }
  });
}

// w300974599 and w300974601, simplified. Heights on the wooded slope are
// estimates. The hills stop short of both the lower walk and upper steps.
function skerry(m) {
  const edge=[[-22,-15],[-27,8],[-23,20],[-28,25],[-19,32],[-3,34],[4,32],
    [3,29],[12,26],[18,16],[23,13],[25,0],[22,-12],[22,-21],[19,-35],
    [10,-41],[-5,-42],[-15,-34],[-20,-25]];
  for(let i=0;i<edge.length;i++) {
    const p=(k,y,s)=>[s*edge[k%edge.length][0],y,s*edge[k%edge.length][1]];
    m.face(p(i,-5,1.11),p(i+1,-5,1.11),p(i+1,-.16,1),p(i,-.16,1),i%2?0x8b725a:0x776251);
    m.tri(p(i,-.16,1),p(i+1,-.16,1),[0,-.16,0],0x6c7049);
    if(m.near) {
      const [x,,z]=p(i,-1.81,1.04);
      m.ring(x,z,3.44,3.62,-3.95,1.22,1.87,-.49-(i%3)*.45,0x897762,5);
    }
  }
  const shoal=[[-90,-9],[-69,2.4],[-27,7.7],[-20,-26],[-33,-16],[-37,-12]];
  for(let i=0;i<shoal.length;i++){
    const [x,z]=shoal[i], [u,v]=shoal[(i+1)%shoal.length];
    m.tri([x,-3.02,z],[u,-3.02,v],[-32,-.9,-8],0xc7ac7c);
  }
  const outline=[[-8,-10],[-11,-27],[-1,-32],[11,-28],[15,-18],[18,3],
    [9,17],[-.4,17],[-2,8],[-6.08,5.6],[-7,-1.1]];
  const contour=outline.map(([x,z],i)=>{
    const p=[x,-.12,z], q=[Math.max(-5.1,Math.min(5.1,x)),9.68,Math.max(-5.4,Math.min(5.4,z))];
    // Spread the upper edge over the whole terrace instead of collapsing
    // adjacent pieces into the same corner of the landing.
    if(i===1)q[0]=-3.7;
    if(i===3)q[0]=3.37;
    if(i===4)q[2]=-5.19;
    if(i===6)q[2]=5.05;
    if(i===8)q[0]=-2.7;
    const r=mix(p,q,.51);r[1]+=1.06;
    return [p,r,q];
  });
  for(let i=0;i<contour.length;i++) {
    const q=contour[i], r=contour[(i+1)%contour.length];
    for(let j=0;j<2;j++)m.face(q[j],r[j],r[j+1],q[j+1],j?0x4f5a3c:0x7c6e50);
    if(i<=7) {
      const [x,y,z]=q[1];
      pine(m,x,z,y,5.23+(i%3)*.83,1.4-i%2);
    }
  }
  // The skerry is wooded down to the rim. The thickets stop short of
  // the switchback so that neither landing is masked at eye height.
  const brush=[[-17.65,-5,2.7],[-15.45,-14,5],[-13,-20,4.53],[-8,-24,6.13],[-2,-30,5.62],
    [6,-28,5.61],[13,-21,4.1],[14,-12,4.6],[16,-3,4.38],[16,5,3.08],[11,10,4.91],
    [5,17,3.82],[-2,21,3.79],[-10,21,3.41],[-16,21,2.87],[-18,6,3.73],[-17,1,4.78],
    [-13,-8,4.84],[-8,-14,7.21],[4,-18,8.67],[9,-10,7.62],[10,1,7.14],[5,10,7.65]];
  for(let i=0;i<brush.length;i++) {
    const [x,z,y]=brush[i],r=3.96+.53*cos(i*3.1);
    const c=tint(0x33523a,.88+.23*sin(i*5));
    m.ring(x,z,r,r,-.18,r*.66,r*.63,y,c,6);
    if(m.near) {
      crown(m,x+.62,z-.21,y,r,tint(c,1.12));
      crown(m,x-.46,z+.35,y+2.45,r*.86,c);
    }
  }
  for(const [x,z,h] of [[-16,-9,9.2],[-19,1,8.8],[-17.51,7,9.8],[-15,-22,8.9],
    [-2,-33,10.28],[11,-30,8.54],[20,-4,9.71],[11,17,9.78],[-2,23,7.54],[-14,22,8.62]])pine(m,x,z,-.09,h,1.6);
}

// Rebuild the seaside walk on piles. The west return connects the two
// mapped ends of w300994002 and w300994001 into one continuous circuit.
function islandWalk(m) {
  const shore=[approach[3],[-24.19,1.07],[-24.33,8.04],[-22.9,12.31],
    [-22.84,24.24],[-17.59,26.74],[-11.77,27.75],[-4.63,28.13],[-.65,27.82],
    [5.74,25.1],[11.77,20.56],[15.09,14.18],[21.98,11.62],[23.47,-.77],
    [20.87,-10.9],[17.52,-26.4],[12.66,-31.12],[6.43,-35.14],[-.13,-36.97],
    [-6.36,-35.12],[-11.26,-31.15],[-17.88,-21.28],approach[3]];
  for(let i=1;i<shore.length;i++)line(m,shore[i-1],shore[i],len=>{
    deck(m,0,0,len+.93,3.42,-.61,0,ash,concrete);
    const inset=i===1||i===shore.length-1;
    rail(m,inset?(i===1?1.5:-1.5):0,1.6,inset?len-3.2:len+.48,0);
    if(m.near) {
      m.disc(0,1.19,.46,-4.34,-.55,ash,7);
      m.box(0,1.16,1.29,1.2,-1.21,-.56,concrete);
    }
  });
  deck(m,-23.36,-5.67,5.17,5.16,-.65,0,ash,concrete);
  deck(m,-22.37,12.31,4.3,3.42,-.65,0,ash,concrete);
  if(m.near) {
    m.box(-25.22,-7.54,.42,1.56,-.18,2.21,white);
    m.box(-25.47,-7.54,.12,1.36,.89,1.93,0x437377);
    m.box(-25.22,-7.54,.83,1.85,2.21,2.42,granite);
    m.rect(-25.22,-7.54,.55,1.56,2.21);
  }
}

// w300994001 turns back twice before reaching the light. Resting pads keep
// the two stair rails apart at the corners, with a maximum 18 cm riser.
function lightSteps(m) {
  const route=[[-21.86,12.56,0],[-13.17,14.4,14],[-4.85,12.24,13],
    [-5.02,9,0],[-10.2,7.36,6],[-9.85,.5,11],[-5.6,-4.49,10]];
  const half=1.21;
  let y=0;
  for(let i=0;i<route.length;i++) {
    const [x,z,count]=route[i], rise=count*.18;
    if(i)line(m,route[i-1],[x,z],len=>{
      const d=len-2*half+.12, n=m.near?Math.max(1,count):Math.max(1,Math.ceil(count/3));
      for(let j=0;j<n;j++) {
        const h=y+rise*(j+1)/n;
        deck(m,(j+.5)*d/n-d/2,0,d/n,2.28,-.25,h,0x8b816e,j%2?0xc6b8a6:0xb8ac9e);
      }
      for(const s of both) {
        const z=s*1.09;
        m.beam([-d/2,y+1,z],[d/2,y+rise+1,z],.14,blue);
        m.rect(0,z,d,.13,y+rise+1);
        if(m.near)for(let j=0;j<=3;j++) {
          const h=y+rise*j/3;
          m.box(d*(j/3-.5),z,.13,.13,h-.18,h+1.05,blue);
        }
      }
    });
    y=Math.round(100*(y+rise))/100;
    deck(m,x,z,2*half+.3,2*half+.3,-.24,y,0x807a67,concrete);
  }
}

function lantern(m) {
  // NGA 16340. Concrete cylinder, narrow stair slits and two separate
  // galleries. The white lantern centre is 25 m above the water.
  const n=m.near?22:10, plaster=0xf2f0e5;
  m.ring(0,0,2.38,2.38,9.72,2.02,2.02,18.74,plaster,n);
  m.disc(0,0,2.71,9.72,10.16,granite,n);
  m.rect(0,0,4.64,4.64,19.1);
  m.ring(0,0,2.05,2.05,18.68,3.07,3.07,19.5,plaster,n);
  m.disc(0,0,3.3,19.46,19.84,plaster,n);
  m.disc(0,0,1.95,19.81,20.99,white,n);
  m.ring(0,0,1.86,1.86,20.95,1.86,1.86,22.63,0xffedbf,n,0xd7d4b8);
  for(let i=0;i<n;i++) {
    const p=(j,y,r)=>[r*sin(2*PI*j/n),y,r*cos(2*PI*j/n)];
    m.beam(p(i,20.91,3.18),p(i+1,20.91,3.18),.075,metal);
    if(!m.near)continue;
    m.beam(p(i,19.84,3.18),p(i,20.91,3.18),.064,metal);
    m.beam(p(i,20.98,1.9),p(i,22.61,1.9),.068,metal);
    m.beam(p(i,20.4,3.18),p(i+1,20.4,3.18),.062,metal);
  }
  m.disc(0,0,2.42,22.56,22.84,metal,n);
  m.ring(0,0,2.4,2.4,22.83,1.7,1.7,23.78,0xabaca6,n,null);
  m.ring(0,0,1.7,1.7,23.78,.41,.41,24.36,0xccc9bb,n);
  m.disc(0,0,.12,24.3,25.08,metal,7);
  for(const s of both) {
    m.frame(0,s*2.11,s===1?0:PI,()=>{
      for(let i=0;i<2;i++) {
        m.box(.17,.09-i*.11,.54,.33,11.51+i*3.31,14.07+i*3.31,metal);
        if(m.near)m.box(.17,.14-i*.11,.7,.53,11.36+i*3.31,11.53+i*3.31,granite);
      }
    });
  }
  m.frame(-2.29,0,PI/2,()=>{
    m.box(0,.05,1.2,.28,9.72,12.12,0x54686a);
    m.box(0,.27,1.93,.98,12.11,12.38,white);
    m.box(0,.2,1.51,.54,9.72,9.94,granite);
  });
}

export function jangdok(m) {
  seawall(m);
  skerry(m);
  islandWalk(m);
  lightSteps(m);
  deck(m,0,0,10.58,11.36,7.58,9.72,granite,0xcecab8);
  for(const s of both) {
    rail(m,0,s*5.55,10.42,9.72);
    m.frame(s*5.16,s===1?0:1.28,PI/2,()=>rail(m,0,0,s===1?11:8.41,9.72));
  }
  lantern(m);
}
