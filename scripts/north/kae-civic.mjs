// Kaesong's gate, station square and Panmungwan. Footprints are from OSM.
// Namdaemun follows fig. 13 of UNESCO nomination 1278rev. The other
// elevations and the unseen faces of all three sites are interpretations.
import { PI, TAU, sin, cos, tint, mix, TEX } from './model-kit.mjs';

const sides=[-1,1], stone=0xb7b09f, ash=0x968f83, lime=0xe4dfd1, shade=0x514d43;
const chestnut=0x73392c, vermilion=0x863f33, wood=0x492d26, green=0x356357;
const slate=0x525358, pine=0x294937, bronze=0x534731, buff=0xcebeaa, steel=0x4a5654;
const art={
  ivy:[4,4,124,106], sign:[129,4,251,90], plaque:[129,95,251,130],
  beam:[4,112,124,133], eave:[4,138,124,156], rafters:[4,160,124,186],
  lotus:[4,191,64,252], window:[69,191,95,252], door:[100,191,126,252],
  name:[132,136,251,170], sash:[132,175,174,251], glass:[179,175,221,250],
  frame:[226,176,252,207], relief:[226,211,252,236], lamp:[226,242,252,251],
  hedge:[4,8,124,41]
};
const uv=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
function patch(m,a,b,c,d,key,color=0xffffff){
  const [l,t,r,h]=art[key];
  m.face(a,b,c,d,color,TEX.clock,[uv(l,h),uv(r,h),uv(r,t),uv(l,t)]);
}
function panel(m,x,z,w,y,h,key,col){
  const a=x-w/2,b=x+w/2;
  patch(m,[a,y,z],[b,y,z],[b,y+h,z],[a,y+h,z],key,col);
}
function bottom([x,y,z],dy){return [x,y-dy,z];}
function walk(m,x,z,w,d,y,low=-.32,col=stone){
  m.box(x,z,w,d,low,y,ash,m.near?TEX.stone:0,1.05,.42,col);
  m.tread(x,z,w,d,y);
}
function paving(m,x,z,w,d,y,col){
  if(!m.near)return;
  const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2;
  m.wall([a,y,e],[b,y,e],[a,y,c],[b,y,c],col,TEX.paving,w/.74,d/.56);
}
// The outer end of each stair lies towards +Z.
function steps(m,x,z,w,d,low,high,n){
  if(!m.near){
    m.face([x-w/2,low,z+d],[x+w/2,low,z+d],[x+w/2,high,z],[x-w/2,high,z],stone);
    return;
  }
  for(let i=0;i<n;i++){
    const y=high-i*(high-low)/n;
    walk(m,x,z+(i+.5)*d/n,w,d/n,y,low-.2,tint(stone,i%2?.98:1.02));
    m.box(x,z+(i+.96)*d/n,w+.02,.05,y-.065,y+.006,0xcac3b0);
  }
}
function crown(m,x,z,y,r,h,col,seed){
  const n=m.near?7:5;
  function p(i,j){
    const a=i*TAU/n+seed, R=r*[.63,1,.79,.23][j]*(.95+.095*sin(seed+i*17));
    return [x+R*cos(a),y+h*([0,.28,.67,.95][j]+.055*cos(i*5+seed+j)),z+R*sin(a)];
  }
  for(let i=0;i<n;i++){
    for(let j=0;j<3;j++)m.face(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),
      tint(col,.73+.162*j+.1*cos(seed+i*19+j)));
    m.tri(p(i,3),p(i+1,3),[x,y+h,z],tint(col,1.2));
  }
}
function clipped(m,x,z,y,r,h,k){
  m.disc(x,z,r*.118,y-.47,y+.34*h,0x64533f,5);
  crown(m,x,z,y+.16*h,r,.84*h,k%3===0?0x395833:0x3f6239,k);
  if(h>2.4)m.rect(x,z,.3,.3,y+1.8);
}

// Concave roof slopes meet in four swept corner ridges. The gable starts
// at the shoulder. Its base closes exactly on the short roof underneath.
function paljak(m,w,d,y,h,civic=false,small=false){
  const a=w/2,b=d/2,stop=small?0:.54,cut=small?0:Math.min(a*.46,b*.5);
  const lift=small?.11:Math.min(.84,h*.26), thick=small?.19:.32;
  const field=civic?0x497b71:slate, cap=civic?0x264d49:0x353234;
  const span=t=>a-cut*(stop?Math.min(t/stop,1):1);
  const base=t=>y+h*t*(.34+.66*t);
  const curl=(u,t)=>lift*u**4*(1-t*.69);
  const p=(f,u,t)=>[span(t)*u,base(t)+curl(u,t),f*b*(1-t)];
  const end=(f,u,t)=>[f*span(t),base(t)+curl(1,t)*(u**4+(1-u**4)*t/stop),u*b*(1-t)];
  const rows=small?[0,.44,1]:m.near?[0,.27,stop,.79,1]:[0,stop,1];
  const n=small?2:m.near?Math.ceil(w/6)*2:civic?2:4;
  function skin(P,f,L,R,t,v,j){
    const A=P(f,L,t),B=P(f,R,t),C=P(f,R,v),D=P(f,L,v);
    if(m.near){
      const k=Math.min(1,Math.hypot(A[0]-B[0],A[2]-B[2])/(small?2.25:2.55));
      m.face(A,B,C,D,tint(field,1+t*.116),TEX.tile,[[0,0],[k,0],[k,1],[0,1]]);
    }else m.face(A,B,C,D,tint(field,1+t*.09));
    if(j!==1)return;
    const U=bottom(A,thick),V=bottom(B,thick);
    if(!m.near){
      if(!civic)m.face(U,V,B,A,wood);
      return;
    }
    if(civic)m.face(U,V,B,A,lime);
    else patch(m,U,V,B,A,'eave');
    const lower=q=>[q[0],y-thick-.15,q[2]];
    patch(m,U,V,lower(C),lower(D),'rafters',civic?0xc3ccc3:0xffffff);
    m.beam(bottom(A,thick*.72),bottom(B,thick*.72),small?.064:.096,civic?cap:wood);
  }
  function crest(A,B,width,q){
    m.face(A,B,bottom(B,-q),bottom(A,-q),civic?0x8ca69a:lime);
    m.beam(bottom(A,-q),bottom(B,-q),width,cap);
  }
  for(const f of sides){
    for(let j=1;j<rows.length;j++){
      const t=rows[j-1],v=rows[j];
      for(let i=0;i<n;i++)skin(p,f,2*i/n-1,2*(i+1)/n-1,t,v,j);
      if(t<stop)for(let i=0;i<(m.near?6:2);i++){
        const count=m.near?6:2;
        skin(end,f,2*i/count-1,2*(i+1)/count-1,t,v,j);
      }
      for(const s of sides){
        const A=p(s,f,t),B=p(s,f,v);
        if(t>=stop){
          const K=p(s,f,stop),M=[K[0],K[1],0];
          m.tri(A,B,M,civic?0x834f40:chestnut);
          if(m.near)m.beam(bottom(A,.14),bottom(B,.14),small?.116:.215,civic?lime:wood);
        }
        if(!m.near)continue;
        crest(A,B,small?.12:.168,small?.14:t<stop?.085:civic?.14:.32);
      }
    }
    if(!m.near)continue;
    const Q=p(1,f,stop),K=p(1,f,1);
    m.beam(Q,p(-1,f,stop),small?.13:.225,civic?lime:wood);
    if(!small){
      for(let i=-3;i<=3;i++){
        const r=Math.abs(i)/4;
        m.beam([Q[0],Q[1],i*Q[2]/4],[Q[0],K[1]-(K[1]-Q[1])*r**.78,i*Q[2]/4],
          i?.085:.146,civic?0x744238:0x5d3024);
      }
      for(const s of sides){
        const [x,u,z]=p(s,f,0);
        m.beam([x,u,z],[x+f*.09,u+.37,z+.04*s],.135,cap);
      }
    }
    const v=small?.26:civic?.45:.79;
    m.beam(bottom(K,-v*.74),[K[0]+f*.16,K[1]+v,0],small?.13:.227,cap);
  }
  for(let i=0;i<n;i++){
    const A=p(1,2*i/n-1,1),B=p(1,2*(i+1)/n-1,1),r=small?.16:civic?.23:.56;
    if(m.near)crest(A,B,small?.17:.238,r);
    else m.face(A,B,bottom(B,-r),bottom(A,-r),civic?pine:lime);
  }
  if(m.near){
    const u=span(rows[1]),v=b*(1-rows[1]),t=y-thick-.15;
    m.face([-u,t,v],[u,t,v],[u,t,-v],[-u,t,-v],civic?0x8b7964:wood);
  }
}

// UNESCO 1278rev, fig. 13. The central timber floor sits a few steps
// above the side bays. The bell hangs in the western bay.
const deck=3.928, half=11.397, stairRun=4.071, gateDepth=5.46;
function gateFloor(m,r,soffit) {
  const x=2.699, z=-.0265, w=2*x, depth=8.225, y=deck+.618;
  // The raised middle ends at the column axes. Both narrow aprons
  // outside it remain level with the stone landings beside the stairs.
  m.loft(0,z,2*r+.06,depth,y,soffit);
  for(const s of sides){
    const v=z+s*depth/2,end=s*gateDepth;
    m.loft(0,(v+end)/2,2*r+.06,Math.abs(end-v)+.038,deck,soffit);
    m.tread(s*(r+x)/2,z,x-r,depth,y);
  }
  m.box(0,z,w,depth,deck+.39,m.near?y-.048:y,wood);
  for(const s of sides) {
    // The short stone steps on each side line up with the doors.
    for(let i=0;i<2;i++) {
      const u=s*(x+.134+.268*i), k=deck+.206*(2-i);
      m.box(u,0,.268,1.39,deck-.02,m.near?k-.05:k,stone);
      if(m.near)m.box(u+s*.013,0,.292,1.46,k-.054,k,buff);
      m.tread(u,0,.268,1.39,k);
    }
    if(!m.near)continue;
    m.box(s*x,z,.168,depth+.02,deck+.378,y,chestnut);
    m.box(0,z+s*(depth/2-.048),w-.14,.12,deck+.378,y,chestnut);
    for(let i=-3;i<=3;i++) {
      const v=z+i*1.25;
      m.box(s*(x-.123),v,.269,.2,deck,deck+.406,wood);
      m.box(s*(x+.071),v,.099,.121,deck+.496,deck+.574,buff);
    }
  }
  if(!m.near)return;
  // Eleven rows of boards set between the transverse timbers.
  const l=(depth-.22)/11, width=(w-.2)/17;
  for(let i=0;i<11;i++) {
    const v=z+(i-5.5)*l;
    for(let j=0;j<17;j++) {
      const a=(j-8.5)*width+.015,b=a+width-.022;
      const col=tint(0x946c4a,.94+.086*cos(i*9+j*13));
      m.face([a,y,v+l-.053],[b,y,v+l-.053],[b,y,v+.048],[a,y,v+.048],col);
    }
    if(i)m.box(0,v,w-.18,.09,y-.043,y,0x6e4733);
  }
}

// AKS E0001646 describes drainage at all four corners of the stone base.
function scupper(m,x,z,y) {
  m.box(x,z,.412,.688,y-.254,y-.146,stone);
  m.box(x,z+.092,.172,.492,y-.145,y-.114,shade);
  for(const s of sides)m.box(x+.154*s,z,.115,.677,y-.151,y-.034,buff);
}

function gateFlight(m) {
  const w=1.87,n=19,r=w/2,d=stairRun/n,h=deck/n;
  if(!m.near)return steps(m,0,0,w,stairRun,0,deck,n);
  for(let i=0;i<n;i++){
    // Chamfer the nosing into the front of the riser, with one top plane.
    const y=deck-i*h,z=i*d,b=z+d,a=b-.046;
    m.face([-r,y,z],[r,y,z],[r,y,a],[-r,y,a],tint(stone,i%2?.972:1.036));
    m.face([-r,y,a],[r,y,a],[r,y-.044,b],[-r,y-.044,b],buff);
    m.face([-r,y-.044,b],[r,y-.044,b],[r,y-h,b],[-r,y-h,b],ash);
    m.tread(0,(z+b)/2,w,d,y);
    for(const x of [-r,r]){
      m.face([x,-.21,z],[x,-.21,b],[x,y-.044,b],[x,y,a],ash);
      m.tri([x,-.21,z],[x,y,a],[x,y,z],stone);
    }
  }
}

function baseGate(m){
  const Y=.777,R=2.532,A=R+.443,n=m.near?21:9;
  const arc=(i,r,z)=>[r*cos(i*PI/n),Y+r*sin(i*PI/n),z];
  const outer=(x,z)=>[x,deck,z];
  for(let i=0;i<n;i++){
    const a=arc(i,R,gateDepth),b=arc(i+1,R,gateDepth);
    const c=arc(i+1,R,-gateDepth),d=arc(i,R,-gateDepth);
    m.wall(a,d,b,c,tint(0x7b7367,1+.08*sin(i*23)),m.near?TEX.stone:0,11,1);
    for(const s of sides){
      const z=s*gateDepth;
      const p=arc(i,R,z),q=arc(i+1,R,z),t=arc(i,A,z),u=arc(i+1,A,z);
      m.face(p,q,u,t,tint(0xa1987f,.9+.09*cos(i*29)));
      m.face(t,u,outer(u[0],z),outer(t[0],z),tint(0x4b5030,.98+.084*sin(i*12)));
      if(m.near){
        m.beam(t,p,.033,0x594f3f);
        const v=arc(i,A-.09,z+.063*s),w=arc(i+1,A-.09,z+.063*s);
        if(i%4!==2)patch(m,v,w,outer(u[0],z+s*.063),outer(t[0],z+s*.063),'ivy',0xb2b6a7);
      }
    }
  }
  for(const s of sides){
    const x=s*(half+A)/2;
    m.box(x,0,half-A,gateDepth*2,-.35,deck,ash,m.near?TEX.stone:0,1,.42,stone);
    if(m.near) {
      // Courses of dressed stone run from the springing to each portal.
      m.box(s*(R+.081),0,.321,gateDepth*2+.185,Y-.129,Y+.055,0xaa9981);
      m.box(s*(R+.116),0,.321,gateDepth*2+.024,.15,.291,ash);
      for(let k=0;k<9;k++) {
        const u=s*(3.24+k*.964);
        for(const f of sides)m.box(u,f*(gateDepth-.592),.922,.331,deck-.044,deck+.028,tint(stone,.93+.056*sin(k*15)));
      }
      m.frame(s*(half-.525),s*gateDepth,s>0?0:PI,()=>scupper(m,0,0,deck));
      m.frame(s*(half-.525),-s*gateDepth,s<0?0:PI,()=>scupper(m,0,0,deck));
    }
    m.wall([s*R,-.3,-gateDepth],[s*R,-.3,gateDepth],[s*R,Y,-gateDepth],[s*R,Y,gateDepth],
      0x968b77,m.near?TEX.stone:0,12,3);
    for(const z of [-gateDepth,gateDepth]){
      m.face([s*R,-.3,z],[s*A,-.3,z],[s*A,Y,z],[s*R,Y,z],0x968b77);
    }
    m.tread(s*(half+R)/2,0,half-R,gateDepth*2,deck);
    for(const side of sides){
      const z=side*gateDepth,face=z+side*.04;
      for(let i=0;i<2;i++){
        const u=s*(A+i*(half-A)/2),v=s*(A+(i+1)*(half-A)/2);
        if(m.near)patch(m,[u,.04,face],[v,.04,face],[v,3.8,face],[u,3.8,face],'ivy',i?0xe9e4ca:0xdee1cc);
        else m.face([u,.02,face],[v,.02,face],[v,3.8,face],[u,3.8,face],0x46522f);
      }
      if(m.near)for(let j=0;j<9;j++){
        const u=s*(3.14+j*.96),sy=2.42+.77*sin(j*21+side);
        crown(m,u,face+side*.025,sy-.4,.26+.12*sin(j*13),3.86-sy,0x46532f,j);
      }
      m.box(s*(half+2.6)/2,z-side*.18,half-2.658,.277,deck-.034,deck+.49,ash,m.near?TEX.stone:0,.9,.245);
      m.box(s*(half+2.6)/2,z-side*.18,half-2.58,.435,deck+.49,deck+.58,stone);
      m.rect(s*(half+2.6)/2,z-side*.18,half-2.6,.38,deck+.78);
    }

    // Two side flights, stone cheeks and ivy on the triangular banks.
    m.frame(s*half,0,-s*PI/2,()=>{
      gateFlight(m);
      for(const f of sides){
        const q=f*1.074,back=f*gateDepth,front=f*5.73;
        const a=[q,deck,0],b=[q,-.07,stairRun],c=[front,-.07,stairRun],d=[back,deck,0];
        if(m.near)patch(m,b,c,d,a,'ivy',0xb6c18c);
        else m.face(a,b,c,d,0x566730);
        m.tri(d,c,[back,-.07,0],0x42502a,m.near?TEX.stone:0);
        m.tri(a,b,[q,-.07,0],ash);
        m.block([[q,0],[back,0],[front,stairRun],[q,stairRun]],deck+.36);
        m.box(f*3.03,-.18,4.086,.274,deck-.046,deck+.49,ash,m.near?TEX.stone:0,.9,.245);
        m.box(f*3.013,-.18,4.095,.43,deck+.49,deck+.58,stone);
        m.rect(f*3.03,-.18,4.14,.38,deck+.73);
        if(!m.near)continue;
        m.beam([q,deck+.11,0],[q,.16,stairRun+.04],.213,stone);
        m.box(q,stairRun,.269,.29,-.15,.24,stone);
        for(let j=0;j<3;j++){
          const x=f*(1.86+j*1.46),dy=1.13+.53*sin(j*11+s+f);
          crown(m,x,stairRun*(1-dy/deck),dy-.45,.72,.97,0x505e2f,j);
        }
      }
    });
  }
  m.face([-A,deck,gateDepth],[A,deck,gateDepth],[A,deck,-gateDepth],[-A,deck,-gateDepth],stone);
  for(const s of sides){
    m.box(0,s*5.28,5.242,.316,deck-.026,deck+.29,stone);
    m.box(0,s*5.28,5.32,.47,deck+.29,deck+.37,ash);
    m.rect(0,s*5.28,5.23,.411,deck+.706,deck-.1);
  }
  gateFloor(m,R,Y+R-.13);
}
function smallDoor(m,x){
  m.frame(x,0,x>0?-PI/2:PI/2,()=>{
    for(const s of sides){
      m.box(s*.96,0,.164,1.84,deck,6.31,lime);
      m.rect(s*.96,0,.21,1.96,6.34);
      for(const f of sides)m.box(s*.956,f*.85,.266,.241,deck-.061,6.44,chestnut);
      if(m.near){
        m.box(s*.953,0,.211,1.449,deck+.77,deck+.87,chestnut);
        m.box(s*.953,0,.214,1.449,deck+.1,deck+.21,wood);
        m.box(s*.824,-.21,.089,.89,deck+.08,6.15,chestnut);
        for(const y of [4.39,5.6])m.box(s*.761,-.21,.06,.86,y,y+.08,wood);
        m.disc(s*.737,-.523,.065,4.84,5,0x99784c,5);
      }
    }
    m.box(0,0,2.26,2,6.19,6.48,wood);
    paljak(m,3.41,3.02,6.7,.605,false,true);
  });
}
function pavilionColumn(m,x,z){
  m.rect(x,z,.57,.57,7.89);
  if(!m.near){m.box(x,z,.39,.39,deck,8.19,chestnut);return;}
  m.box(x,z,.686,.686,deck-.051,deck+.152,ash);
  m.ring(x,z,.341,.341,deck+.152,.292,.292,deck+.662,stone,8);
  m.ring(x,z,.26,.26,deck+.66,.207,.207,7.727,vermilion,10,null);
  m.box(x,z,.58,.58,7.55,7.74,wood);
  for(let i=0;i<3;i++){
    const y=7.73+i*.21,q=.69+i*.305;
    m.box(x,z,q,.452,y,y+.176,i===1?green:chestnut);
    m.box(x,z,.408,q+.143,y+.024,y+.2,green);
    for(const f of sides){
      m.box(x,z+f*(q*.5+.149),.248,.185,y+.065,y+.249,chestnut);
      m.box(x+f*q*.5,z,.125,.322,y+.063,y+.222,0x667356);
    }
  }
}
function tie(m,length){
  for(const h of [7.53,7.828]){
    m.box(0,0,length,.347,h,h+.281,green);
    if(m.near)for(const s of sides)panel(m,0,s*.265,length,h,.27,'beam');
  }
  if(!m.near)return;
  m.box(0,0,length,.328,8.142,8.423,wood);
  const n=Math.round(length/1.31);
  for(let i=0;i<n;i++){
    const x=length*((i+.5)/n-.5);
    m.box(x,0,.249,1.06,8.124,8.411,green);
    m.box(x,0,.159,1.33,8.288,8.513,0x8e5331);
    m.box(x,0,.38,.605,8.011,8.154,chestnut);
  }
}

// Yonbok Temple bell, cast in 1346. Rippled lip, dark open interior,
// three moulding bands and two opposed loops under the suspension beam.
function yonbok(m){
  m.frame(-4.8,0,0,()=>{
    const Y=4.176,N=m.near?24:12;
    const ring=(i,r,y)=>[r*cos(i*TAU/N),Y+y+(y<.3?.052*cos(6*i*TAU/N):0),r*sin(i*TAU/N)];
    const profile=m.near?[[.718,.04],[.95,.04],[.944,.137],[.91,.196],[.872,.456],[.816,1.38],[.782,1.63],[.712,2.226],[.622,2.44],[.46,2.579],[.21,2.67]]:
      [[.95,0],[.78,1.74],[.7,2.4],[.24,2.665]];
    for(let j=1;j<profile.length;j++)for(let i=0;i<N;i++){
      const a=ring(i,...profile[j-1]),b=ring(i+1,...profile[j-1]),c=ring(i+1,...profile[j]),d=ring(i,...profile[j]);
      m.face(a,b,c,d,tint(bronze,(j===1?.58:1)+.08*sin(i*15)));
    }
    m.block(Array.from({length:12},(_,i)=>[.95*cos(i*TAU/12),.95*sin(i*TAU/12)]),7.49,deck+.168);
    if(!m.near)return;
    m.disc(0,0,.722,Y+.06,Y+.106,0x251f17,N);
    const bands=[[.31,.91],[.42,.893],[1.29,.844],[1.36,.842],[1.43,.84],[1.5,.827],[1.57,.823],[2.23,.739],[2.37,.68],[2.535,.562]];
    for(const [y,r] of bands)m.ring(0,0,r,r,Y+y,r-.012,r-.012,Y+y+.048,0x74653f,N,null);
    for(let i=0;i<8;i++){
      m.frame(0,0,(i+.5)*TAU/8,()=>{
        for(const [y,u,w,z,q] of [[.55,1.164,.474,.878,.842],[1.69,2.169,.446,.791,.746]]){
          patch(m,[-w/2,Y+y,z],[w/2,Y+y,z],[w/2,Y+u,q],[-w/2,Y+u,q],'lotus',i%2?0xa69a81:0xc5b791);
        }
        m.beam([.313,Y+1.71,.722],[.267,Y+2.21,.664],.029,0x947843);
      });
    }
    m.disc(0,0,.24,Y+2.602,Y+2.731,0x5a5038,12);
    m.beam([0,7.215,0],[0,7.645,0],.13,0x423e32,6);
    for(const s of sides){
      const curve=[[.025,3.12],[.144,3.23],[.269,3.17],[.375,2.972],[.304,2.887],[.198,2.914],[.19,2.74],[.43,2.602]];
      for(let i=1;i<curve.length;i++){
        const v=([x,y])=>[s*x,Y+y,s*.036];
        m.beam(v(curve[i-1]),v(curve[i]),.105,0x776742,5);
      }
      m.beam([.327*s,Y+3.11,.035*s],[.448*s,Y+2.97,.035*s],.13,bronze);
      m.disc(.405*s,.093*s,.039,Y+3.04,Y+3.114,0x9c8151,6);
    }
    m.box(0,0,.316,8.45,7.443,7.86,wood);
  });
}
function hedge(m,vertices,high=.828){
  for(let i=1;i<vertices.length;i++){
    const [x,z]=vertices[i-1],[u,v]=vertices[i],w=Math.hypot(u-x,v-z);
    m.frame((x+u)/2,(z+v)/2,Math.atan2(v-z,u-x),()=>{
      m.box(0,0,w+.18,.89,-.57,high,tint(0x30452a,.91+.129*sin(i)),0,3,3,0x4b6134);
      m.rect(0,0,w,.89,high);
      if(m.near){
        m.box(0,0,w,.973,-.59,.126,ash);
        for(const side of sides){
          const n=Math.ceil(w/3);
          for(let j=0;j<n;j++)panel(m,w*((j+.5)/n-.5),side*.464,w/n,.132,high-.132,'hedge',0x9bb896);
        }
      }
    });
  }
}
export function namdae(m){
  baseGate(m);
  for(const s of sides){
    smallDoor(m,s*10.18);
    for(const z of [-4.139,0,4.086])pavilionColumn(m,s*6.945,z);
    for(const z of [-4.139,4.086])pavilionColumn(m,s*2.699,z);
    for(const z of [-2.07,2.043])m.frame(s*6.945,z,PI/2,()=>tie(m,z<0?4.139:4.086));
    for(const z of [-4.139,4.086])m.frame(s*4.822,z,0,()=>tie(m,4.246));
    m.frame(0,s<0?-4.139:4.086,0,()=>tie(m,5.398));
  }
  if(m.near){
    m.box(0,0,14.76,9.14,8.34,8.55,wood);
    for(let i=-4;i<=4;i++){
      const x=i*1.473;
      for(const z of [-2.15,2.15]){
        patch(m,[x-.675,8.317,z-2.033],[x+.675,8.317,z-2.033],[x+.675,8.317,z+2.033],[x-.675,8.317,z+2.033],'rafters',0x947b65);
      }
    }
    m.box(0,4.562,2.92,.155,7.383,8.321,wood);
    panel(m,0,4.656,2.859,7.44,.833,'plaque');
    for(const x of [-6.94,-2.699,2.699,6.94])m.box(x,0,.205,8.575,7.975,8.365,green);
  }else m.box(0,0,14.85,9.3,8.1,8.981,wood);
  paljak(m,20.32,13.42,8.934,2.812);
  yonbok(m);
  // Four clipped planting islands keep both axes of the roundabout open.
  hedge(m,[[3.03,-7.04],[3.2,-16.08],[7.15,-15.42],[13.68,-12.82],[18.72,-8.08],[21.1,-4.54],[21.29,-1.7],[16.67,-1.7]]);
  hedge(m,[[2.91,7],[2.91,15.69],[9.87,14.04],[16.64,10.48],[19.94,6.53],[21.14,1.88],[16.59,1.73]]);
  hedge(m,[[-2.932,-7.03],[-2.903,-16.31],[-6.57,-15.8],[-13.27,-12.51],[-18.66,-8.12],[-19.62,-6.11],[-20.33,-1.84],[-16.78,-1.84]]);
  hedge(m,[[-2.86,7],[-2.98,15.59],[-10.12,13.37],[-13.58,11.4],[-16.99,8.61],[-19.5,5.28],[-20.17,1.61],[-16.66,1.66]]);
  if(!m.near)return;
  for(const [z,d,col] of [[0,10.92,0x938774],[-11.4,11.88,0xd0c9b7],[11.4,11.88,0xc6bfae]]){
    paving(m,0,z,4.935,d,.108,col);
  }
  m.tread(0,0,4.935,34.68,.108);
  for(const s of sides){
    paving(m,s*18.344,0,5.752,2.14,.08,0xc5bca5);
    m.tread(s*18.344,0,5.752,2.14,.08);
  }
  m.frame(5.91,-14.55,PI-.13,()=>{
    for(const x of [-.755,.755])m.box(x,0,.116,.116,-.33,3.28,0xa6a9a3);
    m.box(0,0,3.16,.186,1.23,3.474,0x9fa09a);
    panel(m,0,.12,3.12,1.26,2.188,'sign');
    m.rect(0,0,3.16,.21,3.46);
  });
}

// Kaesong Station. OSM distinguishes the newer drum and covered walkway
// from the annex, the older hall and the split garden on the east forecourt.
const pearl=0xe2dfd7, concrete=0xc3c1b9, glass=0x597772;
function portal(m,x,z,w,y,h,col=lime){
  m.box(x,z,w+.29,.31,y,y+h+.151,shade);
  for(const s of sides){
    m.box(x+s*(w/2+.083),z+.094,.181,.39,y,y+h+.15,col);
    panel(m,x+s*w*.25,z+.176,w*.5-.021,y+.041,h-.063,'door',0xf9f8ef);
  }
  m.box(x,z+.136,w+.51,.386,y+h,y+h+.185,col);
}
function windowRow(m,x,z,w,n,y,h,width,frame=lime){
  if(!m.near)return;
  for(let i=0;i<n;i++){
    const u=x+w*((i+.5)/n-.5);
    panel(m,u,z+.038,width,y,h,'window',i%4===1?0xb9c4bb:0xe8f0ec);
    m.box(u,z+.08,width+.127,.213,y-.107,y+.054,frame);
  }
}
function hall(m,x,z,w,d,h,c=pearl){
  m.box(x,z,w,d,-.64,h,c,m.near?0:TEX.office,2.71,4.5,concrete);
  m.rect(x,z,w,d,h);
  if(!m.near)return;
  m.box(x,z,w+.16,d+.16,-.53,.65,0x918e83,TEX.stone,1.31,.44);
  m.box(x,z,w+.22,d+.22,h-.61,h-.404,ash);
  m.box(x,z,w+.38,d+.38,h-.404,h-.228,lime);
  for(const s of sides){
    m.box(x,z+s*(d/2-.14),w,.287,h,h+.304,c);
    m.box(x+s*(w/2-.14),z,.287,d-.574,h,h+.304,c);
  }
}
function rotunda(m){
  const R=9.51,N=m.near?24:16;
  const D=R*cos(PI/N),w=2*R*sin(PI/N);
  m.frame(-.06,.278,0,()=>{
    const rim=[];
    for(let i=0;i<N;i++){
      const angle=i*TAU/N;
      rim.push([-R*sin(angle-PI/N),R*cos(angle-PI/N)]);
      m.frame(0,0,angle,()=>{
        if(!m.near){
          m.face([-w/2,-.51,D],[w/2,-.51,D],[w/2,12.56,D],[-w/2,12.56,D],glass);
          return;
        }
        const bay=Math.min(i%(N/2),N/2-i%(N/2)),entrance=bay<2;
        m.face([-w/2,-.42,D],[w/2,-.42,D],[w/2,.71,D],[-w/2,.71,D],steel);
        for(let j=0;j<3;j++){
          const y=.65+j*3.98;
          const col=tint(0xffffff,.86+.12*cos(3*angle-.91*j));
          if(!j&&entrance)portal(m,0,D,w-.175,.149,3.98);
          else panel(m,0,D,w,y,4,'glass',col);
        }
        m.box(-w/2,D,.136,.197,.26,12.61,0xbec1b3);
        for(const y of [4.46,8.45])m.box(0,D,w+.046,.19,y,y+.171,0xbabdba);
      });
    }
    m.block(rim,13.69);
    m.disc(0,0,9.96,12.54,13.69,pearl,N);
    m.disc(0,0,5.42,13.69,17.63,0xece9df,N);
    if(!m.near){
      for(const y of [4.53,8.51])m.ring(0,0,9.679,9.679,y,9.679,9.679,y+.254,concrete,N,null,PI/N);
      return;
    }
    m.ring(0,0,10.09,10.09,12.437,10.09,10.09,12.689,steel,N,null);
    m.ring(0,0,10,10,13.195,10,10,13.34,ash,N,null);
    m.disc(0,0,10.108,13.647,13.883,concrete,N);
    m.ring(0,0,5.49,5.49,13.822,5.49,5.49,14.27,ash,N,null);
    m.disc(0,0,5.542,17.578,17.797,concrete,N);
    for(let i=0;i<12;i++)m.frame(0,0,(i+.5)*TAU/12,()=>{
      m.box(0,5.406,.049,.125,14.25,17.616,pearl);
    });
    m.frame(0,0,PI,()=>{
      m.box(0,5.29,4.51,.499,14.14,17.43,0xc6c5bc);
      for(const s of sides)panel(m,s*1.085,5.57,2.09,14.25,3.07,'frame');
    });
    m.box(0,5.232,7.81,.701,14.323,17.253,pearl);
    panel(m,0,5.619,7.63,14.713,2.197,'name');
  });
}
function stationWings(m){
  for(const s of sides){
    hall(m,s*14.06,.35,11.14,7.46,9.072,concrete);
    hall(m,s*23.31,0,7.45,11.57,9.406);
    if(!m.near)continue;
    for(const side of sides){
      m.frame(s*14.256,.35+side*3.73,side<0?PI:0,()=>{
        for(const y of [.89,5.085]){
          m.box(0,.046,9.91,.163,y,y+2.643,steel);
          for(let i=0;i<6;i++){
            const x=1.624*(i-2.5);
            panel(m,x,.153,1.622,y+.05,2.516,'glass',i%2?0xe1ddd2:0xb1baae);
          }
          m.box(0,.072,10.011,.48,y-.066,y+.087,pearl);
        }
        // Raised letter boards are visible from the tracks. The text is
        // unresolved in the panorama so only their painted relief is indicated.
        if(side<0){
          m.box(0,-.28,10.216,.42,9.01,10.811,pearl);
          for(let i=0;i<12;i++){
            const x=(i-5.5)*.769;
            panel(m,x,-.047,(i%3?1:-1)*(.677+.08*cos(i*3)),9.461+.06*cos(i),.947+.093*sin(5*i),'relief');
          }
        }
      });
      m.frame(s*23.31,side*5.785,side<0?PI:0,()=>{
        windowRow(m,0,0,5.99,4,5.03,2.352,.968);
        portal(m,0,0,3.495,.179,3.38);
        m.box(0,.46,6.037,1.566,3.779,4.06,pearl);
        for(const v of sides)m.box(v*2.89,.134,.269,.328,.14,8.68,lime);
      });
    }
    m.frame(s*27.035,0,-s*PI/2,()=>{
      m.box(0,.04,8.336,.146,5.139,6.87,steel);
      for(let i=-2;i<=2;i++)panel(m,i*1.62,.148,1.536,5.19,1.645,'window');
      m.box(0,.083,8.609,.37,5.055,5.17,concrete);
      windowRow(m,0,0,8.44,5,1.13,2.2,1.166);
    });
  }
}
function coveredWalk(m){
  m.frame(-.414,9.4,.0388,()=>{
    m.box(0,8.036,8.73,17.854,4.425,4.838,concrete,0,3,3,pearl);
    for(const s of sides){
      for(let i=0;i<4;i++){
        const z=1.32+4.98*i,x=s*3.76;
        m.box(x,z,.369,.454,0,4.479,pearl);
        m.rect(x,z,.56,.637,4.602);
        if(!m.near)continue;
        m.box(x,z,.669,.753,.12,.56,ash);
        m.box(x,z,.542,.662,4.06,4.24,steel);
      }
      if(!m.near)continue;
      m.box(s*3.76,8.135,.488,17.047,4.214,4.446,pearl);
      m.box(s*4.365,8.036,.089,17.91,4.82,4.98,steel);
    }
    if(!m.near)return;
    for(let i=0;i<4;i++){
      const z=1.32+4.98*i;
      m.box(0,z,7.413,.428,4.23,4.452,concrete);
      for(const s of sides){
        const x=1.72*s;
        m.box(x,z,1.46,.278,4.16,4.245,steel);
        patch(m,[x-.655,4.14,z-.1],[x+.655,4.14,z-.1],[x+.655,4.14,z+.1],[x-.655,4.14,z+.1],'lamp');
      }
    }
    m.box(0,16.94,8.882,.167,4.332,5.076,pearl);
    m.box(0,17.026,8.92,.124,4.292,4.394,steel);
    for(let i=-5;i<=5;i++)m.box(i*.762,8.016,.055,17.674,4.82,4.897,0xaaa89f);
  });
  m.frame(-.06,-8.516,PI,()=>{
    m.box(0,1.628,10.72,4.922,4.192,4.77,pearl);
    for(const s of sides){
      m.box(s*4.93,3.17,.299,.369,0,4.21,concrete);
      m.rect(s*4.93,3.17,.36,.42,4.25);
    }
    if(!m.near)return;
    m.box(0,4.094,10.894,.187,4.211,4.92,0xb4b3a7);
    for(let i=-5;i<=5;i++)m.box(i*.919,4.2,.053,.052,4.217,4.878,ash);
  });
}
function annex(m){
  hall(m,-41.4,2.25,24.04,12.778,8.11,0xccc6b5);
  m.box(-41.84,1.829,7.458,6.168,8.065,10.73,pearl);
  if(!m.near)return;
  m.box(-41.84,1.829,7.873,6.553,10.694,10.92,ash);
  for(const s of sides){
    m.frame(-41.4,2.25+s*6.389,s>0?0:PI,()=>{
      for(const u of sides){
        for(const h of [1.04,4.83])windowRow(m,u*6.876,0,9.334,5,h,1.977,1.386);
        m.box(u*2.241,.227,.343,.523,.139,7.582,concrete);
      }
      m.box(0,.128,23.963,.388,3.956,4.146,pearl);
      portal(m,0,.098,3.775,.134,2.96);
      m.box(0,.646,5.237,1.61,3.317,3.61,0x84958b);
      windowRow(m,0,0,3.597,2,4.738,2.056,1.626);
    });
    m.frame(-41.84,1.829+s*3.084,s>0?0:PI,()=>{
      m.box(0,.044,5.817,.127,8.741,10.146,steel);
      for(const x of [-1.81,0,1.81])panel(m,x,.136,1.781,8.78,1.323,'glass');
    });
    m.frame(-41.4+s*12.02,2.25,-s*PI/2,()=>{
      for(const h of [1.04,4.83])windowRow(m,0,0,10.241,4,h,1.977,1.397);
    });
  }
}

function earlierHall(m){
  m.frame(-110.69,2.73,0,()=>{
    hall(m,0,0,11.756,21.18,12.35,0xe6dfcb);
    if(m.near){
      // A stepped parapet and deep vertical reveals on the central tower.
      for(const f of sides){
        m.box(0,f*10.36,11.924,.69,12.321,12.99,pearl);
        m.box(0,f*10.36,9.412,.703,12.98,13.272,pearl);
        for(let i=-1;i<=1;i++)m.box(i*3.242,f*10.749,1.791,.102,12.769,13.039,0x85847c);
        m.frame(0,f*10.59,f<0?PI:0,()=>{
          for(const s of sides)m.box(s*5.641,.195,.674,.619,.161,11.829,lime);
          m.box(0,.159,9.691,.45,4.94,10.827,steel);
          for(let i=-2;i<=2;i++){
            panel(m,1.82*i,.442,1.649,5.101,5.423,'window');
            m.box(i*1.82-.897,.379,.177,.42,4.874,10.91,pearl);
          }
          m.box(4.564,.379,.177,.42,4.874,10.91,pearl);
          m.box(0,.322,10.338,.748,10.836,11.126,lime);
          for(const x of [-3.078,0,3.078])portal(m,x,.016,2.543,.134,3.992,stone);
          m.box(0,1.597,12.102,3.977,4.377,4.768,lime);
          m.box(0,1.665,12.194,4.097,4.633,4.722,0x82928a);
          for(const x of [-4.852,-2.21,2.21,4.852]){
            m.box(x,3.1,.352,.459,.11,4.398,lime);
            m.box(x,3.1,.482,.547,.098,.631,ash);
            m.rect(x,3.1,.45,.49,4.396);
          }
        });
      }
    }
    for(const s of sides){
      const len=s<0?20.94:22.551,x=s*(5.848+len*.5);
      hall(m,x,1.723,len,21.287,8.291,0xd7c8b0);
      if(!m.near)continue;
      for(const f of sides){
        m.frame(x,1.723+f*10.6435,f<0?PI:0,()=>{
          for(const y of [1.1,4.562])windowRow(m,0,.04,len-1.42,8,y,2.382,1.55,stone);
          for(let j=0;j<=4;j++){
            const u=(len-.788)*(j/4-.5);
            m.box(u,.115,.523,.318,.43,7.772,pearl);
            m.box(u,.152,.69,.423,7.431,7.753,lime);
          }
          m.box(0,.113,len,.346,4.012,4.224,pearl);
        });
      }
      m.frame(x+s*len*.5,1.723,-s*PI/2,()=>{
        for(const y of [1.1,4.562])windowRow(m,0,0,17.835,7,y,2.382,1.447);
        for(const p of sides)m.box(p*9.818,.056,.422,.279,.55,7.711,lime);
      });
      for(let j=0;j<3;j++){
        const v=x+5.88*(j-1);
        m.box(v,1.004,1.86,2.195,8.27,8.869,concrete);
        m.box(v,1.004,2.05,2.394,8.849,9.017,ash);
      }
    }
  });
}
function platformSeat(m,x,z,angle){
  m.frame(x,z,angle,()=>{
    for(const s of sides){
      m.box(.73*s,0,.125,.48,.113,.59,steel);
      m.beam([.73*s,.448,-.19],[.73*s,1.08,-.348],.098,steel);
    }
    for(let i=0;i<4;i++)m.box(0,-.21+.144*i,2.023,.129,.569,.642,0x826442);
    for(let i=0;i<3;i++)m.box(0,-.273-.043*i,2.023,.067,.741+.141*i,.862+.141*i,0x916f46);
    m.rect(0,0,2.032,.606,1.15);
  });
}
function mast(m,x,z,y){
  m.frame(x,z,0,()=>{
    m.disc(0,0,.205,y-.61,y+.638,ash,6);
    m.beam([0,y+.586,0],[0,y+5.254,0],.148,steel,6);
    m.beam([-.944,y+4.866,0],[.944,y+4.866,0],.089,steel);
    for(const s of sides){
      m.disc(.827*s,0,.219,y+4.784,y+4.945,steel,6);
      for(let j=0;j<6;j++)m.frame(.827*s,0,j*TAU/6,()=>panel(m,0,.157,.183,y+4.54,.239,'lamp'));
    }
    m.rect(0,0,.362,.362,y+5.24);
  });
}
function forecourt(m){
  // Platform edges stop short of the mapped tracks. Keep the centre
  // footpaths, station service loop and bridge onto the square clear.
  walk(m,-54,-15.49,173,16.064,.144,-.53,0xb3b0a2);
  walk(m,-9.035,24.053,90.966,24.846,.133,-.37,0xc2beb0);
  walk(m,-9.035,7.253,90.966,8.754,.133,-.37,0xbdbbab);
  walk(m,-110.25,14.885,55.459,5.548,.133,-.46,0xbfbbaa);
  for(const s of sides){
    // Half oval lawns on either side of the old station approach.
    const x=-111.236+s*7.551,z=31.579;
    m.frame(x,z,s<0?PI:0,()=>{
      const p=[0,.192,0];
      const edge=t=>[12.56*sin(t*PI)**.64,.192,-8.897*cos(t*PI)];
      for(let i=0;i<12;i++){
        const a=edge(i/12),b=edge((i+1)/12);
        m.tri(p,a,b,0x667c40);
        if(m.near)m.beam(a,b,.207,stone);
      }
      if(m.near)m.box(0,0,.211,17.92,-.13,.27,stone);
    });
    for(let j=0;j<4;j++)clipped(m,x+s*(4+1.033*sin(j)),z+(j-1.5)*3.889,.11,1.16,1.74,j);
  }
  if(!m.near)return;
  paving(m,-54,-15.49,173,16.064,.167,0xd9d4c6);
  paving(m,-9.035,24.053,90.966,24.846,.158,0xe3ddcf);
  paving(m,-9.035,7.253,90.966,8.754,.158,0xd6ccba);
  paving(m,-110.25,14.885,55.459,5.548,.158,0xddd7cc);
  for(const x of [-29.14,12.203])m.box(x,20.929,.244,31.07,.159,.191,ash);
  m.box(-9.035,32.977,90.966,.326,.159,.191,ash);
  m.box(-54,-22.1,173,.233,.157,.203,0xc4a65d);
  m.box(-54,-23.16,173,.41,.158,.197,lime);
  for(let i=0;i<26;i++)m.box(-137+i*6.56,-22.711,.064,1.49,.159,.203,ash);
  for(const x of [-129,-94,-69,-46,-17,19]){
    platformSeat(m,x,-14.603,PI);
    mast(m,x-3.861,-13.996,.146);
  }
  for(const x of [-48.41,-32.23,-13.27,14.48,31.936]){
    mast(m,x,34.406,.13);
    platformSeat(m,x+1.944,34.15,PI);
  }
  for(let i=0;i<6;i++){
    const x=-77.68+4.08*i;
    clipped(m,x,7.391,0,1.269,2.18,i);
    clipped(m,x,32.817,0,1.521,2.618,i+1);
  }
  for(let i=0;i<4;i++){
    clipped(m,-76.26,12.11+5.811*i,0,1.578,4.47+1.09*sin(i*2),i);
    clipped(m,-58.421,12.081+5.833*i,0,1.271,3.28+.53*sin(i*2),i);
  }
}
export function kaestation(m){
  forecourt(m);
  rotunda(m);
  stationWings(m);
  coveredWalk(m);
  annex(m);
  earlierHall(m);
}

// Panmungwan. The stepped facade follows the three offsets of the street
// frontage, with two gaps between wings opening away from the avenue.
const dressed=0xc9b8a2, projecting=0xeee3d0;
function bay(m,x,z,y,w,h,lit){
  const a=w/2;
  panel(m,x,z+.058,w,y,h,'sash',lit?0xfafcf7:0xc6ceca);
  for(const s of sides)m.box(x+s*a,z+.113,.094,.199,y,y+h,projecting);
  m.box(x,z+.111,w+.138,.307,y-.101,y+.073,projecting);
  m.box(x,z+.091,w+.127,.248,y+h-.078,y+h+.077,projecting);
  m.box(x,z+.111,w,.214,y+h*.71,y+h*.766,projecting);
}
function facade(m,x,z,angle,len,n,base,eave,tier=true,skip=-1){
  if(!m.near)return;
  m.frame(x,z,angle,()=>{
    const h=eave-base;
    const sill=base+h*.204;
    for(let i=0;i<n;i++){
      const u=len*((i+.5)/n-.5);
      if(i!==skip)bay(m,u,0,sill,Math.min(2.207,len/n*.596),h*.548,i%3!==0);
      if(tier&&i!==skip&&base>2.36){
        panel(m,u,.07,1.537,1.163,1.427,'window',0xa7b3ae);
        m.box(u,.061,1.689,.24,1.11,1.219,stone);
      }
      if(i+1<n)m.box(u+len/n/2,.022,.156,.116,base+.458,eave-.779,0xb9aa99);
    }
    m.box(0,.135,len+.119,.364,eave-.674,eave-.471,projecting);
    m.box(0,.126,len+.026,.327,base+.593,base+.764,lime);
    for(const s of sides)m.box(s*(len/2-.14),.039,.281,.187,base+.765,eave-.681,buff);
  });
}
function wing(m,x,z,w,d,base,eave,rise,side=false,lip=1.78){
  m.box(x,z,w,d,-.986,base,0x9c8d78,m.near?TEX.stone:0,.84,.424);
  m.box(x,z,w,d,base,eave-.124,dressed,m.near?TEX.stone:TEX.office,.608,.303);
  m.rect(x,z,w,d,eave);
  if(m.near){
    m.box(x,z,w+.29,d+.29,base-.265,base+.09,lime);
    m.box(x,z,w+.47,d+.47,eave-.78,eave-.563,shade);
    m.box(x,z,w+.79,d+.79,eave-.563,eave-.291,0xb8a081);
  }
  m.frame(x,z,side?PI/2:0,()=>paljak(m,(side?d:w)+lip*2,(side?w:d)+lip*2,eave,rise,true));
}
function cityBlocks(m){
  // Three successive street fronts. Their roof ridges run in two directions.
  wing(m,20.434,19.411,12.596,10.612,3.642,9.877,3.534);
  facade(m,20.434,24.717,0,12.596,4,3.642,9.877,false);
  facade(m,26.732,19.411,-PI/2,10.612,3,3.642,9.877,false);
  facade(m,14.136,19.411,PI/2,10.612,3,3.642,9.877,false);
  wing(m,7.111,.849,11.327,35.765,3.604,10.351,3.396,true,2.048);
  facade(m,7.111,18.7315,0,11.327,3,3.604,10.351,true,0);
  facade(m,7.111,-17.0335,PI,11.327,3,3.604,10.351);
  facade(m,12.7745,15.973,-PI/2,5.514,1,3.604,10.351,true);
  facade(m,1.4475,13.711,PI/2,10.044,3,3.604,10.351,true);
  facade(m,1.4475,-10.969,PI/2,12.061,3,3.604,10.351,true);
  wing(m,-8.552,1.876,19.997,13.646,3.492,9.658,3.565,false,1.957);
  facade(m,-8.552,8.699,0,19.997,5,3.492,9.658,true,2);
  facade(m,-6.879,-4.947,PI,16.651,5,3.492,9.658);
  facade(m,-18.5505,6.069,PI/2,5.174,1,3.492,9.658);
  // Lower cross wing behind the northern gable and a pair of links.
  wing(m,20.799,6.897,8.387,14.429,1.416,5.787,2.236,true,1.066);
  facade(m,24.9925,6.897,-PI/2,14.429,4,1.416,5.787,false,1);
  facade(m,20.799,-.3175,PI,8.387,2,1.416,5.787,false);
  wing(m,14.712,9.723,3.922,7.036,1.688,5.449,1.634,false,.763);
  wing(m,14.964,-7.429,4.387,11.977,1.141,5.69,1.803,true,.815);
  facade(m,17.1575,-7.429,-PI/2,11.977,3,1.141,5.69,false);
  // Rear court inside the return. Roof joins and windows here are inferred.
  wing(m,-21.33,-8.269,12.283,23.568,.949,7.38,2.899,true,1.47);
  facade(m,-27.4715,-10.71,PI/2,18.607,5,.949,7.38,false);
  facade(m,-15.1885,-10.019,-PI/2,10.11,3,.949,7.38,false);
  facade(m,-22.17,3.515,0,7.197,2,.949,7.38,false);
  wing(m,-17.693,-19.615,16.159,8.879,.917,7.894,2.405,false,1.195);
  facade(m,-17.693,-24.0545,PI,16.159,4,.917,7.894,false);
  facade(m,-12.403,-15.1755,0,5.579,1,.917,7.894,false);
  if(!m.near)return;
  m.frame(24.9925,5.094,-PI/2,()=>portal(m,0,.203,2.727,1.433,3.111));
  portal(m,4.089,18.844,3.102,3.631,4.36,projecting);
  m.box(4.089,19.069,4.416,.852,8.235,8.496,projecting);
  m.frame(-8.552,8.809,0,()=>{
    portal(m,0,0,3.996,.596,2.786,projecting);
    bay(m,0,.063,4.189,2.631,4.043,true);
    m.box(0,.806,5.876,2.211,3.564,3.872,lime);
    for(const s of sides){
      m.box(s*2.643,.953,.326,.356,.56,3.571,projecting);
      m.rect(s*2.643,.953,.326,.356,3.57);
    }
  });
}
const incline=-Math.atan2(1,.365), run=19.108, landing=3.631;
function risingWalk(m){
  // A continuous, shallow sloping surface over short collision strips.
  // The landing turns towards the inset entrance beyond the south rail.
  walk(m,4.48,20.203,4.03,3.079,landing,-.59);
  for(const [x,z,d] of [[2.557,19.844,2.19],[6.403,20.184,3.034]]){
    m.box(x,z,.188,d,landing,landing+.861,buff);
    m.box(x,z,.249,d+.06,landing+.846,landing+.967,lime);
    m.rect(x,z,.214,d,landing+.98);
  }
  m.frame(5.8,22.982,incline,()=>{
    const w=.866,d=3.297,bottom=1.339;
    walk(m,0,-d/2,w*2,d,landing,-.53);
    const edge=(s,z,h=0)=>[w*s,landing+(bottom-landing)*Math.max(0,z)/run+h,z];
    const a=edge(-1,0),b=edge(1,0),c=edge(1,run),e=edge(-1,run);
    m.wall(e,c,a,b,0xd5c9b7,m.near?TEX.paving:0,4,29);
    for(let i=0;i<23;i++){
      const step=run/23;
      m.tread(0,(i+.5)*step,2*w,step+.014,edge(0,(i+.43)*step)[1]);
    }
    for(const s of sides){
      const u=edge(s,0),v=edge(s,run);
      m.wall([u[0],-.417,u[2]],[v[0],-.417,v[2]],u,v,0xa08f7a,m.near?TEX.stone:0,22,7);
      const z0=s<0?-d:.03;
      for(let j=0;j<6;j++){
        const length=(run-z0)/6;
        m.rect(s*w,z0+(j+.5)*length,.214,length,edge(s,z0+j*length,1.1)[1]);
      }
      const rail=(l,r)=>{
        m.beam(edge(s,l,.118),edge(s,r,.118),.231,projecting);
        m.beam(edge(s,l,.929),edge(s,r,.929),.161,projecting);
        if(m.near)m.beam(edge(s,l,.404),edge(s,r,.404),.102,buff);
      };
      if(s<0)rail(z0,0);
      rail(0,run);
      const span=s<0?12:10;
      for(let i=0;i<=span;i++){
        const z=i*(run-z0)/span+z0,[x,h]=edge(s,z);
        m.box(x,z,.266,.255,h-.109,h+1.059,lime);
        if(!m.near)continue;
        m.box(x,z,.314,.312,h+1.052,h+1.169,buff);
        m.box(x,z,.158,.164,h+1.157,h+1.24,projecting);
        if(i===span)continue;
        for(let j=1;j<4;j++){
          const t=z+j*(run-z0)/(4*span),[U,Y]=edge(s,t);
          m.box(U,t,.096,.138,Y+.35,Y+.936,projecting);
        }
      }
    }
    m.face([-w,-.417,run],[w,-.417,run],c,e,ash);
    m.box(0,-d+.034,w*2,.194,landing,landing+.896,buff);
    m.rect(0,-d+.034,w*2,.194,landing+.92);
  });
  // The lower entrance and its two stone cheeks are on the flatter south side.
  walk(m,-8.552,9.737,5.85,2.145,.596);
  steps(m,-8.552,10.8095,4.863,1.277,-.042,.596,3);
  for(const s of sides){
    m.box(-8.552+2.67*s,11.359,.447,1.657,-.23,.69,buff);
    m.rect(-8.552+2.67*s,11.359,.447,1.657,.742);
  }
}
export function panmungwan(m){
  cityBlocks(m);
  risingWalk(m);
  if(!m.near)return;
  for(const [x,z,y,h,r] of [
    [27.678,23.662,1.2,5.876,1.033],[27.951,18.442,1.187,3.954,1.593],
    [28.055,14.563,1.184,4.101,1.554],[27.703,10.524,1.125,4.356,1.643],
    [-16.941,11.711,-.132,3.12,1.203],[-13.361,11.946,-.12,2.85,1.389],
    [-3.336,12.519,-.12,3.651,1.331],[-22.099,5.947,-.296,2.975,1.286],
    [-9.553,-9.432,-.191,2.117,1.147],[-5.059,-10.723,-.11,1.649,1.191]
  ])clipped(m,x,z,y,r,h,Math.round(x+z));
  for(let i=0;i<5;i++)clipped(m,-8.43+2.49*i,-23.85,-.146,.72,.993,i);
}
