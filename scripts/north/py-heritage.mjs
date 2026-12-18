// Pyongyang fortress and riverside halls. All dimensions in metres.
// The measured spans in the Encyclopedia of Korean Culture are column to
// column. The OSM footprints also include eaves, stair walls or terraces.
// +z faces the river at the east gates and pavilions. Both faces are built.
import { PI, abs, cos, max, min, mix, round, sin, TEX, tint } from './model-kit.mjs';

const sides=[-1,1], tile=0x54595c, cap=0x41494e, plaster=0xe4dfd0;
const stoneGrey=0xafa797, granite=0xe4dbca, ochre=0xba874d, lacquer=0x923a30, wood=0x6f3b2d;
const green=0x296255, pine=0x224b45, mint=0x719677, ink=0x312e2a;
const lift=([x,y,z],dy)=>[x,y+dy,z];
const liftZ=([x,y,z],dz)=>[x,y,z+dz];
const range=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const bays=(span,n)=>{
  if(n===3)return [-.5,-.204,.204,.5].map(x=>x*span);
  if(n===5)return [-.5,-.32,-.137,.137,.32,.5].map(x=>x*span);
  return range(n+1,i=>(i/n-.5)*span);
};
function perimeter(m,fn) {
  for(let k=0;k<4;k++)m.frame(0,0,k*PI/2,()=>fn(k));
}
// Subimages of the regional tower cell, in 256px artwork coordinates.
function patch(x,y,w,h) {
  const u=x=>(x-2.304)/251.392, v=y=>1-u(y);
  return [[u(x),v(y+h)],[u(x+w),v(y+h)],[u(x+w),v(y)],[u(x),v(y)]];
}
const flowers=patch(3,162,250,38), eaves=patch(3,203,250,31), rafters=patch(3,237,250,16);
function board(m,index,z,y,w,h,x=0) {
  if(!m.near)return;
  m.box(x,z,w+.12,.13,y-.06,y+h+.06,0x896638);
  m.face([x-w/2,y,z+.112],[x+w/2,y,z+.112],[x+w/2,y+h,z+.112],[x-w/2,y+h,z+.112],
    0xffffff,TEX.tower,patch(4+128*(index%2),3+40*(index>>1),120,34));
}
function decorated(m,x,z,w,y,h) {
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],0xffffff,TEX.tower,flowers);
}

// Hip-and-gable (paljak) roof. A lower skirt turns around all four sides.
// Above the hips only the two long pitches run to the ridge. For a tower
// the skirt ends in a real opening between the two sets of columns.
function roof(m,width,depth,base,rise,opening,gate=false) {
  const X=width/2,Z=depth/2,k=opening?1:.46;
  const A=opening?opening[0]/2:X-min(X*.47,Z*.63), B=opening?opening[1]/2:Z*(1-k);
  const upsweep=min(.82,Z*.134), thick=m.near ? .23 : .31;
  const level=t=>base+rise*(.43*t+.57*t*t);
  const curl=t=>upsweep*(1-.63*t);
  const extent=(r,a,t)=>r+(a-r)*min(1,t/k);
  const edge=(side,u,t)=>{
    const a=extent(X,A,t), b=opening?extent(Z,B,t):Z*(1-t);
    const y=level(t)+curl(t)*abs(u)**3;
    return side?[a,y,b*u]:[a*u,y,b];
  };
  const ridge=(a,b,w)=>{
    m.beam(lift(a,w*.39),lift(b,w*.39),w,plaster);
    if(m.near)m.beam(lift(a,w*.96),lift(b,w*.96),w*.52,cap);
  };
  const hip=m.near?[0,k*.48,k]:[0,k];
  const strips=span=>m.near?2*Math.ceil(span/4):4;
  perimeter(m,j=>{
    const side=j%2, span=side?depth:width;
    const n=strips(span);
    const levels=side||opening?hip:[...hip,...(m.near?[.74]:[]),1];
    // Each tile strip has its own UVs. Adjacent strips share exact edges.
    // Local +z faces outward after the turn for all four pitches.
    const at=(u,t)=>{
      const [x,y,z]=edge(side,u,t);
      return side?[-z,y,x]:[x,y,z];
    };
    for(let i=0;i<n;i++){
      const u=i*2/n-1,v=(i+1)*2/n-1;
      for(let p=1;p<levels.length;p++){
        const t=levels[p-1],r=levels[p];
        const a=at(u,t),b=at(v,t),c=at(v,r),d=at(u,r);
        m.face(a,b,c,d,tile,TEX.tile);
        if(m.near)m.face(...[a,b,c,d].map(q=>lift(q,-thick)),0xcdc3ab,TEX.tower,rafters);
        if(p===1) {
          m.face(lift(a,-thick),lift(b,-thick),b,a,m.near?0xffffff:green,TEX.tower,eaves);
          if(m.near){
            // Projecting flying rafters beneath the painted drip edge.
            for(const f of [.25,.75])m.beam(lift(mix(a,b,f),-.27),lift(mix(d,c,f),-.29),.115,green);
          }
        }
        if(opening && m.near && p===levels.length-1)m.face(d,c,lift(c,-thick),lift(d,-thick),pine);
      }
    }
    if(side)return;
    for(const s of sides){
      for(let i=1;i<hip.length;i++)ridge(at(s,hip[i-1]),at(s,hip[i]),m.near ? .25 : .34);
      if(!m.near)continue;
      const a=at(s,0);
      m.beam(lift(a,.04),[a[0]+s*.13,a[1]+.42,a[2]+.13],.16,cap);
      if(opening)continue;
      // Boarded gable ends, principal rafters and a central king post.
      const peak=at(s,1), half=strips(depth)/2;
      for(let i=0;i<half;i++){
        const a=edge(1,i/half,k),b=edge(1,(i+1)/half,k);
        a[0]*=s;b[0]*=s;
        m.face(lift(a,-thick),lift(b,-thick),b,a,wood);
      }
      const foot=[s*A,level(k),0], panel=mix(foot,peak,.46);
      for(const [t,r] of [[k,.74],[.74,1]]){
        const a=at(s,t),b=at(s,r);
        m.tri(panel,a,b,0x87382d);
        m.beam(lift(a,-.09),lift(b,-.09),.18,ochre);
        ridge(a,b,.23);
      }
      for(let i=0;i<half;i++){
        const a=edge(1,i/half,k),b=edge(1,(i+1)/half,k);
        a[0]*=s;b[0]*=s;
        m.tri(panel,a,b,0x87382d);
      }
      if(!j)m.beam(lift(foot,-.12),peak,.18,pine);
      // Narrow slats follow the curve of the two hip returns.
      for(const u of [.23,.46,.69]){
        const t=1-u*(1-k),x=s*(A+(gate?.018:.044)),z=u*B;
        m.beam([x,level(k)+curl(k)*u**3,z],[x,level(t)+curl(t)-.04,z],.076,wood);
      }
      m.beam(lift(foot,.27),lift(at(s,k),.06),.14,mint);
    }
  });
  if(opening)return;
  // White mortar and dark coping. The tips turn up beyond the gable.
  const n=m.near?8:4;
  for(let i=0;i<n;i++)ridge(edge(0,2*i/n-1,1),edge(0,2*(i+1)/n-1,1),.34);
  for(const s of sides){
    const [x,y]=edge(0,s,1);
    if(!m.near)m.beam([x,y,0],[x+s*.11,y+.62,0],.27,cap);
    else {
      // A stepped ceramic finial with the lip curling back over the ridge.
      const path=[[-.12,.13,.09],[-.13,.46,.13],[-.22,.66,.06],[-.35,.78,-.17]];
      for(let i=1;i<path.length;i++){
        const [u,a,v]=path[i-1],[p,b,q]=path[i];
        for(const t of sides)m.face([x+s*u,y+a,t*.115],[x+s*v,y+a,t*.115],[x+s*q,y+b,t*.115],[x+s*p,y+b,t*.115],cap);
        for(const [l,r] of [[u,p],[v,q]])m.face([x+s*l,y+a,-.115],[x+s*l,y+a,.115],[x+s*r,y+b,.115],[x+s*r,y+b,-.115],tile);
      }
      m.beam([x+s*.06,y+.18,0],[x-s*.05,y+.67,0],.079,tile);
      m.face([x-s*.35,y+.78,-.115],[x-s*.35,y+.78,.115],[x-s*.17,y+.78,.115],[x-s*.17,y+.78,-.115],tile);
    }
  }
}

// Diminishing shafts and the pronounced entasis on the river pavilion.
function column(m,x,z,y,h,r,shoe,bulge,upper=false) {
  if(!m.near)return m.ring(x,z,r,r,y,r*.9,r*.9,h,lacquer,5,null);
  const q=r*1.27,b=y+shoe;
  m.ring(x,z,q,q,y,q*.97,q*.97,b,upper?wood:granite,8);
  if(bulge){
    const mid=b+(h-b)*.35;
    m.ring(x,z,r*.86,r*.86,b,r,r,mid,lacquer,10,null);
    m.ring(x,z,r,r,mid,r*.8,r*.8,h,lacquer,10,null);
  } else m.ring(x,z,r,r,b,r*.83,r*.83,h,lacquer,10,null);
  m.rect(x,z,q*1.7,q*1.7,h,y>.6?y-.08:undefined);
}

function hall(m,w,d,y,eave,{nx=3,nz=2,r=.22,shoe=.26,bulge=false,tower=false,upper=false,gate=tower}={}) {
  const xs=bays(w,nx),zs=bays(d,nz), beam=eave-(tower?1.36:1.11);
  for(const x of xs)for(const z of zs){
    const corner=abs(x)===w/2&&abs(z)===d/2;
    if(abs(x)!==w/2&&abs(z)!==d/2)continue;
    column(m,x,z,y,beam+.28,r*(corner?1.09:1),shoe,bulge,upper);
    if(m.near)m.box(x,z,r*2.2,r*2.2,beam-.03,beam+(upper?.551:.47),pine);
  }
  perimeter(m,j=>{
    const span=j%2?d:w, as=j%2?zs:xs, z=(j%2?w:d)/2;
    m.box(0,z,span+.36,.29,beam,beam+.39,green);
    if(!m.near){
      if(upper)m.face([-span/2,y,z],[span/2,y,z],[span/2,beam,z],[-span/2,beam,z],0x744134);
      return;
    }
    m.box(0,z+.18,span+.86,.29,eave-.51,eave-.28,pine);
    for(let i=1;i<as.length;i++){
      const a=as[i-1],b=as[i],x=(a+b)/2;
      const emboss=tower?.193:gate?.172:.16;
      decorated(m,x,z+emboss,b-a,beam+.02,.35);
      decorated(m,x,z-emboss,b-a,beam+.02,.35);
      // Evenly spaced intercolumnar brackets are a property of both large gates.
      if(tower){
        const count=max(2,round((b-a)/1.45));
        for(let k=1;k<count;k++){
          const u=a+(b-a)*k/count;
          m.beam([u,beam+.36,z],[u,eave-.29,z+.5],.17,green);
          m.box(u,z+.23,.52,.3,beam+.46,beam+.58,mint);
        }
      }
    }
    for(const x of as){
      m.beam([x,beam+.21,z-.23],[x,eave-.19,z+.85],gate?.189:.22,green);
      const over=upper?.216:.17;
      m.beam([x-.48,beam+.35,z+over],[x+.48,beam+.35,z+over],.14,mint);
      m.box(x,z+.48,.72,.23,eave-(gate?.563:.53),eave-.39,ochre);
      m.box(x,z+.7,gate?.297:.26,.3,eave-.42,eave-.22,lacquer);
      for(const s of sides)m.beam([x,beam+.27,z+.15],[x+s*.38,eave-.3,z+.22],.1,pine);
    }
    if(upper) {
      // Horizontal outer screens between the shorter upper posts.
      m.box(0,z,span,.061,y,beam-.042,0x744134);
      for(let i=1;i<as.length;i++){
        const x=(as[i-1]+as[i])/2;
        m.box(x,z+.07,as[i]-as[i-1]-.24,.06,beam-.52,beam-.06,0x504c42);
        for(let n=-2;n<=2;n++)m.box(x+n*.28,z+.11,.06,.05,beam-.52,beam-.04,0xb29169);
      }
    }
  });
  // Exposed transverse ties, longitudinal purlins and open king-post trusses.
  if(m.near&&!tower){
    for(const x of xs){
      m.box(x,0,.24,d+.42,beam+.36,beam+.66,wood);
      // The shorter truss on an end post sits beneath the side hip.
      const top=abs(x)===w/2?eave-.15:eave+.68;
      m.beam([x,beam+.63,0],[x,top,0],gate?.286:.26,green);
      for(const s of sides)m.beam([x,beam+.48,s*d*.36],[x,top,0],.16,ochre);
    }
    for(const s of sides)m.box(0,s*d*.25,w*.79,.16,eave+.06,eave+.23,pine);
  }
}
function stairs(m,w,run,y,h,n,timber=false) {
  const d=run/n,step=(h-y)/n;
  for(let i=0;i<n;i++){
    const a=h-i*step, z=i*d, f=z+d, l=-w/2, r=w/2;
    m.face([l,a,f],[r,a,f],[r,a,z],[l,a,z],timber?(i%2?0x996c46:0x825b3d):(i%2?0xc9c5b9:0xc1bdb4));
    m.face([l,a-step,f],[r,a-step,f],[r,a,f],[l,a,f],timber?wood:0xa59e90);
    m.tread(0,z+d/2,w,d,a);
    for(const s of sides)m.face([r*s,y-.24,z],[r*s,y-.24,f],[r*s,a,f],[r*s,a,z],timber?wood:0x999383);
  }
}
function parapet(m,w,y,d=.45,pierced=true){
  const n=max(2,round(w/1.82)),p=w/n;
  m.rect(0,0,w,d,y+1.07,y-.12);
  if(!m.near||!pierced){
    m.box(0,0,w,d,y,y+.94,0xcfc4a9,TEX.stone,.31,.16);
    m.box(0,0,w+.06,d+.08,y+.94,y+1.07,plaster);
    return;
  }
  // Leave the firing apertures open through the full thickness of the wall.
  m.box(0,0,w,d,y,y+.44,0xcfc4a9,TEX.stone,.31,.15);
  for(let i=0;i<=n;i++){
    const a=max(-w/2,p*(i-(n+1)/2)+.17),b=min(w/2,p*(i-(n-1)/2)-.17);
    m.box((a+b)/2,0,b-a,d,y+.44,y+.72,0xcfc4a9,TEX.stone,.31,.14);
  }
  for(let i=0;i<n;i++){
    const x=p*(i-(n-1)/2);
    m.box(x,0,p,d,y+.72,y+.88,0xcfc4a9,TEX.stone,.31,.16);
    m.box(x,0,p-.21,d+.04,y+.88,y+1.09,0xdbcdb7,TEX.stone,.31,.16);
    m.box(x,0,p-.14,d+.13,y+1.09,y+1.21,plaster);
  }
}

// Stagger the smaller, weathered blocks beside the north gates.
// The dark backing shows through the shallow bevels as mortar joints.
function repairs(m,side,z,r,w,h) {
  const left=r+.012,right=w/2-.023,step=(h+.163)/11;
  m.face([side*left,-.201,z+.026],[side*right,-.201,z+.026],
    [side*right,h-.067,z+.026],[side*left,h-.067,z+.026],0x827968);
  for(let j=0;j<11;j++) {
    const y=-.246+j*step,k=y+step-.024,n=j%2?5:4;
    const joint=i=>left+(right-left)*i/n+(i&&i<n?.118*sin(i*11+j*15+side):0);
    for(let i=0;i<n;i++){
      const f=sin(i*28+j*11+side*8),v=z+.085+f*.019;
      const a=side*(joint(i)+.014),b=side*(joint(i+1)-.014);
      const c=tint(j<2?0xb2a58e:0xc2b9a7,.985+.119*cos(i*14+j*26+side));
      m.face([a,y+.052,v],[b,y+.052,v],[b,k,v],[a,k,v],c);
      m.face([a,y,z+.022],[b,y,z+.022],[b,y+.052,v],[a,y+.052,v],tint(c,.79));
      if(v>z+.086)m.face([a,k,v],[b,k,v],[b,k,z+.021],[a,k,z+.021],tint(c,1.08));
    }
  }
}

function gateRoad(m,x,z,w,d,y,color) {
  const a=x-w/2,b=x+w/2,p=z-d/2,q=z+d/2;
  m.box(x,z,w,d,-.62,y-.047,0xa99e8a);
  m.wall([a,y,q],[b,y,q],[a,y,p],[b,y,p],color,TEX.paving,w/.563,d/.392);
  for(const v of [p,q])m.face([a,y,v],[b,y,v],[b,y-.047,v],[a,y-.047,v],0xb5ad98);
  m.tread(x,z,w,d,y);
}

// Empty central passage. The intrados, radiating wedge stones and the
// squared front of the granite pier are separate surfaces.
function arch(m,w,d,h,r,clear,color,{hinges=true,depth=0,rise=0}={}){
  const spring=clear-r, n=m.near?16:8, t=r*.221;
  const point=(i,r0,z)=>[r0*cos(PI*i/n),spring+r0*sin(PI*i/n),z];
  for(const s of sides){
    const width=w/2-r;
    m.box(s*(r+width/2),0,width,d,-1,m.near?h-.074:h,color,TEX.stone,m.near ? .91 : 1.8,m.near ? .44 : 1);
    m.tread(s*(r+width/2),0,width,d,h);
  }
  // Only the two piers meet the ground. Their caps lead onto the vault.
  if(depth){
    m.loft(0,0,2*r+.06,depth,h+rise,clear-.19);
    for(const s of sides)m.loft(0,s*(d+depth)/4,2*r+.06,(d-depth)/2+.038,h,clear-.19);
  }else m.loft(0,0,2*r+.06,d,h,clear-.19);
  if(m.near){
    const x=w/2,z=d/2;
    m.wall([-x,h,z],[x,h,z],[-x,h,-z],[x,h,-z],0xbeb6a6,TEX.paving,w/.859,d/.594);
    for(const s of sides){
      m.face([s*x,h,z],[s*x,h,-z],[s*(x+.036),h-.074,-z],[s*(x+.036),h-.074,z],granite);
      m.face([-x,h,s*z],[x,h,s*z],[x,h-.074,s*z],[-x,h-.074,s*z],granite);
    }
  }else m.face([-r,h,d/2],[r,h,d/2],[r,h,-d/2],[-r,h,-d/2],0xbeb6a6);
  for(let i=0;i<n;i++){
    const a=point(i,r,d/2),b=point(i+1,r,d/2);
    m.wall(b,a,point(i+1,r,-d/2),point(i,r,-d/2),tint(color,.699+.042*cos(i*8)),TEX.stone,1,d/.88);
    if(m.near)for(const z of [-d*.358,0,d*.358]){
      const ring=r-.035;
      m.face(point(i,ring,z-.048),point(i+1,ring,z-.048),point(i+1,ring,z+.048),point(i,ring,z+.048),tint(color,.528));
    }
  }
  for(const s of sides)m.frame(0,0,s>0?0:PI,()=>{
    const z=d/2;
    for(let i=0;i<n;i++){
      const a=point(i,r,z),b=point(i+1,r,z);
      const uv=([x,y])=>[(x+r)/(2*r),(y-spring)/(h-spring)];
      const top=m.near?h-.074:h;
      const corners=[a,b,[b[0],top,z],[a[0],top,z]];
      m.face(...corners,color,TEX.stone,corners.map(uv));
      if(!m.near)continue;
      const block=tint(color,.83+.045*(i%4));
      const l=i+.057,k=i+1-.057;
      const left=point(l,r,z+.086),right=point(k,r,z+.086);
      const q=point(l,r+t,z+.086),u=point(k,r+t,z+.086);
      const e=point(i,r+t,z),f=point(i+1,r+t,z);
      m.face(left,right,u,q,block);
      m.face(left,a,b,right,tint(block,.72));
      m.face(q,u,f,e,tint(block,.92));
      m.face(left,q,e,a,tint(block,.49));
      m.face(u,right,b,f,tint(block,.54));
    }
    if(!m.near)return;
    for(const f of sides){
      m.box(f*(r+t*.5-.022),z,t+.044,.133,-.12,spring,tint(color,.88),TEX.stone,t,.67);
      if(!hinges)repairs(m,f,z,r+t,w,h);
    }
  });
  if(!m.near)return;
  for(const s of sides){
    // A narrow impost over each jamb carries the first wedge stone.
    m.box(s*(r+.081),0,.308,d+.247,spring-.13,spring+.073,tint(color,.798));
    m.box(s*(r+.117),0,.398,d+.207,.053,.346,tint(color,.67),TEX.stone,.52,.36);
  }
  if(!hinges)return;
  // Turn the hinged planks against the reveals, preserving a clear path.
  for(const s of sides)m.frame(s*(r-.1),d/2-r*.83,s*PI/2,()=>{
    const width=r*.97;
    m.box(0,0,width,.12,.12,spring+.37,0x84392e);
    m.rect(0,0,width,.16,spring+.37);
    for(const y of [.32,spring*.58,spring+.17]){
      m.box(0,.089,width-.055,.08,y,y+.116,ink);
      for(const k of [-.4,-.2,0,.2,.4])m.box(k*width,.13,.067,.06,y+.025,y+.095,ochre);
    }
    for(const k of [-.3,-.1,.1,.3])m.box(k*width,.084,.038,.051,.12,spring+.37,wood);
  });
}


// The two side doors are shown open to follow the surviving flights.
// The modern street photographs also show these doors shut.
function wing(m,d,h,run,door,brace,row) {
  const half=d/2, stair=2.04, landing=.74;
  for(const s of sides){
    const x=half*s,l=s*stair/2;
    m.face([l,h,0],[x,h,0],[x,-.08,run],[l,-.08,run],0x748641);
    // Horizontal stone courses continue up the diagonal cheek wall.
    const courses=m.near?3:1;
    m.face([x,-.86,run],[x,-.86,0],[x,0,0],[x,0,run],granite);
    for(let i=0;i<courses;i++) {
      const u=1-i/courses,v=1-(i+1)/courses;
      const a=h*(1-u),b=h*(1-v);
      const pts=[[x,a,0],[x,a,run*u],[x,b,run*v],[x,b,0]];
      const uv=[[0,0],[u,0],[v,.87],[0,.87]];
      if(v)m.face(...pts,granite,TEX.stone,uv);
      else m.tri(pts[0],pts[1],pts[2],granite,TEX.stone,uv);
    }
    m.beam([x,h,.02],[x,0,run],.16,0xd1c6af);
    if(m.near)m.beam([l,h,landing],[l,0,run],.15,0xc4bcac);
    m.rect((l+x)/2,run/2,half-stair/2,run,h);
  }
  if(!m.near){
    m.face([-1,h,0],[1,h,0],[1,0,run],[-1,0,run],0xb0ab9d);
    for(const s of sides){
      m.face([s*1.182,h,0],[s*1.182,h,-1.15],[s*1.182,h+2.225,-1.15],[s*1.182,h+2.225,0],door);
      m.face([-1.52,h+2.21,s*.76],[1.52,h+2.21,s*.76],[1.52,h+2.66,0],[-1.52,h+2.66,0],tile);
    }
    return;
  }
  m.box(0,landing/2,stair,landing,h-.48,h,granite);
  m.tread(0,landing/2,stair,landing,h);
  m.frame(0,landing,0,()=>stairs(m,stair,run-landing,0,h,Math.ceil(h/.15)));
// Hinge both leaves inward, keeping the landing and step noses clear.
  m.box(0,0,2.36,.273,h+2.125,h+2.292,wood);
  m.box(0,0,2.23,.19,h,h+.068,ochre);
  m.tread(0,0,2.23,.19,h+.068);
  for(const s of sides){
    m.box(1.19*s,0,.212,.34,h,h+2.26,wood);
    m.rect(1.19*s,0,.218,.374,h+2.288,h-.09);
    m.frame(s*.987,-.574,s*PI/2,()=>{
      m.box(0,0,1.097,.127,h+.075,h+2.119,door);
      m.rect(0,0,1.109,.234,h+2.155,h-.072);
      for(const x of [-.343,-.122,.122,.343])m.box(x,.079,.039,.052,h+.11,h+2.093,wood);
      for(const dy of [.235,1.823]) {
        m.box(0,.103,1.022,.087,h+dy,h+dy+.13,tint(door,.72));
        for(const x of [-.456,.456])m.box(x,.146,.061,.062,h+dy+.022,h+dy+.092,ink);
      }
      const u=-s*.439;
      m.box(u,.096,.149,.073,h+.911,h+1.115,ink);
      m.box(u,.144,.044,.069,h+.942,h+1.082,ochre);
    });
    m.face([-1.52,h+2.21,s*.76],[1.52,h+2.21,s*.76],[1.52,h+2.66,0],[-1.52,h+2.66,0],tile,TEX.tile);
    m.beam([-1.52,h+2.17,s*.76],[1.52,h+2.17,s*.76],.13,pine);
    for(let i=-5;i<=5;i++) {
      const x=i*.268;
      m.beam([x,h+2.132,s*.748],[x,h+2.555,0],.089,pine);
    }
    m.beam([1.17*s,h+2.115,-.19],[row*s,h+2.436,-brace],.092,wood);
  }
  m.beam([-1.65,h+2.65,0],[1.65,h+2.65,0],.16,plaster);
}

function balustrade(m,w,y,wide=false) {
  m.box(0,0,w,wide?.086:.13,y,y+.47,wood);
  m.box(0,0,w,.1,y+.76,y+.84,ochre);
  m.rect(0,0,w,.16,y+.84,y-.06);
  if(!m.near)return;
  const n=round(w/.76);
  for(let i=0;i<=n;i++){
    const x=w*(i/n-.5);
    m.beam([x,y-(wide?.019:.07),0],[x,y+.86,0],wide?.17:.106,lacquer);
    m.box(x,0,wide?.221:.14,wide?.234:.18,y+.66,y+.74,ochre);
    if(i<n) {
      const u=x+w/(2*n);
      for(const s of sides){
        const diamond=(r,z,c)=>m.face([u-r,y+.28,z],[u,y+.28-.4*r,z],[u+r,y+.28,z],[u,y+.28+.4*r,z],c);
        diamond(.24,s*.086,ochre);
        diamond(.18,s*.11,ink);
      }
    }
  }
}

// NMK A183-002-011 shows the high central maru at Taedong with
// opposed flights. A078-009-028 shows the framed floor at Potong.
// Separate lofts avoid raising the portal's road to the height of either deck.
function maru(m,w,d,h,rise,lanes,r){
  const y=h+rise,x=w/2,z=d/2;
  // Solid strips over the piers meet the raised span over the portal.
  if(x>r)for(const s of sides)m.tread(s*(x+r)/2,0,x-r,d,y);
  m.box(0,0,w,d,max(y-.29,h-.037),m.near?y-.052:y,wood);
  if(!m.near)return;
  const rows=round(d/.329);
  for(let i=0;i<=lanes;i++){
    const a=i*(w-.1)/lanes-x+.05;
    m.box(a,0,.103,d-.211,y-.061,y,0x653c28);
    if(i===lanes)continue;
    const left=a+.059,right=a+(w-.1)/lanes-.06;
    for(let j=0;j<rows;j++){
      const b=(d-.2)*j/rows-z+.11,c=b+(d-.2)/rows-.022;
      const col=tint(0x9b7655,.968+.079*cos(5*i+13*j));
      m.face([left,y,c],[right,y,c],[right,y,b],[left,y,b],col);
    }
  }
  for(const s of sides){
    m.box(0,s*(z-.05),w-.117,.105,y-.061,y,wood);
    m.box(s*x,0,.081,d-.156,y-min(.257,rise),y-.037,lacquer);
    if(rise<.3)continue;
    if(rise<1){
      m.box(s*(x+.152),0,.335,d-.18,h-.022,h+.156,granite);
      m.tread(s*(x+.152),0,.335,d-.18,h+.156);
      continue;
    }
    m.frame(s*x,0,-s*PI/2,()=>{
      stairs(m,1.511,2.19,h,y,8,true);
      for(const a of sides){
        m.beam([a*.814,y-.073,-.013],[a*.814,h+.112,2.211],.156,wood);
        m.rect(a*.827,1.08,.145,2.168,y+.186,h-.089);
      }
    });
    // The bearer and short sleepers keep the sides of the high deck open.
    m.box(s*(x-.203),0,.264,d+.043,y-.436,y-.286,wood);
    m.box(0,s*(z-.203),w,.291,y-.487,y-.294,lacquer);
    for(const a of sides)for(const f of [.257,.451]){
      m.box(s*(x-.234),a*d*f,.238,.263,h,y-.361,wood);
    }
  }
}

// The shorter upper posts stand over painted tie beams. Leave the centre
// open all the way to the ridge. There is no additional walkable storey.
function upperTies(m,W,D,U,V,e,f){
  for(const s of sides) {
    m.frame(0,0,s>0?0:PI,()=>{
      m.box(0,V/2,W+.203,.353,e-.937,e-.459,pine);
      decorated(m,0,V/2-.201,W-.271,e-.911,.324);
      for(const x of [-U/2,-U*.204,U*.204,U/2]){
        m.box(x,V/2,.485,.478,e-.572,e-.388,ochre);
        m.beam([x,e-.84,V/2-.84],[x,e-.373,V/2-.17],.151,green);
      }
      m.box(0,V*.281,U+.127,.276,f-.778,f-.544,pine);
    });
  }
  for(const x of [-U/2,-U*.204,U*.204,U/2]){
    m.box(x,0,.29,D+.211,e-.764,e-.426,wood);
    m.box(x,0,.278,V+.478,f-.971,f-.685,green);
    if(abs(x)<U/2)for(const s of sides)m.beam([x,f-.724,s*V*.33],[x,f+.914,0],.193,wood);
  }
}

// AKS E0014241 and E0023582. The second set of posts is carried by the
// first floor's tie beams. Taedong has a much higher central deck.
function mainGate(m,east) {
  const w=east?24.4:19.6,d=east?13.7:11.8,h=east?6.5:6.16;
  const W=east?15.9:14.8,D=east?10.34:9.15;
  const U=east?12.26:10.5,V=east?6.76:5.6;
  const e=east?11.69:10.54,f=east?15.08:13.78;
  const run=east?8.98:8.55;
  const r=east?2.08:2.2,rise=east?1.5:.331;
  arch(m,w,d,h,r,east?4.64:4.55,east?0xeedfc6:granite,{depth:D,rise});
  for(const s of sides){
    m.frame(s*w/2,0,-s*PI/2,()=>{
      wing(m,d-.98,h,run,east?0x624034:0x8a302c,(w-W)/2,D*.204);
      if(east)for(const f of sides)m.frame(f*(d/4+.6),-.27,0,()=>parapet(m,d/2-1.26,h,.38,false));
    });
    m.frame(0,0,s>0?0:PI,()=>{
      if(east){
        m.frame(0,d/2-.39,0,()=>parapet(m,w-.35,h,.51,s>0));
        if(s>0)board(m,2,d/2+.08,5.23,1.67,.48);
        board(m,2,D/2+.48,e-1.45,2.88,1.02);
        board(m,s>0?0:1,V/2+.43,f-1.41,2.44,.9);
        m.frame(0,D/2-.083,0,()=>balustrade(m,W*.408-.124,h+1.5,true));
      }else {
        m.box(0,d/2-.18,w-.08,.38,h-.021,h+.34,plaster);
        m.rect(0,d/2-.18,w-.08,.38,h+.658,h-.07);
      }
    });
    if(m.near)for(const z of [-1.94,1.94])column(m,s*W*.204,z,h,f-.9,.3,.28);
  }
  maru(m,W*.408,D,h,rise,east?4:5,r);
  if(m.near)upperTies(m,W,D,U,V,e,f);
  hall(m,W,D,h,e,{nz:3,r:.32,tower:true});
  hall(m,U,V,e-.48,f,{nz:2,r:.23,tower:true,upper:true,shoe:.16});
  roof(m,east?22.9:21.1,east?16.4:14.62,e,1.16,[U-.13,V-.13]);
  roof(m,east?19.1:16.9,east?12.5:10.56,f,east?2.83:2.37,null,true);
  if(!m.near)return;
  // Continuous paving through the opening. A clear route across both
  // approaches is retained even where planting borders the stonework.
  gateRoad(m,0,0,3.7,d+10,.045,east?0xd5ad98:0xc1b9a7);
  for(const s of sides){
    m.box(s*1.99,0,.27,d+10,-.14,.045,0x8d9f95);
    if(east){
      const x=s*7.95,z=d/2+1.48;
      m.box(x,z,2.1,.62,.39,.52,granite);
      for(const u of sides)m.box(x+u*.74,z,.21,.45,-.08,.39,0xaea99c);
      m.rect(x,z,2.1,.62,.52);
    }
  }
}
export function taedong(m) {
  // This existing site's angle is measured along the passage.
  m.frame(0,0,-PI/2,()=>mainGate(m,true));
}
export function potong(m) {
  mainGate(m,false);
  if(m.near)potongGarden(m);
  else for(const s of sides){
    distantPine(m,s*8.74,7.46,-.16);
    for(const t of sides)m.box(s*8.546,t*7.91,10.96,1.557,-.14,.824,0x4d6438);
  }
}

function distantPine(m,x,z,h){
  m.beam([x,h,z],[x+.1,h+4.292,z],.278,0x644e34);
  m.ring(x,z,1.593,.738,h+2.422,2.192,1.34,h+3.911,0x355c38,6);
  m.ring(x,z,1.47,.93,h+3.825,.713,.445,h+5.372,0x476c37,5);
}
function crown(m,x,z,base,w,d,h,c){
  // Slight variation in the silhouette avoids identical clipped spheres.
  const outline=range(7,i=>{
    const a=i*2*PI/7+.5*x, t=1+.117*sin(x+z+i*11);
    return [w*cos(a)*t,d*sin(a)*t];
  });
  const point=(i,f,y)=>[x+f*outline[i][0],base+h*y,z+f*outline[i][1]];
  for(let i=0;i<7;i++){
    const j=(i+1)%7,k=tint(c,1+.047*cos(3*i+x));
    m.tri([x,base,z],point(i,1,.29),point(j,1,.29),tint(k,.77));
    m.face(point(i,1,.29),point(j,1,.29),point(j,.74,.79),point(i,.74,.79),k);
    m.tri(point(i,.74,.79),point(j,.74,.79),[x,base+h,z],tint(k,1.18));
  }
}

// The inner approach meets the bank beside the right-hand pier. The
// retaining wall splays away from the gateway, leaving both paths clear.
function stoneBank(m,inner,h){
  const z0=inner?3.13:3.41;
  const edge=[
    [4.018,z0,h-.559,inner?9.06:9.66,h-.319],
    [4.38,4.81,2.813,9.766,3.352],
    [4.919,6.74,1.389,10.225,1.813],
    [5.704,8.955,.741,10.71,.861],
  ];
  if(!inner) {
    // Turn into the shoulder of the bastion.
    m.box(7.731,2.322,3.766,2.184,-1.11,h-.315,0xb1a48c,TEX.stone,.576,.29,0x6a753b);
    m.rect(7.731,2.322,3.766,2.184,h-.315);
  }
  for(let i=1;i<edge.length;i++){
    const [a,z,p,b,q]=edge[i-1],[c,v,k,d,l]=edge[i];
    m.face([a,p,z],[b,q,z],[d,l,v],[c,k,v],i===1?0x687639:0x718046);
    m.wall([a,-1,z],[c,-1,v],[a,p,z],[c,k,v],0xb4a890,TEX.stone,5,8);
    m.wall([b,-1,z],[d,-1,v],[b,q,z],[d,l,v],0x9c977b,TEX.stone,5,8);
    m.block([[a,z],[b,z],[d,v],[c,v]],q);
    if(m.near)m.beam([a,p+.014,z],[c,k+.014,v],.155,0xb6aa96);
  }
  const [a,z,p,b,q]=edge.at(-1);
  m.wall([a,-1,z],[b,-1,z],[a,p,z],[b,q,z],0xb9ac95,TEX.stone,8,4);
  const x=inner?8.079:8.76;
  if(!m.near){
    distantPine(m,x,5.36,2.708);
    if(inner)m.box(-6.634,3.63,5.184,1.213,-.224,2.017,0x668130);
    return;
  }
  // Branches lean away from the eaves of the two small pavilions.
  const trunk=[[x,2.23,5.26],[x+.283,4.41,5.301],[x+.125,6.02,5.489],[x+.314,7.181,5.299]];
  for(let i=1;i<trunk.length;i++)m.beam(trunk[i-1],trunk[i],.303-.052*i,0x5d4632,5);
  for(let i=0;i<5;i++){
    const u=x+.141+1.18*cos(3*i+.14),v=5.384+.814*sin(4.14*i),y=5.097+i*.53;
    m.beam(trunk[i>>1],[u,y+.41,v],.113,0x694e37);
    crown(m,u,v,y,1.326,.969,1.249,0x375934);
  }
  crown(m,x+.42,5.197,7.026,1.312,.874,1.199,0x4b6639);
for(const [u,v,y,r,k] of [[5.72,7.58,.771,.797,0x48662e],[7.36,6.93,1.122,.954,0x657937],
    [6.52,6.33,1.356,.651,0x51662d],[8.19,5.95,1.897,.911,0x405c30],[8.88,6.24,1.644,.642,0x75813d]]){
    crown(m,u,v,y,r,r*.81,r*1.612,k);
  }
  if(inner){
    m.face([-9.021,-.013,z0+.053],[-5.349,-.013,z0+.053],[-5.349,h-.041,z0+.053],[-9.021,h-.041,z0+.053],0xffffff,TEX.ivy);
    for(let i=0;i<4;i++){
      const x=-8.44+i*1.16,r=.941+.113*sin(i*8),v=3.611+.163*sin(2.37*i);
      m.beam([x,-.311,3.79],[x+.155,1.378,3.461],.121,wood,5);
      crown(m,x,v,-.23,r,.714,1.883+.52*cos(i*6),0x4a6431);
      crown(m,x+.113,v+.173,.927,r*.911,.653,1.52+.37*sin(i*8),0x66702b);
      for(let j=0;j<3;j++){
        const y=1.343+.492*cos(i+j*2);
        crown(m,x+.352*(j-1),v+.462,y,.487,.419,.984+.254*sin(i+j*1.72),j===1?0xc4a523:0x9f9022);
      }
      m.rect(x,3.632,1.171,1.27,1.686);
    }
  }
}

// The low wall at Hyonmu has round stone coping. Chilsong retains a
// taller, square parapet, interrupted on the side over the outer approach.
function coping(m,w,y,tall){
  if(tall)return parapet(m,w,y,.365,false);
  const a=w/2,h=y+.412;
  m.rect(0,0,w,.403,h+.303,y-.069);
  m.box(0,0,w-.047,.278,y-.048,h,0xbcb2a0,TEX.stone,.496,.188);
  if(!m.near)return m.box(0,0,w,.435,h,h+.172,granite);
  const p=(x,t)=>[x,h+.193*sin(t),.223*cos(t)];
  for(let j=0;j<5;j++) {
    const t=PI*j/5,u=PI*(j+1)/5;
    m.wall(p(a,t),p(-a,t),p(a,u),p(-a,u),0xcfc4ae,TEX.stone,w/.83);
    for(const x of [-a,a])m.tri([x,h,0],p(x,t),p(x,u),granite);
  }
}

// Curved west return of Chilsong, visible on the survey A075-006-005
// and the repair plan A075-006-016. The stone courses widen at the foot.
function roundReturn(m,h,z) {
  const x=-5.99,r=3.07,n=m.near?12:6;
  const a=(i,k,y)=>[x-k*cos(i*PI/n),y,z-k*sin(i*PI/n)];
  const ring=[];
  for(let i=0;i<n;i++){
    const p=a(i,r,h),q=a(i+1,r,h),b=a(i,r+.32,-1.03),c=a(i+1,r+.32,-1.03);
    m.wall(b,c,p,q,tint(0xb6a58d,1+.059*cos(i*12)),TEX.stone,2,19);
    m.tri([x,h,z],p,q,0xaea18b);
    if(m.near&&i>=1&&i<5){
      const u=(i-1)/4;
      m.face(a(i,r+.28,.64),a(i+1,r+.28,.64),a(i+1,r+.048,h-.089),a(i,r+.048,h-.089),
        0xffffff,TEX.ivy,[[u,0],[u+.25,0],[u+.25,1],[u,1]]);
    }
    ring.push([b[0],b[2]]);
    if(i===n-1)ring.push([c[0],c[2]]);
    const dx=q[0]-p[0],dz=q[2]-p[2],d=Math.hypot(dx,dz);
    const len=z-(p[2]+q[2])/2;
    m.tread((p[0]+q[0])/2,z-len/2,dx,len,h);
    m.frame((p[0]+q[0])/2+dz*.141/d,(p[2]+q[2])/2-dx*.141/d,Math.atan2(dz,dx),()=>{
      const k=h+(i%2?.762:.995);
      m.box(0,0,d+.034,.36,h,k,0xb1a48d,TEX.stone,.448,.201);
      m.rect(0,0,d+.047,.403,h+.962,h-.11);
      if(m.near)m.box(0,0,d,.411,k,k+.085,granite);
    });
  }
  m.block(ring,h);
}

// The measured plan shows the short side flight east of Chilsong.
// Approximate the hillside above the cut with a sloping path leading
// to those four steps. Keep the ground-level arch and the approach clear.
function ridgePath(m,h){
  const w=1.966,flight=1.36,run=9.87,base=1.077,top=h-.692;
  const end=flight+run,r=w/2;
  if(m.near){
    stairs(m,w,flight,top,h,4);
    m.box(0,flight/2,w,flight,-.273,top-.148,0x9c9582);
    m.face([-r,top,flight],[r,top,flight],[r,top-.162,flight],[-r,top-.162,flight],granite);
    // Short contact patches follow the continuous pitch, with no rendered
    // risers along the path itself.
    for(let i=0;i<22;i++){
      const u=i/21;
      m.tread(0,flight+(i+.5)*run/22,w,run/22,top+(base-top)*u);
    }
  }else m.face([-r,h,0],[r,h,0],[r,top,flight],[-r,top,flight],granite);
  m.wall([-r,base,end],[r,base,end],[-r,top,flight],[r,top,flight],0xb0a28c,TEX.paving,w/.771,run/.681);
  m.face([-r,base,end],[r,base,end],[r,.707,end],[-r,.707,end],0x9b886e);
  for(const s of sides){
    const u=s*r,v=s>0?r+.792:-r-2.255;
    const stations=[[0,h],[flight,top],[end,base]];
    for(let i=1;i<stations.length;i++){
      const [z,y]=stations[i-1],[b,a]=stations[i];
      const c=s>0?y-.184:max(0,y-2.03),f=s>0?a-.184:max(.917,a-2.03);
      m.face([u,y,z],[v,c,z],[v,f,b],[u,a,b],s>0?0x79834f:0x67783d);
      m.wall([v,-.737,z],[v,-.737,b],[v,c,z],[v,f,b],0xb0a287,TEX.stone,(b-z)/.509,11);
      const parts=i===1?1:6;
      for(let j=0;j<parts;j++)m.rect((u+v)/2,z+(b-z)*(j+.5)/parts,abs(u-v),(b-z)/parts,y+(a-y)*j/parts+.079);
      if(m.near)m.beam([u,y+.048,z],[u,a+.048,b],.13,0xada699);
    }
    if(s>0)m.beam([v,top-.138,flight],[v,base-.144,end],.184,granite);
  }
}

// South face of Hyonmu. A single stair rises to the gap in the west
// parapet. The earth shoulders and drainage channel flank the treads.
function parkStair(m,h){
  const low=-.674,run=8.65,w=1.824;
  if(m.near)stairs(m,w,run,low,h,28);
  else m.face([-w/2,h,0],[w/2,h,0],[w/2,low,run],[-w/2,low,run],stoneGrey);
  for(const s of sides){
    const a=s*w/2,b=s>0?1.699:-2.084,c=s>0?2.084:-3.023;
    m.face([a,h,0],[b,h-.236,0],[c,low,run],[a,low,run],s>0?0x998360:0x738045);
    m.wall([b,-2.02,0],[c,-2.02,run],[b,h-.236,0],[c,low,run],0xb1a391,TEX.stone,13,17);
    for(let j=0;j<8;j++){
      const z=j*run/8,q=z+run/8;
      m.block([[a,z],[a,q],[b+(c-b)*(j+1)/8,q],[b+(c-b)*j/8,z]],h+(low-h)*j/8+.068);
    }
    if(!m.near)continue;
    m.beam([a,h+.042,0],[a,low+.068,run],.147,0xbbaf98);
    m.beam([b,h-.106,0],[c,low+.096,run],.158,0xb5aa92);
    m.box(a,run,.227,.303,low-.193,low+.207,granite);
    if(s>0){
      m.beam([1.154,h-.052,0],[1.194,low+.013,run],.178,0x645749);
      m.beam([1.278,h+.029,0],[1.315,low+.044,run],.115,stoneGrey);
    }
  }
}
function hillRoad(m,inner,d){
  const p=(x,z,w,l,y)=>gateRoad(m,x,z,w,l,y,0xcec4af);
  if(inner)return p(0,0,2.72,d+3,.048);
  // The south paving descends more on the west side of the path.
  p(0,0,2.72,d,.048);
  p(0,-3.785,2.72,.75,-.032);
  p(0,-4.535,2.72,.75,-.106);
  p(0,3.885,2.72,.95,-.018);
  p(-.68,4.635,1.36,.55,-.208);
  p(.68,4.635,1.36,.55,-.119);
}

function leafBrackets(m,w,d,h){
  // Three superimposed floral blocks above the transverse tie, and
  // triangular brackets under the beam ends (AKS E0058497).
  for(const s of sides){
    const x=s*w*.204;
    for(let i=0;i<3;i++){
      const y=h+3.089+i*.239,l=.923-i*.179;
      m.box(x,0,l,.336,y,y+.223,i===1?ochre:green);
      for(const f of sides)decorated(m,x,.196*f,l-.031,y+.009,.192);
    }
    for(const f of sides)m.frame(0,0,f>0?0:PI,()=>{
      for(const u of [x,s*w/2]){
        const y=h+2.359,z=d/2;
        const p=[u,y-.294,z-.034],a=[u,y+.104,z-.835],b=[u,y+.146,z+.097];
        for(const side of sides)m.tri(...[p,a,b].map(([x,y,z])=>[x+side*.098,y,z]),0x5c805e);
        m.beam(p,a,.153,lacquer);
        m.beam([u-.103,y-.069,z-.227],[u+.103,y-.069,z-.227],.114,ochre,6);
      }
    });
  }
}

function northGate(m,inner){
  const w=inner?10.6:11.8,d=inner?6.26:6.82,h=inner?4.88:4.74;
  const width=inner?7.38:8.24,depth=inner?4.36:3.55;
  const r=inner?1.52:1.6,rise=inner?.141:0;
  arch(m,w,d,h,r,inner?3.67:3.52,0xcac4b2,{hinges:false,depth:inner?depth:0,rise});
  if(m.near)hillRoad(m,inner,d);
  stoneBank(m,inner,h);
  for(const s of sides){
    const u=s*(w/2+1.88),len=inner?d:5.76,v=inner?0:-len/2+1.31;
    m.box(u,v,3.76,len,-1.83,h,0xc4bba8,TEX.stone,.593,.311,0xb2a594);
    m.tread(u,v,3.76,len,h);
    m.frame(u+s*1.68,v,PI/2,()=>coping(m,len-.79,h,inner));
    if(inner){
      m.frame(u,d/2-.178,0,()=>coping(m,3.73,h,true));
      if(s<0)roundReturn(m,h,-d/2);
      else {
        m.frame(6.823,-d/2,PI,()=>ridgePath(m,h));
        m.frame(8.436,-d/2+.172,0,()=>coping(m,1.152,h,false));
      }
    }else{
      m.frame(u,v-len/2+.183,0,()=>coping(m,3.751,h,false));
      m.frame(s*(w/2-.181),2.175,PI/2,()=>coping(m,1.774,h,false));
      if(s<0)m.frame(-7.684,1.31,0,()=>parkStair(m,h));
      else m.frame(u,1.132,0,()=>coping(m,3.71,h,false));
    }
  }
  m.frame(0,d/2-.183,0,()=>coping(m,w-.03,h,inner));
  if(inner){
    m.frame(1.19,-d/2+.178,0,()=>parapet(m,w-2.424,h,.363,true));
    maru(m,width*.408,depth,h,rise,3,r);
    if(m.near)leafBrackets(m,width,depth,h);
  }else m.frame(0,-d/2+.186,0,()=>coping(m,w-.047,h,false));
  hall(m,width,depth,h,h+3.48,{gate:true,nz:inner?2:1,r:.189,shoe:inner?.16:.085});
  roof(m,inner?11.36:12.52,inner?7.61:8.3,h+3.48,1.5,null,true);
}

export function chilsong(m) { northGate(m,true); }
export function hyonmu(m) { northGate(m,false); }


// The tiled floors at Pubyok are dressed stone, unlike the timber deck
// upriver. AKS E0071268 records 14.58 by 7.68 and wider central bays.
export function pubyok(m) {
  const h=.42;
  m.box(0,0,17.54,11.52,-3,.25,0xd2c9b5,TEX.stone,.76,.32);
  m.box(0,0,17.8,11.8,.25,h,granite);
  m.tread(0,0,17.8,11.8,h);
  for(const s of sides)m.frame(5.93*s,-5.9,PI,()=>stairs(m,2.56,1.23,0,h,3));
  if(m.near){
    const z=5.86,w=8.86;
    m.wall([-w,h+.02,z],[w,h+.02,z],[-w,h+.02,-z],[w,h+.02,-z],granite,TEX.paving,19,16);
    m.frame(0,0,PI,()=>board(m,6,3.28,2.87,2.02,.66));
  }
  hall(m,14.58,7.68,h,4.63,{nx:5,nz:3,bulge:true,r:.265,shoe:.24});
  roof(m,20.2,12.76,4.63,2.37);
}

// The upper court is level with the uphill trail. Only the downhill part
// of the retaining wall emerges from the ridge. The parapets leave an
// opening to the south at Ulmil and to the west at Choesung.
function watch(m,ulmil) {
  const w=ulmil?12.66:13.6,d=ulmil?11.76:10.84;
  const bottom=ulmil?-10.46:-12.1,h=.54;
  const gate=ulmil?0:1;
  perimeter(m,j=>{
    const l=(j%2?d:w)/2,r=(j%2?w:d)/2;
    const flare=ulmil ? .52 : .68;
    m.wall([-l-flare,bottom,r+flare],[l+flare,bottom,r+flare],[-l,h-.25,r],[l,h-.25,r],
      ulmil?0xbfb39a:0xd3c9b6,TEX.stone,l*(m.near?3.4:1.3),-bottom*(m.near?3:1.5));
    if(j!==gate)m.frame(0,r-.2,0,()=>parapet(m,2*l-.35,h,.41,ulmil));
    else {
      if(!ulmil)for(const s of sides)m.frame(s*(l+1.66)/2,r-.2,0,()=>parapet(m,l-1.66,h,.41,false));
      m.frame(0,r,0,()=>stairs(m,ulmil?5.46:3.32,1.64,0,h,4));
    }
  });
  m.box(0,0,w,d,h-.26,h,granite);
  m.tread(0,0,w,d,h);
  const width=ulmil?7.68:7.36,depth=ulmil?5.1:4.67;
  hall(m,width,depth,h,4.56,{shoe:ulmil ? .91 : .26});
  roof(m,ulmil?11.57:12.4,ulmil?10.28:9.1,4.56,ulmil?1.8:1.64);
  m.frame(0,0,ulmil?0:PI,()=>board(m,ulmil?3:4,depth/2+.44,3.13,2.26,.76));
}
export function ulmil(m) { watch(m,true); }
export function choesung(m) { watch(m,false); }

// Bell and yoke after AKS E0060010. The 2.54m includes the suspension
// loop. Its three cast bands sit below a row of stylised cloud bosses.
function bell(m) {
  const bronze=0x867456, edge=0xa18a62, dark=0x5b4d38;
  const profile=[[.75,.815],[.87,.802],[1.94,.762],[2.43,.712],[2.76,.608],[2.91,.389],[2.97,.155]];
  for(let i=1;i<profile.length;i++){
    const [y,r]=profile[i-1],[t,q]=profile[i];
    m.ring(0,0,r,r,y,q,q,t,bronze,m.near?24:10,null);
  }
  m.box(0,0,.36,5.36,3.29,3.61,pine);
  if(!m.near)return;
  for(const s of sides){
    m.ring(s*.55,0,.16,.16,.23,.2,.2,.75,wood,10);
    // Curved loop cast at the crown, with two hooked heads.
    const path=[[0,3.39,0],[s*.17,3.28,0],[s*.115,3.13,.08],[s*.243,3.05,.11],[s*.19,2.93,0]];
    for(let i=1;i<path.length;i++)m.beam(path[i-1],path[i],.1,dark,6);
    m.beam(path[2],[s*.24,3.21,.08],.07,edge);
  }
  for(const [r,y] of [[.822,.79],[.8,1.17],[.79,1.52],[.784,1.89],[.781,1.95],[.78,2.01],[.696,2.57]]){
    m.ring(0,0,r,r,y,r,r,y+.033,edge,24,null);
  }
  for(let i=0;i<8;i++)m.frame(0,0,PI*i/4,()=>{
    m.face([-.17,2.26,.756],[0,2.18,.765],[.17,2.26,.756],[0,2.34,.755],dark);
    for(const s of sides)m.beam([s*.12,2.21,.753],[s*.26,2.3,.7],.052,edge);
    m.beam([-.09,2.26,.761],[.09,2.26,.761],.052,edge);
    // Cast trigrams, with a gap in each broken stroke.
    for(let k=0;k<3;k++){
      const y=2.046+k*.053,z=.771-.007*k;
      for(const [a,b] of (i&(1<<k))?[[-.121,.121]]:[[-.121,-.029],[.029,.121]]){
        m.face([a,y,z],[b,y,z],[b,y+.031,z],[a,y+.031,z],dark);
      }
    }
  });
}

// The metal bell remains visible through individual pointed bars from
// either side. The red fence is closed, the paved perimeter is walkable.
export function pyBell(m) {
  const w=6.29,d=5.22;
  m.box(0,0,7.17,6.39,-1,.23,granite,TEX.stone,.63,.24);
  m.tread(0,0,7.17,6.39,.23);
  m.rect(0,0,w+.09,d+.09,3.45);
  hall(m,w,d,.23,4.54,{nz:2,r:.193,shoe:.82});
  roof(m,10.51,9.2,4.54,2.04);
  bell(m);
  perimeter(m,j=>{
    const len=j%2?d:w,z=(j%2?w:d)/2;
    for(const h of [.27,1.04,2.07])m.box(0,z,len,.09,h,h+.113,0x73362d);
    if(!m.near)return;
    const n=round(len/.182);
    for(let k=1;k<n;k++){
      const x=(k/n-.5)*len;
      if((j%2?bays(d,2):bays(w,3)).some(v=>abs(x-v)<.21))continue;
      m.beam([x,.36,z],[x,2.62,z],.057,0x76332b);
      m.tri([x-.04,2.62,z],[x+.04,2.62,z],[x,2.79,z],wood);
    }
  });
  if(m.near)for(const x of [-3.6,1.68]){
    m.box(x,-6.08,1.96,.51,.37,.52,0xd4cbb9);
    for(const s of sides)m.box(x+s*.66,-6.08,.21,.43,-.13,.37,0xb2a893);
    m.rect(x,-6.08,1.96,.51,.52);
  }
}


// The two unequal perpendicular ranges of Ryongwang share an elevated
// deck. Divide its irregular outline into three non-overlapping floors.
// The landward stair and the overlap of the roofs are inferred.
export function ryongwang(m) {
  const y=2.24;
  const floors=[[-9.72,3.9,3.52,7.61],[-9.72,9.38,-3.1,3.52],[1.91,9.38,-9.89,-3.1]];
  for(const [l,r,b,f] of floors){
    const x=(l+r)/2,z=(f+b)/2,w=r-l,d=f-b;
    m.box(x,z,w,d,y-.29,y,wood);
    m.tread(x,z,w,d,y);
    if(m.near){
      const n=round(d/.32);
      for(let i=0;i<n;i++){
        const a=b+i*d/n,c=b+(i+1)*d/n;
        m.face([l,y+.02,c],[r,y+.02,c],[r,y+.02,a],[l,y+.02,a],i%2?0xa45f44:0xad694a);
      }
    }
  }
  m.box(-3.03,2.48,12.96,9.63,-6.7,y-.3,granite,TEX.stone,.79,.39);
  m.box(5.6,-2.91,4.21,10.4,-5.2,y-.31,0xb9b09b,TEX.stone,.73,.38);
  for(const x of [2.46,5.62,8.8])for(const z of [-9.29,-5.96,-.38,2.92]){
    m.box(x,z,.41,.41,-2.84,y-.23,0xc1b8a6);
    m.box(x,z,.56,.56,y-.59,y-.25,granite);
  }
  m.frame(-3.5,-3.1,PI,()=>stairs(m,2.8,5.36,0,y,14));
  const rails=[
    [-2.91,7.59,13.62,0],[-9.69,2.23,10.7,PI/2],[3.88,5.56,4.04,PI/2],
    [6.64,3.49,5.49,0],[9.34,-3.19,13.4,PI/2],[5.65,-9.86,7.47,0],
    [1.94,-6.49,6.78,PI/2],[-.1,-3.07,4.01,0],[-7.31,-3.07,4.82,0]
  ];
  for(const [x,z,w,a] of rails)m.frame(x,z,a,()=>balustrade(m,w,y));
  // The higher ridge runs along the bank, the shorter cross gable looks upriver.
  m.frame(-2.92,2.34,0,()=>{
    hall(m,12.14,9.1,y,7.47,{nz:3,r:.235,shoe:.09});
    roof(m,17.24,14.55,7.47,2.04);
    m.frame(0,0,PI,()=>board(m,5,4.95,6.03,2.32,.85));
    board(m,7,4.96,6.05,4.34,.87);
  });
  m.frame(5.98,-3.23,PI/2,()=>{
    hall(m,12.04,6.27,y,6.04,{shoe:.09});
    roof(m,16.4,10.35,6.04,1.46);
  });
}

// The Potong roundabout has low azalea borders and two braced pines on
// the northwest side. Keep the centre, the wing stairs and road clear.
function potongGarden(m) {
  for(const s of sides){
    const x=s*8.74, z=7.46;
    const trunk=[[x,-.16,z],[x+s*.49,1.18,z],[x+s*.62,2.38,z+.26],[x+s*.32,3.39,z+.33],[x-s*.61,4.26,z+.24]];
    for(let i=1;i<trunk.length;i++)m.beam(trunk[i-1],trunk[i],.29-.04*i,0x584633,6);
    for(const t of sides)m.beam([x+t*1.13,0,z+.66],trunk[2],.095,green);
    for(let i=0;i<6;i++){
      const u=x+s*(i%2?-1.64:1.09)+.59*cos(3.8*i+s);
      const v=z+sin(i*8.4)*.66,b=2.27+i*.37;
      m.beam(trunk[2+(i>>2)],[u,b+.24,v],.117,0x5d4935);
      crown(m,u,v,b,1.29,.96,.92,0x365b36);
    }
    crown(m,x-s*.65,z+.24,4.01,1.46,1.01,1.04,0x476b3b);
    m.rect(x,z+.23,2.38,1.2,2.68);
    for(const t of sides){
      const f=7.76*t;
      for(let j=0;j<4;j++){
        const u=s*(4.35+j*2.58),v=f+.22*cos(j+t);
        crown(m,u,v,-.12,1.49,1.08,j===3?1.25:.86,j%2?0x587437:0x466733);
        m.rect(u,v,2.21,1.59,.73);
      }
      // Compact broad-leaf mounds and groups of pink flowers in front.
      for(let j=0;j<8;j++){
        const u=s*(4.27+j*1.31),v=t*(8.67+.18*sin(2*j));
        crown(m,u,v,-.06,.88,.42,.46,0x7c423f);
        for(let k=0;k<4;k++){
          const a=u+.22*(k-1.5),b=v+.12*cos(7*k+j),y=.41+.07*sin(3*j+k);
          m.tri([a-.112,y-.09,b],[a,y+.073,b-.07],[a+.115,y,b+.04],(k+j)%2?0xdd7796:0xb44255);
        }
      }
    }
  }
}
