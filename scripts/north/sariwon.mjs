// Sariwon. Georeferenced exteriors, with roof sections, finish colours
// and unseen elevations estimated from ground and hilltop photographs.
import { PI, TAU, sin, cos, mix, tint, TEX } from './model-kit.mjs';

const both=[-1,1],iron=0x38463d,clay=0x904236,walnut=0x683828;
const pine=0x325b50,linen=0xeae1cb,chalk=0xede8d8,granite=0xc4bba7;
const plinth=0x999887,slate=0x555d60,russet=0x8a4e39;
const variation=n=>{const a=sin(n*34.54+7.86)*487.45;return a-Math.floor(a);};
const rise=([x,y,z],d)=>[x,y+d,z];
function crop(x,y,w,h){
  const p=(a,b)=>[(a/256-.009)/.982,1-(b/256-.009)/.982];
  return [p(x,y+h),p(x+w,y+h),p(x+w,y),p(x,y)];
}
const title=crop(4,4,98,37),cliffText=crop(108,4,40,78),crest=crop(156,4,96,88);
const flora=crop(4,49,98,28),bays=crop(4,86,144,29),ends=crop(4,122,144,23);
const boards=crop(4,151,144,39),pierced=crop(4,196,144,20),tiles=crop(4,222,144,30);
const wayfinding=crop(156,99,96,62),leaf=crop(156,168,96,41),beamEnd=crop(156,216,96,36);

function panel(m,x,z,w,y,t,uv,c=0xffffff){
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,t,z],[x-w/2,t,z],c,TEX.dorm,uv);
}

function deck(m,x,z,w,d,b,y,c,mat=TEX.paving){
  m.box(x,z,w,d,b,m.near && mat?y-.022:y,c,m.near && mat!==boards?TEX.stone:0,.96,.41);
  m.tread(x,z,w,d,y);
  if(!m.near||!mat)return;
  const p=(a,h)=>[x+(a-.5)*w,y,z+(.5-h)*d];
  if(mat!==boards)m.wall(p(0,0),p(1,0),p(0,1),p(1,1),c,mat,w/1.293,d/.966);
  else {
    const nx=Math.ceil(w/3.64),nz=Math.ceil(d/1.53);
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)
      m.face(p(i/nx,j/nz),p((i+1)/nx,j/nz),p((i+1)/nx,(j+1)/nz),p(i/nx,(j+1)/nz),0xfff1e2,TEX.dorm,boards);
  }
}

// Descend along +z. The contact planes follow each visible tread.
function flight(m,x,z,w,t,b,n,d,curb=false){
  const each=(t-b)/n,run=d/n;
  if(m.near)for(let i=0;i<n;i++){
    const h=t-i*each;
    m.box(x,z+(i+.5)*run,w,run,b-.184,h,tint(granite,i%2?.99:.949));
    m.tread(x,z+(i+.5)*run,w,run,h);
    m.box(x,z+(i+1)*run,w,.052,h-.073,h,linen);
  }else{
    const p=(s,r)=>[x+s*w/2,t+(b-t)*r,z+d*r];
    m.face(p(-1,0),p(-1,1),p(1,1),p(1,0),granite);
    for(const s of both)m.tri(p(s,0),[x+s*w/2,b,z],p(s,1),plinth);
  }
  if(curb)for(const s of both){
    const u=x+s*(w/2+.103);
    m.beam([u,t+.078,z],[u,b+.078,z+d],.218,linen);
    m.tri([u,t,z],[u,b-.15,z],[u,b,z+d],plinth);
  }
}

function bush(m,x,z,y,r,k){
  const c=tint(0x627338,.71+.53*variation(k));
  m.ring(x,z,.56*r,.42*r,y,r,.79*r,y+.436*r,c,7,null);
  m.ring(x,z,r,.79*r,y+.436*r,.47*r,.42*r,y+1.08*r,tint(c,1.08),7);
  if(m.near)for(let i=0;i<4;i++){
    const a=i*PI/2+.472;
    m.ring(x+.51*r*cos(a),z+.39*r*sin(a),.5*r,.45*r,y+.56*r,.25*r,.23*r,y+(.93+.31*variation(i+k))*r,tint(c,1.2),6);
  }
  if(r>.64)m.rect(x,z,1.29*r,1.16*r,y+r);
}

// Irregular pine and deciduous crowns cover the two sides of the
// stairway. Roots extend below the local slopes at the DEM joins.
function grove(m,x,z,b,h,seed,pineTree=false){
  const trunk=0x654734;
  if(!m.near){
    m.box(x,z,.27,.27,b-1.28,b+h*.75,trunk);
    m.ring(x,z,.335*h,.305*h,b+h*.542,.216*h,.204*h,b+h*1.028,pineTree?0x455f42:0x697b43,6);
    return;
  }
  m.disc(x,z,.168,b-1.32,b+h*.77,trunk,6);
  m.rect(x,z,.346,.346,b+h*.7);
  const n=m.near?5:2;
  for(let i=0;i<n;i++){
    const a=seed+i*2.407,span=i?h*.241:0;
    const u=x+span*cos(a),v=z+span*sin(a),y=b+h*(i?.61+.16*variation(seed-i):.852);
    const r=h*(i?.238:.292),c=tint(pineTree?0x476547:0x728349,.74+.51*variation(seed+i));
    if(m.near&&i)m.beam([x,b+h*.431,z],[u,y,v],.126,trunk);
    m.ring(u,v,r*.538,r*.491,y-.45*r,r,.883*r,y,c,7,null,a);
    m.ring(u,v,r,.883*r,y,r*.479,r*.457,y+(pineTree?.562:.842)*r,tint(c,1.17),7,tint(c,1.26),a);
  }
}

function post(m,x,z,b,h,r,c){
  if(m.near) {
    m.ring(x,z,r,r,b,r*1.055,r*1.055,b+.53,tint(c,.91),10,null);
    m.ring(x,z,r*1.055,r*1.055,b+.53,r*.882,r*.882,h-.224,c,10,null);
  }else m.disc(x,z,r,b,h-.209,c,6);
  m.rect(x,z,r*2.11,r*2.11,h,b);
  m.box(x,z,.456,.46,h-.28,h-.056,pine);
  if(!m.near)return;
  m.disc(x,z,r+.043,h-.414,h-.277,0xba8153,9);
  for(const a of [0,PI/2])m.frame(x,z,a,()=>{
    m.box(0,0,.962,.251,h-.11,h+.071,clay);
    m.box(0,0,1.265,.213,h+.049,h+.191,pine);
    for(const s of both){
      m.box(s*.435,0,.183,.346,h-.183,h+.028,russet);
      m.box(s*.59,0,.171,.29,h+.003,h+.157,0xc98a5e);
    }
  });
}

function tie(m,x,z,w,y,h,paint=flora){
  m.box(x,z,w,.305,y,y+h,pine);
  if(!m.near)return;
  for(const s of both)m.frame(x,z,s>0?0:PI,()=>panel(m,0,.176,w,y+.022,y+h-.022,paint));
}

function handrail(m,x,z,w,y,stone=false){
  const c=stone?linen:clay,top=stone?granite:walnut;
  m.box(x,z,w,.128,y+.065,y+.204,c);
  m.box(x,z,w,.156,y+.757,y+.874,top);
  m.rect(x,z,w,.139,y+.88,y);
  const n=m.near?Math.ceil(w/(stone?.47:.632)):Math.ceil(w/2);
  for(let i=0;i<=n;i++){
    const u=x+w*(i/n-.5);
    const wide=stone?.124:.077;
    m.box(u,z,wide,wide*1.085,y+.186,y+.762,c);
    if(!stone && m.near){
      m.box(u,z,.107,.111,y+.737,y+.929,0x886047);
      if(i>0)for(const a of [0,PI])
        m.frame(u-w/(2*n),z,a,()=>panel(m,0,.081,w/n-.05,y+.23,y+.457,pierced));
    }
  }
  if(!stone && m.near)m.box(x,z,w,.117,y+.443,y+.509,pine);
}

// Hip-and-gable silhouette. A common corner curve joins the end slopes
// to the two long sides, with a recessed triangular gable above each hip.
function roof(m,w,d,y,h,red=false) {
  const W=w/2,D=d/2,hip=D*.654,k=.47,c=red?russet:slate;
  const grid=m.near?[0,.238,k,.736,1]:[0,k,1];
  const e=t=>y+h*t*(.31+.69*t),sweep=t=>h*.242*(1-.5*t);
  const p=(a,t,s)=>[a*(W-hip*Math.min(1,t/k)),e(t)+sweep(t)*a**4,s*D*(1-t)];
  const end=(a,t)=>[a*D*(1-t),e(t)+sweep(t)*(a**4+(1-a**4)*t/k),W-hip*t/k];
  const ridge=(a,b,r)=>{
    m.beam(rise(a,.078),rise(b,.078),r,red?linen:0x939890);
    if(m.near)m.beam(rise(a,.081+r*.59),rise(b,.081+r*.59),r*.47,c);
  };
  function face(fn,n,N) {
    for(let i=0;i<n;i++){
      const a=i*2/n-1,b=(i+1)*2/n-1;
      for(let j=0;j<N;j++){
        const u=fn(a,grid[j]),v=fn(b,grid[j]),s=fn(a,grid[j+1]),t=fn(b,grid[j+1]);
        m.face(u,v,t,s,tint(c,.953+.065*j),TEX.tile);
        if(m.near)m.face(rise(u,-.236),rise(v,-.236),rise(t,-.236),rise(s,-.236),0xe7c6a5,TEX.dorm,bays);
      }
      const u=fn(a,0),v=fn(b,0);
      m.face(rise(u,-.287),rise(v,-.287),v,u,0xfff6e1,TEX.dorm,ends);
      if(m.near)m.beam(rise(u,-.273),rise(v,-.273),.068,pine);
    }
  }
  const n=m.near?Math.ceil(w/1.75):4;
  for(const s of both) {
    face((a,t)=>p(a,t,s),n,grid.length-1);
    for(const v of both)for(let i=1;i<grid.length;i++)ridge(p(v,grid[i-1],s),p(v,grid[i],s),.211);
    m.frame(0,0,s*PI/2,()=>{
      const mid=grid.indexOf(k),z=W-hip;
      face(end,m.near?Math.ceil(d/1.88):4,mid);
      for(const q of both)for(let j=mid;j<grid.length-1;j++){
        const point=t=>[q*D*(1-t),e(t)+sweep(t)-.199,z-.18];
        const a=point(grid[j]),b=point(grid[j+1]);
        m.tri([0,e(k),z-.18],a,b,walnut);
        if(m.near)m.beam(a,b,.167,linen);
      }
      m.box(0,z-.19,d*(1-k),.25,e(k)-.17,e(k)+.157,pine);
      m.beam([0,e(1)+sweep(1)+.107,z-.23],[0,e(1)+sweep(1)+.519,z+.12],.202,c);
    });
  }
  for(let i=0;i<n;i++)ridge(p(i*2/n-1,1,1),p((i+1)*2/n-1,1,1),.309);
}


// The mapped flights wind around the foot of the rock and return to
// the overlook. Each bend has its own horizontal landing.
const ascent=[
  [-2.6,59.5,2.16],[-4.7,39.9,7.24],[10.6,36.4,8.72],[8.1,26.9,11.15],
  [15.4,23.6,12.12],[15.43,11.5,16.08],[15.46,.3,19.72],[15.47,-12.3,23.68],
  [15.5,-26.8,28.04],[7.3,-27.2,28.04],[-1.1,-15.2,28.86],[-3.51,-4,29.72],
];
function climb(m){
  for(let k=0;k<ascent.length;k++){
    const [x,z,y]=ascent[k];
    if(k!==0 && k!==ascent.length-1)deck(m,x,z,3.16,3.16,y-6.3,y,granite);
    if(!k)continue;
    const [u,v,b]=ascent[k-1],L=Math.hypot(x-u,z-v),d=L-2.76;
    m.frame(x,z,Math.atan2(x-u,v-z),()=>{
      if(y===b)deck(m,0,L/2,2.286,d,y-6.72,y,0xbab39e);
      else {
        flight(m,0,1.38,2.28,y,b,Math.ceil((y-b)/.175),d);
        m.box(0,L/2,2.251,d,b-7.5,b-.147,plinth,m.near?TEX.stone:0,1.27,.586);
      }
      for(const s of both){
        const p=t=>[s*1.118,y+(b-y)*t+.902,1.38+t*d];
        m.beam(p(0),p(1),.116,linen);
        m.rect(s*1.118,L/2,.122,d-.15,y+.93);
        if(!m.near)continue;
        m.beam(rise(p(0),-.38),rise(p(1),-.38),.085,plinth);
        const n=Math.ceil(d/2.21);
        for(let j=0;j<=n;j++) {
          const [a,h,c]=p(j/n);
          m.box(a,c,.146,.148,h-1.041,h+.055,granite);
        }
      }
    });
  }
  for(const [x,z,dx,dz] of [[7.3,-27.2,2.285,-7.603],[15.5,-26.8,-1.959,-9.435]]){
    const L=Math.hypot(dx,dz);
    m.frame(x,z,Math.atan2(dx,-dz),()=>deck(m,0,-(L+1.2)/2,2.242,L-1.2,22.31,28.04,granite));
  }
}

function rock(m,x,z,rx,rz,b,t,seed) {
  const N=m.near?13:8,levels=[0,.41,.79,1];
  const point=(i,j)=>{
    const a=TAU*(i%N)/N,r=[1,.86,.694,.46][j]*(.79+.32*variation(i%N+seed+j*27));
    return [x+rx*r*cos(a),b+(t-b)*(levels[j]-(j?.067*variation(i%N-seed+j):0)),z+rz*r*sin(a)];
  };
  for(let i=0;i<N;i++) {
    for(let j=1;j<levels.length;j++){
      const c=tint(0x685e50,.76+.44*variation(seed+j*7+i));
      m.face(point(i,j-1),point(i+1,j-1),point(i+1,j),point(i,j),c);
    }
    m.tri([x,t,z],point(i,3),point(i+1,3),0x6a7042);
  }
}

// Eight-sided gallery projecting beyond the exposed face of the cliff.
function lookout(m){
  const base=29.72,r=2.723;
  rock(m,0,.6,8.5,8.9,12,base,72);
  rock(m,-6.52,.41,4.84,5.17,11,33.9,34);
  rock(m,-4.91,7.58,5.33,5.16,9.2,26.98,12);
  rock(m,4.58,6.03,5.74,5.34,9.33,27.56,67);
  rock(m,1.5,10.72,4.76,5.02,9.3,22.6,41);
  m.rect(-6.56,1.84,3.38,5.64,33.45);
  m.rect(-4.91,7.58,6.71,6.14,26.81);
  m.rect(4.58,6.03,5.43,5.41,27.53);
  m.rect(1.5,10.72,5.1,4.88,22.47);
  m.box(-6.44,3.043,1.424,2.114,27.481,30.866,0x696055);
  panel(m,-6.44,4.124,1.34,27.593,30.764,cliffText);
  deck(m,-3.51,-4,3.16,3.16,22.36,base,granite);
  m.frame(-2.31,-2.893,-PI/4,()=>deck(m,0,0,2.146,2.653,28.44,base,granite));
  m.ring(0,0,3.415,3.415,base-.872,3.992,3.992,base,granite,8,linen,PI/8);
  m.tread(0,0,5.1,5.1,base);
  m.tread(0,0,3.17,7.29,base);
  m.tread(0,0,7.29,3.17,base);
  const profile=(a,v)=>[a,base+3.46+2.534*v*(.44+.56*v),4.08*(1-v)];
  for(let i=0;i<8;i++)m.frame(0,0,i*PI/4,()=>{
    if(i!==3)handrail(m,0,3.484,2.871,base,true);
    const u=r*Math.tan(PI/8);
    post(m,u,r,base,base+2.726,.157,clay);
    tie(m,0,r,u*2,base+2.72,.368,beamEnd);
    const point=(s,v)=>rise(profile(s*1.69*(1-v),v),.627*(1-v)*s**4);
    const n=m.near?4:2,grid=m.near?[0,.34,.67,.927]:[0,.927];
    for(let j=0;j<n;j++){
      const a=2*j/n-1,b=2*(j+1)/n-1;
      for(let l=0;l<grid.length-1;l++){
        const h=grid[l],k=grid[l+1],p=point(a,h),q=point(b,h),v=point(b,k),w=point(a,k);
        m.face(p,q,v,w,slate,TEX.tile);
        if(m.near)m.face(rise(p,-.22),rise(q,-.22),rise(v,-.22),rise(w,-.22),0xe7c4aa,TEX.dorm,bays);
        if(j===0)m.beam(rise(p,.102),rise(w,.102),.199,linen);
      }
      const p=point(a,0),q=point(b,0);
      m.face(rise(p,-.264),rise(q,-.264),q,p,0xf0ead4,TEX.dorm,ends);
    }
  });
  m.ring(0,0,.386,.386,base+5.411,.207,.207,base+6.151,slate,8);
  m.disc(0,0,.114,base+6.104,base+6.691,0x634c35,8);
}

function stonePagoda(m,x,z,y){
  m.box(x,z,1.47,1.47,y,y+.283,granite);
  m.box(x,z,1.18,1.18,y+.277,y+.694,0xd6d3be);
  m.rect(x,z,1.47,1.47,y+3.152);
  for(let j=0;j<5;j++){
    const r=.952-j*.104,t=y+.684+j*.444;
    m.box(x,z,r*.79,r*.79,t,t+.292,0xd7d4c6);
    m.box(x,z,1.352*r,1.352*r,t+.274,t+.372,plinth);
    m.ring(x,z,r,r,t+.362,.54*r,.54*r,t+.465,linen,4,linen,PI/4);
  }
  m.disc(x,z,.11,y+2.921,y+3.245,linen,7);
}

// The original hall is a three-by-two bay rectangle, distinct from the
// octagonal overlook. A ten-column granite and timber frame surrounds it.
function hall(m){
  const x=[-4.18,-8.36/6,8.36/6,4.18],z=[-2.47,0,2.47],y=3.66,h=y+2.48;
  m.box(0,0,10.53,6.175,y-.27,y-.106,walnut);
  deck(m,0,0,10.78,6.358,y-.17,y,0x9d5236,boards);
  for(const u of x)for(const v of z) {
    if(!v && Math.abs(u)<4)continue;
    m.box(u,v,.419,.427,2.136,y,granite);
    post(m,u,v,y,h,.187,clay);
  }
  for(const v of z)for(let j=1;j<x.length;j++)
    tie(m,(x[j-1]+x[j])/2,v,x[j]-x[j-1],h,.341);
  for(const u of x)m.frame(u,0,PI/2,()=>{
    for(const s of both)tie(m,s*1.235,0,2.47,h+.154,.32);
    m.box(0,0,5.81,.306,h+.537,h+.764,walnut);
    if(m.near)for(const s of both) {
      m.box(s*1.12,0,.225,.3,h+.746,h+1.52,pine);
      m.beam([s*2.36,h+.687,0],[s*.894,h+1.588,0],.17,walnut);
    }
  });
  m.box(0,0,8.17,.257,8.758,9.066,pine);
  for(const s of both) {
    m.frame(0,0,s>0?0:PI,()=>handrail(m,0,3.075,10.56,y));
    m.frame(0,0,s*PI/2,()=>{
      // Enter beside the middle granite pier on each short side.
      handrail(m,-s*2.621,5.286,.914,y);
      handrail(m,s*1.386,5.286,3.388,y);
      flight(m,-s*1.235,5.39,1.85,y,2.16,9,2.914,true);
    });
    if(m.near) {
      for(let i=0;i<6;i++)m.box(s*3.293,-2.27+i*.899,2.69,.073,6.714,6.826,0x8e5031);
      for(let i=0;i<4;i++)m.box(s*(1.98+i*.884),0,.07,4.627,6.72,6.875,pine);
    }
  }
  m.box(0,2.79,1.314,.159,5.956,6.513,walnut);
  panel(m,0,2.89,1.213,6.006,6.465,title);
  roof(m,13.14,8.85,7.14,2.236);
}

export function kyongam(m){
  deck(m,-16.1,71.94,40.52,23.51,-.73,.152,0xb9b2a1);
  deck(m,-15.6,53.03,29.89,14.74,-.68,2.16,granite);
  for(const x of [-26.86,-8.15])flight(m,x,60.4,2.96,2.16,.152,12,4.158,true);
  handrail(m,-17.41,59.911,15.496,2.16,true);
  m.frame(-17.43,52.26,0,()=>hall(m));
  stonePagoda(m,-24.636,57.628,2.16);
  climb(m);
  lookout(m);
  for(const [x,z,y,r] of [[-32.3,66,.153,1.17],[1.77,64,.153,1.21],[-25,47,2.16,.784],
    [-10,47,2.16,.953],[-28,59,2.16,.66],[-7.03,56.3,2.16,.875]])bush(m,x,z,y,r,x*z);
  for(const [x,z,y,h] of [[-31,49,.83,7],[-31,55,.44,6.01],[-11,42,.82,8.24],[-20,40,1.5,10.73],
    [-18,32,9.27,7.16],[-9,32,7.8,8.5],[1,34,6,6.3],[5,22,10.01,5.7],[-2,20,11.51,8.2],
    [-9,15,15.39,9.46],[9,10,15.76,5.01],[20,17,12.33,9.522],[21,5,16.08,6.42],
    [8,-8,19.66,8.43],[2,-18,25.45,7.93],[24,-18,20.29,10.93],[3,66,0,8.68],[-31,63,0,6.32]])
    grove(m,x,z,y,h,x+z*23,z<25);
}


// The street goes through a broad segmental arch. Smaller vaulted
// openings carry the two sidewalks at their own paving level.
function portal(m,x,r,spring,riseY){
  const N=m.near?(r>1?22:12):8,D=3.33,H=5.324;
  const p=(i,z,w=0)=>[x+(r+w)*cos(i*PI/N),spring+(riseY+w)*sin(i*PI/N),z];
  for(let i=0;i<N;i++) {
    m.wall(p(i,D),p(i+1,D),p(i,-D),p(i+1,-D),0x9b9687,m.near?TEX.stone:0,1,7);
    for(const s of both){
      const a=p(i,D*s),b=p(i+1,D*s);
      m.face(a,b,[b[0],H,b[2]],[a[0],H,a[2]],tint(0xd6ceb6,i%2?.966:.988));
      if(!m.near)continue;
      const q=(k,w)=>p(k,(D+.061)*s,w),u=i+.016,v=i+.984;
      m.face(q(u,0),q(v,0),q(v,.32),q(u,.32),tint(0xc6bda8,.931+.135*variation(i)));
    }
  }
  m.rect(x,0,2*r,D*2,H,spring);
}

function stoneGate(m){
  for(const s of both){
    for(const [a,b] of [[4.197,6.128],[7.998,9.208]]) {
      const x=s*(a+b)/2,d=b-a;
      m.box(x,0,d,6.66,-.14,5.32,0xcec5ae,TEX.stone,.822,.405);
      m.rect(x,0,d,6.66,5.32);
    }
    // Battered outer courses on the two end abutments.
    const edge=(u,r)=>[s*(9.184+.813*(1-r)),r*5.201,3.328*u];
    m.wall(edge(-1,0),edge(1,0),edge(-1,1),edge(1,1),granite,TEX.stone,6,11);
    for(const u of both)m.tri(edge(u,0),edge(u,1),[s*9.181,0,u*3.329],plinth);
    m.rect(s*9.566,0,.716,6.56,2.521);
    portal(m,s*7.063,.935,2.966,.382);
  }
  portal(m,0,4.197,2.71,1.652);
  m.box(0,0,18.496,6.803,5.118,5.527,0xdcd3bb);
  m.box(0,0,18.817,7.114,5.446,5.699,linen);
  m.rect(0,0,18.496,6.803,5.69,5.118);
  for(const s of both){
    m.box(0,3.446*s,18.788,.163,5.646,5.956,0xc1b7a3);
    m.box(0,3.446*s,18.828,.128,6.227,6.366,linen);
    m.rect(0,3.44*s,18.78,.17,6.37,5.631);
    for(let i=-4;i<=4;i++) {
      m.box(i*2.240,3.446*s,.319,.325,5.902,6.405,0xeeeade);
      if(m.near)m.box(i*2.240,3.656*s,.109,.133,5.98,6.372,0xc2bba9);
    }
  }
  const cols=[-5.68,-2.335,2.335,5.68];
  for(const x of cols){
    for(const z of [-2.21,2.21])post(m,x,z,5.691,8.03,.227,0x99694c);
    m.frame(x,0,PI/2,()=>tie(m,0,0,5.44,8.124,.384,beamEnd));
  }
  for(const z of [-2.21,2.21])for(let i=0;i<3;i++)
    tie(m,(cols[i]+cols[i+1])/2,z,cols[i+1]-cols[i],8.02,.425,beamEnd);
  m.box(0,0,10.12,.321,10.625,10.958,pine);
  if(m.near)for(const s of both){
    m.box(0,2.816*s,12.18,.301,8.564,8.771,0xa0a377);
    m.box(0,2.624*s,1.832,.127,7.895,8.509,0xb4ac82);
    m.frame(0,2.624*s,s>0?0:PI,()=>panel(m,0,.084,1.74,7.967,8.431,flora));
    for(const x of cols)m.beam([x,8.415,2.249*s],[x,10.79,0],.259,walnut);
  }
  roof(m,16.79,9.66,8.899,2.783,true);

  // Side stairs return along the west elevation. The guard closes the
  // upper landing before the pedestrian tunnel passes below the gallery.
  deck(m,-13.367,0,2.48,2.486,-.263,3.324,granite);
  m.frame(-13.367,0,PI,()=>flight(m,0,1.243,2.383,3.324,.28,18,6.48,true));
  m.frame(0,0,PI/2,()=>flight(m,0,9.324,2.36,5.699,3.324,14,2.803));
  deck(m,-8.989,0,.68,2.433,5.252,5.699,granite,0);
  for(const s of both){
    const start=[-9.3,6.285,s*1.11],stop=[-12.18,3.937,s*1.11];
    const front=t=>mix(start,stop,t);
    m.face(rise(start,-.79),rise(stop,-.79),stop,start,granite);
    m.beam(start,stop,.196,linen);
    if(m.near)for(let i=0;i<5;i++) {
      const p=front(i/4);
      m.beam(p,rise(p,.267),.156,linen);
    }
    m.beam(rise(start,.267),rise(stop,.267),.099,linen);
    m.rect(-10.725,s*1.12,2.87,.142,6.49,2.95);
    m.beam([-13.367+s*1.15,4.068,-1.21],[-13.367+s*1.15,1.112,-7.766],.146,granite);
    m.rect(-13.367+s*1.15,-4.48,.127,6.474,4.1);
    m.frame(-13.367,0,0,()=>{
      if(s>0)handrail(m,0,1.14,2.368,3.324,true);
      else m.frame(-1.14,0,PI/2,()=>handrail(m,0,0,2.287,3.324,true));
    });
  }
  m.frame(-8.814,0,PI/2,()=>handrail(m,0,0,2.317,5.696,true));
}

function lantern(m,x,z){
  m.box(x,z,.703,.7,.277,.958,granite);
  if(!m.near){
    m.box(x,z,.116,.117,.958,2.968,iron);
    m.box(x,z,.353,.354,2.968,3.41,0xe2bc72);
    return;
  }
  m.ring(x,z,.54,.54,.956,.484,.484,1.197,linen,10);
  m.disc(x,z,.135,1.17,1.439,iron,7);
  m.disc(x,z,.057,1.43,2.967,0x306054,7);
  m.ring(x,z,.098,.098,2.946,.214,.214,3.376,0xe9b962,6);
  m.ring(x,z,.282,.282,3.363,.071,.071,3.528,iron,6);
  if(m.near){
    for(let i=0;i<6;i++){
      const a=i*PI/3;
      m.beam([x+.101*cos(a),2.94,z+.101*sin(a)],[x+.216*cos(a),3.38,z+.216*sin(a)],.033,iron);
    }
    m.disc(x,z,.045,3.485,3.672,iron,6);
  }
  m.rect(x,z,.79,.79,3.55);
}

function guide(m,x,z) {
  m.frame(x,z,PI/2,()=>{
    m.box(0,0,4.147,.492,.084,.642,granite,TEX.stone,.657,.3);
    m.box(0,0,3.945,.288,.64,2.77,0x82452f);
    m.rect(0,0,4.147,.49,2.89);
    panel(m,0,.162,3.621,.783,2.635,wayfinding);
    for(const s of both) {
      m.box(1.919*s,0,.242,.526,.64,2.995,linen);
      const p=(x,z)=>[x,3.303-.436*Math.abs(z),z];
      m.face(p(-2.43,0),p(2.43,0),p(2.43,.646*s),p(-2.43,.646*s),russet,TEX.tile);
      m.beam(p(-2.43,.646*s),p(2.43,.646*s),.13,plinth);
    }
    m.beam([-2.459,3.331,0],[2.459,3.331,0],.172,linen);
  });
}

// The tiled white end wall to the east is visible through the trees
// in the approach photo. Its depth and back wall are estimates.
function sideCourt(m) {
  m.frame(16.63,-36.331,PI/2,()=>{
    deck(m,0,.949,12.76,8.876,-.182,.384,0xb5ad96);
    m.box(0,0,10.99,5.266,.384,3.597,chalk);
    m.rect(0,0,10.99,5.266,3.597);
    m.box(0,0,11.118,5.436,.394,.889,plinth,TEX.stone,1.1,.42);
    for(const s of both){
      m.frame(0,0,s<0?PI:0,()=>{
        for(const x of [-4.912,-1.146,1.146,4.912])m.box(x,2.682,.169,.154,.428,3.68,limestone);
        m.box(0,2.721,2.093,.191,.405,2.89,walnut);
        m.box(0,2.814,.112,.109,.412,2.878,iron);
        for(const a of both){
          m.box(a*3.121,2.702,2.279,.168,1.434,2.846,0x4b4640);
          if(m.near){
            for(let j=-5;j<=5;j++)m.box(a*3.121+j*.206,2.812,.054,.072,1.44,2.849,0xb49271);
            m.box(a*3.121,2.826,2.294,.074,2.129,2.221,0xa08266);
          }
        }
        m.box(0,2.733,11.242,.27,3.418,3.697,0xd6c9ac);
      });
      const peak=[s*5.48,5.451,0];
      m.tri([s*5.48,3.588,-2.634],[s*5.48,3.588,2.634],peak,linen);
      if(m.near)for(let i=-4;i<=4;i++){
        const z=i*.297;
        m.box(s*5.497,z,.061,.115,3.682,4.829-.659*Math.abs(z),plinth);
      }
      for(const k of both){
        const p=(a,t)=>[a*6.201,3.84+1.648*t+.19*a**4,s*3.269*(1-t)];
        for(let j=0;j<3;j++){
          const a=k*j/3,b=k*(j+1)/3;
          m.face(p(a,0),p(b,0),p(b,1),p(a,1),0x8a4c3e,TEX.tile);
          m.beam(p(a,0),p(b,0),.154,linen);
          if(m.near)m.face(rise(p(a,0),-.15),rise(p(b,0),-.15),rise(p(b,1),-.15),rise(p(a,1),-.15),0xdac19a,TEX.dorm,bays);
        }
        m.beam(p(k,0),p(k,1),.224,linen);
      }
    }
    m.beam([-6.29,5.669,0],[6.29,5.669,0],.267,linen);
  });
  m.box(10.935,-36.331,1.584,2.482,.145,.326,granite);
  m.tread(10.935,-36.331,1.584,2.482,.326);
  for(const z of [-32.66,-40.21])bush(m,12.417,z,.38,.804,z);
}

export function folkstreet(m) {
  sideCourt(m);
  // The road centreline is 1.6 m east of the mapped bridge centroid.
  m.frame(1.6,0,0,()=>{
    deck(m,0,4.61,8.398,54.38,-1.27,.176,0x9a9992,0);
    for(const s of both){
      deck(m,s*7.115,4.61,5.832,54.38,-1.27,.28,0xd4c8b5);
      for(const z of [6.942,12.631,18.32,24.009,29.698])lantern(m,s*4.645,z);
      for(const z of [-8.439,s>0?-18.92:-16.131])lantern(m,s*4.645,z);
      const rails=s>0?[[-22.417,-20.722],[-15.366,-11.42]]:[[-22.417,-11.42]];
      for(const [start,end] of [[3.454,31.64],...rails]) {
        m.box(s*9.889,(start+end)/2,.211,end-start,.759,.893,0xe3d8c4);
        const n=Math.ceil((end-start)/(m.near?1.917:4));
        for(let j=0;j<=n;j++)
          m.box(s*9.889,start+(end-start)*j/n,.23,.27,.242,.857,granite);
        m.rect(s*9.889,(start+end)/2,.224,end-start,.91);
      }
    }
    deck(m,-12.643,-4.573,5.259,11.889,-1.301,.28,granite);
    deck(m,12.202,-17.121,4.352,10.678,-1.301,.28,granite);
    guide(m,13.18,-17.17);
    stoneGate(m);
    for(const [x,z] of [[10.835,-21.78],[11.36,-13.35],[-14.2,-9.52]])bush(m,x,z,.27,.712,x-z);
  });
}


// Provincial Art Theatre. The 2019 oblique view and OSM parts separate
// the stage house, auditorium, foyer, gallery link and rehearsal wing.
const limestone=0xe4deca,band=0xb6b4aa,glass=0x414c57,aluminium=0xa2a49f;

function annex(m,x,z,w,d,h,levels){
  m.box(x,z,w,d,.062,h,limestone);
  m.box(x,z,w+.109,d+.117,.055,2.106,plinth,m.near?TEX.stone:0,1.08,.462);
  m.box(x,z,w+.35,d+.35,h-.263,h+.052,band);
  m.rect(x,z,w,d,h+.05);
  for(const a of [0,PI/2,PI,3*PI/2])m.frame(x,z,a,()=>{
    const length=a%PI?d:w,face=a%PI?w/2:d/2;
    if(length<5.29)return;
    const n=Math.floor((length-2.03)/3.78);
    for(let i=0;i<n;i++)for(let j=0;j<levels;j++){
      const u=(i-(n-1)/2)*3.78,y=2.815+(h-3.03)*j/levels;
      const p=(s,t)=>[u+s*1.13,t,face+.032];
      m.wall(p(-1,y),p(1,y),p(-1,y+2.23),p(1,y+2.23),glass,TEX.glass,2,1);
      if(m.near){
        m.box(u,face+.093,2.556,.198,y-.151,y+.027,band);
        m.box(u,face+.071,.096,.127,y,y+2.224,aluminium);
      }
    }
  });
}

function doors(m,x,z){
  m.box(x,z,3.337,.168,2.351,6.446,glass,TEX.glass,1.113,2.09);
  m.box(x,z+.104,3.518,.156,5.263,5.589,limestone);
  if(!m.near)return;
  for(let j=-2;j<=2;j++)m.box(x+j*.81,z+.119,.103,.113,2.345,6.47,aluminium);
  for(const s of both) {
    const u=x+.275*s;
    m.box(u,z+.263,.05,.065,3.245,3.919,0xb39551);
    for(const h of [3.257,3.866])m.box(u,z+.19,.055,.161,h,h+.052,0xc4a567);
  }
}

function urn(m,x,z){
  m.box(x,z,1.644,1.64,2.328,3.359,granite);
  m.box(x,z,1.766,1.756,3.291,3.527,linen);
  m.ring(x,z,.422,.422,3.527,.55,.55,3.909,plinth,12);
  m.ring(x,z,.548,.548,3.906,.978,.978,4.25,granite,14);
  m.ring(x,z,.978,.978,4.25,1.04,1.04,4.61,granite,14);
  m.ring(x,z,1.04,1.04,4.61,.926,.926,4.69,linen,14,0x6d634c);
  m.rect(x,z,1.75,1.73,4.666);
}

function foyer(m) {
  m.box(0,31.072,54.488,18.759,.1,17.632,limestone);
  m.rect(0,31.072,54.488,18.759,17.63);
  for(let i=-2;i<=2;i++)doors(m,i*4.854,40.541);
  for(let i=0;i<6;i++){
    const x=(i-2.5)*4.855;
    m.box(x,41.093,.897,1.441,2.279,6.791,limestone);
    m.rect(x,41.093,.871,1.433,6.791);
  }
  for(const s of both) {
    // The radial ribs follow the lower drum of the enclosed stair.
    const x=21.08*s;
    m.disc(x,36.355,4.792,2.334,18.858,0xd8d5c9,m.near?26:14);
    m.disc(x,36.355,4.829,18.786,19.018,band,m.near?26:14);
    m.disc(17.626*s,39.883,2.635,2.319,6.689,0xd2ccbb,18);
    m.rect(17.626*s,41.022,4.89,2.461,6.648);
    if(m.near)for(let i=1;i<=12;i++){
      const y=2.32+.326*i;
      m.ring(17.626*s,39.883,2.647,2.647,y,2.647,2.647,y+.041,0xb5af9c,16,null);
    }
    m.box(s*24.47,41.762,5.91,4.179,2.301,17.771,limestone);
    m.rect(s*24.47,41.762,5.91,4.179,17.771);
    m.box(s*24.47,43.942,5.923,.206,16.9,17.836,0xe8e2ce);
    m.box(s*27.101,32.9,1.492,20.676,1.64,17.753,limestone);
    m.rect(s*27.101,32.9,1.492,20.676,17.753);
    m.frame(s*27.875,33.41,-s*PI/2,()=>{
      m.box(0,0,10.597,.183,2.371,15.581,0xd2d0c3);
      m.box(-2.343,.117,1.293,.142,2.468,11.38,glass,TEX.glass,1.5,1.822);
      m.box(.426,.125,4.133,.146,9.798,11.381,glass,TEX.glass,1.324,1.879);
    });
  }
  m.box(0,42.356,43.776,3.892,6.6,8.106,limestone);
  m.rect(0,42.357,43.776,3.892,17.69,6.6);
  m.box(0,42.318,43.781,3.848,14.961,17.654,limestone);
  m.box(0,41.16,43.49,1.428,8.061,14.972,0x293237,TEX.glass,2.784,1.734);
  m.box(0,42.295,32.464,1.064,9.06,14.096,limestone);
  panel(m,0,42.875,4.816,9.27,13.7,crest);
  for(const s of both) {
    // Four tapered sun baffles project forward from the recessed glass.
    for(let i=0;i<4;i++){
      const y=9.365+i*1.36,u=s*(10.375+.348*Math.abs(i-1.5));
      const a=[u,y,42.891],b=[21.638*s,y,44.31],c=[21.638*s,y,41.88];
      m.tri(a,b,c,granite);
      m.tri(rise(c,.222),rise(b,.222),rise(a,.222),linen);
      m.face(a,b,rise(b,.222),rise(a,.222),chalk);
      m.face(a,c,rise(c,.222),rise(a,.222),plinth);
    }
  }
  m.box(0,40.826,.902,.293,5.759,6.434,0x90342a);
}

function stageHouse(m) {
  m.box(1.299,-26.538,35.758,28.82,.083,28.26,limestone);
  m.box(1.299,-37.363,29.124,9.59,.18,28.39,limestone);
  m.rect(1.299,-26.538,35.758,28.82,28.38);
  m.rect(1.299,-37.363,29.124,9.59,28.39);
  m.box(1.299,-26.493,36.048,29.105,28.128,28.639,0xb6b6ac);
  for(const s of both)m.frame(1.299,-26.52,s>0?0:PI,()=>{
    m.box(0,14.409,30.32,.346,21.684,26.308,plinth);
    for(let i=-4;i<=4;i++) {
      m.box(i*3.214,14.67,3.074,.317,21.756,26.212,0xd6d2c2);
      m.box(i*3.214,14.885,3.019,.155,23.366,23.741,glass);
    }
  });
  m.box(0,31.147,.098,.108,17.622,19.819,band);
  m.box(-.672,31.147,1.344,.073,18.636,19.441,0xb13e36);
}

export function hwangbuk(m){
  // Retain the public road on the western edge. The open plaza is on
  // the opposite side of the stage house, facing south-west.
  deck(m,-.48,62.3,78.062,43.38,-.619,.129,0xb8b4a6);
  deck(m,-1.044,43.696,37.06,9.026,.046,2.346,0xd1cbb7);
  m.frame(-1.044,0,0,()=>{
    foyer(m);
    for(let i=0;i<13;i++){
      const t=2.346-i*(2.346-.129)/13,z=48.209+.392*i;
      m.box(0,z+.196,37.06+i*.751,.392,-.12,t,tint(granite,.964+.035*(i%2)));
      m.tread(0,z+.196,37.06+i*.751,.392,t);
      if(m.near)m.box(0,z+.392,37.06+i*.751,.057,t-.077,t,linen);
      // The same treads return around both corners towards the wings.
      if(i>0)for(const s of both){
        const x=s*(18.53+(i-.5)*.3755),d=z-46.841;
        m.box(x,z-d/2,.3755,d,-.12,t,granite);
        m.tread(x,z-d/2,.3755,d,t);
      }
    }
    for(const s of both) {
      deck(m,22.95*s,43.012,8.84,7.658,.053,2.346,0xd1cbb7);
      urn(m,s*17.618,46.822);
      m.box(s*23.473,46.535,7.736,.523,2.329,3.053,limestone);
      m.box(s*23.473,46.557,7.792,.572,3.177,3.339,linen);
      m.rect(s*23.473,46.535,7.736,.523,3.324);
      if(m.near)for(let j=0;j<=9;j++)m.box(s*(19.83+j*.816),46.541,.303,.467,3.023,3.193,granite);
    }
  });
  stageHouse(m);
  m.box(.866,3.262,54.065,36.938,.086,14.889,limestone);
  m.box(.866,3.262,54.552,37.468,14.758,15.44,band);
  m.rect(.866,3.262,54.065,36.938,15.44);
  for(const s of both) {
    m.frame(.866+s*27.06,3.447,-s*PI/2,()=>{
      m.box(0,0,36.956,.279,.097,2.016,plinth,TEX.stone,1.144,.433);
      for(let j=-5;j<=5;j++){
        const x=j*3.182;
        m.box(x,.17,1.411,.232,3.268,5.426,glass,TEX.glass,1.126,1.546);
        m.box(x,.17,1.411,.232,8.61,10.873,glass,TEX.glass,1.126,1.546);
        if(m.near)m.box(x+1.574,.178,.349,.476,2.006,13.175,limestone);
      }
      m.box(0,.173,35.419,.319,12.254,12.847,band);
    });
  }
  annex(m,-22.447,-24.263,12.041,19.214,13.182,2);
  annex(m,-.054,-37.052,49.56,6.282,12.915,2);
  annex(m,2.33,-43.967,47.103,7.287,12.425,2);
  annex(m,23.818,-28.494,9.111,24.056,13.561,2);
  annex(m,38.52,-30.478,20.412,20.129,8.633,1);
  annex(m,58.472,-31.413,19.63,30.615,12.793,2);
  annex(m,29.412,27.586,3.234,11.861,15.938,2);
}
