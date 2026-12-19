// Pyongyang fortress and riverside halls. All dimensions in metres.
// The measured spans in the Encyclopedia of Korean Culture are column to
// column. The OSM footprints also include eaves, stair walls or terraces.
// +z faces the river at the east gates and pavilions. Both faces are built.
import { PI, abs, cos, max, min, mix, round, sin, TEX, tint } from './model-kit.mjs';
import { burnish } from './bronze.mjs';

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
function board(m,index,z,y,w,h,distant=false) {
  if(!m.near&&!distant)return;
  if(m.near)m.box(0,z,w+.12,.13,y-.06,y+h+.06,0x896638);
  m.face([-w/2,y,z+.112],[w/2,y,z+.112],[w/2,y+h,z+.112],[-w/2,y+h,z+.112],
    0xffffff,TEX.tower,patch(4+128*(index%2),3+40*(index>>1),120,34));
}
function decorated(m,x,z,w,y,h) {
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],0xffffff,TEX.tower,flowers);
}

// Ceramic rolls stop at the diagonal hips. Sample the actual roof grid
// here, so the tile ends also follow the rise at the corners. On the small
// bell pavilion the high rolls continue right up the two long pitches.
function tileEnds(m,at,n,levels,full) {
  const half=t=>abs(at(1,t)[0]),span=half(0)*2;
  const count=round(span/(full?.338:.39));
  const atX=(x,t)=>{
    const u=x/at(1,t)[0],i=min(n-1,Math.floor((u+1)*n/2));
    return mix(at(i*2/n-1,t),at((i+1)*2/n-1,t),(u+1)*n/2-i);
  };
  for(let i=0;i<count;i++){
    const x=span*((i+.5)/count-.5),eave=atX(x,0);
    let from=liftZ(eave,.096);
    const [a,b,c]=from, r=full?.091:.093;
    const tip=[a,b,c+.035];
    const rim=(k,w,z)=>[a+w*cos(k*PI/3),b+w*sin(k*PI/3),z];
    for(let k=0;k<6;k++){
      const color=k<3?0x555457:0x373d42;
      if(full){
        const inner=j=>rim(j,r*.568,c+.059);
        m.face(rim(k,r,c),rim(k+1,r,c),inner(k+1),inner(k),k<3?0x676866:0x414142);
        m.tri(tip,inner(k),inner(k+1),color);
      }else m.tri(tip,rim(k,r,c),rim(k+1,r,c),color);
    }
    if(i){
      const [u,v,z]=atX(x-span/count/2,0);
      for(const s of sides)m.face([u,v,z-.016],[u+s*.112,v,z-.024],
        [u+s*.074,v-.079,z+.093],[u,v-.115,z+.098],0x686562);
    }
    for(let l=1;l<levels.length;l++){
      const t=levels[l-1],q=levels[l];
      const stop=half(q)<abs(x)+r;
      const end=stop?t+(q-t)*(half(t)-abs(x)-r)/(half(t)-half(q)):q;
      const next=atX(x,end);
      const to=full?next:mix(eave,next,min(1,.674/(eave[2]-next[2])));
      // The tile cell contains eight horizontal joints. A short slice
      // lets the same narrow rolls break at the ends of individual tiles.
      const cycles=max(1,round(Math.hypot(to[1]-from[1],to[2]-from[2])/.33));
      const joint=.024+cycles*32/251.392;
      const uv=[[.058,.024],[.089,.024],[.089,joint],[.058,joint]];
      const roll=([u,v,w],s)=>[u+(full?s*.037:0),v+r*.934,w];
      for(const s of sides){
        const toe=([u,v,w])=>[u+s*r,v-.029,w];
        m.face(toe(from),roll(from,s),roll(to,s),toe(to),s<0?0x939290:0x5a5d61,TEX.tile,uv);
      }
      if(full)m.face(roll(from,-1),roll(from,1),roll(to,1),roll(to,-1),0xa09e9a,TEX.tile,uv);
      if(stop||!full)break;
      from=to;
    }
  }
}

// Extrude the carved side elevation of a projecting eave or bracket.
function carved(m,x,y,z,w,outline,center,color,edge) {
  const p=([u,v],s)=>[x+s*w*.5,y+v,z+u];
  for(let i=0;i<outline.length;i++){
    const a=outline[i],b=outline[(i+1)%outline.length];
    m.face(p(a,-1),p(a,1),p(b,1),p(b,-1),edge);
    for(const s of sides)m.tri(p(a,s),p(b,s),p(center,s),color);
  }
}
function hipEnd(m,a,b,gate) {
  const angle=Math.atan2(b[0]-a[0],a[2]-b[2]);
  m.frame(a[0],a[2],angle,()=>{
    carved(m,0,a[1],0,.197,[[-.202,.014],[.037,-.08],[.182,.07],[.207,.359],
      [.116,.46],[.033,.318],[-.233,.273]],[-.018,.152],cap,tile);
  });
  if(!gate)return;
  // Small animal silhouettes set back along the white diagonal ridges.
  const [x,y,z]=mix(a,b,.594);
  m.frame(x,z,angle,()=>{
    carved(m,0,y+.252,0,.17,[[-.229,.133],[-.137,.007],[.096,.005],[.265,.161],
      [.205,.283],[.057,.22],[-.012,.322],[-.083,.203]],[-.007,.133],cap,0x394345);
    m.beam([0,y+.342,-.161],[0,y+.503,-.266],.072,cap);
  });
}

// Hip-and-gable (paljak) roof. A lower skirt turns around all four sides.
// Above the hips only the two long pitches run to the ridge. For a tower
// the skirt ends in a real opening between the two sets of columns.
function roof(m,width,depth,base,rise,opening,gate=false,detail) {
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
    if(detail&&m.near){
      // Vertical plaster cheeks meet at the bend without separate sloping
      // end faces. The dark coping is narrower than the bed of mortar.
      const t=Math.atan2(b[2]-a[2],b[0]-a[0]);
      const p=([x,y,z],u,v)=>[x-w*u*sin(t),y+(w+.045)*v,z+w*u*cos(t)];
      const section=[[-.5,-.14],[-.5,.839],[-.235,.839],[-.235,1.074],
        [.235,1.074],[.235,.839],[.5,.839],[.5,-.14]];
      for(let i=0;i<section.length;i++){
        const l=section[i],r=section[(i+1)%section.length];
        m.face(p(a,...l),p(b,...l),p(b,...r),p(a,...r),i>=2&&i<=4?cap:plaster);
      }
      return;
    }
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
        if(opening && m.near && p===levels.length-1){
          m.face(d,c,lift(c,-thick),lift(d,-thick),pine);
          if(detail==='east'){
            const l=mix(a,d,.861),r=mix(b,c,.861);
            m.face(l,r,lift(r,.336),lift(l,.336),plaster);
            m.beam(lift(l,.366),lift(r,.366),.093,cap);
          }
        }
      }
    }
    if(detail&&m.near)tileEnds(m,at,n,levels,detail==='bell');
    if(side)return;
    for(const s of sides){
      for(let i=1;i<hip.length;i++)ridge(at(s,hip[i-1]),at(s,hip[i]),m.near ? .25 : .34);
      if(!m.near){
        // Close the triangular gable even in the light mesh that is
        // visible while the detailed file is arriving.
        if(detail&&!opening){
          const peak=at(s,1),half=strips(depth)/2;
          for(let i=0;i<half;i++){
            const a=edge(1,i/half,k),b=edge(1,(i+1)/half,k);
            a[0]*=s;b[0]*=s;
            m.tri(a,b,peak,0x6b392f);
          }
        }
        continue;
      }
      const a=at(s,0);
      if(detail)hipEnd(m,a,at(s,hip[1]),detail==='east');
      else m.beam(lift(a,.04),[a[0]+s*.13,a[1]+.42,a[2]+.13],.16,cap);
      if(opening)continue;
      // Boarded gable ends, principal rafters and a central king post.
      const peak=at(s,1), half=strips(depth)/2;
      for(let i=0;i<half;i++){
        const a=edge(1,i/half,k),b=edge(1,(i+1)/half,k);
        a[0]*=s;b[0]*=s;
        m.face(lift(a,-thick),lift(b,-thick),b,a,wood);
        if(detail){
          const trim=([x,y,z],dy)=>[x+.067*s,y+dy,z];
          m.beam(trim(a,.079),trim(b,.079),.159,pine);
          m.beam(trim(a,.179),trim(b,.179),.067,ochre);
        }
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

const flowerEnd=patch(12,163,42,36);
function endPlate(m,x,y,z,size) {
  const face=(r,t)=>[[x-r,y-r,t],[x+r,y-r,t],[x+r,y+r,t],[x-r,y+r,t]];
  m.face(...face(size*.5,z),0x956d44);
  m.face(...face(size*.411,z+.027),0xe4bd91,TEX.tower,flowerEnd);
}

// Taedong's triple sets step outward under both roofs. The tongue is one
// carved timber crossing three transverse arms (AKS E0014241). Leave the
// middle of the two broad faces clear for the suspended plaques.
function gateBrackets(m,x,z,beam,post,front) {
  if(front&&abs(x)<1.48)return;
  const narrow=front&&abs(x)<1.97;
  carved(m,x,beam,z,.213,[[-.036,.374],[.183,.374],[.297,.531],[.496,.531],
    [.552,.727],[.786,.727],[.837,.89],[1.06,.912],[1.174,1.123],[.785,1.076],
    [.214,.764],[-.036,.681]],[.421,.666],0x614639,0x557260);
  for(let i=0;i<3;i++){
    const w=narrow?.296:.41+i*.25,y=beam+.478+i*.217,d=z+.182+i*.291;
    m.box(x,d,w,.163,y,y+.125,i===1?0x446453:0x697b62);
    if(!narrow)for(const s of sides){
      const a=x+s*w/2;
      m.face([a-s*.123,y+.064,d+.059],[a,y+.048,d+.066],[a+s*.084,y+.212,d+.141],
        [a-s*.049,y+.153,d+.125],i===1?0x9c653e:0x987b52);
    }
  }
  if(post){
    m.box(x,z+.274,.367,.205,beam+.023,beam+.436,0x504634);
    endPlate(m,x,beam+.219,z+.392,.326);
  }
}

// The short wing brackets under the open halls are distinct from the
// intercolumnar stacks on the gate. The outer carving turns up past the beam.
function wingBracket(m,x,z,eave,detail) {
  const bell=detail==='bell',reach=bell?.825:.721;
  carved(m,x,eave,z,.175,[[-.079,-.897],[.268,-.797],[.431,-.812],[.666,-.513],
    [.899,-.454],[1.039,-.239],[.783,-.304],[.118,-.565]],[.389,-.623],pine,0x587965);
  if(bell){
    m.box(x,z+reach-.037,.31,.287,eave-.986,eave-.386,0x383e34);
    endPlate(m,x,eave-.794,z+reach+.134,.268);
  }else{
    m.beam([x-.345,eave-.398,z+reach],[x+.345,eave-.398,z+reach],.163,green);
    endPlate(m,x,eave-.387,z+reach+.117,.176);
  }
}

// Diminishing shafts and the pronounced entasis on the river pavilion.
function column(m,x,z,y,h,r,shoe,bulge,upper=false,square=false) {
  if(square){
    const q=r*1.27;
    if(m.near){
      m.box(x,z,r*1.92,r*1.92,y,y+shoe,granite);
      m.rect(x,z,q*1.7,q*1.7,h,y-.08);
    }
    return m.box(x,z,r*1.83,r*1.83,m.near?y+shoe:y,h,0x75392f);
  }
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

function hall(m,w,d,y,eave,{nx=3,nz=2,r=.22,shoe=.26,bulge=false,tower=false,upper=false,gate=tower,detail}={}) {
  const xs=bays(w,nx),zs=bays(d,nz), beam=eave-(tower?1.36:1.11);
  const east=detail==='east',square=detail==='north';
  // The newer north range of Ryongwang is four bays long, on square
  // shafts. Its support stations are retained on either side of centre.
  if(square)xs.splice(2,0,0);
  for(const x of xs)for(const z of zs){
    const corner=abs(x)===w/2&&abs(z)===d/2;
    if(abs(x)!==w/2&&abs(z)!==d/2)continue;
    column(m,x,z,y,beam+.28,r*(corner?1.09:1),shoe,bulge,upper,square);
    if(m.near)m.box(x,z,r*2.2,r*2.2,beam-.03,beam+(upper?.551:.47),pine);
  }
  perimeter(m,j=>{
    const span=j%2?d:w, as=j%2?zs:xs, z=(j%2?w:d)/2;
    m.box(0,z,span+.36,.29,beam,beam+.39,green);
    if(!m.near){
      if(upper)m.face([-span/2,y,z],[span/2,y,z],[span/2,beam,z],[-span/2,beam,z],0x744134);
      if(detail){
        const a=span/2;
        m.face([-a,beam+.37,z],[a,beam+.37,z],[a,eave+.151,z],[-a,eave+.151,z],0x243731);
        decorated(m,0,z+.184,span,beam+.027,.32);
        for(const x of as)m.face([x-.181,beam+.02,z+.22],[x+.181,beam+.02,z+.22],
          [x+.363,eave-.154,z+.312],[x-.363,eave-.154,z+.312],0x496654);
      }
      return;
    }
    m.box(0,z+.18,span+.86,.29,eave-.51,eave-.28,pine);
    if(east){
      m.box(0,z+1.092,span+1.869,.288,eave-.496,eave-.235,pine);
      const count=round(span/1.71);
      for(let i=0;i<count;i++){
        const x=(i+.5-count/2)*span/count;
        decorated(m,x,z+1.268,span/count,eave-.476,.204);
      }
    }
    for(let i=1;i<as.length;i++){
      const a=as[i-1],b=as[i],x=(a+b)/2;
      const emboss=detail?.192:tower?.193:gate?.172:.16;
      decorated(m,x,z+emboss,b-a,beam+.02,.35);
      decorated(m,x,z-emboss,b-a,beam+.02,.35);
      // Evenly spaced intercolumnar brackets are a property of both large gates.
      if(tower){
        const count=max(2,round((b-a)/1.45));
        for(let k=1;k<count;k++){
          const u=a+(b-a)*k/count;
          if(east){gateBrackets(m,u,z,beam,false,!(j%2));continue;}
          m.beam([u,beam+.36,z],[u,eave-.29,z+.5],.17,green);
          m.box(u,z+.23,.52,.3,beam+.46,beam+.58,mint);
        }
      }
    }
    for(const x of as){
      if(east){gateBrackets(m,x,z,beam,true,!(j%2));continue;}
      if(detail)wingBracket(m,x,z,eave,detail);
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

// Gyejagak rail. The long openings are holes through the boards with a
// warm bevel on both faces. Reverse the carving on the inward runs while
// keeping the original collision line continuous around the L-shaped deck.
function balustrade(m,w,y,wide=false,reverse=false) {
  m.rect(0,0,w,.16,y+.84,y-.06);
  if(!m.near){
    m.box(0,0,w,wide?.086:.13,y,y+.47,wood);
    m.box(0,0,w,.1,y+.76,y+.84,ochre);
    const n=round(w/1.42);
    for(let i=0;i<=n;i++){
      const x=w*(i/n-.5);
      m.face([x-.066,y+.463,0],[x+.066,y+.463,0],[x+.066,y+.788,0],[x-.066,y+.788,0],lacquer);
    }
    return;
  }
  m.frame(0,0,reverse?PI:0,()=>{
    const n=round(w/.76),half=w/(2*n), depth=wide?.063:.05;
    const point=(x,h,z)=>[x,y+h,z];
    const hand=wide?.071:.103;
    m.box(0,hand,w+.134,.11,y+.76,y+.84,0x80523d);
    for(const h of [0,.47]){
      m.face(point(-w/2,h,-depth),point(w/2,h,-depth),point(w/2,h,depth),point(-w/2,h,depth),wood);
    }
    for(let i=0;i<=n;i++){
      const x=w*(i/n-.5),a=wide?.145:.104;
      const path=[point(x,.005,.014),point(x,.29,.112),point(x,.516,.044),point(x,.787,hand)];
      for(let j=1;j<path.length;j++)m.beam(path[j-1],path[j],a,j===2?0x844132:lacquer);
      m.box(x,hand,a+.062,a+.046,y+.661,y+.735,0xb58751);
      if(i===n)continue;
      const u=x+half,h=wide?.287:.314,r=half*.55;
      const ring=[[-1,h],[-1,.47],[0,.47],[1,.47],[1,h],[1,0],[0,0],[-1,0]];
      const oval=[[-1,0],[-.83,.875],[0,1],[.83,.875],[1,0],[.83,-.875],[0,-1],[-.83,-.875]];
      const aperture=oval.map(([a,b])=>point(u+r*a,h+.057*b,0));
      for(const s of sides){
        const edge=ring.map(([a,b])=>point(u+a*half,b,s*depth));
        const lip=oval.map(([a,b])=>point(u+(r+.032)*a,h+.088*b,s*depth));
        for(let k=0;k<8;k++){
          const j=(k+1)%8;
          m.face(edge[k],edge[j],lip[j],lip[k],0x673830);
          m.face(lip[k],lip[j],aperture[j],aperture[k],k<4?0xb9774b:0xe1b173);
        }
      }
    }
  });
}

// Umul-maru. The small floorboards are seated in a grid of wider timbers
// and turn through a right angle with the second range.
function framedFloor(m,l,r,b,f,y,across) {
  const width=across?f-b:r-l,depth=across?r-l:f-b;
  const p=(u,v)=>across?[l+v,y+.02,b+u]:[l+u,y+.02,b+v];
  const slab=(x,z,w,d,c)=>m.face(p(x,z),p(x+w,z),p(x+w,z+d),p(x,z+d),c);
  const nx=round(width/1.84),nz=round(depth/1.64),dx=width/nx,dz=depth/nz;
  const rows=round((dz-.123)/.294),run=(dz-.123)/rows;
  for(let i=0;i<nx;i++){
    const u=i*dx;
    slab(u,0,.121,depth,0x804733);
    for(let k=0;k<nz;k++){
      const v=k*dz;
      slab(u+.121,v,dx-.121,.123,0x8f5038);
      for(let j=0;j<rows;j++)slab(u+.121,v+.123+run*j,dx-.121,run,(i+j+k)%2?0x9d5d41:0xaa674b);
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

// The small tablet set over the arch is cut into pale stone. The two
// larger boards above it stand proud of the painted timber frame.
function archInscription(m,z) {
  const a=[[-.973,5.131,z],[.973,5.131,z],[1.019,5.801,z],[-1.019,5.801,z]];
  const b=[[-.887,5.189,z+.141],[.887,5.189,z+.141],[.952,5.743,z+.141],[-.952,5.743,z+.141]];
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    m.face(a[i],a[j],b[j],b[i],i<2?0xaa957c:0xd7c5aa);
  }
  m.face(...b,0xe1cea8,TEX.tower,patch(4,43,120,34));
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
        if(s>0)archInscription(m,d/2);
        board(m,2,D/2+.48,e-1.45,2.88,1.02,true);
        board(m,s>0?0:1,V/2+.43,f-1.41,2.44,.9,true);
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
  hall(m,W,D,h,e,{nz:3,r:.32,tower:true,detail:east?'east':null});
  hall(m,U,V,e-.48,f,{nz:2,r:.23,tower:true,upper:true,shoe:.16,detail:east?'east':null});
  roof(m,east?22.9:21.1,east?16.4:14.62,e,1.16,[U-.13,V-.13],false,east?'east':null);
  roof(m,east?19.1:16.9,east?12.5:10.56,f,east?2.83:2.37,null,true,east?'east':null);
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

// 1726 casting. The present supports and patina differ from the early
// glass plate in AKS E0060010. The 2.54 m includes the twin dragon loop.
function bell(m) {
  const bronze=0x887b65, bright=0xab9670, patina=0x766c5b, dark=0x554d41;
  const body=[[.75,.815],[.84,.797],[1.46,.762],[1.91,.736],[2.36,.694],
    [2.59,.655],[2.67,.594],[2.75,.441],[2.79,.304],[2.81,.152]];
  m.box(0,0,.36,5.36,3.29,3.61,pine);
  if(m.near){
    // Rounded timber rests below the rim. The ears of the hanger straddle
    // the transverse beam, with a short pin through the open crown.
    for(const s of sides){
      const x=s*.541;
      m.ring(x,0,.178,.174,.23,.215,.205,.485,0x754336,12,null);
      m.ring(x,0,.215,.205,.485,.173,.168,.763,0x845342,12,null);
      m.box(s*.204,0,.063,.125,3.148,3.634,0x5e382c);
    }
    m.box(0,0,.47,.119,3.585,3.651,0x63382a);
    m.beam([0,3.12,-.144],[0,3.12,.144],.086,wood,8);
    m.box(0,0,.092,.086,3.119,3.31,dark);
  }
  if(!m.near)for(const s of sides)m.ring(s*.541,0,.196,.196,.23,.182,.182,.763,wood,5,null);
  const metal=m.data.length;
  if(!m.near) {
    const simple=[0,2,4,6,8].map(i=>body[i]);
    for(let i=1;i<simple.length;i++){
      const [y,r]=simple[i-1],[t,q]=simple[i];
      m.ring(0,0,r,r,y,q,q,t,bronze,10,null);
    }
    m.beam([0,2.75,0],[0,3.32,0],.264,dark);
    burnish(m,metal);
    return;
  }
  const radius=y=>{
    const i=body.findIndex(([t])=>t>=y);
    if(i<=0)return body[i<0?body.length-1:0][1];
    const [a,r]=body[i-1],[b,q]=body[i];
    return r+(q-r)*(y-a)/(b-a);
  };
  // The mouldings form one continuous section with the shell. Its rolled
  // mouth turns under the lip and the inner wall recedes into shadow.
  let y0=1.26,r0=.65;
  const turn=(y,r,color)=>{
    m.ring(0,0,r0,r0,y0,r,r,y,color,32,null);
    y0=y;r0=r;
  };
  m.disc(0,0,.65,1.25,1.31,0x392e22,32);
  turn(.794,.685,dark);
  turn(.75,.715,patina);
  turn(.75,.815,patina);
  turn(.795,.815,bright);
  turn(.84,.797,bronze);
  // Tone the inscription band as part of the actual casting. The close
  // vertical strokes are suggested, without supplying an invented text.
  function inscription(y,r){
    const p=(k,j)=>{
      const t=k*PI/64,h=j/7,q=r0+h*(r-r0);
      return [q*cos(t),y0+h*(y-y0),q*sin(t)];
    };
    for(let i=0;i<128;i++)for(let j=0;j<7;j++){
      const f=sin(7*i+19*j+5*i*j);
      const color=i%2?(f>.58?0x99876e:0x908069):(f<.31?0x766958:0x8b7e66);
      m.face(p(i+1,j),p(i,j),p(i,j+1),p(i+1,j+1),color);
    }
    y0=y;r0=r;
  }
  // Upper and lower edges of the inscription panel, three close rolls
  // around the waist, and the moulding under the domed shoulder.
  for(const y of [1.107,1.485,1.82,1.88,1.94,2.594]){
    if(y===1.485)inscription(y-.025,radius(y-.025));
    else turn(y-.025,radius(y-.025),y<1.7?0x8d806a:bronze);
    turn(y,radius(y)+.031,patina);
    turn(y+.021,radius(y+.021),bright);
  }
  for(const [y,r] of body.slice(6))turn(y,r,bronze);
  m.disc(0,0,.154,2.789,2.833,dark,16);

  // Measure each patch along the circumference. Straight strokes follow
  // the taper and wide bosses hug the curvature of the bell.
  const cast=(u,y,h=.025)=>{
    const r=radius(y)+h;
    return [r*sin(u/.73),y,r*cos(u/.73)];
  };
  const stroke=(x,y,w,h,c)=>{
    const edge=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
    const tip=edge.map(([u,v])=>cast(u,v,.072)),back=edge.map(([u,v])=>cast(u,v,.029));
    m.face(...tip,c);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      m.face(tip[i],tip[j],back[j],back[i],i===2?bright:dark);
    }
  };
  function relief(y,border,c,depth=.05,x=0,base=-.01) {
    const tip=cast(x,y,depth);
    const points=border.map(([u,v])=>cast(x+u,y+v,base));
    for(let i=0;i<points.length;i++){
      m.tri(tip,points[i],points[(i+1)%points.length],tint(c,.92+.12*sin(i*2*PI/points.length)));
    }
  }
  // A recessed ground, worn edge and relief face on the striking panels.
  function roundel(y,r,edge,n,c) {
    const p=(i,w,h)=>cast(w*cos(i*2*PI/n),y+w*sin(i*2*PI/n),h);
    for(let i=0;i<n;i++){
      const a=p(i,r,-.009),b=p(i+1,r,-.009),d=p(i,r-edge,.047),e=p(i+1,r-edge,.047);
      m.face(a,b,e,d,sin((i+.5)*2*PI/n)>0?bright:dark);
      m.tri(cast(0,y,.038),d,e,c);
    }
  }
  const cloud=[[-.113,.006],[-.082,.039],[-.05,.036],[-.031,.068],
    [.019,.069],[.048,.043],[.087,.046],[.12,.008],[.089,-.028],
    [.045,-.024],[.018,-.056],[-.024,-.047],[-.065,-.017],[-.094,-.022]];
  const lozenge=[[-.104,0],[-.045,.033],[0,.078],[.045,.033],[.104,0],[.043,-.036],[0,-.079],[-.043,-.036]];
  const circle=range(8,i=>[.061*cos(i*PI/4),.058*sin(i*PI/4)]);
  // Use all eight trigrams. Their compass alignment
  // and the count of the less visible reliefs are reconstructed.
  for(const [i,gua] of [3,7,2,4,1,5,6,0].entries())m.frame(0,0,i*PI/4,()=>{
    roundel(2.09,.119,.026,12,patina);
    for(let k=0;k<3;k++){
      const y=2.04+k*.04;
      if(gua&(1<<k))stroke(-.058,y,.116,.02,0xd0ba90);
      else for(const x of [-.059,.021])stroke(x,y,.038,.02,0xc3ae88);
    }
    // Scrolled cloud frieze. Repeated folds link the higher cloud heads.
    relief(2.287,cloud,0x917c5a,.064);
    const curl=range(7,j=>{
      const a=(j-1)*PI/3,r=.087-.005*j;
      return [cast(r*cos(a),2.29+r*sin(a)*.773,.069+j*.004),
        cast((r-.026)*cos(a),2.29+(r-.026)*sin(a)*.773,.041)];
    });
    for(let k=1;k<curl.length;k++){
      const [a,b]=curl[k-1],[c,d]=curl[k];
      m.face(a,c,d,b,k<4?bright:0x897150);
    }
    for(const s of sides){
      const q=(x,y,h)=>cast(x*s,y,h);
      for(const [x,y,u,v] of [[.07,2.285,.137,2.243],[.137,2.243,.2,2.247],[.2,2.247,.258,2.291]]){
        m.face(q(x,y,.058),q(u,v,.058),q(u,v+.046,.039),q(x,y+.046,.039),bright);
        m.face(q(x,y,.058),q(u,v,.058),q(u,v-.038,.018),q(x,y-.038,.018),dark);
      }
    }
    // Standing reliefs with a circular nimbus and spreading robe.
    relief(2.514,circle,0x9d8b6c,.047);
    relief(2.501,circle.map(([u,v])=>[u*.57,v*.64]),0xbaa27b,.079,0,.054);
    const folds=[[2.351,.064,.052],[2.398,.043,.065],[2.44,.031,.069],[2.465,.064,.057],[2.492,.023,.042]];
    for(const s of sides){
      for(let j=1;j<folds.length;j++){
        const [y,w,h]=folds[j-1],[v,q,d]=folds[j];
        const a=cast(s*w,y,.028),b=cast(s*q,v,.028);
        m.face(a,b,cast(0,v,d),cast(0,y,h),s>0?0x948265:0xae986f);
        m.face(a,b,cast(s*(q+.016),v,-.008),cast(s*(w+.016),y,-.008),patina);
      }
      m.face(cast(.05*s,2.469,.029),cast(.101*s,2.402,.019),
        cast(.045*s,2.39,.049),cast(.009*s,2.428,.078),bright);
    }
    m.frame(0,0,PI/8,()=>{
      relief(2.297,cloud,0x796851,.067);
      for(const y of [2.081,1.672]){
        relief(y,lozenge,patina,.057);
        relief(y,lozenge.map(([u,v])=>[u*.52,v*.63]),bright,.082,0,.053);
      }
    });
    if(i%2===0){
      roundel(.951,.146,.031,16,0x948268);
      relief(.951,range(12,j=>[.089*cos(j*PI/6),.095*sin(j*PI/6)]),0xa89271,.073,0,.049);
    }
  });

  // The two dragons rise from opposite sides of the domed crown.
  for(const s of sides){
    m.frame(0,0,s<0?PI:0,()=>{
      const path=[[0,3.222,0],[.103,3.195,0],[.173,3.139,.009],[.201,3.045,.018],
        [.168,2.978,.036],[.212,2.882,.071],[.25,2.807,.078]];
      const neck=path.map(([x,y,z],i)=>{
        const a=path[max(0,i-1)],b=path[min(i+1,path.length-1)];
        const t=i?Math.atan2(b[1]-a[1],b[0]-a[0]):0,r=i<5?.071:.087;
        return range(8,k=>[x-r*sin(t)*cos(k*PI/4),y+r*cos(t)*cos(k*PI/4),z+r*sin(k*PI/4)]);
      });
      for(let k=1;k<neck.length;k++)for(let i=0;i<8;i++){
        const a=neck[k-1],b=neck[k],j=(i+1)%8;
        m.face(a[i],b[i],b[j],a[j],k===3?0x987f5f:0x736148);
      }
      // Bent horn, brow, stepped muzzle and a pair of curled whiskers.
      m.ring(.245,.066,.135,.111,2.776,.108,.102,2.905,0x827055,8);
      m.beam([.332,2.79,.061],[.411,2.86,.074],.089,dark,6);
      m.beam([.267,2.905,.068],[.366,2.867,.073],.111,bright,6);
      for(const t of sides){
        const z=.066+t*.093;
        m.beam([.206,2.859,z],[.153,2.959,z],.048,bright);
        m.beam([.153,2.959,z],[.223,3.04,z],.046,bright);
        m.box(.278,z,.049,.046,2.85,2.892,dark);
        m.beam([.335,2.853,z],[.459,2.793,z+t*.039],.045,0x947e58);
      }
    });
  }
  burnish(m,metal);
}

// The metal bell remains visible through individual pointed bars from
// either side. The red fence is closed, the paved perimeter is walkable.
export function pyBell(m) {
  const w=6.29,d=5.22;
  m.box(0,0,7.17,6.39,-1,.23,granite,TEX.stone,.63,.24);
  m.tread(0,0,7.17,6.39,.23);
  m.rect(0,0,w+.09,d+.09,3.45);
  hall(m,w,d,.23,4.54,{nz:2,r:.193,shoe:.82,detail:'bell'});
  roof(m,10.51,9.2,4.54,2.04,null,false,'bell');
  perimeter(m,j=>{
    const len=j%2?d:w,z=(j%2?w:d)/2;
    for(const h of [.27,1.04,2.13])m.box(0,z,len,.09,h,h+(h<.4?.11:.08),0x662f29);
    const n=round(len/(m.near?.182:.36)),posts=j%2?bays(d,2):bays(w,3);
    for(let k=1;k<n;k++){
      const x=(k/n-.5)*len;
      if(posts.some(v=>abs(x-v)<.21))continue;
      if(!m.near){
        m.face([x-.029,.36,z],[x+.029,.36,z],[x+.029,2.787,z],[x-.029,2.787,z],0x76332b);
        continue;
      }
      m.beam([x,.36,z],[x,2.658,z],.044,0x76332b);
      const rim=range(4,i=>[x+.045*cos(i*PI/2),2.656,z+.04*sin(i*PI/2)]);
      for(let i=0;i<4;i++)m.tri(rim[i],rim[(i+1)%4],[x,2.854,z],0x5e3026);
    }
  });
  if(m.near)for(const x of [-3.6,1.68]){
    m.box(x,-6.08,1.96,.51,.37,.52,0xd4cbb9);
    for(const s of sides)m.box(x+s*.66,-6.08,.21,.43,-.13,.37,0xb2a893);
    m.rect(x,-6.08,1.96,.51,.52);
  }
  bell(m);
}


// The two unequal perpendicular ranges of Ryongwang share an elevated
// deck. Divide its irregular outline into three non-overlapping floors.
// The landward stair and the overlap of the roofs are inferred.
export function ryongwang(m) {
  const y=2.24,elbow=1.91,bend=3.52;
  const floors=[[-9.72,3.9,bend,7.61],[-9.72,9.38,-3.1,bend],[elbow,9.38,-9.89,-3.1]];
  for(const [l,r,b,f] of floors){
    const x=(l+r)/2,z=(f+b)/2,w=r-l,d=f-b;
    m.box(x,z,w,d,y-.29,y,wood);
    m.tread(x,z,w,d,y);
    if(m.near){
      const split=b===bend?r:elbow;
      if(l<split)framedFloor(m,l,split,b,f,y,false);
      if(r>split)framedFloor(m,split,r,b,f,y,true);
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
    [-2.91,7.59,13.62,0],[-9.69,2.23,10.7,PI/2],[3.88,5.56,4.04,PI/2,true],
    [6.64,3.49,5.49,0],[9.34,-3.19,13.4,PI/2,true],[5.65,-9.86,7.47,0,true],
    [1.94,-6.49,6.78,PI/2],[-.1,-3.07,4.01,0,true],[-7.31,-3.07,4.82,0,true]
  ];
  for(const [x,z,w,a,reverse] of rails)m.frame(x,z,a,()=>balustrade(m,w,y,false,reverse));
  // The higher ridge runs along the bank, the shorter cross gable looks upriver.
  m.frame(-2.92,2.34,0,()=>{
    hall(m,12.14,9.1,y,7.47,{nz:3,r:.235,shoe:.09,detail:'south'});
    roof(m,17.24,14.55,7.47,2.04,null,false,'river');
    m.frame(0,0,PI,()=>board(m,5,4.95,6.03,2.32,.85,true));
    board(m,7,4.96,6.05,4.34,.87,true);
  });
  m.frame(5.98,-3.23,PI/2,()=>{
    hall(m,12.04,6.27,y,6.04,{shoe:.09,detail:'north'});
    roof(m,16.4,10.35,6.04,1.46,null,false,'river');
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
