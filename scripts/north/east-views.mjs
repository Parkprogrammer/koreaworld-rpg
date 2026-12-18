// Two of the Eight Views of Kwandong. The cape follows OSM w1572297152.
// For Lake Samilpo we use the three inner rings of r3320339, with the
// pavilion on the northern skerry. Heights and individual stones are estimates.
import { PI, TAU, DEG, sin, cos, max, min, hypot, mix, TEX, tint } from './model-kit.mjs';

const sides=[-1,1], pine=0x304d3c, moss=0x61724a, granite=0xb5aa91;
const blue=0x295a58, green=0x467668, lacquer=0x9a4331, wood=0x63362b, gold=0xd4af6c;
const white=0xe8e7df, grey=0xaaa79c, iron=0x4e5456, tile=0x4b5051;
const point=([x,z],y)=>[x,y,z];
const shift=([x,y,z],h)=>[x,y+h,z];

function floor(m,x,z,w,d,b,y,c,cap=c) {
  m.box(x,z,w,d,b,y,c,0,1,1,cap);
  m.tread(x,z,w,d,y);
}

function steps(m,x,z,w,d,y,h,n,color=granite) {
  const count=m.near?n:3;
  for(let i=0;i<count;i++) {
    floor(m,x,z+(i+.5)*d/count,w,d/count,y-.15,y+h*(1-i/count),i%2?color:tint(color,.94));
  }
}

function juniper(m,x,z,y,r,k) {
  const c=tint(moss,.74+.21*cos(k*2.3));
  m.ring(x,z,r,r*.76,y-.34,r*.67,r*.47,y+r*.51,c,6);
  m.ring(x+r*.41,z-r*.24,r*.53,r*.51,y,r*.33,r*.29,y+r*.69,tint(c,1.22),6);
}

function windPine(m,x,y,z,h,lean) {
  const trunk=[x,y-.43,z], fork=[x-.16*lean,y+h*.46,z+.21], tip=[x+lean,y+h*.85,z];
  m.beam(trunk,fork,h*.071,wood,5);
  m.beam(fork,tip,h*.049,wood);
  const foliage=([u,v,w],r,c)=>{
    m.ring(u,w,r*.92,r*.78,v-.28*r,r*.54,r*.51,v+.3*r,c,m.near?7:5);
    if(m.near)m.ring(u,w,r*.88,r*.73,v-.24*r,r*.19,r*.1,v-.58*r,tint(c,.82),6,null);
  };
  foliage(tip,h*.412,pine);
  if(m.near)for(const s of sides) {
    const b=[x+s*h*.24,y+h*(.62+.07*s),z-.16*h*s];
    m.beam(fork,b,.155,0x544438);
    foliage(b,h*.34,s>0?0x425b3f:0x365440);
  }
}

// Stroke outlines on the two dark plaques. Both names run from right to left.
function nameplate(m,z,y,w,sea) {
  const marks={
    '亭':[[5,0,5,1],[1,1,9,1],[2,2,8,2,8,4,2,4,2,2],[1,6.4,1,5.2,9,5.2,9,6.4],
      [2.6,6.7,7.4,6.7],[5,6.7,5,10,3.6,9.8]],
    '仙':[[3,0,.4,4],[1.7,2.7,1.7,10],[6.5,1,6.5,8.4],[4,3.6,4,8.4,9,8.4,9,3.6]],
    '四':[[1,1,9,1,9,9,1,9,1,1],[4,1,4,4.7,2.2,7],[6,1,6,5.8,8.1,5.8]],
    '石':[[.6,1,9.5,1],[4,1,3,4,.5,7],[3,4.5,8.8,4.5,8.8,9.1,3,9.1,3,4.5]],
    '叢':[[1,1,2.4,2],[3.9,.1,3.9,2],[6.1,.1,6.1,2],[9,1,7.6,2],[.5,2,9.5,2],
      [3.3,2,4.3,3.5],[6.5,2,5.8,3.5],[1.6,3.5,8.5,3.5],[5,3.5,5,5],[.8,5,9.3,5],
      [1.2,6.3,4,6.3],[1.1,7.7,4,7.7],[1.8,5,1.8,9],[4.4,5,4.4,10],[.5,9.4,4.4,9],
      [5.7,6.3,8.7,6.3,7.4,8.2,5.6,9.8],[5.9,6.6,7.6,8.1,9.6,9.9]],
  };
  m.box(0,z,w,.17,y,y+.36*w,wood);
  m.box(0,z+.1,w*.95,.08,y+.018*w,y+.343*w,0x182829);
  if(!m.near)return;
  const q=w*.023;
  [...(sea?'亭石叢':'亭仙四')].forEach((letter,i)=>{
    const at=(x,v)=>[(i-1)*w*.297+(x-5)*q,y+w*.18+(5-v)*q,z+.176];
    for(const path of marks[letter])for(let k=2;k<path.length;k+=2) {
      const a=at(path[k-2],path[k-1]),b=at(path[k],path[k+1]);
      const dx=b[0]-a[0],dy=b[1]-a[1],r=.017/hypot(dx,dy);
      const side=([x,h,z],s)=>[x+dy*r*s,h-dx*r*s,z];
      m.face(side(a,-1),side(b,-1),side(b,1),side(a,1),gold);
    }
  });
}

// A tiled gable rises above four short hip slopes. A separate curved fascia
// exposes the painted rafters and the brackets over each bay.
function pavilionRoof(m,w,d,y,h) {
  const a=w/2,b=d/2, hip=a-.21*d;
  const courses=m.near?[0,.26,.48,.72,1]:[0,.48,1];
  for(const s of sides) {
    const front=(u,t)=>[u*(a+(hip-a)*min(t/.48,1)),y+h*(.32*t+.68*t*t+u**6*(.19-.12*t)),s*b*(1-t)];
    const end=(u,t)=>{
      const p=front(s,t);
      return [p[0],p[1]-.15*h*(1-u**4)*max(0,1-t/.48),u*b*(1-t)];
    };
    for(const side of [false,true]) {
      const edge=side?end:front, width=side?d:w, n=m.near?Math.ceil(width/.83):4;
      for(let i=0;i<n;i++) {
        const u=i*2/n-1,v=(i+1)*2/n-1;
        for(let j=1;j<courses.length;j++) {
          const l=courses[j-1],r=courses[j];
          if(side&&r>.48)break;
          const c=tint(tile,.97+.04*j+.03*(i%2));
          m.wall(edge(u,l),edge(v,l),edge(u,r),edge(v,r),c,m.near?TEX.tile:0,4,2);
        }
        const p=edge(u,0),q=edge(v,0);
        m.face(p,q,shift(q,-.22),shift(p,-.22),0x373c3e);
        if(!side&&s===1)m.beam(front(u,1),front(v,1),.28,0x897d70);
        if(!m.near)continue;
        const under=([x,r,z])=>[x*.68,r-.59,z*.68];
        m.face(shift(p,-.22),shift(q,-.22),under(q),under(p),0x253e37);
        for(const f of [.2,.73]) {
          const e=mix(p,q,f);
          m.beam(shift(e,-.24),under(e),.133,0xb09872);
        }
      }
    }
    const p=end(-1,.48),q=end(1,.48),r=front(s,1);
    m.tri(p,q,r,0x653a2e);
    m.beam(p,q,.13,green);
    for(const t of sides) {
      const line=u=>end(t,u);
      for(let i=1;i<courses.length;i++)m.beam(line(courses[i-1]),line(courses[i]),.21,0x68655d);
      if(m.near) {
        const e=line(0);
        m.beam(shift(e,-.08),[e[0]*1.018,e[1]+.29,e[2]*1.018],.17,tile);
      }
    }
  }
}

function balusters(m,len,y) {
  m.box(0,0,len,.15,y+.11,y+.23,lacquer);
  m.box(0,0,len,.14,y+.67,y+.79,wood);
  m.rect(0,0,len,.146,y+.78);
  if(!m.near)return;
  const n=Math.ceil(len/.94);
  for(let i=0;i<=n;i++) {
    const x=len*(i/n-.5);
    m.box(x,0,.113,.135,y+.03,y+.79,lacquer);
    m.box(x,0,.17,.19,y+.58,y+.67,0xc78b54);
  }
}

function pavilion(m,sea) {
  const w=sea?7.86:6.09,d=sea?6.3:3.76,x=w/2,z=d/2;
  const floorY=sea?.81:3.58,postTop=floorY+(sea?2.99:2.54);
  const base=sea?-.63:floorY-.37,beam=0x38695f;
  floor(m,0,0,w+.78,d+.8,base,floorY,sea?granite:wood,0xb09770);
  const cx=sea?0:-w/3, run=sea?2.02:4.36, foot=sea?0:1.34;
  steps(m,cx,z+.4,1.93,run,foot,floorY-foot,sea?5:13);
  for(const s of sides) {
    if(!sea) {
      const a=[cx+s*.94,floorY+.71,z+.37],b=[a[0],foot+.71,z+.37+run];
      m.beam(a,b,.115,wood);
      m.rect(a[0],(a[2]+b[2])/2,.13,run,floorY+.71);
      for(let k=0;k<=3;k++){
        const [x,y,z]=mix(a,b,k/3);
        m.box(x,z,.127,.127,y-.88,y+.1,wood);
      }
    }
    m.box(0,s*z,w+.81,.32,postTop,postTop+.28,beam);
    m.box(s*x,0,.32,d+.84,postTop,postTop+.28,beam);
    const face=(len,n)=>{
      if(!m.near)return;
      m.box(0,0,len+.63,.38,postTop+.28,postTop+.36,0x9c643d);
      for(let i=0;i<n;i++) {
        const mid=len*((i+.5)/n-.5), width=len/n-.37;
        m.box(mid,.16,width,.11,postTop+.04,postTop+.25,0x91a988);
        // A reused rosette from the Hamhung detail sheet.
        m.face([mid-.118,postTop+.025,.25],[mid+.118,postTop+.025,.25],
          [mid+.118,postTop+.267,.25],[mid-.118,postTop+.267,.25],white,TEX.clock,
          [[.65,.24],[.985,.24],[.985,.53],[.65,.53]]);
      }
    };
    m.frame(0,s*z,s===1?0:PI,()=>face(w,3));
    m.frame(s*x,0,-s*PI/2,()=>face(d,2));
    m.frame(s*(x+.12),0,s*PI/2,()=>balusters(m,d+.22,floorY));
    for(let i=0;i<3;i++) {
      if(s===1&&i===(sea?1:0))continue;
      m.frame((i-1)*w/3,s*(z+.12),0,()=>balusters(m,w/3,floorY));
    }
    for(const [u,v] of [[-x,s*z],[-x/3,s*z],[x/3,s*z],[x,s*z],[x*s,0]]) {
      const r=sea?.19:.157;
      if(!sea) {
        m.box(u,v,.39,.39,.21,base,granite);
        m.box(u,v,.52,.49,base-.29,base,grey);
      }
      m.box(u,v,.48,.48,floorY,floorY+.16,granite);
      m.ring(u,v,r,r,floorY+.16,.92*r,.92*r,postTop,lacquer,m.near?9:5,null);
      m.rect(u,v,.39,.39,postTop);
      if(m.near) {
        m.box(u,v,.47,.56,postTop-.17,postTop+.03,wood);
        m.box(u,v,.32,1.4,postTop+.01,postTop+.21,blue);
        m.box(u,v,.29,1.87,postTop+.21,postTop+.36,0x9d754e);
        m.box(u,v,.31,2.24,postTop+.36,postTop+.52,blue);
        m.box(u,v,1.25,.44,postTop+.34,postTop+.53,green);
      }
    }
  }
  m.box(0,0,w+.45,d+.5,postTop+.42,postTop+.88,0x3d493f);
  nameplate(m,z+.31,postTop-.37,sea?1.86:1.72,sea);
  pavilionRoof(m,sea?11.27:8.98,sea?10.33:6.37,postTop+.93,sea?3.11:2.08);
}

// Hexagonal and octagonal joints at the cape. Use a separate darker band
// around the water line and split each shaft into subtly leaning courses.
function basalt(m,x,z,r,top,k,lean=0) {
  const n=k%4?6:8, h=top+23;
  const colors=[0x79695e,0x75665d,0x8d7663,0x68635e,0x916f57,0x71645d,0x726d64];
  const stone=colors[k%colors.length];
  const rim=(i,f)=>{
    const a=TAU*(i/n+.2*sin(k)),q=r*(1+.063*cos(a*3+k)+.13*(1-f));
    return [x+q*cos(a)+lean*(1-f),-23+f*(h+.28*sin(a+k)),z+q*sin(a)+f*.13];
  };
  const rows=m.near?[-2.07/h,max(.024,1.05/h),1]:[-2.07/h,1];
  for(let i=0;i<n;i++) {
    const c=tint(stone,.88+.084*(i%4));
    for(let j=1;j<rows.length;j++) {
      const low=rows[j-1],high=rows[j];
      const a=rim(i,low),b=rim(i+1,low),d=rim(i,high),e=rim(i+1,high);
      if(m.near&&j>1) {
        m.face(a,b,e,d,c,TEX.stone,[[.01,0],[.11,0],[.11,.42],[.01,.42]]);
      } else m.face(a,b,e,d,m.near?tint(c,.64):c);
    }
    m.tri(rim(i,1),rim(i+1,1),[x,top+.09,z],tint(c,(k%8===0)?1.48:1.14));
  }
}

function coast(m) {
  // Local metres. Three-dimensional detail is concentrated in the central
  // reach around the pavilion. The return at +X forms the notch by the stacks.
  // The 10 m terrain mesh rolls into the sea. Retain the mapped changes
  // in direction, stepping the outermost joints seaward over that slope.
  const rim=[[-169,-16,-14.7],[-107,-11.7,-13.2],[-55.6,-11.9,-8.1],
    [-38,-13.42,-2.66],[-18,-18.46,-.53],[-5.3,-22.88,-.33],[9.2,-23.1,-.36],
    [15.6,-22.4,-.58],[17.6,-19.9,-1.18],[12.7,-16.6,-1.25],[11,-12.1,-.97],
    [13.3,-7.7,-.62],[21.5,-4.9,-.71],[48.4,-4.7,-1.22],[72.4,-3.41,-3.4],
    [99.6,-2.1,-5.87],[166.8,-4.26,-6.78],[213.8,-3.26,-8.65]];
  let seed=23;
  for(let i=1;i<rim.length;i++) {
    const [x,z,t]=rim[i-1],[u,v,h]=rim[i],l=hypot(u-x,v-z),dx=(u-x)/l,dz=(v-z)/l;
    const gap=(m.near?2.22:5.26)*(i<3||i>15?1.64:1);
    const n=Math.ceil(l/gap), radius=.81*l/n;
    for(let j=0;j<n;j++) {
      const f=(j+.5)/n, k=seed++, a=x+(u-x)*f,b=z+(v-z)*f,c=t+(h-t)*f;
      const crest=c+.39*sin(k*2.14)+.24*cos(k*4.51);
      basalt(m,a,b,radius,crest,k,.43*cos(k*1.79));
      if(m.near&&i>2&&i<16&&k%4!==2) {
        const r=radius*.8,off=1.55*radius;
        const low=crest-(k%4===1?12:3.8)-2.24*sin(k);
        basalt(m,a+dz*off,b-dx*off,r,max(-19.4,low),k+7,.62);
      }
      if(m.near&&j%3===0) {
        const q=2.8+.38*sin(k);
        m.ring(a+dz*q,b-dx*q,radius*1.85,radius*1.54,-25.1,radius*.68,radius*.84,
          -22.39+.31*cos(k),0x64564b,6);
      }
    }
    // Backfill behind the shafts masks the difference between the coast
    // survey and the coarser elevation grid. Keep the skyline irregular.
    const d=min(14.6,l*1.92);
    const a=[x,t-.8,z],b=[u,h-.8,v],q=[u-dz*d,h-2.36,v+dx*d],p=[x-dz*d,t-2.36,z+dx*d];
    m.face(a,b,q,p,0x696c4c);
    m.face(a,b,[u,-25,v],[x,-25,z],0x786456);
    m.face(p,q,[q[0],-24,q[2]],[p[0],-24,p[2]],0x655449);
  }
  // At the foot of the cliffs, blocks of basalt step into the surf.
  for(let i=0;i<43;i++) {
    const x=16.2+i*4.67,z=-13.67+2.53*sin(i*1.63);
    const h=max(-18.76,-9.83-.161*i+3.2*cos(i*.61));
    basalt(m,x,z,3.57,h,211+i,.93);
    if(m.near&&i%2)m.ring(x+1.42,z-3.22,3.4,4.3,-24.11,2,2.24,-21.27+sin(i),0x706253,6);
  }
  // Freestanding column groups, low broken plinths and fallen shafts.
  for(const [i,[x,z,r,h]] of [
    [19.95,-24.65,1.65,-6.52],[26.85,-28.7,1.76,-3.17],[33.22,-24.51,1.85,-4.06],
    [40.52,-21.28,1.48,-7.61],[51,-24.15,1.26,-10.94],[60.35,-21.82,1.92,-9.86],
    [-44.01,-20.36,2.01,-8.52],[-53.84,-19.34,1.63,-12.9],[-67.77,-19,2.29,-15.6],
  ].entries()) {
    basalt(m,x,z,r,h,110+i,.41);
    if(m.near)for(const s of sides)basalt(m,x+s*r,z+.3*r,r*.59,h-1.33+s*.83,128+i+s,-.32);
    m.ring(x,z,r*2.27,r*1.82,-25,r*1.45,r*1.34,-21.94,0x625650,7);
    if(m.near)m.beam([x-3.65,-22.74,z+.37],[x+3.84,-21.66,z+3.1],1.38,0x715d51,6);
  }
}

function redLight(m) {
  // OSM n14323899259, red lattice tower. Light plane absolute 39 m.
  const paint=0x984033, bright=0xc8563e;
  const leg=(x,z,y)=>[x*(2.42-.106*y),y,z*(2.42-.106*y)];
  for(const x of sides)for(const z of sides) {
    m.box(2.38*x,2.38*z,1.02,1.02,-1.08,.52,grey);
    m.rect(2.38*x,2.38*z,1.02,1.02,.52);
    m.beam(leg(x,z,.41),leg(x,z,14.52),.24,paint);
    m.rect(2.28*x,2.28*z,.41,.41,5.2);
    for(let k=0;k<5;k++) {
      const a=.52+k*2.79,b=a+2.79;
      const p=leg(x,z,a),q=x===z?leg(-x,z,b):leg(x,-z,b);
      m.beam(p,q,.124,bright);
      if(m.near) {
        m.beam(x===z?leg(-x,z,a):leg(x,-z,a),leg(x,z,b),.112,paint);
        m.beam(x===z?leg(-x,z,a):leg(x,-z,a),p,.134,paint);
      }
    }
  }
  if(m.near) {
    for(const x of sides)m.box(x*.34,0,.086,.085,.09,14.32,iron);
    for(let i=0;i<31;i++)m.box(0,0,.73,.082,.3+i*.45,.39+i*.45,iron);
    m.rect(0,0,.69,.14,14.4);
  }
  m.box(0,0,3.63,3.63,14.24,14.6,paint);
  for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
    m.box(0,1.73,3.54,.09,15.53,15.64,bright);
    for(const x of [-1.72,0])m.box(x,1.73,.11,.11,14.56,15.64,bright);
  });
  m.disc(0,0,.77,14.6,15.64,bright,10);
  m.disc(0,0,.61,15.6,16.4,0xffefc2,10);
  m.ring(0,0,.84,.84,16.36,.25,.25,16.78,paint,10);
}

export function chongsok(m) {
  coast(m);
  m.frame(0,0,92.78*DEG,()=>pavilion(m,true));
  // Shallow rock shelf beside the cliff from the western viewing point to
  // the entry steps. The sea side is left open as in the coastal views.
  floor(m,-17.67,-.71,28.44,5.12,-.96,.018,0x8b8169,0xa09878);
  floor(m,-21,-7.67,20.8,10.58,-4.28,-.035,0x746b59,0x8a8a62);
  floor(m,-.43,-12.75,21.32,10.65,-4.33,-.076,0x736c58,0x868862);
  floor(m,.25,-18.9,15.52,3.58,-4.56,-.12,0x706550,0x81825d);
  for(const [x,z,h,r] of [[-30.5,3.29,4.4,1.25],[-17,11.5,6.72,-1.12],[-10,-8.6,3.71,-1.24],
    [9.5,-9.7,5.83,-.85],[11.21,-6.4,3.84,1.24],[12.45,12.27,4.5,1.67],
    [27.6,17.43,5.83,-.64],[58,21.7,6.55,1.1]])windPine(m,x,-.17,z,h,r);
  if(m.near) {
    for(let i=0;i<12;i++)juniper(m,-21+i*2.92,15.5+2.75*sin(2.31*i),-.09,1.82+.35*cos(i),i);
    // Coarse grass, rounded rubble and low shrubs along the outer lip.
    for(const [i,[x,z]] of [[-25,3.21],[-22,3.2],[-16,4.17],[-12,3.77],
      [-15.61,-11.66],[-8.84,-14.26],[-5.12,-17.32],[8.61,-11.6],[10.12,-8.6],
      [9.67,-6.26],[10.84,3.11],[17.66,8.2],[26,14.17],[36.1,16.58]].entries()) {
      juniper(m,x,z,-.09,1.55+.47*sin(i*4.22),i);
      m.ring(x+1.25,z+.42,1.1,.76,-.28,.57,.43,.47+.14*sin(i*5),0x72675d,6);
    }
  }
  m.frame(43.79,13.91,0,()=>redLight(m));
}

// The weathered granite of Samilpo has rounded shoulders in contrast to
// the column joints at Tongchon. Vary the shoulder and tilt of every ledge.
function graniteRock(m,x,z,w,d,h,c,phase=0) {
  const n=m.near?10:6;
  const rows=m.near?[[1.08,-.64],[1,.13*h],[.81,.7*h],[.47,.94*h]]:[[1,-.58],[.67,.83*h]];
  const rim=(i,[r,y])=>{
    const a=i*TAU/n+phase, f=r*(1+.095*sin(3*a+phase))*.5;
    return [x+w*(cos(a)*f+.13*(1-r)),y+h*.056*cos(2*a+phase),z+d*(sin(a)*f+.09*(1-r))];
  };
  for(let i=0;i<n;i++) {
    const color=tint(c,.99+.058*sin(i*2.27+phase));
    for(let j=1;j<rows.length;j++) {
      const a=rows[j-1],b=rows[j], top=j===rows.length-1;
      m.face(rim(i,a),rim(i+1,a),rim(i+1,b),rim(i,b),tint(color,top?1.03:j===1?.67:.92));
    }
    const row=rows[rows.length-1];
    m.tri(rim(i,row),rim(i+1,row),[x+w*.095,h,z+d*.07],tint(color,1.09));
  }
}

function pavilionRock(m) {
  graniteRock(m,2.4,-2.75,16.5,15.6,1.99,0xbeb297,1);
  graniteRock(m,8.53,-2.6,8.77,12.71,3.83,0xc1b394,.4);
  graniteRock(m,6.37,-8.43,12.83,11.85,3.67,0xcfc2ac,1.51);
  graniteRock(m,7.19,3.71,8.64,8.52,2.79,0xb8ab93,2);
  graniteRock(m,-.31,1.86,9.6,9,1.15,granite,.91);
  graniteRock(m,-6.6,8.47,12,11.77,1.27,0xb5ad93,1.71);
  graniteRock(m,-2.6,8.18,8.94,8.6,1.31,0xcabb99,2);
  graniteRock(m,-9.47,12.64,7.6,5.72,.81,0xc6bca8,.1);
  graniteRock(m,-6.71,3.53,3.89,5.7,1.71,0xb1a78e,1.46);
  graniteRock(m,4.76,8.49,5.21,4.28,2.14,0xb4ae9a,.36);
  // Approach from the exposed southwest slab. The steps in the left bay
  // and the railing opening follow the November 2018 close views.
  m.frame(-4.54,6.91,-34.2*DEG,()=>{
    floor(m,0,0,13.2,2.95,.33,1.34,0xac9f8c,0xc5b89e);
    for(const s of sides)m.ring(0,s*1.42,6.52,.83,.26,5.73,.58,1.32,0xc5b89e,9);
  });
  floor(m,-.22,4.33,3.54,2.11,.49,1.34,0xb8ac94,0xc5b89e);
  m.frame(1.8,-3.08,0,()=>pavilion(m,false));
  // Two low stone notice boards beside the landing.
  m.frame(-4.34,3.41,-.44,()=>{
    for(const s of sides) {
      m.box(s*.47,0,.83,.18,.47,2.46,0xcac7b9);
      m.box(s*.47,.1,.62,.05,2.09,2.18,0x92938b);
    }
    m.rect(0,0,1.85,.21,2.46);
  });
  if(m.near)for(let i=0;i<7;i++) {
    const x=9.6+i*.61,z=3.52+sin(i);
    graniteRock(m,x,z,2.91,2.38,.83+.31*sin(i),0xaca48f,i*.71);
    m.beam([x,.64,z],[x+.39,1.91+.36*sin(i),z-.39],.084,wood);
    m.beam([x+.19,1.23,z-.19],[x-.32,1.81,z+.11],.061,wood);
  }
}

function lakeIslets(m) {
  // Bare rock w245610628 and the south-facing granite ledges of Waudo
  // w211559585. Existing shoreline and trees remain on the larger island.
  graniteRock(m,-33.4,138.1,9.73,19.44,2.73,granite,.8);
  graniteRock(m,-29.91,141.25,6.27,10.36,1.32,0xbeb196);
  windPine(m,-33.49,2.23,137.31,4.78,1.21);
  const shore=[[46.6,275],[41.1,292],[46.8,307.8],[59.1,316.2],[73.3,319.9],
    [85.6,310.6],[87.5,289.2],[80.9,276.2],[81.8,255.8]];
  for(let i=0;i<shore.length;i++) {
    const [x,z]=shore[i], h=4.8+1.23*cos(i*2.28);
    graniteRock(m,x,z,15.7,20.53,h,i%2?0x948d7e:0xb7aa95,i*.29);
    if(m.near)windPine(m,x+.54,h-.51,z,6.97+1.4*sin(i),1.65*cos(i));
  }
  for(let i=0;i<13;i++) {
    const x=64.2+12.42*sin(i*3.92),z=213+7.42*i;
    const c=tint(pine,1+.16*cos(i));
    const y=8.35+2.41*sin(i*2.43);
    m.ring(x,z,13.43,11.2,.38,8.25,8.69,y,c,7);
    m.ring(x,z,10.72,9.6,y-1.7,3.51,4.91,y+3.87,tint(c,1.21),7);
  }
}

// Danphung pavilion. The bright headland on the May 2026 52SDH scene
// fixes the approximate position. Curved balcony on piles, aqua roof and
// stepped bathing shore follow photographs from 2014 and 2018.
function lakesideHouse(m) {
  const aqua=0x539994, trim=0xc2d4ce;
  const at=(i,r,y)=>{
    const a=PI*(i/16-.5);
    return [r*sin(a),y,.14+r*cos(a)];
  };
  // The terrace facing the lake is open underneath.
  m.box(0,-8.3,16.41,16.4,1.41,11.74,white,TEX.office,3.54,3.57);
  m.rect(0,-8.3,16.41,16.4,11.74);
  m.box(-2.6,-9.3,13.62,14.29,11.7,12.08,white);
  const hip=[[-9.4,-2.1],[4.2,-2.1],[4.2,-16.46],[-9.4,-16.46]];
  for(let i=0;i<4;i++)m.tri(point(hip[i],12.07),point(hip[(i+1)%4],12.07),[-2.6,13.41,-9.27],aqua,TEX.tile);
  for(const x of [-6.82,-4.61,4.88,6.98]){
    m.box(x,.17,.43,.97,3.91,12.56,white);
    if(m.near)m.box(x,.66,.138,.22,4.1,12.61,trim);
  }
  m.box(-5.71,.16,1.93,.41,4.1,12.62,0xd8d7c9);
  if(m.near)for(let j=0;j<5;j++) {
    const y=6.02+1.12*j;
    m.beam([-6.18,y,.53],[-5.29,y+.78,.53],.096,0xb59069);
    m.beam([-5.29,y+.78,.53],[-5.94,y+.98,.53],.12,0xd4be8e);
  }
  m.box(-2.64,.04,1.48,.38,8.1,10.05,0x916d43);
  m.box(-2.64,.18,2.65,1.41,10.32,10.47,white);
  for(const s of sides) {
    m.box(8.34*s,-8.34,1.87,16.22,3.42,3.81,white);
    m.box(9.14*s,-8.34,.11,16.13,4.39,4.53,white);
    m.rect(s*9.14,-8.33,.14,16.12,4.53,3.72);
    if(m.near)for(let k=0;k<13;k++)m.box(s*9.14,-.83-k*1.21,.12,.13,3.8,4.45,white);
  }
  const n=m.near?16:8,stride=16/n;
  for(let i=0;i<n;i++) {
    const a=i*stride,b=(i+1)*stride;
    for(const y of [3.8,7.66]) {
      const r=y>5?8.3:9.15;
      m.face(at(a,r,y-.33),at(b,r,y-.33),at(b,r,y),at(a,r,y),white);
      m.tri([0,y,0],at(a,r,y),at(b,r,y),grey);
      m.tri([0,y-.33,0],at(a,r,y-.33),at(b,r,y-.33),0x8b8c85);
      m.beam(at(a,r,y+.72),at(b,r,y+.72),.111,y>5?aqua:white);
      m.beam(at(a,r,y),at(a,r,y+.73),.11,white);
      if(m.near)m.beam(at(a,r,y+.16),at(b,r,y+.16),.18,white);
    }
    m.wall(at(a,5.78,3.81),at(b,5.78,3.81),at(a,5.78,7.38),at(b,5.78,7.38),0xa6b4b9,TEX.glass,1,1);
    m.beam(at(a,5.85,3.77),at(a,5.85,7.39),.132,white);
    if(i%2===0) {
      const [x,,z]=at(a,7.19,0);
      m.disc(x,z,.24,-.54,3.52,grey,7);
      m.rect(x,z,.47,.47,3.52);
    }
  }
  m.block(Array.from({length:n+1},(_,i)=>{
    const [x,,z]=at(i*stride,9.15,0);return [x,z];
  }),7.74,3.47);
  // Access from the low southern wing, with the sea steps to its east.
  floor(m,-16.8,-8,16.71,16.3,-.38,1.9,granite,0xc7b79f);
  steps(m,-17.5,.15,14.86,5.37,.16,1.74,10,0xb6aea0);
  m.box(-17,-13.43,10.91,5.76,1.86,4.93,white,TEX.office,2.1,2.95);
  m.rect(-17,-13.43,10.91,5.76,4.93);
  m.box(-17,-13.43,11.52,6.42,4.92,5.21,white,0,1,1,trim);
  m.box(-16.58,-10.47,1.45,.13,1.9,4.32,0x906c4b);
  m.box(-16.58,-10.37,.095,.14,1.9,4.39,white);
  graniteRock(m,-12.6,7.5,5.1,4.28,.92,granite,.31);
  if(m.near) {
    windPine(m,-14.8,1.91,-20.82,7.68,.91);
    windPine(m,15.51,1.9,-14.21,8.66,-1.61);
    for(let i=0;i<5;i++)juniper(m,12.38+i*1.12,-9.82+sin(i*2),1.9,1.44,i);
  }
}

function redBridge(m) {
  const y=8.79, span=42.59, steel=0xb74732, dark=0x84382b;
  floor(m,0,0,span+7.5,2.25,y-.34,y,dark,0x8a705b);
  if(m.near)for(let i=-25;i<=25;i++)m.box(i*.94,0,.072,2.25,y,y+.027,0x6b5340);
  for(const s of sides) {
    const z=s*1.07;
    m.box(0,z,span+7.68,.102,y+.98,y+1.1,steel);
    m.box(0,z,span+7.68,.074,y+.48,y+.57,steel);
    m.box(0,z,span+7.56,.124,y-.4,y+.13,steel);
    m.rect(0,z,span+7.7,.126,y+1.08);
    if(m.near)for(let k=-16;k<=16;k++)m.box(k*1.52,z,.095,.093,y,y+1.11,steel);
    const x=span*.495*s;
    m.box(x,0,1.71,2.67,y-2.07,y-.19,grey);
    // Granite shoulders frame the two abutments. Preserve the narrow gap
    // below the timber deck and leave the sightline along it clear.
    if(m.near)for(const j of sides) {
      const a=s*24.5,b=j*5.82;
      m.ring(a,b,4.66,3.71,y-5.21,2.7,2.12,y+.43,granite,7);
      windPine(m,a,y+.42,b,9.52+s*j*1.35,-j*1.37);
      windPine(m,a+s*3.87,y-.18,b+j,8.75-j*.91,s*.83);
      juniper(m,a-1.08*s,b-j*2.16,y-.08,1.8,j*s);
    }
    for(const j of sides)m.box(x,j*1.11,.19,.18,y-.33,y+1.83,dark);
    m.beam([-x,y+1.79,z],[x,y+1.79,z],.064,iron);
    if(m.near)for(let i=-6;i<=6;i++) {
      const u=i*3.1;
      m.beam([u-1.54,y-.36,z],[u+1.55,y-1.17,z],.093,steel);
      m.beam([u+1.55,y-1.17,z],[u+1.55,y-.33,z],.093,dark);
    }
  }
}

export function sason(m) {
  // Rotate back into map coordinates inside the diagonal packing frame.
  // This keeps the southern footbridge within the 2 cm vertex grid.
  m.frame(0,0,36*DEG,()=>{
    pavilionRock(m);
    lakeIslets(m);
    m.frame(-146.02,322.28,-PI/2,()=>lakesideHouse(m));
    m.frame(18.96,674.26,28.66*DEG,()=>redBridge(m));
  });
}
