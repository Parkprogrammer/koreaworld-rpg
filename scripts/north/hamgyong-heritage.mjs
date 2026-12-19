// The local +Z direction is out through the arch or into the temple court.
// All heights are relative to the graded approach. Only the reusable tile
// surface and this region's own painted boards, masonry and beams are sampled.
import { PI, DEG, sin, cos, min, max, abs, round, tint, mix, TEX } from './model-kit.mjs';

const both=[-1,1],slate=0x686963,red=0x85372a,green=0x39604b,wood=0x674230;
const granite=0xc9c4b6,shade=0x726758,plaster=0xe8dfc9,ink=TEX.station;
const up=([x,y,z],h)=>[x,y+h,z];
function patch(x,y,w,h){
  const p=(u,v)=>[(u/256-.009)/.982,1-(v/256-.009)/.982];
  return [p(x,y+h),p(x+w,y+h),p(x+w,y),p(x,y)];
}
const boulders=patch(3,77,144,86),blocks=patch(152,77,101,86),lotus=patch(3,168,120,30);
const endgrain=patch(130,168,122,30),screen=patch(3,204,49,48),tablet=patch(57,204,68,47);
const verse=patch(130,203,12,50),door=patch(147,204,106,48);

function panel(m,x,z,w,y,t,uv,c=0xffffff){
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,t,z],[x-w/2,t,z],c,ink,uv);
}
function board(m,x,z,w,y,i){
  if(!m.near)return;
  const h=w*.386;
  m.box(x,z,w+.1,.12,y-.05,y+h+.05,0x8e5633);
  panel(m,x,z+.082,w,y,y+h,patch(3+i%3*84,3+Math.floor(i/3)*36,82,34));
}
function top(m,x,z,w,d,y,c){
  const a=x-w/2,b=x+w/2,s=z+d/2,t=z-d/2;
  m.face([a,y,s],[b,y,s],[b,y,t],[a,y,t],c);
}
// Keep stone courses joined across tapered and curved retaining walls.
function masonry(m,a,b,c,d,uv=boulders,scale=1,col=0xffffff){
  if(!m.near)return m.face(a,b,c,d,tint(uv===blocks?granite:0xb5a98e,col===0xffffff?1:.84));
  const dx=uv===blocks?4.5:5.9,dy=uv===blocks?3.17:3.4;
  const width=Math.hypot(b[0]-a[0],b[2]-a[2])/(dx*scale),height=abs(c[1]-b[1])/(dy*scale);
  const n=max(1,round(width)),rows=max(1,round(height));
  const p=(i,j)=>mix(mix(a,b,i/n),mix(d,c,i/n),j/rows);
  for(let i=0;i<n;i++)for(let j=0;j<rows;j++){
    const part=(u,v)=>mix(mix(uv[0],uv[1],u),mix(uv[3],uv[2],u),v);
    const l=(i+j)%2?1:0,r=l+(l?-1:1)*min(width/n,1),t=min(1,height/rows);
    m.face(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),col,ink,[part(l,0),part(r,0),part(r,t),part(l,t)]);
  }
}
function plinth(m,x,z,w,d,y,t,c,uv=blocks,scale=1){
  const a=x-w/2,b=x+w/2,s=z+d/2,l=z-d/2;
  const ring=[[a,y,s],[b,y,s],[b,y,l],[a,y,l]];
  for(let i=0;i<4;i++){
    const p=ring[i],q=ring[(i+1)%4];
    masonry(m,p,q,up(q,t-y),up(p,t-y),uv,scale);
  }
  top(m,x,z,w,d,t,c);
  m.tread(x,z,w,d,t);
}
// edge is the upper landing. The final tread is flush with the lower landing.
function flight(m,x,edge,w,low,high,n,run=.411,dir=1,curb=true){
  const a=x-w/2,b=x+w/2,end=edge+dir*n*run;
  if(!m.near){
    m.face([a,low,end],[b,low,end],[b,high,edge],[a,high,edge],0xb9b2a6);
    if(curb)for(const u of [a,b])m.tri([u,low-.18,edge],[u,low-.18,end],[u,high,edge],shade);
    return;
  }
  for(let i=0;i<n;i++){
    const z=edge+dir*i*run,s=z+dir*run,h=high-(i+1)*(high-low)/n;
    const y=high-i*(high-low)/n;
    const light=curb?1:.322+.569*(1-i/n)**2;
    top(m,x,(s+z)/2,w,run,h,tint(i%2?0xc6bead:0xd1ccbf,light));
    m.face([a,h,z],[b,h,z],[b,y,z],[a,y,z],tint(0x988e80,light));
    m.tread(x,(z+s)/2,w,run,h);
    if(curb==='split'){
      const count=7+(i%2);
      for(let j=0;j<count;j++){
        const X=a+w*j/count+.018,Y=a+w*(j+1)/count-.018;
        const c=tint(0xb7b2a6,.954+.093*sin(i*2.13+j*3.449));
        m.face([X,h,z+.025],[Y,h,z+.025],[Y,y-.016,z+.025],[X,y-.016,z+.025],c);
        if(j)top(m,X-.018,(z+s)/2,.03,run-.027,h+.02,0x948e80);
      }
    }else m.face([a,y-.066,z+dir*.018],[b,y-.066,z+dir*.018],[b,y,z+dir*.018],[a,y,z+dir*.018],tint(0xbbb4a3,light));
    if(curb)for(const u of [a,b]){
      m.face([u,low-.28,z],[u,low-.28,s],[u,h,s],[u,h,z],shade);
    }
  }
  m.face([a,low-.26,end],[b,low-.26,end],[b,low,end],[a,low,end],shade);
  if(curb)for(const side of both){
    if(curb==='split'){
      // Four narrower upper risers and a wider lower flight share a
      // continuous climb under the offset stone cheeks in the front view.
      for(let i=0;i<n;i++){
        const u=x+side*(w/2+(i<4?-.135:.035));
        const p=edge+i*run,h=high+(low-high)*i/n+.026;
        const t=high+(low-high)*(i+1)/n+.026;
        m.beam([u,h,p],[u,t,p+run],.292,i%3?0xcfc8b9:0xbdb8ad);
      }
      continue;
    }
    const u=x+side*(w/2+.068);
    m.beam([u,high+.061,edge],[u,low+.061,end],.184,granite);
  }
}

// A spring line, separate voussoirs and an actual vaulted soffit leave
// traversable space under the stonework, including the stairs at Kuchon.
function arch(m,r,base,spring,cap,front,back,depth){
  const n=m.near?15:7;
  const arc=(i,z,R=r)=>[R*cos(i*PI/n),spring+R*sin(i*PI/n),z];
  for(let i=0;i<n;i++){
    const a=arc(i,front),b=arc(i+1,front),c=arc(i+1,back),d=arc(i,back);
    m.face(a,b,c,d,i%2?0x827867:0x918674);
    if(m.near){
      const rows=round((front-back)/.911);
      for(let j=1;j<rows;j++){
        const z=back+(front-back)*j/rows,R=r-.024;
        m.face(arc(i,z-.014,R),arc(i+1,z-.014,R),arc(i+1,z+.014,R),arc(i,z+.014,R),0x605747);
      }
    }
    for(const z of [front,back]){
      const v=z===front?1:-1,p=arc(i,z),q=arc(i+1,z);
      const uv=([x,y])=>[.79+x*.188/r,.37+(y-spring)*.304/(cap-spring)];
      const points=[p,q,[q[0],cap,z],[p[0],cap,z]];
      if(m.near)m.face(...points,0xffffff,ink,points.map(uv));
      else m.face(...points,granite);
      if(!m.near)continue;
      const z1=z+v*.069,u=arc(i,z1),w=arc(i+1,z1);
      const radius=r+depth+(i===7?.062:0),a1=arc(i,z1,radius),b1=arc(i+1,z1,radius);
      m.face(u,w,b1,a1,i===7?0xeee5d1:i%2?0xd0c7b6:0xe0dacb);
      m.face(p,u,w,q,0xa59b8b);
      m.beam(u,a1,.044,0x9a8e80);
    }
  }
  for(const s of both){
    const x=s*r;
    if(base<0)masonry(m,[x,base,front],[x,base,back],[x,spring,back],[x,spring,front],blocks,1,0xafa698);
    if(m.near)for(const z of [front,back]){
      const h=(spring-base)/4;
      for(let j=0;j<4;j++)m.box(x+s*depth/2,z,depth,.185,base+j*h,spring-(3.05-j)*h,granite);
    }
  }
  m.rect(0,(front+back)/2,r*2,abs(front-back),cap,spring+r*.62);
}

// Keep each course continuous past the arch. Split the low courses at the
// voussoirs and offset the vertical joints on the alternating high courses.
function cutStone(m,z,w,y,t,spring,r,rows){
  const rise=(t-y)/rows,gate=w<2;
  const edge=h=>Math.sqrt(max(0,r*r-max(0,h-spring)**2));
  for(let j=0;j<rows;j++){
    const low=y+j*rise,high=low+rise,a=edge(low),b=edge(high);
    const light=r?1:.421+.498*(j/rows)**2;
    for(const s of a?both:[1]){
      const l=a||-w,u=a?b:-w,n=max(1,round((w-l)/(gate?.758:.656))+(j%2));
      const p=(x,y,d)=>[x*s,y,z+d];
      m.face(p(l,low,0),p(w,low,0),p(w,high,0),p(u,high,0),tint(gate?0x908470:0x918b81,light));
      for(let k=0;k<n;k++){
        const cut=i=>i===0?l:i===n?w:l+(w-l)*(i+.224*sin(1.58*i+2.51*j+s))/n;
        const x=cut(k)+.014,b=cut(k+1)-.014,c=k?x:u+.014;
        const v=sin(j*3.41+s*2.632+k*8.122),h=low+.012,T=high-.014;
        const col=tint(gate?0xc3b69b:0xc9c6bd,(.983+v*.048)*light);
        m.face(p(x,h,.024),p(b,h,.024),p(b,T,.024),p(c,T,.024),col);
        if(v>.1)m.face(p(c,T,.024),p(b,T,.024),p(b,high,0),p(c,high,0),tint(col,1.09));
      }
    }
  }
}

// The gate has a conspicuous pale plaster course above a row of round
// end tiles. Kuchon has similar rolled tiles with bare grey mortar.
function tileEnds(m,a,b,c,d,n,lime){
  const lip=(u,h)=>up(mix(a,b,u),h).map((v,i)=>i===2?v+.054:v);
  const glaze=lime?0x515258:0x61635d,mortar=lime?0xf1e9d5:0xaaa89b;
  for(let i=0;i<n;i++){
    const u=i/n,v=(i+1)/n,t=(u+v)/2,r=.195/n;
    const p=lip(t,.078),q=up(mix(c,d,t),.057);
    const x=lip(t-r,-.012),z=lip(t+r,-.012);
    m.face(x,p,q,up(mix(c,d,t-r),.016),glaze);
    m.face(p,z,up(mix(c,d,t+r),.016),q,tint(glaze,1.29));
    const e=lip(t-r,-.089),f=lip(t+r,-.089);
    m.tri(x,z,p,0x47433c);
    m.face(e,f,z,x,0x554e46);
    if(lime){
      // The black rolled tile tips break the much lighter plaster scallops.
      m.tri(x,p,lip(t-.74*r,.058),0x524e4d);
      m.tri(p,z,lip(t+.74*r,.058),0x6d675e);
      m.tri(e,lip(t,-.124),f,0x423b37);
    }
    m.face(lip(u,-.122),lip(t-r,-.071),x,lip(u,-.071),mortar);
    m.face(lip(t+r,-.071),lip(v,-.122),lip(v,-.071),z,mortar);
  }
}
function ridge(m,a,b,h,t,c){
  const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz);
  const p=(v,s,k)=>[v[0]-s*dz/len,v[1]+k,v[2]+s*dx/len];
  for(const s of both)m.face(p(a,.103*s,0),p(b,.103*s,0),p(b,.078*s,t),p(a,.078*s,h),c);
  m.beam(up(a,h),up(b,t),.173,0x69685d);
}
// The three roof profiles share an eave and a set of knots at the ridges.
// Square tents close at a single finial. The lower gate roof stops at the
// upper storey's posts and never crosses the open windows.
function canopy(m,width,depth,y,h,mode='paljak',tile=slate,lime=false){
  const square=mode==='square',skirt=mode==='skirt',W=width/2,D=depth/2;
  const x=W-min(W*.47,D*.6),lift=skirt?.724:h*(lime?.289:.231);
  const knots=square?[[W,D,0,lift],[W*.77,D*.77,h*.13,lift*.56],[W*.4,D*.4,h*.48,lift*.16],[0,0,h,0]]
    :skirt?[[W,D,0,lift],[W*.81,D*.76,h*.36,lift*.57],[4.56,2.39,h,.06]]
    :[[W,D,0,lift],[(W+x)/2,.76*D,h*.159,lift*.82],[x,.5*D,h*.388,lift*.66],
      [x,.24*D,h*.661,lift*.52],[x,0,h,lift*.45]];
  const dark=tint(tile,.62),edge=tint(tile,1.27);
  const profile=(side,u,[a,b,y1,c])=>[u*(side?b:a),y+y1+c*(side&&!square&&!skirt&&a===x?1:u**4),side?a:b];
  for(let k=0;k<4;k++)m.frame(0,0,k*PI/2,()=>{
    const side=k%2,span=side?D:W;
    const n=m.near?(span>7?10:8):4;
    const last=side&&!square&&!skirt?2:knots.length-1;
    const point=(u,j)=>profile(side,u,knots[j]);
    for(let i=0;i<n;i++){
      const u=2*i/n-1,v=2*(i+1)/n-1;
      for(let j=0;j<last;j++){
        if(!m.near&&j===0)continue;
        const first=!m.near&&j===1?0:j;
        const a=point(u,first),b=point(v,first),c=point(v,j+1),d=point(u,j+1);
        if(square&&j===last-1)m.tri(a,b,c,tile,TEX.tile);
        else m.face(a,b,c,d,tile,TEX.tile);
      }
      const a=point(u,0),b=point(v,0),r=up(a,-.218),s=up(b,-.218);
      if(!m.near){m.face(r,s,b,a,lime?0xbcb59e:dark);continue;}
      const underside=p=>[p[0]*.68,y-.72,p[2]*.68];
      m.face(r,s,b,a,0xe3dac6,ink,endgrain);
      const p=underside(a),q=underside(b),f=mix(p,r,.89),g=mix(q,s,.89);
      m.face(p,q,g,f,square?0x3d362b:lime?0x533b2b:0x61452c);
      m.face(f,g,s,r,0xd8ba8b,ink,lotus);
      if(span<2)continue;
      if(lime||square)tileEnds(m,a,b,point(u,1),point(v,1),round(span*2/.347/n),lime);
      const count=lime?4:span>6?3:2;
      for(let j=0;j<count;j++){
        const t=j/count,end=mix(r,s,t);
        if(j===0||!side||lime||square)
          m.beam(up(underside(end),-.035),up(end,-.066),.079,square?0x806844:lime?0x7d6651:0xac7650);
        if(lime){
          const a=mix(r,s,(j+.124)/count),b=mix(r,s,(j+.88)/count);
          const p=mix(underside(a),a,.836),q=mix(underside(b),b,.836);
          m.face(up(p,-.141),up(q,-.141),q,p,0xcbaf8d,ink,patch(131,168,23,28));
        }
        if(!lime&&!square&&!side&&j===0)m.beam(up(end,.154),up(point(u,1),.02),.076,edge);
      }
    }
    if(m.near)for(let j=1;j<=last;j++){
      const a=point(1,j-1),b=point(1,j);
      if(lime||square){
        ridge(m,a,b,j>1?.234:lime?.521:.37,.234,lime?0xe2d7bc:0x9e9a89);
        if(lime&&!skirt&&j>2)ridge(m,point(-1,j-1),point(-1,j),.234,.234,0xe2d7bc);
        if(j===1)m.beam(up(a,.066),up(a,lime?.526:.385),.192,lime?0xe2d7bc:0x918d82);
      }else m.beam(up(a,.064),up(b,.064),.187,dark);
    }
    if(!square&&!skirt&&side){
      const b=point(1,2)[1];
      for(const s of both)for(let j=2;j<4;j++){
        const p=profile(0,s,knots[j]),q=profile(0,s,knots[j+1]);
        const a=[s*p[2],p[1],x],c=[s*q[2],q[1],x];
        if(j===2)m.tri(a,c,[c[0],b,x],wood);
        else m.face([a[0],b,x],[c[0],b,x],c,a,wood);
        if(m.near)m.beam(up(a,-.064),up(c,-.064),.156,red);
      }
      if(m.near)for(let i=-3;i<=3;i++){
        const u=i*.115*D;
        m.box(u,x+.046,.074,.094,b-.018,b+h*.394*(1-abs(i)*.25),0x9c6743);
      }
    }
    if(!side&&!square&&!skirt){
      const a=point(1,last);
      if(lime&&m.near)ridge(m,point(0,last),a,.184,.261,0xe2d7bc);
      else m.beam(up(point(0,last),.06),up(a,.06),.25,lime?0xbfb59f:dark);
      if(lime&&m.near){
        // A small pale upstand capped in grey is visible above each gable.
        const x=a[0]+.03,t=a[1];
        m.ring(x,0,.105,.148,t-.117,.078,.11,t+.283,0xd7cbb9,7,null);
        m.ring(x,0,.089,.113,t+.267,.049,.069,t+.383,0x575755,7);
      }else m.beam([a[0]-.36,a[1]+.13,0],[a[0]+.06,a[1]+(lime?.34:.38),0],.153,tile);
    }
    if(!m.near)return;
    const [a,b,c]=point(1,0);
    if(lime||square)m.disc(a,c,.1,b+(lime?.518:.379),b+(lime?.626:.462),dark,6);
    else{
      m.disc(a,c,.13,b-.12,b+.19,dark,7);
      m.disc(a,c,.095,b+.19,b+.26,0xb7b0a0,7);
    }
  });
}


// The main bracket arms alternate in the direction of the span and the eave.
function bracket(m,x,z,y,n){
  m.box(x,z,.53,.47,y,y+.18,0x954532);
  if(!m.near)return;
  for(let j=0;j<n;j++){
    const t=y+.14+j*.166,w=.62+j*.26,d=.61+j*.24;
    m.box(x,z+.12,w,.245,t,t+.125,j%2?green:red);
    m.box(x,z+.16+j*.047,.198,d,t+.058,t+.205,j%2?0xac6e43:0x637956);
    if(j===n-1)for(const s of both){
      m.box(x+s*(w/2-.08),z+.23,.17,.5,t+.024,t+.212,0x48715a);
      m.beam([x+s*.18,t-.23,z+.14],[x+s*(w/2+.13),t+.12,z+.22],.084,0xc29361);
    }
  }
}
function post(m,x,z,y,t,r,passable,slant=0,color=red){
  const X=x*(1-slant),Z=z*(1-slant);
  if(!m.near){
    for(const s of both)m.face([x-r,y,z+s*r],[x+r,y,z-s*r],[x+r,t,z-s*r],[x-r,t,z+s*r],color);
    return;
  }
  m.ring(x,z,r+.1,r+.1,y,r+.01,r+.01,y+.18,0x8f8471,7,null);
  if(slant)m.beam([x,y+.18,z],[X,t,Z],r*1.95,color,8);
  else m.ring(x,z,r,r,y+.18,r*.885,r*.885,t,color,8,null);
  m.ring(X,Z,r+.024,r+.024,t-.34,r+.024,r+.024,t-.124,green,7,null);
  if(passable)m.rect(x,z,r*2+.07,r*2+.07,t);
}
// The straight sections of the painted crossbeams are pale. Keep the
// coloured bands and flowers at the joints, including in the inner aisle.
function tiePaint(m,a,b,z,y,stone,dir=1){
  const w=b-a,x=(a+b)/2;
  const stripe=(d,l,t,c,v=z)=>m.face([x-d/2,l,v],[x+d/2,l,v],[x+d/2,t,v],[x-d/2,t,v],c);
  for(let k=0;k<2;k++){
    const h=y+.273*k;
    stripe(w-.05,h,h+.222,0x382922);
    stripe(w-.631,h+.041,h+.173,stone,z+.022*dir);
    stripe(w-.021,h-.018,h+.019,0xa76246,z+.022*dir);
    for(const s of both)panel(m,x+s*(w/2-.285),z+.046*dir,.471,h+.013,h+.207,patch(3,169,31,28),0xcaa98d);
  }
}
// Shared arrangement for open belvederes and halls. Middle brackets can be
// counted independently from the posts, especially on the main temple hall.
function timber(m,xs,zs,floor,eave,n,{open=false,dense=false,batter=0,gate=false,lookout=false}={}){
  const x=xs.at(-1),z=zs.at(-1),head=eave-.59-.166*n;
  const lower=gate&&n===3;
  for(const X of xs)for(const Z of zs){
    const corner=abs(X)===x&&abs(Z)===z;
    if(abs(X)!==x&&abs(Z)!==z)continue;
    const r=(corner?.206:.181)+(lower?.058:0);
    post(m,X,Z,floor,head+.128,r,open,corner?batter:0,lookout?0x49342d:gate?0x773a2c:red);
  }
  if(!lower||!m.near)m.box(0,0,x*2+.68,z*2+.68,eave-.61,eave-.402,0x664f3b);
  for(let k=0;k<4;k++)m.frame(0,0,k*PI/2,()=>{
    const xs1=k%2?zs:xs,Z=k%2?x:z,w=xs1.at(-1)*2;
    m.box(0,Z,w+.48,.34,head-.05,head+.35,green);
    m.box(0,Z,w+.92,.47,eave-.625,eave-.44,red);
    if(!m.near)return;
    if(dense){
      // Lower row of coloured bracket ends between the scrollwork and posts.
      m.box(0,Z+.269,w+.77,.35,head-.129,head+.061,0x653624);
      for(let j=1;j<xs1.length;j++){
        const a=xs1[j-1],b=xs1[j],u=(b-a)/2;
        for(let i=0;i<2;i++)panel(m,a+(i+.5)*u,Z+.471,u-.026,head-.115,head+.044,lotus);
        for(let i=0;i<4;i++){
          const t=a+i*u/2,y=head-.26,c=i%2?0x436651:0x774729;
          top(m,t,Z+.369,.127,.617,y,c);
          for(const s of both){
            const x=t+s*.063;
            m.face([x,y,Z+.05],[x,y,Z+.676],[x,y+.165,Z+.676],[x,y+.165,Z+.05],c);
          }
          panel(m,t,Z+.681,.158,head-.263,head-.09,endgrain);
        }
      }
    }
    for(let j=1;j<xs1.length;j++){
      const a=xs1[j-1],b=xs1[j],p=(a+b)/2;
      if(gate||lookout){
        tiePaint(m,a,b,Z+.258,head-.102,lookout?0x597065:0x828e89);
        if(lower||lookout)tiePaint(m,a,b,Z-.279,head-.105,lookout?0x567168:0x8e895f,-1);
        if(gate){
          // The wall-side photograph shows two narrower painted bands
          // above and below each light rectangular field of the main tie.
          panel(m,p,Z+.182,b-a-.047,head-.194,head-.068,lotus,0xb09985);
          panel(m,p,Z+.308,b-a-.021,eave-.601,eave-.466,endgrain,0xc0b49c);
        }
      }else panel(m,p,Z+.193,b-a-.03,head+.016,head+.31,lotus);
      const count=dense&&k===0?3:(dense||k%2===0?1:0);
      for(let i=0;i<count;i++){
        const X=a+(i+1)*(b-a)/(count+1);
        if(!dense||i===1){
          const y=head+.16;
          m.box(X,Z+.13,.228,1.04,y,y+.29,0x8f5333);
          m.box(X,Z+.19,.73,.415,y+.123,y+.268,green);
        }else bracket(m,X,Z,head+.1,n-1);
      }
      if(open){
        m.box(p,Z,w/(xs1.length-1)*.9,.27,head-.19,head-.05,0x885034);
        if(k<2&&!lower)m.box(p,0,.18,2*Z+.15,eave-.82,eave-.64,0x74543d);
      }
    }
    for(let j=0;j<xs1.length-1;j++){
      if(k%2&&j&&!gate&&!lookout)m.box(xs1[j],Z,.49,1.07,head-.03,head+.43,0x97543a);
      else bracket(m,xs1[j],Z,head-.09,n);
      if(gate||lookout){
        const X=xs1[j];
        for(let i=0;i<n;i++){
          const y=head+.02+i*.166,z=Z+.73+i*.19;
          m.beam([X,y-.012,Z+.326],[X,y+.126,z],.145,0x724132);
          panel(m,X,z+.031,.17,y+.051,y+.209,patch(130,170,21,19),0xe1c6a8);
        }
      }
    }
  });
  if(open)m.rect(0,0,x*2+.09,z*2+.09,eave+.05,head-.19);
}
function pine(m,x,z,y,h,phase){
  const r=h*(.221+.031*cos(phase));
  if(!m.near){
    m.beam([x,y-.65,z],[x,y+h*.34,z],.27,wood);
    m.ring(x,z,r,r,y+h*.23,.074,.074,y+h,0x355238,5,null);
    return;
  }
  m.ring(x,z,h*.024,h*.024,y-.6,.086,.086,y+h*.87,wood,6,null);
  m.rect(x,z,h*.056,h*.056,y+h*.68);
  // Offset and tilt the whorls independently, leaving gaps between boughs.
  for(let i=0;i<5;i++){
    const n=i<3?4:3,v=r*(1-.146*i),t=y+h*(.241+.126*i);
    for(let j=0;j<n;j++){
      const a=phase+2.218*i+j*PI*2/n,k=sin(4.21*a+phase);
      const p=(u,b,d)=>[x+v*(u*cos(a)-d*sin(a)),t+v*b,z+v*(u*sin(a)+d*cos(a))];
      const edge=[p(0,.152,0),p(.44,.19+.1*k,-.553),p(1+.154*k,.167*k-.062,.105*k),p(.42,.136-.17*k,.603)];
      const tip=p(.253+.061*k,0,.044),base=p(.446,-.078,0);
      tip[1]=i===4?y+h*(1-.036*j):t+h*(.22+.042*k);
      const c=tint(phase>0?0x345438:0x375333,.943+.038*i+.111*k);
      for(let l=0;l<4;l++){
        const u=edge[l],w=edge[(l+1)%4];
        m.tri(u,tip,w,tint(c,l===1?1.075:.943));
        m.tri(u,w,base,tint(c,.709));
      }
    }
  }
}
function shrub(m,x,z,y,r,c){
  if(!m.near)return;
  m.ring(x,z,.86*r,.78*r,y-.14,r*.64,r*.61,y+r*.74,c,7,tint(c,1.24));
  if(r>.69)m.rect(x,z,r*1.44,r*1.35,y+r*.71);
}
function bed(m,x,z,w,d,y,color){
  if(!m.near)return;
  const n=w<2?8:16;
  const rim=i=>{
    const a=i*PI*2/n,b=.91+.071*sin(i*7.73+x+z);
    return [x+cos(a)*w*b*.5,y,z+sin(a)*d*b*.5];
  };
  for(let j=0;j<n;j++){
    m.tri(rim(j),[x,y+.064,z],rim((j+1)%n),tint(color,.97+.045*sin(j*.7+x)));
  }
}
function handrail(m,x,z,w,y,n,low){
  m.box(x,z,w,.128,y+.769,y+.87,red);
  if(!m.near)return;
  m.box(x,z,w,.12,y+.191,y+.31,wood);
  for(let i=0;i<=n;i++){
    const a=x-w/2+i*w/n;
    m.box(a,z,.118,.118,y,y+.94,red);
    m.disc(a,z,.097,y+.94,y+1.012,green,6);
    if(i<n)m.box(a+w/(2*n),z,.065,.066,y+.31,y+.769,0xb88053);
  }
  m.rect(x,z,w+.09,.158,y+1,low);
}

// South Gate of Kyongsong. The surviving southern wall bends at each side of
// the gate. Both OSM wall segments end on the same building polygon.
// Lay the large, staggered facing stones over the concave courses. Individual
// silhouettes and depths are estimates, with larger stones toward the foot.
function facingStones(m,a,b,c,d,row,dir=1){
  const width=Math.hypot(a[0]-b[0],a[2]-b[2]);
  const n=max(1,round(width/(row?1.15:1.44))),rows=[4,3,2][row];
  const point=(u,v,h)=>{
    const p=mix(mix(a,b,u),mix(d,c,u),v);
    return [p[0],p[1],p[2]+h*dir];
  };
  for(let j=0;j<rows;j++){
    const t=j/rows,shift=j%2?.239:-.145;
    const cut=i=>i===0?0:i===n?1:(i+shift+.143*sin(i*5.87+j*2.77+a[0]))/n;
    for(let i=0;i<n;i++){
      const u=cut(i),w=cut(i+1)-u,k=sin(a[0]+i*4.617+j*6.87+row*3.761);
      const rock=(x,y,h)=>point(u+x*w,t+(y+.107*sin((u+x*w)*9.7+a[0]+.8*j))/rows,h);
      const shape=[[.036,.17+.098*k],[.18+.128*k,.034],[.821+.117*k,.049],[.984,.254-.11*k],
        [.913+.061*k,.852+.117*k],[.471+.24*k,.987],[.079,.89-.058*k],[.004,.633-.092*k]];
      const rim=shape.map(([x,y])=>rock(x,y,.027));
      const h=.095+.047*k,base=tint(0xc7b89d,.995+.096*k);
      const core=[rock(.208,.226,h),rock(.768,.192,h+.016),rock(.783,.691,h-.025),rock(.177,.759,h)];
      m.tri(core[0],core[1],core[3],tint(base,1.025));
      m.tri(core[1],core[2],core[3],base);
      for(let j=0;j<4;j++){
        const i=j*2,v=core[(j+1)%4];
        m.tri(rim[i],rim[i+1],core[j],tint(base,.897+.117*cos(i+k)));
        m.face(rim[i+1],rim[(i+2)%8],v,core[j],tint(base,.94+.084*sin(i+2*k)));
      }
    }
  }
}
function rampart(m,side){
  const west=side<0;
  const end=west?46:63;
  const slices=[
    [2.34,8.2,-8.2,7.06],[6.8,8.04,-7.52,7.16],[8.25,7.53,-7.61,7],
    [11.55,6.28,-7.43,6.74],[19,5.16,-6.34,5.98],[end*.78,4.9,-5.44,4.98],
    [end*.93,4.18,-4.82,3.76],[end,3.84,-4.08,.19]
  ];
  const slope=(x,z)=>z+(west?.008:-.04)*max(0,x-8.25);
  const face=(i,k,rear)=>{
    const [u,f,b,h]=slices[i],z=slope(u,rear?b:f);
    const inset=[0,.36,.632,.585][k];
    return [side*u,[-.41,.4*h,.776*h,h][k],z+(rear?inset:-inset)];
  };
  for(let i=0;i<slices.length-1;i++){
    const a=slices[i][0],b=slices[i+1][0],t=slices[i][3],h=slices[i+1][3];
    for(const rear of [false,true]){
      for(let j=0;j<3;j++){
        const p=face(i,j,rear),q=face(i+1,j,rear),r=face(i+1,j+1,rear),s=face(i,j+1,rear);
        if(j>0&&rear)m.face(p,q,r,s,tint(0x838054,.91+.054*j));
        else if(m.near&&!rear&&i<3){
          m.face(p,q,r,s,0x84745c);
          facingStones(m,p,q,r,s,j);
        }else masonry(m,p,q,r,s,boulders,j===0?1.16:.85);
      }
    }
    if(a>=8.25){
      m.face(face(i,3,false),face(i+1,3,false),face(i+1,3,true),face(i,3,true),0x8c8a60);
      const outline=[face(i,0,false),face(i+1,0,false),face(i+1,0,true),face(i,0,true)].map(([x,,z])=>[x,z]);
      m.block(outline,max(h,t));
      if(m.near&&i>2){
        // Exposed capstones break the turf line on the remaining lengths.
        const start=face(i,3,false),end=face(i+1,3,false),n=round((b-a)/1.3);
        for(let k=0;k<n;k++){
          const v=sin(k*8.141+i+side),h=.237+.155*v;
          const p=mix(start,end,(k+.07)/n),q=mix(start,end,(k+.82)/n);
          const r=up(p,h),s=up(q,h-.087*v);
          m.face(p,q,s,r,tint(0xad9b81,1+.124*v));
          m.face(r,s,[s[0],s[1]-.11,s[2]-.355],[r[0],r[1]-.098,r[2]-.293],0xc6b494);
        }
      }
    }
  }
  for(const i of [0,slices.length-1])for(let j=0;j<3;j++){
    masonry(m,face(i,j,false),face(i,j,true),face(i,j+1,true),face(i,j+1,false),i?boulders:blocks,1.26);
  }
}

// The 11 m long arch is flanked on both sides by a further 2.7 m of
// masonry. The inside faces and tapered ends close the deck at the returns.
function portalReturn(m,side,dir){
  const a=1.56*side,b=2.34*side;
  const levels=m.near?[[-.41,8.2],[2.824,7.84],[5.478,7.568],[7.06,7.615]]:[[-.41,8.2],[7.06,7.615]];
  for(let j=1;j<levels.length;j++){
    const [h,l]=levels[j-1],[t,r]=levels[j];
    const p=[a,h,l*dir],q=[b,h,l*dir],u=[b,t,r*dir],v=[a,t,r*dir];
    if(m.near){
      m.face(p,q,u,v,0x84745c);
      facingStones(m,p,q,u,v,j-1,dir);
    }else masonry(m,p,q,u,v,boulders,1.07);
    masonry(m,[a,h,5.5*dir],p,v,[a,t,5.5*dir],blocks,1.13,0xc8b8a4);
  }
  if(m.near){
    top(m,side*1.95,dir*7.512,.78,.206,7.06,0xbbaa8f);
    m.rect(side*1.95,dir*7.84,.78,.72,7.06);
  }
}

function bank(m,s,inner,outer,reach){
  const x=s*inner,u=s*outer;
  const near=[x,6.73,-6.92],far=[u,6.73-reach*.285,-6.03];
  const a=[x,2.069,-17.1],b=[u,1.95,-17.1+reach];
  const c=up(a,-2.56),d=up(b,-2.56);
  m.face(near,far,b,a,0x93914f);
  m.face(a,c,up(near,-7.2),near,0x8a8265);
  m.face(b,d,up(far,-7.2+reach*.285),far,0x867f65);
  masonry(m,c,d,b,a,boulders,.92,0xcdc8ac);
  m.block([a,b,far,near].map(([x,,z])=>[x,z]),6.73);
}
// Each end of the gallery has a low tiled doorway in the parapet. From
// the field only the white plaster gable is visible. From the wall the
// small paired doors are seen under the much larger double eave.
function sideDoor(m){
  if(!m.near){
    m.face([-1,7,0],[1,7,0],[1,9.06,0],[-1,9.06,0],wood);
    m.face([0,7,1],[0,7,-1],[0,9.27,-1],[0,9.27,1],plaster);
    m.face([-1.3,9.21,1.16],[1.3,9.21,1.16],[1.3,9.21,-1.16],[-1.3,9.21,-1.16],slate);
    return;
  }
  m.box(0,0,1.923,1.681,6.903,9.026,plaster);
  m.rect(0,0,1.972,1.736,9.548,6.88);
  for(const s of both){
    for(const z of [-.791,0,.791])m.box(s*.939,z,.135,.124,6.95,9.078,red);
    for(const h of [7.072,8.038,8.827])m.box(s*.948,0,.127,1.647,h,h+.096,red);
    m.tri([s*.961,9.014,-.98],[s*.961,9.014,.98],[s*.961,9.519,0],0x743e2e);
    m.frame(0,0,s>0?0:PI,()=>{
      m.box(0,.846,1.81,.124,6.966,8.937,0x36201b);
      for(const k of both){
        m.box(k*.836,.901,.145,.143,7,9.144,0x854432);
        for(let j=0;j<4;j++)m.box(k*(.104+j*.188),.937,.173,.066,7.095,8.773,j%2?0x68372b:0x5d3026);
        m.box(k*.086,.983,.055,.062,7.975,8.089,0x302826);
      }
      m.box(0,.872,2.172,.25,8.795,9.081,green);
      panel(m,0,1.016,2.15,8.817,9.05,lotus,0xbcb69f);
      const a=[-1.278,9.077,1.178],b=[1.278,9.077,1.178],c=[-1.278,9.499,0],d=[1.278,9.499,0];
      m.face(a,b,d,c,slate,TEX.tile);
      tileEnds(m,a,b,c,d,7,true);
    });
    m.beam([1.271*s,9.479,0],[1.271*s,9.082,1.181],.161,plaster);
    m.beam([1.271*s,9.479,0],[1.271*s,9.082,-1.181],.161,plaster);
  }
  m.box(0,0,2.609,.157,9.46,9.601,slate);
}
function gateSide(m,s){
  rampart(m,s);
  bank(m,s,2.41,3.45,0);
  bank(m,s,6.39,19.38,4.8);
  m.rect(s*4.88,7.85,5.14,1.14,6.93);
  const x=s*4.92;
  for(const dir of both)portalReturn(m,s,dir);
  m.box(x,0,6.73,14.96,6.802,7,m.near?0x857966:0xb9a982);
  m.tread(x,0,6.73,14.96,7);
  flight(m,x,-7.48,2.52,0,7,38,.412,-1);
  m.frame(x,0,0,()=>{
    for(const side of both){
      const u=side*1.385;
      m.box(u,-15.33,.263,15.7,-.5,.21,shade);
      m.beam([u,7.37,-7.44],[u,.39,-23.18],.288,0xafa388);
      m.rect(u,-15.29,.263,15.62,7.37);
      if(!m.near)continue;
      for(let i=0;i<8;i++){
        const z=-7.5-1.954*i,y=7-i*.875;
        m.box(u,z,.314,.317,y-.11,y+.509,granite);
        m.box(u,z,.37,.38,y+.509,y+.591,0xb4ae9e);
      }
    }
  });
  for(const v of both){
    m.box(s*1.755,v*6.22,.242,1.76,7,7.527,0xb0a38c);
    m.rect(s*1.755,v*6.22,.242,1.76,7.53,7);
  }
  m.box(x,6.97,6.7,.6,7,7.61,0xb7ac9c,TEX.stone,1.1,.43);
  m.rect(x,6.97,6.7,.58,7.63);
  for(const u of [2.51,7.29]){
    m.box(s*u,-7.12,1.95,.465,7,7.61,0xbcb09a,TEX.stone,1,.43);
    m.rect(s*u,-7.12,1.97,.465,7.65);
  }
  m.frame(s*8.06,-.997,-s*PI/2,()=>sideDoor(m));
  if(m.near)for(const [z,d] of [[-4.458,4.984],[3.46,6.98]])
    m.box(s*8.06,z,.39,d,7,7.51,0xbbaa90,TEX.stone,1.2,.47);
  else m.box(s*8.06,0,.39,13.9,7,7.51,0xbbaa90,TEX.stone,1.2,.47);
  m.rect(s*8.06,0,.4,13.93,7.58);
  if(!m.near)return;
  // Thin open door leaves and iron straps sit clear of the centre line.
  for(const v of both)m.frame(s*1.451,v*2.96,s*PI/2,()=>{
    m.box(0,0,1.56,.099,0,2.32,wood);
    panel(m,0,.072,1.56,.08,2.298,door);
    m.rect(0,0,1.57,.16,2.39);
    for(const h of [.42,1.81])m.box(0,.093,1.58,.037,h,h+.078,0x413831);
  });
  for(let j=0;j<16;j++){
    const a=1.72+.407*j;
    m.box(a*s,7,.285,.58,7.58,7.76,j%2?0xa49a84:0xb3a58c);
  }
}
// The mature tree to the west rises above the stonework in the south view.
function gateTree(m){
  const x=-13.64,z=-16.73;
  if(!m.near){
    m.beam([x,-.56,z],[x,13.13,z],.75,wood);
    m.foliage(()=>m.ring(x,z,4.52,4.13,11.78,3.32,2.99,18.68,0x385438,6));
    return;
  }
  m.rect(x,z,.96,.96,9.16);
  m.ring(x,z,.51,.47,-.55,.29,.27,9.32,0x5a4233,7,null);
  for(let i=0;i<7;i++){
    const a=i*2.39,k=sin(a*3.79),r=i===6?.31:2.92+.69*k;
    const c=x+r*cos(a),d=z+r*sin(a),t=i===6?16.48:13.67+.92*k;
    const elbow=[x+r*.51*cos(a+.23),t-4.16,z+r*.51*sin(a+.23)];
    m.beam([x,5.47+i*.427,z],elbow,.365,0x604638,5);
    m.beam(elbow,[c,t,d],.21,wood);
    for(let j=0;j<3;j++){
      const u=c+1.16*cos(a+j*2.34),v=d+1.04*sin(a+j*2.34),b=t-.721+.514*j;
      const color=tint(0x3e5934,1+.116*sin(a+j*3.5));
      m.beam([c,t-.06,d],[u,b+.749,v],.125,wood);
      m.foliage(()=>m.ring(u,v,1.98,1.86,b,1.16,1.08,b+2.13,color,5,tint(color,1.17),a+j));
    }
  }
}
// The gallery photograph shows planks framed into short rectangular fields,
// dark transverse joists and one steep timber stair. Keep its opening clear
// of both crossings. The stair is a detail, not a walkable upper storey.
function gateGallery(m){
  const zs=[-4.116,-1.928,0,1.928,4.116];
  for(const z of zs)top(m,0,z,13.325,.163,7.02,0x96795a);
  for(let j=1;j<zs.length;j++){
    const z=(zs[j-1]+zs[j])/2,d=zs[j]-zs[j-1]-.197;
    for(let i=-4;i<=4;i++){
      const x=i*1.486;
      top(m,x-.717,z,.112,d,7.022,0x876b4e);
      for(let k=0;k<6;k++){
        const u=x-.521+.226*k,c=tint(0xc0ae8f,.946+.082*sin(k*7+i+j*9));
        top(m,u,z,.204,d-.026,7.018,c);
      }
    }
  }
  // Both the lower ceiling and the higher floor stop around the same well.
  for(const [w,d,y,t] of [[13.83,8.73,9.938,10.15],[9.61,5.51,10.394,10.74]]){
    for(const [a,b,l,r] of [[-w/2,1.11,-d/2,d/2],[2.25,w/2,-d/2,d/2],
      [1.11,2.25,-d/2,-2.47],[1.11,2.25,-.649,d/2]]){
      m.box((a+b)/2,(l+r)/2,b-a,r-l,y,t,0x5d4836);
    }
  }
  for(let i=-9;i<=9;i++){
    const x=i*.67;
    if(x>1.02&&x<2.31)m.box(x,1.689,.16,4.602,9.726,9.947,0x503527);
    else m.box(x,0,.16,8.178,9.726,9.947,0x503527);
    if(i===9)continue;
    for(let j=-3;j<=3;j++){
      if(x>=.67&&x<2.031&&j<0)continue;
      top(m,x+.322,j*.516,.487,.486,9.918,tint(0xa19476,.84+.138*sin(i+4*j)));
    }
  }
  for(const s of both){
    m.box(0,1.936*s,13.59,.285,9.384,9.681,0x653e2b);
    m.box(0,1.936*s,13.69,.335,9.623,9.741,0x4f5844);
    for(let j=-3;j<=3;j++){
      const x=j*1.918;
      panel(m,x,s*1.77,1.864,9.408,9.615,lotus,0xb2a079);
    }
    m.beam([1.68+s*.451,7,-2.993],[1.68+s*.451,10.67,-.734],.148,0x63452e);
    m.box(1.68+s*.518,-1.54,.109,1.968,9.878,10.737,0x6f503a);
  }
  for(let j=1;j<=12;j++){
    const y=7+j*.288,z=-2.993+j*.177;
    m.box(1.68,z,.866,.191,y-.097,y,0x875b38);
  }
  m.rect(1.68,-1.848,1.103,2.466,10.74,7);
}
export function kyongsongGate(m){
  const floor=7;
  gateTree(m);
  for(const s of both)gateSide(m,s);
  arch(m,1.56,-.31,2.061,6.83,5.5,-5.5,.268);
  if(m.near)for(const a of [0,PI])m.frame(0,0,a,()=>cutStone(m,5.519,1.56,3.272,6.826,2.061,1.742,8));
  plinth(m,0,0,3.09,16.66,-.42,0,0xb6a790);
  // The upper span and the arch path occupy the same XZ cells. Only walkers
  // already up on the rampart should step onto the bridge between landings.
  m.box(0,0,3.11,11.13,6.827,7,m.near?0x857966:0xb9a982);
  m.loft(0,0,3.34,11.13,7,6.827);
  for(const s of both){
    m.box(0,s*5.357,3.45,.325,7,7.557,0xb1a48e);
    m.rect(0,s*5.357,3.45,.325,7.56,7);
    if(m.near){
      const z=s*5.551;
      masonry(m,[-1.714,7,z],[1.714,7,z],[1.714,7.548,z],[-1.714,7.548,z],boulders,.69);
    }
  }
  timber(m,[-6.575,-4.54,-2.81,2.81,4.54,6.575],[-4.025,-2,0,2,4.025],floor,10.55,3,{open:true,batter:.013,gate:true});
  for(const u of both)for(const v of both){
    m.ring(u*2.82,v*1.915,.264,.264,floor,.222,.222,12.83,0x753a2d,m.near?9:4,null);
    m.rect(u*2.82,v*1.915,.531,.531,12.83);
  }
  canopy(m,17.56,12.5,10.55,1.15,'skirt',slate,true);
  if(m.near)gateGallery(m);
  else m.box(0,0,9.61,5.51,10.394,10.74,0x663625);
  timber(m,[-4.34,-2.13,2.13,4.34],[-2.27,0,2.27],10.74,13.98,4,{open:true,gate:true});
  canopy(m,12.93,8.63,13.98,2.28,'paljak',slate,true);
  m.frame(0,-4.35,PI,()=>board(m,0,.14,2.08,9.022,0));
  if(m.near)for(const s of both){
    m.box(0,s*2.31,8.84,.14,11.72,11.86,green);
    m.box(0,s*2.378,8.86,.128,11.632,11.719,red);
    for(let j=-5;j<=5;j++)m.box(j*.761,s*2.33,.065,.081,11.12,11.62,red);
    m.box(0,s*2.321,8.81,.11,11.024,11.122,0x955f3d);
    // Two pairs of pale stone markers at the rear bank. Indicate the carved
    // rows without adding speculative inscriptions or names.
    for(const x of [9.84,12.6]){
      const y=x>11?.79:1.18,w=x>11?.76:1.735,z=-17.84;
      m.box(s*x,z,w+.26,.74,-.32,.157,shade);
      m.box(s*x,z,w+.1,.526,.157,.292,0xc8bda9);
      m.box(s*x,z,w,.312,.292,y,0xbdb4a3);
      m.box(s*x,z,w+.13,.454,y,y+.094,granite);
      panel(m,s*x,z-.167,w-.072,.322,y-.042,patch(57,217,68,34),0xb8ad9b);
      m.rect(s*x,z,w+.26,.74,y+.095);
    }
    for(let j=0;j<12;j++){
      const x=s*(9.95+2.235*j+.671*sin(j)),z=(j<5?6.79-.207*j:5.676-.046*j)+(s>0?-.04:.008)*(abs(x)-8.25);
      shrub(m,x,z,-.121,.217+.144*sin(j*7.17+s),j%2?0x75743b:0x636938);
    }
    bed(m,s*12.4,-16.4,11.32,6.43,-.129,0x899054);
    bed(m,s*30.3,-5.8,23.79,8.64,-.136,0x8e8c55);
  }
}

// Kuchon. The tall granite podium is hollow. A flight of 21 rises starts
// just beyond the arch and ends at the back of the open observation deck.
function roughPlinth(m,x,z,w,d,y,h){
  const corners=[[-.51,.37],[-.366,.535],[-.025,.48],[.248,.526],[.486,.404],[.497,-.22],[.298,-.492],[-.421,-.43]];
  const ring=(i,r,t)=>{
    const [u,v]=corners[i%corners.length];
    return [x+r*u*w,y+t*h,z+r*v*d];
  };
  for(let i=0;i<corners.length;i++){
    const a=ring(i,1,0),b=ring(i+1,1,0),c=ring(i+1,.757,1),e=ring(i,.757,1);
    const p=ring(i,.874,.438+.191*sin(i*2.157));
    p[0]+=(b[0]-a[0])*(.517+.157*sin(i*1.77));
    p[2]+=(b[2]-a[2])*.51+.032*cos(i*2.319);
    for(const [u,v,k]of [[a,b,.986],[b,c,.972],[c,e,1.061],[e,a,1.014]]){
      m.tri(u,v,p,tint(0xc6bfb0,k+.048*sin(i*4.13)));
    }
    m.tri(c,e,[x,y+h,z],0xd9d1c1);
  }
}
function lookoutMarkers(m){
  // The 2009 photograph shows a polished tablet on a rough, projecting
  // stone and a separate narrow marker. The atlas only spells the title.
  if(!m.near){
    m.box(2.61,6.46,1.612,.54,3.22,3.713,0xc8c2b1);
    m.box(2.61,6.43,1.286,.22,3.713,4.548,plaster);
    return;
  }
  roughPlinth(m,2.61,6.463,1.763,.65,3.22,.493);
  m.box(2.61,6.43,1.286,.22,3.713,4.548,0xc2c1b7);
  panel(m,2.61,6.562,1.25,3.728,4.53,tablet);
  m.rect(2.61,6.46,1.78,.659,4.55);
  m.box(3.658,6.402,.229,.197,3.22,4.237,0xcdc9bb);
  m.box(3.658,6.402,.156,.175,4.237,4.274,0xd3d0c5);
  panel(m,3.658,6.523,.148,3.327,4.18,verse);
  m.rect(3.658,6.4,.244,.21,4.274);
  // The second standing stone is below the trees on the opposite bank.
  const x=-6.83,z=11.84;
  roughPlinth(m,x,z,1.958,1.073,1.037,.647);
  m.box(x,z,1.217,.469,1.684,3.427,0xdddcd2);
  for(const s of both){
    const u=x+s*.591;
    m.tri([u,1.637,z+.272],[u,2.642+s*.204,z+.235],[u+s*.292,1.212,z+.365],0xc8c2b5);
    m.tri([u+s*.296,1.212,z+.365],[u,2.642+s*.204,z+.235],[u+s*.14,1.511,z-.303],0xafaa9d);
  }
  for(let i=-2;i<=2;i++){
    const h=1.794+.096*abs(i);
    panel(m,x+i*.184,z+.258,.065,h,3.326,patch(130,204+abs(i)*3,12,47-abs(i)*3),0xe3e3d8);
  }
  m.rect(x,z,1.954,1.072,3.43);
}
function lookoutPine(m,x,z,h,phase){
  const root=3.026;
  if(!m.near)return pine(m,x,z,root,h,phase);
  m.ring(x,z,.234,.218,root-.61,.062,.059,root+.953*h,0x524132,7,null);
  m.rect(x,z,.487,.461,root+h*.671);
  // Short, asymmetric whorls and low sweeping boughs frame the central arch.
  for(let i=0;i<8;i++){
    const t=root+h*(.163+.101*i),count=i<5?6:5;
    for(let j=0;j<count;j++){
      const a=phase+i*2.252+j*PI*2/count,k=sin(a*3.16+phase);
      const r=(2.764-.287*i)*(1+.137*k),y=t+.264*k;
      const p=(u,v,d)=>[x+r*(u*cos(a)-d*sin(a)),y+v,z+r*(u*sin(a)+d*cos(a))];
      const end=.197*k;
      const rim=[p(.01,.02,0),p(.386,.07,-.427),p(.78,-.053,-.302),p(1.042,end,.065*k),
        p(.793,.018,.311),p(.46,.08,.419)];
      const tip=p(.477,.897+.164*k,.092*k),under=p(.396,-.342,-.022);
      if(i===7)tip[1]=root+h-.086*j;
      const c=tint(0x345738,.862+.037*i+.106*k);
      if(i<2)m.beam([x,t-.15,z],p(.64,-.08,0),.102,wood);
      for(let l=0;l<rim.length;l++){
        const a=rim[l],b=rim[(l+1)%rim.length];
        m.tri(a,tip,b,tint(c,1+.089*sin(l*2.5+i)));
        m.tri(a,b,under,tint(c,.718));
      }
    }
  }
}
function lookoutSide(m,s){
  const x=s*3.14,wall=5.14*s;
  const t=7.21,f=3.22;
  plinth(m,x,0,4,12.08,-.47,t,granite);
  m.box(wall-s*.196,0,.386,12.06,t,t+.854,granite,TEX.stone,1,.31);
  m.box(wall-s*.196,0,.47,12.11,t+.854,t+.924,0xddd6cb);
  m.rect(wall-s*.196,0,.43,12.06,t+.95);
  m.frame(1.2*s,0,PI/2,()=>handrail(m,0,0,7.71,t,7));
  // Low turf banks beside the two granite stairs.
  const a=s*2.59,b=s*11.42,z=13.18;
  m.face([a,f-.08,7.76],[b,f-.08,7.76],[b,.81,z],[a,.81,z],0x8f8f59);
  m.face([a,.73,7.76],[a,.73,z],[a,.81,z],[a,f-.08,7.76],0x807954);
  m.face([b,-.41,7.76],[b,-.41,z],[b,.81,z],[b,f-.08,7.76],0x79684b);
  masonry(m,[a,-.36,7.76],[b,-.36,7.76],[b,f-.08,7.76],[a,f-.08,7.76],blocks);
  m.rect(s*7.005,10.47,8.83,5.42,f-.08);
  lookoutPine(m,s<0?-6.468:6.394,7.951,s<0?9.518:8.987,s*1.919);
  if(!m.near)return;
  for(let j=0;j<5;j++){
    const u=s*(3.423+1.534*j),z=8.511+.24*cos(j*5+s);
    const h=2.68+.073*sin(j*3.17),r=.618+.093*sin(j*4+s);
    m.ring(u,z,.841*r,.701*r,h-.151,r,.89*r,h+.272,0x445336,7,null);
    m.ring(u,z,r,.89*r,h+.272,.523*r,.367*r,h+.615,0x536336,7,0x657c42);
  }
  // The hollow ashlar stair well gets darker farther down its steps.
  m.frame(s*1.14,1.054,s*PI/2,()=>cutStone(m,.013,4.979,3.22,t,0,0,11));
  // Lay the paving around the stair opening and its narrow drainage cuts.
  for(let j=0;j<10;j++){
    const z=-5.326+j*1.181;
    top(m,s*3.14,z,3.972,.029,t+.024,0x988f80);
  }
  for(const u of [1.808,2.47,3.13,3.819,4.475])
    top(m,s*u,0,.031,11.29,t+.021,0x978d80);
  top(m,s*3.14,-1.041,3.887,.088,t+.039,0x8e826f);
  m.box(s*5.145,-1.04,.468,.347,t+.029,t+.133,0xaaa08d);
  m.box(s*5.336,-1.04,.113,.194,t+.064,t+.124,0x5d5549);
  for(const v of both){
    top(m,s*3.616,v*4.226,.087,2.826,t+.046,0x8c816d);
    m.box(s*3.61,v*5.96,.44,.61,t+.038,t+.175,0x9a8b74);
    m.box(s*3.61,v*6.26,.214,.06,t+.081,t+.159,0x544531);
  }
  // Two backless benches outside the plaza stairs.
  m.frame(s*8.62,22.52,PI/2,()=>{
    for(const z of [-.195,0,.195])m.box(0,z,3.52,.174,.316,.406,0xb39362);
    for(const x of [-1.26,1.26])m.box(x,0,.21,.42,-.42,.315,shade);
    m.rect(0,0,3.56,.62,.5);
  });
}
export function kuchonPavilion(m){
  const t=7.21;
  for(const s of both)lookoutSide(m,s);
  // A five-step plaza and a second, narrower run to the entrance terrace.
  plinth(m,0,14.372,22.81,2.376,-.37,.84,0xbfb8aa);
  flight(m,0,15.56,9.17,0,.84,5,.46);
  flight(m,0,7.724,4.92,.84,3.22,13,.42,1,'split');
  plinth(m,0,6.882,10.28,1.684,-.45,3.22,granite);
  plinth(m,0,5.26,2.28,1.56,-.42,3.22,0xa69e91);
  arch(m,1.14,3.22,4.819,t,6.04,4.48,.317);
  flight(m,0,-3.92,2.28,3.22,t,21,.4,1,false);
  plinth(m,0,-4.98,2.28,2.12,-.39,t,granite);
  top(m,0,5.26,2.28,1.56,t,granite);
  m.loft(0,5.26,2.44,1.58,t,t-.19);
  handrail(m,0,4.318,2.453,t,3,t);
  for(const s of both){
    m.box(0,s*5.841,9.46,.374,t,t+.854,granite,TEX.stone,1.01,.32);
    m.box(0,s*5.841,9.58,.426,t+.854,t+.924,0xdfdcd0);
    m.rect(0,s*5.841,9.48,.38,t+.924,s>0?t:undefined);
    if(m.near){
      const z=s*6.055;
      if(s<0)masonry(m,[-4.93,t,z],[4.93,t,z],[4.93,t+.852,z],[-4.93,t+.852,z],blocks);
      for(let j=-3;j<=3;j++)m.box(j*1.37,s*5.859,1.33,.461,t+.859,t+.955,0xd9d4c5);
    }
  }
  if(m.near)cutStone(m,6.056,5.14,3.22,t+.854,4.819,1.354,15);
  timber(m,[-3.27,-1.47,1.47,3.27],[-3.27,-1.47,1.47,3.27],t,11.49,2,{open:true,lookout:true});
  board(m,0,3.69,1.099,10.217,1);
  canopy(m,10.62,10.62,11.49,2.91,'square',0x787771);
  const finial=m.near?[[14.34,.31],[14.749,.286],[14.806,.311],[14.862,.239],
    [15.103,.224],[15.169,.262],[15.23,.207],[15.607,.16],[15.723,.09],[16.02,.032]]
    :[[14.34,.31],[15.19,.23],[15.691,.144],[16.02,.036]];
  for(let i=1;i<finial.length;i++){
    const [y,r]=finial[i-1],[h,u]=finial[i];
    m.ring(0,0,r,r,y,u,u,h,i%2?0x837c6e:0xada698,m.near?8:5,i===finial.length-1?0x716b5c:null);
  }
  lookoutMarkers(m);
  if(m.near){
    for(let j=-7;j<=7;j++){
      const x=j*1.39;
      top(m,x,14.36,.021,2.31,.862,0x9d9387);
    }
    for(const s of both){
      bed(m,s*10.21,1.46,9.52,19.98,-.137,0x787745);
      bed(m,s*10.31,20.65,6.88,10.32,-.136,0x94904d);
      bed(m,s*8.37,15.87,5.45,3.43,-.14,0x85803f);
      for(const z of [16.12,19.98,23.94,27.91]){
        m.box(s*7.09,z,.24,3.76,-.43,.036,granite);
        m.rect(s*7.09,z,.24,3.76,.073);
      }
    }
  }
  for(const [x,z,h]of [[-10.86,.49,13],[-13.5,9.8,11.2],[-12,-9,9.2],
    [10.77,1.6,12.1],[12.73,10.26,11.35],[8.57,-6.7,12.58],[-12.73,19.71,10.9],[12.58,21,10.22]]){
    pine(m,x,z,0,h,x);
  }
}

// Paegunsan. An uphill line of two halls looks across a double stone
// terrace at the rear of Unharu. The two faces of the latter differ.
function mainHall(m){
  const xs=[-5.43,-2.068,2.068,5.43],zs=[-4.28,-1.44,1.44,4.28];
  const t=2.52,e=6.72;
  m.box(0,0,10.83,8.52,t,e-.46,plaster);
  m.rect(0,0,11.14,8.84,e+.22);
  timber(m,xs,zs,t,e,3,{dense:true});
  canopy(m,16.18,14.01,e,2.98,'paljak',0x736e65);
  for(let i=1;i<xs.length;i++){
    const n=i===2?4:3,a=xs[i-1]+.166,w=(xs[i]-.166-a)/n;
    for(let j=0;j<n;j++){
      const x=a+w*(j+.5);
      panel(m,x,4.292,w-.024,t+.135,t+2.83,screen);
      if(m.near)m.box(x+w/2,4.32,.058,.082,t+.074,t+2.876,green);
    }
    if(!m.near)continue;
    m.box(a+w*n/2,4.323,w*n,.152,t+.052,t+.139,wood);
    m.box(a+w*n/2,4.355,w*n,.168,t+2.821,t+2.93,0x814231);
    m.box(a+w*n/2,-4.28,w*n,.094,t+.98,t+1.12,red);
    panel(m,a+w*n/2,-4.347,1.36,t+1.25,t+2.48,screen,0xa7997b);
  }
  if(m.near){
    for(const x of xs){
      m.box(x,4.494,.296,.069,t+.19,t+2.87,wood);
      panel(m,x,4.541,.25,t+.25,t+2.81,verse);
    }
    for(const s of both){
      m.box(s*5.424,0,.169,8.63,t+.103,t+.249,red);
      m.box(s*5.424,0,.144,8.63,t+1.62,t+1.76,wood);
      m.box(s*5.424,0,.212,8.67,t+2.776,t+2.933,green);
      m.box(s*5.424,0,.105,8.61,t+2.17,t+2.217,0x8f6643);
    }
    board(m,0,4.935,2.036,5.44,2);
  }
}
function galleryRail(m,w,n,h){
  m.box(0,0,w,.166,h,h+.294,red);
  m.box(0,0,w,.147,h+.367,h+.498,0x314d68);
  m.box(0,0,w,.105,h+.804,h+.893,red);
  if(!m.near)return;
  for(let j=0;j<=n;j++){
    const x=w*(j/n-.5);
    m.box(x,0,.106,.134,h-.135,h+.947,0x984431);
    m.box(x,0,.163,.175,h+.862,h+.95,green);
    m.box(x,0,.147,.143,h+.952,h+1.01,0xb3a56d);
  }
  m.rect(0,0,w,.153,h+.99);
}
function unha(m){
  const t=1.62,e=5.64;
  plinth(m,0,0,10.71,9.18,-.42,t,0x9d6547,boulders,.61);
  m.box(0,0,10.77,9.24,t-.234,t-.03,red);
  flight(m,0,-4.59,3.125,0,t,9,.397,-1);
  if(m.near){
    for(let i=-5;i<=5;i++)top(m,0,i*.784,10.61,.021,t+.018,0x805137);
    m.box(0,4.67,9.12,.16,.39,t-.32,0xd4b492);
    for(let i=-11;i<=11;i++)m.box(i*.395,4.762,.03,.028,.41,t-.36,wood);
    for(const x of [-4.53,-1.76,1.76,4.53])m.box(x,4.74,.247,.265,.218,t-.092,red);
    for(const u of both){
      m.box(u*3.35,4.807,2.26,.18,.212,.412,0xbbad99);
      m.rect(u*3.33,4.8,2.75,.38,t-.25);
    }
  }
  timber(m,[-4.51,-1.72,1.72,4.51],[-3.61,-1.19,1.19,3.61],t,e,2,{open:true});
  canopy(m,13.046,11.22,e,2.361,'paljak',0x726d65);
  board(m,0,4.094,1.78,4.465,3);
  m.frame(0,-4.076,PI,()=>{
    board(m,-3.11,0,1.693,4.425,4);
    board(m,3.11,0,1.693,4.425,5);
  });
  m.frame(0,4.417,0,()=>galleryRail(m,10.283,10,t));
  for(const s of both)m.frame(s*5.163,.1,PI/2,()=>galleryRail(m,8.479,8,t));
}
// The eastern buildings have a quieter treatment, with pale plaster and
// columned porches under a common hip-and-gable roof.
function wing(m,w,d,t,n){
  const x=w/2-1.371,z=d/2-1.376,e=t+3.025,b=w-2.742,u=b/n;
  m.box(0,-.48,b-.08,d-3.891,t,e-.32,plaster);
  m.rect(0,-.48,b+.07,d-3.81,e);
  m.box(0,0,b+.48,d-2.04,e-.661,e-.417,wood);
  m.box(0,z,b+.73,.29,e-.723,e-.486,green);
  for(let j=0;j<=n;j++){
    const X=-x+j*u;
    if(m.near){
      m.box(X,z,.187,.187,t,e-.582,red);
      m.box(X,z-1.01,.15,.15,t,e-.552,red);
      m.box(X,-z,.143,.143,t,e-.5,red);
      m.box(X,z,.48,.457,e-.889,e-.622,0x7c4933);
      m.box(X,z,.171,.83,e-.711,e-.559,0x976847);
      m.rect(X,z,.225,.225,e);
    }else m.box(X,z,.205,.2,t,e-.5,red);
    if(j<n){
      const p=X+u*.5;
      if(j===1||j===n-2){
        m.box(p,z-1.036,1.712,.13,t+.062,t+2.103,red);
        panel(m,p,z-.943,1.495,t+.202,t+2.012,screen,0xb09773);
      }else if(m.near){
        m.box(p,z-1.04,1.017,.13,t+.876,t+1.88,wood);
        panel(m,p,z-.941,.88,t+.931,t+1.821,screen,0xbb996d);
      }
    }
  }
  for(const s of both)if(m.near){
    m.box(x*s,-.52,.201,d-3.64,t+.077,t+.198,red);
    m.box(x*s,0,.155,.155,t,e-.591,red);
  }
  if(m.near)m.box(0,-z,b,.17,t+.067,t+.197,red);
  canopy(m,w,d,e,d*.164+.41,'paljak',0x827969);
}
function terrace(m){
  // Two short flights, with a landing and enough space to circle each hall.
  plinth(m,7.68,1.99,35.92,22.5,-.55,1.26,0x9b956f,boulders,.56);
  plinth(m,7.56,.43,35.36,17.94,1.26,2.52,0xc1b297,boulders,.57);
  flight(m,0,13.24,2.74,0,1.26,7,.407);
  flight(m,0,9.4,2.74,1.26,2.52,7,.407);
  flight(m,20,9.4,2.37,1.26,2.52,7,.387);
  m.frame(25.64,11.31,-PI/2,()=>flight(m,0,0,2.34,0,1.26,7,.402));
  if(!m.near)return;
  for(const [x,z,w,y]of [[-5.74,12.65,7.5,1.26],[8.19,12.65,11,1.26],[15.91,12.66,2.9,1.26],[-5.77,8.66,6.54,2.52]]){
    top(m,x,z,w,.743,y+.034,0x81824d);
    for(let i=0;i<5;i++){
      const u=x+w*(i/5-.409);
      shrub(m,u,z,y+.036,.214+.131*(i%3),i%2?0x45603a:0x596d43);
    }
  }
  for(let i=0;i<17;i++){
    const x=-9.22+i*2.058,c=i%2?0xb7a891:0xafa187;
    if(abs(x)<2.54||abs(x-20)<2.41)continue;
    top(m,x,9.319,2.041,.304,2.548,c);
    m.face([x-1.02,2.392,9.471],[x+1.02,2.392,9.471],[x+1.02,2.548,9.471],[x-1.02,2.548,9.471],tint(c,.91));
  }
}
function templeGarden(m){
  for(const [x,z,w,d] of [[-14,-1.5,10.3,23.72],[-12.3,-7.61,9.47,3.62],[26.61,-7.18,6.45,3.38],
    [28.76,-1.33,6.5,13.71],[31.86,20.32,4.13,10.1],[15,30.37,27.18,7.42],[-15.65,24,6.429,11.48]]){
    bed(m,x,z,w,d,-.13,0x777e45);
  }
  for(const [x,z,w,d] of [[-6.65,14.52,5.71,1.8],[4.39,14.01,4.48,1.7],[2.63,24.84,4.71,8],[-12.8,3,3.16,9.21]]){
    bed(m,x,z,w,d,-.118,0x818d46);
    for(let j=0;j<6;j++){
      const r=.325+.114*cos(x+j*.82),u=x+w*(j*.136-.35),v=z+d*.17*sin(j*6.8+x);
      shrub(m,u,v,-.134,r,j%2?0x486332:0x506b3c);
    }
  }
  // Gravel at the threshold and moss collecting around the upper stonework.
  for(let j=0;j<24;j++){
    const x=-8.82+j*1.26;
    if(abs(x)<1.7||x>18.45)continue;
    const k=sin(2.61*j+.71);
    bed(m,x,9.79+.21*k,1.316-.473*k,.63+.221*k,1.281,0x858b51);
    if(k>-.55)bed(m,x,13.44-.113*k,1.31+.492*k,.586+.374*k,-.125,0x737343);
  }
  for(const [x,z] of [[5.61,24.15],[4.57,26.09],[-12.43,-1.22],[28.91,4.04]]){
    m.ring(x,z,.71,.78,-.35,.48,.448,.347,0x8c836d,6,0x9b9883,x);
    m.rect(x,z,1.11,1.16,.38);
  }
}
export function ryonghungTemple(m){
  terrace(m);
  mainHall(m);
  m.frame(18.91,-1.3,-3.45*DEG,()=>wing(m,13.66,7.82,2.52,4));
  m.frame(-6.74,26.44,-3.45*DEG,()=>unha(m));
  m.frame(19.01,20.95,175.21*DEG,()=>{
    plinth(m,0,0,20.38,10.17,-.45,.721,0xab997f,boulders,.58);
    flight(m,1.59,5.085,2.56,0,.721,4,.348);
    wing(m,22.17,12.683,.721,6);
  });
  if(m.near)templeGarden(m);
  for(const [x,z,h]of [[-14.18,-7.68,13.25],[-11.91,-4.54,8.87],[-13.86,4.2,12.58],
    [3.62,-11.37,11.38],[13.6,-9.46,12.2],[20.41,-11.32,10.7],[28.13,-4.53,11.81],
    [32.42,14.19,11.19],[31.1,24.6,10.87],[27.31,31.14,9.47],[-16.38,27.43,7.88],[-17.74,30.38,8.2]]){
    pine(m,x,z,0,h,x+z);
  }
}
