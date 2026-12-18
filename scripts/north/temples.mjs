// Myohyang and Kumgang. Footprints follow the OSM eaves, in local metres.
// Roof sections, timber joints, unseen elevations and platform heights are estimates.
// The two courts use different door carvings, glazes, pagodas and circulation.
import { DEG, PI, TAU, abs, cos, max, min, mix, round, sin, TEX, tint } from './model-kit.mjs';

const timber=0x88382f, red=0x9f402e, lacquer=0x712b22, beam=0x355b55, pine=0x618477;
const ash=0xbfb297, granite=0xb1aa9b, clay=0xe1d8bf, slate=0x48505b, ivory=0xf2e8ce;
const both=[-1,1];
const at=(m,x,z,deg,fn)=>m.frame(x,z,deg*DEG,fn);
const up=(p,h)=>[p[0],p[1]+h,p[2]];

// Match the temple cell in the regional atlas. Each patch has its own inset.
function patch(x,y,w,h) {
  const point=(u,v)=>[(u/256-.009)/.982,1-(v/256-.009)/.982];
  return [point(x,y+h),point(x+w,y+h),point(x+w,y),point(x,y)];
}
const brass=patch(3.5,4,53,129), lattice=patch(61.5,4,53,129), transom=patch(66,10,44,75);
const lotus=patch(121,4,128,32), endgrain=patch(121,41,128,20), corbel=patch(120,67,46,63);
const ceramic=patch(171,67,80,24);
function panel(m,x,z,w,y,t,uv,c=0xffffff) {
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,t,z],[x-w/2,t,z],c,TEX.arch,uv);
}
function board(m,index,z,y,w) {
  if(!m.near || index==null)return;
  const h=w*(index===11?.97:.36);
  const uv=patch(4+index%4*63,140+Math.floor(index/4)*38,58,34);
  m.box(0,z,w+.1,.14,y-.06,y+h+.06,0xa07248);
  panel(m,0,z+.09,w,y,y+h,uv);
}

// A paljak has a short hip below an upright wooden gable. The tile surface,
// hip ridges and lifted eaves share knots so they stay joined in both LODs.
function roof(m,w,d,y,h,{gable=false,glazed=false,color=slate,fine=false}={}) {
  const W=w/2,D=d/2,detail=m.near&&fine,fold=.49;
  const inset=gable?0:min(W*.49,D*.5),n=detail?12:m.near?6:4;
  const t=detail?[0,.22,fold,.74,1]:[0,fold,1];
  const thick=min(.27,h*.1),tile=glazed?0x885c52:color;
  const rise=v=>y+h*v*(.58+.42*v);
  const tip=v=>h*(.22-.113*v);
  const edge=(s,v)=>[s*(W-inset*min(1,v/fold)),rise(v)+tip(v)*s**4,D*(1-v)];
  const hip=(s,v)=>[s*D*(1-v),rise(v)+tip(v)*(s**4+(1-s**4)*v/fold),W-inset*v/fold];
  const dark=tint(color,.72);
  function slope(p,count,rows){
    for(let i=0;i<count;i++){
      const s=i*2/count-1,r=(i+1)*2/count-1;
      for(let j=1;j<=rows;j++){
        const a=p(s,t[j-1]),b=p(r,t[j-1]),c=p(r,t[j]),e=p(s,t[j]);
        if(m.near&&glazed)m.face(a,b,c,e,0xffffff,TEX.arch,ceramic);
        else m.face(a,b,c,e,tile,TEX.tile);
      }
      if(!m.near)continue;
      const a=p(s,0),b=p(r,0),a1=up(a,-thick),b1=up(b,-thick);
      const inner=q=>[q[0]*.65,y-.64,q[2]*.65];
      const c=inner(b),e=inner(a);
      m.face(a1,b1,b,a,dark);
      if(detail) {
        const u=up(a1,-.2),v=up(b1,-.2);
        m.face(u,v,b1,a1,0xf8f1e7,TEX.arch,endgrain);
        m.face(e,c,v,u,0x989275);
        for(let k=0;k<6;k++){
          const a=k/6,b=a+.058;
          m.face(up(mix(e,c,a),-.05),up(mix(e,c,b),-.05),up(mix(u,v,b),-.025),up(mix(u,v,a),-.025),beam);
        }
      } else m.face(e,c,b1,a1,pine);
    }
  }
  for(const dir of [0,180])at(m,0,0,dir,()=>{
    slope(edge,n,t.length-1);
    if(!gable)at(m,0,0,90,()=>slope(hip,detail?8:4,t.indexOf(fold)));
    if(m.near){
      if(dir===0)for(let i=0;i<n;i++){
        m.beam(up(edge(i*2/n-1,1),.07),up(edge((i+1)*2/n-1,1),.07),.24,dark);
      }
      for(const sign of both)for(let j=1;j<t.length;j++){
        const a=edge(sign,t[j-1]),b=edge(sign,t[j]);
        m.beam(up(a,.06),up(b,.06),.18,dark);
        if(detail)m.beam(up(a,.15),up(b,.15),.075,0x8e8780);
      }
      if(detail){
        const [x,h]=edge(1,1);
        m.box(x,0,.18,.31,h,h+.29,dark);
        m.beam([x-.23,h+.15,0],[x+.06,h+.27,0],.13,0x81766c);
        for(const sign of both){
          const [u,b,v]=edge(sign,0);
          m.disc(u,v,.112,b-.15,b+.19,dark,8);
          m.disc(u,v,.083,b+.18,b+.24,0xa59a86,6);
        }
      }
    }
  });
  // Vertical bargeboards under the two ends of the ridge.
  for(const dir of [-90,90])at(m,0,0,dir,()=>{
    const a=gable?0:t.indexOf(fold),x=W-inset;
    const verge=v=>[D*(1-v),rise(v)+tip(v),x];
    const base=verge(t[a])[1]-(gable?h*.48:.07);
    for(const side of both)for(let j=a+1;j<t.length;j++){
      const l=verge(t[j-1]),r=verge(t[j]);l[0]*=side;r[0]*=side;
      m.face([l[0],base,x],[r[0],base,x],r,l,timber);
      if(m.near)m.beam([l[0],l[1]-.11,x],[r[0],r[1]-.11,x],.17,beam);
    }
    if(!m.near)return;
    const span=verge(t[a])[0];
    m.box(0,x,2*span,.13,base-.07,base+.09,beam);
    if(detail)for(let i=-5;i<=5;i++){
      const q=i*span/6,f=1-abs(q)/D;
      m.box(q,x+.03,.09,.09,base,rise(f)+tip(f)-.1,0x935237);
    }
  });
}

function stair(m,x,z,w,from,to,n,run=.46) {
  const rise=(to-from)/n;
  if(!m.near)return m.box(x,z+n*run/2,w,n*run,from-.12,(from+to)*.5,ash);
  for(let i=0;i<n;i++){
    const t=to-i*rise,c=z+(i+.5)*run;
    m.box(x,c,w,run,from-.1,t,i%2?0xb5ad9e:0xc2baa9);
    const u=[x-w/2,t-.06,c+run/2+.025],v=[x+w/2,t-.06,c+run/2+.025];
    m.face(u,v,up(v,.06),up(u,.06),0xcac0ac);
    m.tread(x,c,w,run,t);
  }
}
function plinth(m,w,d,base,y,steps,width=3.3) {
  m.box(0,0,w,d,base-.55,y-.09,ash,TEX.stone,1.12,.36);
  m.box(0,0,w+.1,d+.1,y-.09,y,granite,0,1,1,clay);
  m.tread(0,0,w+.1,d+.1,y);
  if(steps)stair(m,0,d/2+.05,width,base,y,steps);
}

function post(m,x,z,r,y,t,c,open) {
  if(open)m.rect(x,z,2*r,2*r,t);
  if(!m.near)return m.box(x,z,2*r,2*r,y,t,c);
  m.ring(x,z,r*1.08,r*1.08,y,r,r,t,c,8,null);
  m.ring(x,z,r*1.19,r*1.19,t-.24,r*1.16,r*1.16,t,pine,8,null);
  if(open)m.box(x,z,2.5*r,2.5*r,y,y+.16,granite);
}

// Stepped cantilever brackets and a painted lintel projected from each bay.
function brackets(m,w,z,n,y,t,detail) {
  m.box(0,z,w+.45,.45,y,y+.29,beam);
  if(!m.near)return;
  for(let i=0;i<n;i++)panel(m,((i+.5)/n-.5)*w,z+.24,w/n,y,y+.29,lotus);
  const count=n*(detail?4:1),levels=detail?3:2;
  for(let i=0;i<=count;i++){
    const x=(i/count-.5)*w;
    for(let j=0;j<levels;j++){
      const h=(t-y-.28)/levels,b=y+.28+j*h,depth=.36+j*(detail?.3:.24);
      const p=[x-.16,b,z+depth],q=[x+.16,b,z+depth];
      const a=[x-.16,b,z-.19],d=[x+.16,b,z-.19];
      m.face(p,q,up(q,h),up(p,h),0xf8efdc,TEX.arch,corbel);
      m.face(a,p,up(p,h),up(a,h),pine);
      m.face(q,d,up(d,h),up(q,h),pine);
      m.face(a,d,q,p,j%2?pine:lacquer);
      if(detail){
        const f=up(p,h*.63),g=up(q,h*.63);
        m.face([x-.42,f[1],p[2]-.11],[x+.42,f[1],p[2]-.11],
          [x+.54,g[1]+.085,p[2]-.08],[x-.54,g[1]+.085,p[2]-.08],j%2?0xb38154:0x9c4b35);
      }
    }
  }
  m.box(0,z+.36,w+.65,.46,t-.15,t+.08,beam);
  for(let i=0;i<n;i++)panel(m,((i+.5)/n-.5)*w,z+.61,w/n,t-.15,t+.08,lotus);
}

function ceiling(m,w,d,eave,base,n,k,fine) {
  m.box(0,0,w*1.12,d*1.12,eave-.73,eave+.25,beam,0,1,1,pine);
  for(const dir of [0,180])at(m,0,0,dir,()=>brackets(m,w,d/2,n,base,eave-.56,fine));
  for(const dir of [-90,90])at(m,0,0,dir,()=>brackets(m,d,w/2,k,base,eave-.56,false));
  if(!m.near)return;
  for(let i=1;i<n;i++){
    const x=(i/n-.5)*w;
    m.box(x,0,.27,d,eave-.93,eave-.72,0x714332);
  }
  for(let i=1;i<k;i++){
    const z=(i/k-.5)*d;
    m.box(0,z,w,.31,eave-.99,eave-.78,pine);
  }
}

// Only a shallow glimpse through the open leaves of the central hall is visible.
function altar(m,x,z,y,w) {
  at(m,x,z-1.06,0,()=>{
    const gilt=0xb28442;
    m.box(0,-.51,w,.15,y,y+2.98,0x211b19);
    m.box(0,-.13,w-.15,.87,y,y+.74,0x3a3323);
    m.box(0,-.13,w-.08,.95,y+.7,y+.79,0x854837);
    panel(m,0,.33,w-.19,y+.29,y+.65,lotus,0x917148);
    m.ring(0,-.03,.57,.29,y+.79,.47,.22,y+.97,0x977449,8);
    m.ring(0,-.03,.52,.29,y+.98,.6,.33,y+1.08,0xae8244,8);
    m.ring(0,-.04,.35,.22,y+1.03,.25,.18,y+1.63,gilt,8,null);
    m.ring(0,-.04,.25,.18,y+1.63,.14,.1,y+1.72,gilt,8);
    m.ring(0,-.01,.125,.12,y+1.69,.176,.15,y+1.85,0xc49956,8);
    m.ring(0,-.01,.17,.17,y+1.85,.17,.17,y+1.96,0xc49956,8,null);
    m.ring(0,-.01,.19,.18,y+1.95,.096,.11,y+2.1,0x322922,8);
    m.disc(0,-.01,.065,y+2.1,y+2.16,0x30221d,6);
    for(const s of both){
      m.beam([s*.43,y+1.18,.04],[-s*.2,y+1.16,.2],.21,gilt,6);
      m.beam([s*.21,y+1.59,0],[s*.34,y+1.25,.09],.17,0x986535,6);
      m.beam([s*.34,y+1.25,.09],[s*.035,y+1.3,.22],.12,gilt,6);
      m.box(s*.16,0,.064,.07,y+1.75,y+1.86,0xa27633);
      m.box(s*.069,.143,.061,.024,y+1.83,y+1.858,0x593b1e);
      m.disc(s*.87,.1,.081,y+.79,y+1.21,0x81562e,6);
      m.disc(s*.87,.1,.037,y+1.21,y+1.53,0xdfb57c,6);
    }
  });
}

function front(m,w,z,n,y,t,{principal=false,glazed=false,shrine=false,porch=0}) {
  const span=w/n,doors=principal?(glazed?3:4):shrine&&!porch?1:2;
  const h=t-y,low=y+.22,high=t-(glazed?.91:.14);
  for(let i=0;i<n;i++){
    const x=((i+.5)/n-.5)*w,size=shrine?min(1.67,span*.48):span-(principal?.74:.58);
    if(!m.near){
      m.box(x,z+.07,size,.12,low,high,glazed?0x684034:0x45524c);
      continue;
    }
    const opening=glazed&&i>0&&i<n-1;
    if(!opening){
      m.box(x,z,size+.21,.14,low-.09,t-.05,glazed?0x813d31:ivory);
      m.box(x,z+.07,size+.06,.09,low-.03,high+.03,0x382820);
    }
    const width=size/doors;
    if(opening){
      altar(m,x,z,y+.16,size);
      for(const s of both)m.box(x+s*(size/2+.17),z-.76,.36,1.63,low-.1,high+.1,0x643128);
      m.box(x,z+.17,size,.09,low,low+.13,0x966049);
    }
    for(let j=0;j<doors;j++){
      const u=x+(j-(doors-1)/2)*width;
      if(opening&&j!==1) {
        // Pair of outward-folded shutters either side of the open central bays.
        const sign=j===0?-1:1;
        at(m,x+sign*size/2,z+.2,-sign*109,()=>{
          m.box(-sign*width*.5,0,width,.12,low,high,0xe2dfcd);
          m.rect(-sign*width*.5,0,width,.12,high);
          m.box(-sign*width*.5,0,width+.02,.15,low,low+.44,0x93432c);
          m.box(-sign*width*.5,0,width+.03,.16,low+.08,low+.14,0xe7be69);
          panel(m,-sign*width*.5,.09,width,low,high,brass);
        });
      } else if(!(opening&&i===Math.floor(n/2))) {
        panel(m,u,z+.18,width-.025,low,high,glazed?brass:lattice);
      }
    }
    if(glazed){
      const y0=high+.17;
      m.box(x,z+.1,size,.11,y0,t-.17,0xdcceb7);
      for(const s of both)panel(m,x+s*size/4,z+.19,size*.48,y0+.04,t-.21,transom);
    }
    if(shrine)for(const s of both)m.box(x+s*size*.5,z+.18,.09,.16,low,low+h*.93,timber);
  }
}

function hall(m,w,d,n,{base=0,steps=4,rise=2.7,shaft=3.1,cap=1.5,boardId,porch=0,
  principal=false,glazed=false,shrine=false,gable=false,color=slate,bays=2,width}={}) {
  const W=width??w*(principal?.68:.75),D=d*(principal?.61:.68),r=principal?.27:.19;
  const floor=base+steps*.18,head=floor+shaft,eave=head+cap;
  const apron=min(D+2.6,d-.4),wood=principal&&!glazed?0x74342e:timber;
  plinth(m,W+1.8,apron,base,floor,porch?0:steps,principal?3.8:2.45);
  m.box(0,0,W+.45,D+.45,floor,floor+.16,wood);
  const inset=glazed&&m.near?1.75:0;
  m.box(0,-inset/2,W-.12,D-.12-inset,floor+.16,head+.24,shrine?0xcfd7cc:clay);
  if(inset){
    m.box(0,D/2-.88,W,1.76,head-.92,head+.18,0x603b33);
    for(const s of both)m.box(s*W*.4,D/2-.93,W/n,1.74,floor+.16,head,clay);
  }
  m.box(0,0,W-.04,D-.04,head+.17,eave-.57,0x314a41);
  if(m.near)for(let i=0;i<n;i++){
    const x=((i+.5)/n-.5)*W;
    panel(m,x,D/2+.05,W/n,head+.24,eave-.59,lotus,0xa69277);
  }
  m.rect(0,0,W+.28,D+.28,eave+rise);
  for(const dir of [0,180])at(m,0,0,dir,()=>{
    for(let i=0;i<=n;i++)post(m,(i/n-.5)*W,D/2,r,floor+.13,head+.15,wood,false);
    if(dir===0)front(m,W,D/2,n,floor,head,{principal,glazed,shrine,porch});
    else if(m.near)m.box(0,D/2,W,.19,floor+.64,floor+.74,wood);
  });
  if(m.near)for(const dir of [-90,90])at(m,0,0,dir,()=>{
    for(let i=1;i<bays;i++)post(m,(i/bays-.5)*D,W/2,r,floor+.11,head+.15,wood,false);
    m.box(0,W/2,D,.2,head-.18,head,wood);
    if(!principal)m.box(0,W/2,D,.13,head-1.08,head-.97,wood);
  });
  ceiling(m,W,D,eave,head,n,bays,principal);
  board(m,boardId,D/2+1.2,head+.14,boardId===11?1.41:principal?3.24:1.88);
  at(m,0,porch/2,0,()=>roof(m,w,d+porch,eave,rise,{fine:principal||shrine,glazed,gable,color}));
}

function rail(m,w,y,z,n) {
  m.box(0,z,w,.14,y,y+.2,0xb86556);
  m.box(0,z,w+.11,.16,y+.76,y+.86,0xd68b76);
  if(m.near){
    m.box(0,z,w,.12,y+.45,y+.53,lacquer);
    for(let i=0;i<=n;i++){
      const x=(i/n-.5)*w;
      m.box(x,z,.14,.18,y,y+.91,0xb76452);
      if(i<n)m.box(x+w/n/2,z,.09,.11,y+.19,y+.46,pine);
    }
  }
  m.rect(0,z,w,.15,y+.91);
}

function pavilion(m,large) {
  const w=large?30.2:14.35,d=large?18.2:9.1,n=large?5:3,k=large?3:2;
  const W=large?23.9:10.4,D=large?12.1:5.6,deck=large?14.5:6.35;
  const y=large?1.8:.88,head=y+(large?3.28:2.68),eave=head+(large?1.84:1.38);
  const apron=W+1,opening=large?4.4:3.1;
  // The front rests on stone piers. The back of Manse meets the upper court.
  for(let i=0;i<=n;i++)for(const sign of both)m.box((i/n-.5)*W,sign*D/2,.55,.55,-.48,y-.2,granite);
  m.box(0,0,apron,deck,y-.31,y,0x9e5141,0,1,1,0xb7805c);
  m.tread(0,0,apron,deck,y);
  stair(m,0,deck/2,opening,0,y,large?10:5);
  at(m,0,0,180,()=>stair(m,0,deck/2,opening,large?1.5:0,y,large?2:5));
  for(let i=0;i<=n;i++)for(let j=0;j<=k;j++){
    if(j&&j<k&&i&&i<n)continue;
    post(m,(i/n-.5)*W,(j/k-.5)*D,large?.28:.21,y,head+.15,red,true);
  }
  const span=(apron-opening)/2;
  for(const sign of both){
    at(m,sign*(opening+span)/2,0,0,()=>rail(m,span,y,deck/2-.09,large?8:3));
    at(m,sign*(apron/2-.09),0,90,()=>rail(m,deck-.19,y,0,large?9:4));
  }
  ceiling(m,W,D,eave,head,n,k,large);
  board(m,large?1:9,D/2+1.17,head+.11,large?2.9:1.82);
  roof(m,w,d,eave,large?4.1:2.16,{fine:true,color:large?0x394960:slate});
  m.rect(0,0,apron,deck,eave+(large?4.1:2.16),eave-1);
  if(m.near)for(let i=1;i<deck/.52;i++){
    const z=deck/2-i*.52;
    m.face([-apron/2,y+.027,z],[apron/2,y+.027,z],[apron/2,y+.027,z+.032],[-apron/2,y+.027,z+.032],0x804738);
  }
}

// Seated, armoured guardians inside the two upper gates. Each pair faces the aisle.
function guardian(m,i) {
  const coat=[0x8b4133,0x335e72,0x486655,0x882627][i],gold=0xd6ac5e;
  const face=[0xd6a56e,0xc08b5e,0xbcb08b,0x7899a0][i];
  m.box(0,0,1.25,1.04,.45,.86,0x754335);
  m.ring(0,0,.74,.6,.8,.42,.34,2.27,coat,8);
  m.disc(0,.12,.34,2.16,2.82,face,8);
  m.ring(0,.1,.42,.4,2.73,.26,.26,3.12,gold,8);
  for(const s of both){
    m.disc(s*.32,.35,.23,.64,1.4,0x353d46,6);
    m.disc(s*.47,.09,.25,1.66,2.21,gold,6);
    m.beam([s*.45,2.03,.09],[s*.41,1.53,.68],.32,coat,6);
    m.box(s*.13,.46,.17,.05,2.48,2.55,0x432426);
    m.beam([s*.18,2.85,.08],[s*.42,3.24,.1],.14,gold);
  }
  m.ring(0,0,.62,.55,1.4,.59,.51,1.52,gold,8);
  m.box(.47,.61,.07,.07,.91,2.76,0xd3b78a);
  m.box(.47,.61,.18,.17,2.7,2.91,gold);
  if(i%2)m.disc(-.31,.63,.2,1.41,1.8,0x8b9878,8);
}

function gate(m,w,d,id,base=0) {
  const large=id===2,outer=id===7;
  const W=w*.72,D=d*.62,pass=large?4.15:3.21,span=(W-pass)/2;
  const y=base+(outer?.18:.36),head=y+(large?3.67:3.19),eave=head+(large?1.76:1.52);
  plinth(m,W+.52,D+.62,base,y,outer?1:2,pass);
  at(m,0,0,180,()=>stair(m,0,D/2+.36,pass,base,y,outer?1:2));
  for(const s of both){
    const x=s*(pass+span)/2;
    m.rect(x,0,span,D+.3,eave+2);
    if(outer){
      m.box(x,0,span,D,y,head,clay);
    } else {
      m.box(s*(W/2-.12),0,.24,D,y,head,clay);
      m.box(x,0,span,D-.19,y,y+.41,lacquer);
      at(m,s*pass/2,0,s*90,()=>rail(m,D-.12,y+.4,0,6));
      if(m.near)for(const dz of both)at(m,s*(pass/2+1.29),dz*D*.23,s*90,()=>guardian(m,(s+1)+(dz+1)/2));
    }
    for(const dz of both){
      const z=dz*D/2;
      m.box(x,z,span,.2,y,head,clay);
      m.box(x,z,span,.27,y+1.39,y+1.55,timber);
      m.box(x,z,span,.29,y,y+.16,timber);
      for(const u of [s*W/2,s*pass/2])post(m,u,z,.25,y,head+.12,red,false);
    }
    if(!outer)post(m,s*pass/2,0,.21,y,head+.16,red,false);
  }
  ceiling(m,W,D,eave,head,3,2,true);
  if(m.near)for(let i=0;i<6;i++){
    const z=(i/6-.5)*D;
    m.face([-pass/2,eave-1.08,z],[-pass/2,eave-1.08,z+D/6],[pass/2,eave-1.08,z+D/6],[pass/2,eave-1.08,z],0xffe8ce,TEX.arch,lotus);
  }
  board(m,id,D/2+1.21,head+.01,large?2.19:1.78);
  roof(m,w,d,eave,large?2.88:2.25,{fine:true,gable:!large});
  m.rect(0,0,W,D,eave+2.25,eave-1.08);
}

// Stone courses use the apothem, so square and octagonal plans share the same
// profile. Raised corners on each capstone are cut independently from the shaft.
function courses(m,n,rows) {
  const point=(i,[y,r,,lift=0])=>[r*cos(i*TAU/n+PI/n)/cos(PI/n),y+lift,r*sin(i*TAU/n+PI/n)/cos(PI/n)];
  for(let i=0;i<n;i++){
    for(let j=1;j<rows.length;j++){
      const p=rows[j-1],q=rows[j],c=q[2];
      const a=point(i,p),b=point(i+1,p),d=point(i,q),e=point(i+1,q);
      if(m.near&&(p[3]||q[3])){
        const u=up(mix(a,b,.5),-(p[3]||0)),v=up(mix(d,e,.5),-(q[3]||0));
        m.face(a,u,v,d,c);m.face(u,b,e,v,c);
      } else m.face(a,b,e,d,c);
    }
    const last=rows.at(-1);
    m.tri([0,last[0],0],point(i,last),point(i+1,last),last[2]);
  }
}
function pagodaFence(m,n,r,y) {
  const w=2*r*Math.tan(PI/n);
  for(let i=0;i<n;i++)m.frame(0,0,i*TAU/n,()=>{
    m.box(0,r,w,.055,y+.47,y+.53,lacquer);
    m.box(-w/2,r,.07,.07,y,y+.58,lacquer);
    if(!m.near)return;
    m.box(0,r,w,.055,y+.07,y+.11,lacquer);
    const k=n===8?2:4;
    for(let j=0;j<k;j++){
      const a=(j/k-.5)*w,b=a+w/k;
      m.box((a+b)/2,r,(b-a)*.51,.05,y+.33,y+.37,lacquer);
      for(const s of [.25,.75])m.box(a+(b-a)*s,r,.04,.05,y+.11,y+.35,lacquer);
      m.box(a,r,.055,.055,y+.11,y+.47,lacquer);
    }
  });
}
// The restored pagoda measures 8.58 m above the paving. The three
// lower steps and projecting lotus at the waist carry thirteen courses.
// Two ledges support each roof stone, with eight bells at the turned tips.
function sokka(m) {
  const y=1.58,limestone=0xc7aa85,dark=0x806e5c,cream=0xe2c89f;
  m.ring(0,0,2.472,2.472,y-.044,2.472,2.472,y+.034,0x766655,8,0x71704d,PI/8);
  // The round apron runs into two grass courts. A flush band of setts
  // and clipped shrubs curve around the paving, clear of both axes.
  if(m.near)for(let i=0;i<64;i++){
    const a=TAU*i/64,b=TAU*(i+1)/64,t=(a+b)*.5;
    const p=(u,r,h)=>[r*cos(u),y+h,r*sin(u)];
    if(abs(cos(t))<.395)continue;
    m.face(p(a,6.34,.023),p(b,6.34,.023),p(b,6.723,.023),p(a,6.723,.023),i%2?0xa49a8c:0xb2a699);
    m.face(p(a,6.723,.024),p(b,6.723,.024),p(b,6.846,.024),p(a,6.846,.024),0xd7c8ae);
    const x=7.144*cos(t),z=7.144*sin(t);
    m.ring(x,z,.385,.36,y-.065,.262,.233,y+.126,i%2?0x475e36:0x49613c,7,0x58744a,t);
  }
  pagodaFence(m,8,2.2,y+.027);
  courses(m,8,[[y,1.002],[y+.119,1.002,dark],[y+.157,.914,cream],
    [y+.241,.914,limestone],[y+.278,.824,cream],[y+.382,.824,ash],
    [y+.421,.721,cream],[y+.59,.581,limestone],[y+.854,.581,dark],
    [y+.942,.702,limestone],[y+1.052,.702,cream],[y+1.154,.532,ash]]);
  if(m.near)for(let i=0;i<8;i++)m.frame(0,0,i*PI/4,()=>{
    for(const s of both){
      const a=s*.143;
      const l=[a-.129,y+.442,.732],r=[a+.129,y+.442,.732];
      const top=[a,y+.613,.588],ridge=[a,y+.493,.741];
      m.tri(l,r,ridge,0xcab28c);
      m.tri(r,top,ridge,dark);m.tri(top,l,ridge,cream);
      m.box(s*.198,.579,.064,.069,y+.576,y+.875,0xb09873);
    }
    m.box(0,.592,.445,.072,y+.837,y+.912,0xcbb591);
  });
  let t=y+1.154;
  for(let j=0;j<13;j++){
    const r=.447-j*.019,h=.544-j*.017,flare=r+.143-j*.0017,col=tint(limestone,j%2?.96:1.03);
    const roof=t+h*.612;
    const shaft=[[t,r],[t+h*.422,r,col]];
    if(m.near)shaft.push([t+h*.478,r+.052,dark],[t+h*.551,r+.073,ash]);
    courses(m,8,[...shaft,[roof,flare,dark,.037],
      [t+.782*h,flare,cream,.053],[t+h,r-.018,col]]);
    if(m.near)for(let i=0;i<8;i++){
      const a=i*PI/4+PI/8,x=flare*cos(a)/cos(PI/8),z=flare*sin(a)/cos(PI/8);
      m.frame(0,0,i*PI/4,()=>{
        const w=2*r*Math.tan(PI/8),d=w*.397;
        // Thin weathered jambs and a shadow under the projecting stone.
        const z=r+.022,y1=t+.013,y2=t+h*.426;
        for(const s of both){
          const a=s*d-.018,b=s*d+.018;
          m.face([a,y1,z],[b,y1,z],[b,y2,z],[a,y2,z],tint(col,.812));
        }
        m.face([-d+.017,t+h*.311,z],[d-.017,t+h*.311,z],[d-.017,y2,z],[-d+.017,y2,z],tint(col,.692));
      });
      m.box(x,z,.035,.035,roof-.052,roof+.062,0x574638);
      m.ring(x,z,.052,.052,roof-.121,.032,.032,roof-.035,0x68563f,5,null);
      m.tri([x-.037,roof-.112,z],[x+.037,roof-.112,z],[x,roof-.21,z+.018],0x756545);
      m.tri([x,roof-.112,z-.035],[x,roof-.112,z+.035],[x+.018,roof-.211,z],0x433b2d);
    }
    t+=h;
  }
  // Metal spire, nested rings, openwork canopy and three small beads.
  m.disc(0,0,.078,t,t+.891,0x444841,8);
  if(m.near)for(let i=0;i<8;i++)m.disc(0,0,.115-i*.004,t+.069+i*.093,t+.109+i*.093,0x69665b,8);
  courses(m,8,[[t+.754,.105],[t+.88,.235,0x333935],[t+.968,.232,0x5f5b50],[t+1.061,.08,0x585854]]);
  if(m.near)for(let i=0;i<8;i++){
    const a=TAU*i/8;
    m.beam([cos(a)*.16,t+.821,sin(a)*.16],[cos(a)*.212,t+.697,sin(a)*.212],.042,0x514835);
  }
  m.disc(0,0,.033,t+1.029,y+8.58,0x40403b,6);
  for(const u of [1.138,1.294,1.455])m.disc(0,0,.056,t+u,t+u+.065,0x756951,6);
  const corners=Array.from({length:8},(_,i)=>[(2.248/cos(PI/8))*cos(i*PI/4+PI/8),
    (2.248/cos(PI/8))*sin(i*PI/4+PI/8)]);
  m.block(corners,y+.602);
  m.rect(0,0,2.004,2.004,y+8.58);
}

function squarePagoda(m,dabo) {
  const n=dabo?9:7,stone=dabo?0x928e82:0xc6b891,edge=tint(stone,1.12),shade=tint(stone,.72);
  let y=dabo?1.85:.21;
  if(dabo){
    m.box(0,0,4,4,-.38,.06,0x6a6d4b);
    pagodaFence(m,4,2.01,.04);
    courses(m,4,[[.05,1.19],[.36,1.19,stone],[.4,.96,edge],[.69,.96,stone],
      [.77,1.02,shade],[.9,.77,edge],[1.5,.77,stone],[1.58,.9,shade],[1.72,.9,edge],[y,.59,stone]]);
    m.rect(0,0,4,4,.56);
  } else m.box(0,0,1.93,1.93,-.21,y,ash,TEX.stone,.74,.3);
  for(let j=0;j<n;j++){
    const r=(dabo?.5:.56)-j*(dabo?.036:.061),h=dabo?(j?.516-.019*j:.97):.72-.052*j;
    const ledge=r+.19;
    courses(m,4,[[y,r],[y+.59*h,r,stone],[y+.65*h,ledge-.04,shade],
      [y+.72*h,ledge,edge,.023],[y+.83*h,ledge,stone,.048],[y+h,r*.92,edge]]);
    if(dabo&&!j&&m.near){
      // South niche and northern inscription panel on the first storey.
      m.box(0,r+.018,.46,.04,y,y+.47,0x393329);
      m.ring(0,r+.07,.12,.043,y,.06,.037,y+.17,0x776c54,6);
      m.disc(0,r+.07,.047,y+.17,y+.25,0x75664d,6);
      m.box(0,-r-.02,.64,.04,y+.06,y+.49,0x807968);
      for(const s of both)for(const v of both)m.box(s*.38,v*(r+.021),.08,.054,y,y+.55,granite);
    }
    y+=h;
  }
  courses(m,8,[[y,.11],[y+.13,.19,stone],[y+.21,.12,edge],[y+.27,.05,stone]]);
  m.rect(0,0,dabo?2.38:1.94,dabo?2.38:1.94,y+.27);
}

function border(m,x,z,w,y,flowers) {
  const leaf=flowers?0x778342:0x4d683f;
  m.box(x,z,w,.62,y,y+.23,leaf);
  if(!m.near)return;
  const n=Math.ceil(w/.72);
  for(let i=0;i<n;i++){
    const v=x+((i+.5)/n-.5)*w;
    const h=y+.32+.08*sin(i*5);
    m.ring(v,z,.44,.41,y+.18,.2,.18,h,i%2?leaf:tint(leaf,.84),5);
    if(flowers)m.box(v,z+.21,.31,.27,h-.08,h+.05,i%3?0xb93534:0xd67435);
  }
}

// Individual pines at the garden edges. Keep branches above the footpaths.
function gardenPine(m,x,z,y,h,angle) {
  at(m,x,z,angle,()=>{
    const bark=0x614433,r=h*.028;
    m.rect(0,0,r*2,r*2,y+h*.57);
    m.beam([0,y-.61,0],[.16,y+h*.57,.02],r*2,bark,6);
    m.beam([.16,y+h*.57,.02],[-.28,y+h*.96,.14],r*1.21,bark);
    if(!m.near){
      m.ring(0,0,h*.33,h*.32,y+h*.56,h*.12,h*.13,y+h,0x38593b,7);
      return;
    }
    for(let i=0;i<6;i++){
      const a=i*2.31,spread=(5-i)*h*.048;
      const u=cos(a)*spread,v=sin(a)*spread,t=y+h*(.53+.08*i);
      const c=[0x3c5733,0x456438,0x556e3c][i%3];
      m.beam([i<3?.14:-.16,t-.49,0],[u,t,v],r*.69,bark);
      m.ring(u,v,h*.2,h*.16,t-.17,h*.11,h*.09,t+h*.094,c,7,tint(c,1.11),a);
    }
  });
}

function upperCourt(m) {
  const y=1.5;
  m.box(0,9.5,39,46,-.58,y,0xad9f88,TEX.stone,1.45,.45,0xd3c1a5);
  m.tread(0,9.5,39,46,y);
  // Side steps give a second route up the terrace outside the pavilion.
  for(const s of both)at(m,19.5*s,18,-90*s,()=>stair(m,0,0,4.6,0,y,9));
  for(const s of both){
    m.box(8.3*s,18.1,12.2,17,y,y+.034,0x87924f);
    border(m,8.5*s,10.41,11.5,y+.04,true);
    border(m,9.754*s,26.17,9.381,y+.04,false);
    at(m,14.41*s,18.54,90,()=>border(m,0,0,15.96,y+.04,true));
  }
  m.disc(-.5,19.8,6.88,y+.04,y+.077,0xdacbb4,30);
  at(m,-.5,19.8,0,()=>sokka(m));
  hall(m,28.7,16,5,{base:y,steps:6,shaft:3.94,cap:2.23,rise:4.29,principal:true,glazed:true,boardId:0,bays:3});
  at(m,-.7,39.2,0,()=>pavilion(m,true));
  at(m,.4,56.3,0,()=>squarePagoda(m,true));
}

// Smaller service quarters have unpainted walls, a lower ridge and sparse joinery.
function quarters(m,x,z,w,d,angle,base=0) {
  at(m,x,z,angle,()=>{
    const W=w*.78,D=d*.72,y=base+.29,eave=y+3.14;
    m.box(0,0,W+.36,D+.49,base-1.4,y,granite,TEX.stone);
    m.box(0,0,W,D,y,eave,clay);
    m.rect(0,0,W+.32,D+.46,eave+1.65);
    if(m.near){
      const n=max(2,round(W/3.1));
      for(let i=0;i<n;i++){
        const a=((i+.5)/n-.5)*W;
        m.box(a,D/2,W/n*.74,.12,y+.28,y+2.38,timber);
        for(const s of both)panel(m,a+s*W/n*.157,D/2+.09,W/n*.305,y+.38,y+2.28,lattice);
      }
      m.box(0,0,W+.1,D+.15,y+2.59,eave,pine);
    }
    roof(m,w,d,eave,min(w*.22,1.79),{gable:true,color:0x5e605b});
  });
}

function stele(m,x,z,y,angle,covered) {
  at(m,x,z,angle,()=>{
    const r=covered?1:.67;
    m.box(0,0,1.8*r,1.2*r,y-.63,y+.37,0x908a7b);
    m.box(0,0,1.27*r,.46*r,y+.37,y+2.5*r,0x615f59);
    m.box(0,0,1.68*r,.73*r,y+2.5*r,y+2.73*r,0x827b72);
    m.rect(0,0,1.8*r,1.2*r,y+2.73*r);
    if(covered){
      for(const a of both)for(const b of both)post(m,a*2.1,b*1.71,.21,y,y+3.5,timber,true);
      m.box(0,0,4.7,3.88,y+3.38,y+3.78,beam);
      roof(m,8.6,6.2,y+3.68,1.82);
    }
  });
}

// Small tiled wall and closed timber gate immediately west of Kwanum Hall.
function courtyardGate(m) {
  at(m,48.6,-.9,3.3,()=>{
    for(const [x,w] of [[-7.1,11.6],[5.2,7.8]]){
      m.box(x,0,w,.48,-.49,.88,0x978b79,TEX.stone,.63,.26);
      m.box(x,0,w,.51,.88,1.25,0xb09560);
      m.rect(x,0,w,.55,1.41);
      for(const s of both){
        const z=.39*s;
        m.wall([-w/2+x,1.24,z],[w/2+x,1.24,z],[-w/2+x,1.47,0],[w/2+x,1.47,0],slate,TEX.tile,w*4,2);
      }
      m.box(x,0,w,.16,1.42,1.53,0x4b4945);
      border(m,x,.67,w,.02,false);
    }
    m.box(0,0,2.69,.54,-.12,.29,ash);
    m.rect(0,0,2.85,.68,2.69);
    for(const s of both){
      m.box(s*.67,0,1.3,.13,.27,2.24,lacquer);
      post(m,s*1.34,.11,.17,0,2.36,red,false);
      if(m.near)m.disc(s*.18,.12,.052,1.14,1.27,0xba894a,6);
    }
    brackets(m,2.68,.18,1,2.03,2.66,false);
    roof(m,4.05,2.36,2.68,.92,{gable:true});
  });
}

function archives(m) {
  // Kwanum's recorded 31.95 m frontage joins a five-bay main hall to a
  // lower four-bay gabled wing. The porch follows the separate OSM part.
  at(m,75.7,-4.3,4.3,()=>{
    at(m,-7.22,0,0,()=>hall(m,23.8,12.7,5,{width:19.2,bays:4,steps:3,shaft:3.41,cap:1.87,
      rise:3.77,shrine:true,porch:4.1,color:0x615a52}));
    at(m,8.76,-1.05,0,()=>hall(m,18.6,12.7,4,{width:12.75,bays:3,steps:3,shaft:2.51,cap:1.29,
      rise:2.12,gable:true,color:0x65645d}));
  });
  at(m,67.9,3,4.3,()=>{
    m.box(0,0,20.9,5.1,-.42,.58,0xa5684c);
    m.tread(0,0,20.9,5.1,.58);
    stair(m,0,2.55,3.8,0,.58,3);
    for(let i=0;i<=5;i++)post(m,(i-2.5)*3.84,1.12,.24,.58,4.36,timber,true);
    brackets(m,19.2,1.12,5,4.16,5.17,true);
    board(m,4,2.23,4.21,2.39);
    m.box(0,0,21.1,4.21,5.14,5.31,beam);
    m.rect(0,0,21.1,4.21,5.31,5.14);
    for(const s of both)border(m,s*6.37,3.09,7.97,0,true);
  });
  courtyardGate(m);
  const base=4.5;
  at(m,134.8,9.1,14.3,()=>{
    hall(m,18.1,11.3,3,{base,steps:5,shrine:true,boardId:5,bays:3,gable:true});
    for(let i=0;i<=3;i++)post(m,(i-1.5)*4.525,4.75,.18,base+.9,base+4.24,timber,true);
  });
  // The adjacent Suchung shrine, western gate and stele have a separate model.
  // Three interlocking sections of the sutra repository, with projecting gables.
  at(m,151,56.5,6.5,()=>{
    const opts={base,steps:6,rise:2.83,cap:1.83,color:0x487c73};
    at(m,-3.1,-7.5,0,()=>hall(m,23.2,12.5,5,{...opts,boardId:8}));
    at(m,-2.3,6.7,90,()=>hall(m,16.65,10.4,3,{...opts,rise:2.37}));
    at(m,8.2,6,0,()=>hall(m,13,12.8,3,{...opts,rise:2.69}));
  });
}

export function pohyon(m) {
  upperCourt(m);
  at(m,.6,79.5,1.7,()=>gate(m,18.1,14.3,2));
  at(m,.1,110.6,2.1,()=>gate(m,11.8,10.4,3));
  at(m,1.6,175.7,-1.2,()=>gate(m,12.1,8.1,7,-3.5));
  for(let i=0;i<5;i++){
    stele(m,-7-3*i,167,-3.5,-18+i*7,false);
    stele(m,-7.4-3*i,157,-3.5,-21+i*4,false);
  }
  archives(m);
  for(const p of [[8.8,62,0,7.64,40],[-15.4,58,0,9.1,125],[-8.9,95,0,6.83,5],
    [8.1,103.5,0,8.2,75],[-10.7,121,0,8.82,138],[23.82,24.6,0,9.4,97],[128,63.7,4.5,4.3,75]]){
    gardenPine(m,...p);
  }
  // Keep surrounding OSM outbuildings in the mountain vernacular.
  for(const p of [
    [49.7,-14.8,14.2,7,3.2],[-34.7,147.8,11.9,7.1,90.7,-3.5],[-41,65.4,12.9,7.6,92.1],
    [-39.5,88.3,18.2,9.5,2.5],[-27.6,62.7,16.7,12.3,-90.5],[-33.7,5.6,11.6,6.8,-2.2],
    [-46.2,54.9,17,14.3,95],[35.5,164.2,18.3,13.6,5.9,-3.5],
    [82.5,100.2,23.3,14.3,2.1]
  ])quarters(m,...p);
  // The hexagonal Dharani pillar and Yujom bell stand on the east walk.
}

// The 1864 rebuilding stele. The shaft and both plinth heights follow
// the Encyclopedia of Korean Culture, E0070872. The shelter is estimated.
function rebuildingStele(m) {
  m.box(0,0,1.19,.91,-.31,.12,granite);
  m.box(0,0,.93,.64,.12,.37,ash);
  m.box(0,0,.56,.22,.37,1.95,0x777568);
  m.box(0,0,.88,.54,1.95,2.06,granite);
  courses(m,4,[[2.06,.44],[2.18,.37,ash],[2.25,.17,granite]]);
  m.rect(0,0,1.19,.91,2.25);
  for(const x of both)for(const z of both)post(m,x*1.42,z*1.12,.14,0,2.96,timber,true);
  m.box(0,0,3.22,2.68,2.87,3.17,beam);
  m.rect(0,0,3.22,2.68,4.22,2.87);
  roof(m,4.96,4.21,3.18,1.19,{gable:true});
}

export function pyohun(m) {
  // Panya, Ryongsan and Myongbu sit on adjacent platforms above a sandy forecourt.
  m.box(13,2,49.6,34,-.47,.058,0xd5c3a2);
  m.tread(13,2,49.6,34,.058);
  at(m,12.3,-20.9,0,()=>hall(m,22.2,15.5,3,{principal:true,boardId:11,steps:9,shaft:3.06,
    rise:3.52,cap:2.38,bays:3,color:0x7e796d}));
  for(const [x,z,w,boardId] of [[-4.9,-20.6,12.3,5],[29.8,-20.5,13.1,6]]){
    at(m,x,z,0,()=>hall(m,w,9.1,3,{steps:5,shaft:2.74,cap:1.52,rise:1.92,
      boardId,shrine:true,gable:true,color:0x776f62}));
  }
  for(const x of [2.17,22.33]){
    m.box(x,-20.32,3.46,10.88,-.34,.9,ash,TEX.stone,1.12,.34);
    m.tread(x,-20.32,3.46,10.88,.9);
  }
  // Rubble retaining walls stop either side of the path to Chilsong.
  for(const [x,w] of [[4,32],[32.3,12.6]]){
    m.box(x,-32.13,w,.88,-.47,1.45,0x968773,TEX.stone,.82,.38);
    m.box(x,-32.13,w+.17,.98,1.45,1.62,granite);
    m.rect(x,-32.13,w,.93,1.62);
  }
  for(const p of [[-11.6,-31,0,8.2,78],[2.12,-32.9,0,8.55,93],[37.9,-30.5,0,9.8,127],
    [40.4,3.5,0,7.1,51],[-12.6,11.94,0,8.44,155],[-26.12,25.88,0,6.7,37]])gardenPine(m,...p);
  at(m,12.25,2,0,()=>squarePagoda(m,false));
  at(m,11.8,23.3,-.8,()=>pavilion(m,false));
  at(m,1.3,30.9,-2,()=>rebuildingStele(m));
  at(m,31.2,17.9,.6,()=>hall(m,20.2,10.9,5,{steps:3,shaft:2.76,cap:1.41,rise:2.27,
    gable:true,color:0x615c54}));
  at(m,-31.7,38.6,-89.6,()=>hall(m,12.7,10,3,{steps:6,boardId:10,shrine:true,color:0x635e55}));
  at(m,23.6,-39,.9,()=>hall(m,5.4,4.2,1,{steps:2,shaft:2.37,cap:1.13,rise:1.34,
    gable:true,color:0x776f62}));
}

export const templeCraft = {
  at, roof, hall, rail, stair, post, brackets, panel, plinth, gardenPine, gate, quarters, stele, border, altar,
};
