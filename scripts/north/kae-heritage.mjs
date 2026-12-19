// Historic Monuments and Sites in Kaesong. The OSM buildings and paths locate
// the courts. Dimensions and bay counts refer to UNESCO nomination 1278rev,
// figs. 16-19, 23-24 and 26-29. Roof returns, carving details and levels are estimates.
// https://whc.unesco.org/uploads/nominations/1278rev.pdf
import { PI, DEG, sin, cos, TEX, tint } from './model-kit.mjs';

const sides=[-1,1], ivory=0xe9e0cc, wood=0x694032, red=0x8b392e, dark=0x482820;
const tile=0x535959, jade=0x345951, stone=0xb4aa97, base=0x908675, white=0xffffff;
const cells={
  gate:[4,4,71,126], lotus:[76,4,115,126], lattice:[120,4,159,126], floor:[164,4,202,126],
  bridge:[207,4,252,126], beam:[4,131,125,161], tablet:[132,131,252,161],
  wall:[4,166,126,206], end:[132,166,251,199], rafters:[4,211,125,252], academy:[131,205,252,228], ginkgo:[131,230,252,252]
};

// Match Model.vertex's inset, with positive V pointing up.
function paint(m,a,b,c,d,name,colour=white) {
  const [l,t,r,h]=cells[name], uv=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
  m.face(a,b,c,d,colour,TEX.station,[uv(l,h),uv(r,h),uv(r,t),uv(l,t)]);
}
function panel(m,x,z,y,w,h,name,colour) {
  const a=x-w/2,b=x+w/2;
  paint(m,[a,y,z],[b,y,z],[b,y+h,z],[a,y+h,z],name,colour);
}
function paving(m,x,z,w,d,y,c=stone,unit=.6,tex=TEX.paving) {
  if(!m.near)tex=0;
  const a=x-w/2,b=x+w/2,l=z+d/2,r=z-d/2;
  m.wall([a,y,l],[b,y,l],[a,y,r],[b,y,r],c,tex,w/unit,d/unit);
}
function court(m,x,z,w,d,bottom,y,c) {
  m.box(x,z,w,d,bottom,y,base,m.near?TEX.stone:0,1.05,.48,c);
  m.tread(x,z,w,d,y);
}
function run(m,x,z,u,v,f) {
  const len=Math.hypot(x-u,z-v);
  m.frame((x+u)/2,(z+v)/2,Math.atan2(v-z,u-x),()=>f(len));
}
// The upper end meets the landing at (x,z). Identical runs drive the
// visible stone nosings and the collision plates, including rotated flights.
function stairs(m,x,z,w,d,lo,hi,n,rail=true) {
  const a=x-w/2,b=x+w/2;
  if(!m.near){
    m.face([a,lo,z+d],[b,lo,z+d],[b,hi,z],[a,hi,z],stone);
    return;
  }
  for(let i=0;i<n;i++) {
    const y=hi-i*(hi-lo)/n,l=hi-(i+1)*(hi-lo)/n,p=z+d*i/n,q=z+d*(i+1)/n;
    m.face([a,y,q],[b,y,q],[b,y,p],[a,y,p],i%2?0xc2b9a7:0xbcb4a3);
    m.face([a,l,q],[b,l,q],[b,y,q],[a,y,q],i%2?0x9b917e:base);
    m.tread(x,(p+q)/2,w,q-p,y);
  }
  for(const u of [a,b]){
    m.tri([u,lo,z],[u,lo,z+d],[u,hi,z],base);
    if(rail)m.beam([u,lo+.17,z+d],[u,hi+.19,z],.2,0xcac1b1);
  }
}
function wall(m,x,z,u,v,y,h=1.78) {
  run(m,x,z,u,v,w=>{
    m.box(0,0,w,.4,y-.92,y+h,m.near?base:0xc1baab,m.near?TEX.stone:0,.75,.38);
    m.rect(0,0,w,.4,y+h+.25);
    for(const s of sides){
      if(m.near){
        const n=Math.ceil(w/3.6);
        for(let i=0;i<n;i++)panel(m,w*((i+.5)/n-.5),s*.24,y+.48,w/n,h-.48,'wall');
      }
      m.face([-w/2,y+h,s*.38],[w/2,y+h,s*.38],[w/2,y+h+.24,0],[-w/2,y+h+.24,0],tile);
    }
    if(m.near)m.beam([-w/2,y+h+.24,0],[w/2,y+h+.24,0],.12,0x414441);
  });
}

// A gabled roof has a full bargeboard. In the hipped variant the lower
// courses wrap around the side and stop below an exposed red gable.
function roof(m,w,d,y,rise,hip=false) {
  if(!m.near){
    const a=w/2,b=d/2,r=hip?a*.75:a;
    for(const s of sides){
      m.face([-a,y,b*s],[a,y,b*s],[r,y+rise,0],[-r,y+rise,0],tile);
      m.tri([a*s,y,b],[a*s,y,-b],[r*s,y+rise,0],hip?tile:wood);
    }
    return;
  }
  const a=w/2,b=d/2,c=hip?Math.min(b*.48,a*.37):0;
  const n=Math.max(4,Math.ceil(a/2.4)*2);
  const rows=[0,.24,.48,.76,1];
  const lift=Math.min(.68,rise*(hip?.19:.085));
  const high=t=>y+rise*(.42*t+.58*t*t);
  const span=t=>a-c*Math.min(1,t/.48);
  const e=(u,t)=>lift*Math.pow(Math.abs(u),5)*(1-t*.65);
  const front=(s,u,t)=>[span(t)*u,high(t)+e(u,t),s*b*(1-t)];
  const side=(s,u,t)=>[s*span(t),high(t)+e(1,t)*(Math.pow(Math.abs(u),4)*(1-t/.48)+t/.48),u*b*(1-t)];
  const below=([x,h,z],v)=>[x,h-v,z];
  function lip(a,b,u,v){
    const p=below(a,.27),q=below(b,.27);
    paint(m,p,q,b,a,'end');
    const inside=([x,h,z])=>[x,Math.min(y-.21,h-.36),z];
    paint(m,p,q,inside(v),inside(u),'rafters');
  }
  for(const s of sides){
    for(let j=0;j<rows.length-1;j++){
      const t=rows[j],r=rows[j+1];
      for(let i=0;i<n;i++){
        const l=2*i/n-1,k=2*(i+1)/n-1;
        const p=front(s,l,t),q=front(s,k,t),u=front(s,l,r),v=front(s,k,r);
        m.face(p,q,v,u,tint(tile,.98+t*.23),TEX.tile);
        if(!j)lip(p,q,u,v);
      }
      if(t<.48&&hip){
        for(let i=0;i<4;i++){
          const l=i/2-1,k=l+.5;
          const p=side(s,l,t),q=side(s,k,t),u=side(s,l,r),v=side(s,k,r);
          m.face(p,q,v,u,tile,TEX.tile);
          if(!j)lip(p,q,u,v);
        }
      }
      for(const f of sides){
        const p=front(f,s,t),q=front(f,s,r);
        m.beam(p,q,Math.min(.24,rise*.11),hip&&t<.48?0xb5b4a8:tile);
        if(!hip||t>=.48)m.beam(below(p,.15),below(q,.15),.14,ivory);
        if(!hip||t>=.48){
          const edge=front(f,s,hip?.48:0);
          const knot=[edge[0],edge[1]-.29,0];
          m.tri(knot,p,q,red);
          if(t===(hip?.48:0)){
            m.tri(knot,p,below(p,.29),wood);
            m.beam(knot,below(p,.22),.18,dark);
          }
        }
      }
    }
    const peak=front(s,s,1),p=front(s,s,hip?.48:0);
    m.beam([peak[0],p[1]-.25,0],peak,.18,wood);
    m.beam(peak,[peak[0]+s*.18,peak[1]+.23,0],.18,tile);
  }
  const nRidge=4;
  for(let i=0;i<nRidge;i++){
    const p=front(1,2*i/nRidge-1,1),q=front(1,2*(i+1)/nRidge-1,1);
    m.beam(p,q,Math.min(.29,rise*.12),0x555753);
  }
  const u=span(.24),v=b*.76;
  m.face([-u,y-.21,v],[u,y-.21,v],[u,y-.21,-v],[-u,y-.21,-v],dark);
}

function post(m,x,z,y,h,r=.19,plinth=.24) {
  const n=m.near?7:4;
  m.ring(x,z,r,r,y,r*.91,r*.91,y+h,red,n,null);
  if(m.near){
    m.box(x,z,r*2.35,r*2.35,y,y+plinth,stone);
    m.box(x,z,r*2.3,r*2.3,y+h-.4,y+h-.27,wood);
    m.beam([x,y+h-.32,z],[x,y+h-.32,z+Math.sign(z)*r*2.4],r*1.5,jade);
    m.box(x,z,r*4,r*2.9,y+h-.29,y+h-.14,red);
  }
  m.rect(x,z,2*r,2*r,y+h);
}
function tie(m,w,d,y,bays,h=.38) {
  for(const s of sides){
    m.box(0,s*d/2,w+.55,.25,y-h,y,wood);
    if(!m.near)continue;
    for(let i=0;i<bays;i++)panel(m,w*((i+.5)/bays-.5),s*(d/2+.15),y-h+.02,w/bays,h-.04,'beam');
  }
}
function gate(m,x,z,y,w,d,arch=false) {
  m.frame(x,z,0,()=>{
    const h=arch?3.02:2.88+w*.052,b=w/3;
    court(m,0,0,w+.84,d+.78,y-.4,y+.06,stone);
    for(const s of sides){
      const a=b*s;
      // Closed side leaves and the two leaves folded back in the clear centre.
      m.box(a,0,b,.16,y+.06,y+h,red);
      m.rect(a,0,b,.16,y+h);
      m.box(w*s/2,0,.17,d,y+.06,y+h,ivory);
      m.rect(w*s/2,0,.17,d,y+h);
      for(const f of sides){
        post(m,a-b/2,f*d/2,y+.06,h,.19,arch?.66:.35);
        post(m,a+b/2,f*d/2,y+.06,h,.19,arch?.66:.35);
        if(m.near)for(const k of sides)panel(m,a+k*b*.25,f*.11,y+.09,-k*b*.495,h-.48,'gate');
      }
      if(m.near){
        m.box(s*(b*.5-.13),-b*.24,.1,b*.48,y+.06,y+h-.24,red);
        m.rect(s*(b*.5-.13),-b*.24,.1,b*.48,y+h-.24);
      }
    }
    tie(m,w,d,y+h,3);
    if(arch){
      for(const s of sides)m.frame(b*s,0,0,()=>roof(m,b+.54,d+1.7,y+h+.03,1.06));
      roof(m,b+1.26,d+1.94,y+h+.36,1.38);
      m.box(0,d/2+.16,b*.74,.1,y+h-.54,y+h-.08,wood);
      panel(m,0,d/2+.24,y+h-.52,b*.72,.42,'tablet');
    }else roof(m,w+1.66,d+2.06,y+h+.15,1.34+d*.13);
  });
}
function room(m,x,z,y,w,d,h,bays,ritual=false) {
  m.box(x,z,w,d,y,y+h,ivory);
  m.rect(x,z,w,d,y+h);
  if(!m.near)return;
  const b=w/bays;
  for(const f of sides){
    m.box(x,z+f*d/2,w,.11,y,y+.18,wood);
    if(m.near)m.box(x,z+f*d/2,w,.13,y+h*.75,y+h*.75+.1,wood);
    for(let j=0;j<=bays;j++){
      const u=x+j*b-w/2;
      m.box(u,z+f*d/2,.14,.17,y,y+h,wood);
      if(j===bays||f<0)continue;
      if(ritual){
        for(let k=0;k<4;k++)panel(m,u+(k+.5)*b/4,z+d/2+.11,y+.19,b/4,h-.31,'lotus');
      }else{
        for(let k=0;k<2;k++)panel(m,u+b*(.34+.32*k),z+d/2+.11,y+.25,b*.32,h-.53,'lattice');
      }
    }
    for(const r of [.18,h*.62])m.box(x+f*w/2,z,.12,d,y+r,y+r+.12,wood);
  }
}
function hall(m,w,d,y,bays,h,rise,type) {
  const open=type==='lecture',temple=type==='temple',main=temple||open,b=w/bays;
  if(!m.near&&!main){
    m.box(0,0,w,d,y,y+h,0xcebfae);
    roof(m,w+2.14,d+2.35,y+h,rise,type==='academy');
    return;
  }
  const columns=type==='academy'||open;
  const porch=main?2.03:type==='row'?1.16:1.32;
  const front=d/2,back=-d/2;
  // Keep the three middle bays of the lecture halls clear in both directions.
  if(columns){
    for(const f of sides)room(m,f*(w-b)/2,-porch/2,y,b-.22,d-porch,h-.34,1);
    if(m.near)for(const f of sides)for(const s of sides)
      post(m,f*(w/2-b),s*d*.245,y,h,.16,.16);
  }else{
    const z=temple?-.18:-porch*.5;
    room(m,0,z,y,w-.18,d+2*z,h-.28,bays,temple);
  }
  for(let i=0;i<=bays;i++) {
    const x=-w/2+i*b;
    post(m,x,front,y,h,main?.225:.15);
    if(columns||temple)post(m,x,back,y,h,main?.205:.15);
    if(main&&m.near){
      m.beam([x,y+h+.06,back-.63],[x,y+h+.06,front+.63],.29,jade);
      m.beam([x,y+h+.12,back*.5],[x,y+h+.12,front*.5],.34,red);
    }
  }
  tie(m,w,d,y+h,bays);
  for(const f of sides) {
    m.box(f*w/2,0,.27,d,y+h-.28,y+h,wood);
    if(main)m.box(f*w/2,0,.19,.17,y,y+h,wood);
  }
  if(m.near&&open){
    // Exposed cross ties and green rafters visible when walking through the hall.
    for(let i=0;i<6;i++){
      const x0=w*(i/6-.5),x1=x0+w/6,t=y+h-.04;
      paint(m,[x0,t,front],[x1,t,front],[x1,t,back],[x0,t,back],'rafters',0xbab39d);
    }
    for(const s of sides)for(const a of [.5,1.5]){
      const x=s*b*a;
      m.frame(x,0,PI/2,()=>tie(m,d-.49,.26,y+h-.05,3,.33));
      if(a===.5)for(const f of sides)post(m,x,f*d*.245,y,h-.18,.155,.17);
    }
    for(const s of sides)for(const f of sides){
      const x=s*b*.5,z=f*d*.245;
      m.frame(x,z,0,()=>{
        m.box(0,0,.79,.71,y,y+1.51,ivory);
        m.box(0,0,.84,.76,y,y+.27,jade);
        m.box(0,0,.84,.76,y+1.45,y+1.55,wood);
        m.rect(0,0,.84,.76,y+1.55);
      });
    }
  }
  if(m.near&&columns)for(let i=1;i<bays-1;i++)
    paint(m,[-w/2+b*i,y+.02,front],[-w/2+b*(i+1),y+.02,front],[-w/2+b*(i+1),y+.02,back],[-w/2+b*i,y+.02,back],'floor');
  const aw=main?(temple?4.48:3.7):2.14,ad=main?4.16:2.35;
  roof(m,w+aw,d+ad,y+h+.23,rise,temple||type==='academy');
}
function wing(m,x,z,angle,y,w,d,bays,type='row') {
  m.frame(x,z,angle*DEG,()=>{
    court(m,0,0,w+1,d+.96,y-.5,y+.18,stone);
    hall(m,w,d,y+.18,bays,2.54,1.69,type);
  });
}

// Separate, irregular lobes keep the old trees' crowns above the paths.
function tree(m,x,z,y,h,c) {
  const r=h*.032;
  m.ring(x,z,r*1.45,r*1.32,y-.52,r*.64,r*.67,y+h*.61,0x665442,7,null);
  m.rect(x,z,r*2,r*2,y+h*.54);
  if(!m.near){
    m.ring(x,z,h*.26,h*.27,y+h*.51,h*.17,h*.16,y+h*.94,c,6);
    return;
  }
  const count=5;
  for(let i=0;i<count;i++){
    const t=i*2.4+z, u=x+(i?h*.16*cos(t):0),v=z+(i?h*.18*sin(t):0);
    const height=y+h*(i?.64+.06*cos(i):.82),a=h*.185;
    if(m.near)m.beam([x,y+h*.34,z],[u,height,v],r*.8,0x645241,5);
    const color=tint(c,1+sin(t)*.09);
    m.ring(u,v,a*.32,a*.33,height-a*.77,a,a,height,color,7,null);
    m.ring(u,v,a,a,height,a*.5,a*.46,height+a*.74,tint(color,1.05),7,tint(color,1.12));
  }
}
function marker(m,x,z,y,h,w,c=base) {
  m.box(x,z,w*1.4,w*.75,y-.35,y+.15,stone);
  m.box(x,z,w,w*.45,y+.15,y+h,c);
  m.rect(x,z,w,w*.45,y+h);
}
function plaque(m,x,z,y,kind) {
  m.frame(x,z,0,()=>{
    marker(m,1.13,0,y,1.35,.29,0xbcb7aa);
    m.box(0,0,1.71,.92,y-.09,y+.14,base);
    m.box(0,0,1.35,.66,y+.14,y+.82,stone);
    m.box(0,0,1.61,.76,y+.82,y+.95,base);
    m.box(0,0,1.39,.48,y+.95,y+2.08,0xc3bdad);
    m.rect(0,0,1.66,.8,y+2.08);
    if(!m.near)return;
    panel(m,0,.27,y+1.78,1.25,.24,kind);
    const p=[[0,.25],[.16,.47],[0,.71],[-.16,.47]].map(([x,h])=>[x,y+h,.35]);
    m.face(...p,base);
    for(let i=0;i<8;i++){
      const v=y+1.68-i*.085,w=i===7?.43:.63;
      m.face([-w,v,.27],[w,v,.27],[w,v+.033,.27],[-w,v+.033,.27],i<2?red:0x696360);
    }
  });
}
function stoneSeats(m,x,z) {
  m.disc(x,z,.32,0,.82,base,8);
  m.disc(x,z,1.04,.82,.99,stone,12);
  m.rect(x,z,1.67,1.67,1);
  for(let i=0;i<5;i++){
    const u=x+1.5*cos(i*PI*.4),v=z+1.5*sin(i*PI*.4);
    m.ring(u,v,.27,.27,0,.21,.21,.39,base,7);
    m.disc(u,v,.33,.39,.49,stone,7);
    m.rect(u,v,.58,.58,.55);
  }
}
// The restored Puril pagoda is 7.94 m high, including the lotus finial.
// The 4.32 m base has two stages rising to 2.26 m. The photographs show
// three shallow corbels under each eave and dressed pilasters on the base.
// https://encykorea.aks.ac.kr/Article/E0025020
function purilPagoda(m,x,z,y) {
  m.frame(x,z,0,()=>{
    const grey=0xaaa89d, pale=0xc2c0b3, shade=0x848276;
    const slab=(w,a,b,c)=>m.box(0,0,w,w,y+a,y+b,c);
    m.rect(0,0,4.32,4.32,y+7.94);
    const course=(w,a,b,bays)=>m.near?hewn(m,0,0,w,w,y+b,y+b,b-a,pale,bays):slab(w,a,b,grey);
    course(4.32,-.54,.34,4);
    slab(3.54,.34,.72,stone);
    course(4.04,.72,.96,3);
    slab(2.87,.96,1.94,0x97958a);
    course(3.71,1.94,2.26);
    if(m.near){
      slab(3.12,.96,1.06,pale);
      slab(3.19,1.85,1.94,shade);
      // Low stone posts and hanging chains are visible in the 1999 photo.
      // The bay count and the back of the enclosure are estimates.
      const r=3.18;
      paving(m,0,0,2*r,2*r,y+.018,0xb6ac95,1,TEX.paint);
      for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
        for(const u of [-1.32,0,1.32])m.box(u,1.445,.24,.09,y+1.06,y+1.85,0xaba99b);
        m.rect(0,r,2*r+.22,.22,y+.725);
        for(let j=0;j<6;j++){
          const u=r*(j/3-1), c=[0x6a6f63,0x898b78,0xbdbdb3,0x9b9d91][(i*5+j*3)%4];
          m.box(u,r,.22,.22,y-.11,y+.664,c);
          m.ring(u,r,.156,.156,y+.663,.044,.044,y+.725,tint(c,1.13),4,pale,PI/4);
          const link=t=>[u+.092+(r/3-.184)*t,y+.443-.54*t*(1-t),r];
          for(let k=0;k<4;k++)m.beam(link(k/4),link((k+1)/4),.032,0x47453f);
        }
      });
    }

    let h=2.26;
    for(const [body,width,rise,neck] of [
      [1.99,3.06,1.52,.92],[1.51,2.67,1.01,.5],[1.19,2.32,.9,.43],
      [.99,1.98,.79,.36],[.8,1.67,.67,.29]
    ]){
      const rim=h+neck, cap=h+rise;
      slab(body,h,rim,grey);
      if(m.near){
        for(const f of sides)for(const e of sides)
          m.box(f*(body/2-.065),e*(body/2-.065),.18,.18,y+h,y+rim,pale);
        const r=width/2,d=(rise-neck)*.31;
        for(let k=0;k<3;k++)slab(body+(.3+k*.2)*(width-body),rim+d*k/3,rim+d*(k+1)/3,k===1?grey:shade);
        // All four corners rise, while each hip tapers to a level square seat.
        const e=y+rim+d, lift=r*.094, inner=body*.42;
        for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
          function edge(t){
            const a=lift*t**4;
            return [[t*inner,y+cap,inner],[t*r,e+d*.68+a,r],[t*r,e+a*.69,r],[t*body*.51,e,body*.51]];
          }
          let last=edge(-1);
          for(const t of [-.76,0,.76,1]){
            const p=edge(t);
            for(let j=0;j<3;j++)
              m.face(last[j],p[j],p[j+1],last[j+1],[pale,grey,shade][j]);
            last=p;
          }
        });
        paving(m,0,0,inner*2,inner*2,y+cap,grey,1,0);
      }else{
        slab(width,rim,rim+(rise-neck)*.56,shade);
        m.ring(0,0,width*.707,width*.707,y+rim+(rise-neck)*.56,body*.59,body*.59,y+cap,grey,4,grey,PI/4);
      }
      h=cap;
    }
    // Miniature pavilion and a lotus bud on the reconstructed summit.
    slab(.54,7.15,7.38,pale);
    slab(.77,7.38,7.48,grey);
    slab(.4,7.48,7.64,stone);
    m.ring(0,0,.16,.16,y+7.64,.19,.19,y+7.79,pale,8,null);
    m.ring(0,0,.19,.19,y+7.79,.04,.04,y+7.94,pale,8);
    if(m.near)for(let k=0;k<6;k++)m.frame(0,0,k*PI/3,()=>{
      const tip=[0,y+7.83,.26],a=[-.12,y+7.72,.18],b=[.12,y+7.72,.18],c=[0,y+7.63,.16];
      const mid=[0,y+7.718,.248];
      m.tri(c,mid,a,grey);
      m.tri(c,b,mid,pale);
      m.tri(a,mid,tip,pale);
      m.tri(b,tip,mid,grey);
      m.tri(a,b,tip,shade);
    });
  });
}
function pagoda(m,x,z,y,h,n) {
  const b=h*.35,k=n===3?.145:.119;
  m.box(x,z,b*1.46,b*1.46,y-.52,y+h*.038,base);
  m.box(x,z,b,b,y+h*.035,y+h*k,stone);
  m.box(x,z,b*1.12,b*1.12,y+h*k,y+h*(k+.035),base);
  m.rect(x,z,b*1.28,b*1.28,y+h);
  let p=y+h*(k+.035);
  for(let i=0;i<n;i++) {
    const s=1-.51*i/n,a=b*s,v=h*.725*(i?1:1.55)/(n+.55);
    m.box(x,z,a*.58,a*.58,p,p+v*.66,i%2?0xa89e8f:stone);
    m.box(x,z,a*.93,a*.93,p+v*.65,p+v*.76,base);
    m.ring(x,z,a*.71,a*.71,p+v*.76,a*.4,a*.4,p+v,stone,4,stone,PI/4);
    if(m.near)for(const e of sides)for(const f of sides) {
      const u=x+e*a*.25,l=z+f*a*.25;
      m.box(u,l,.1,.1,p,p+v*.65,0xc1b7a5);
    }
    p+=v;
  }
  m.ring(x,z,b*.125,b*.125,p,.05,.05,y+h,base,8);
}
// Stele plinths and the relief heads flanking Taesong's steps.
function carving(m,x,z,y,s) {
  const head=(u,v,a,b,r,h,c)=>m.ring(x+u*s,z+v*s,a*s,b*s,y+r*s,a*s*.78,b*s*.82,y+h*s,c,8);
  head(0,0,.36,.48,.03,.48,base);
  head(0,.21,.36,.4,.34,.75,stone);
  head(0,.49,.3,.28,.46,.64,0xc8bda9);
  m.rect(x,z+.12*s,.58*s,s,y+.77*s);
  if(m.near){
    for(const t of sides){
      head(t*.17,.51,.081,.08,.61,.69,wood);
      head(t*.255,.35,.085,.095,.63,.76,0x7c7467);
      head(t*.255,.35,.048,.051,.72,.78,0xc2bcae);
      m.beam([x+t*.21*s,y+.67*s,z+.08*s],[x+t*.31*s,y+.86*s,z-.06*s],.13*s,base);
    }
    m.box(x,z+.683*s,.36*s,.14*s,y+.39*s,y+.43*s,0x625d54);
  }
}
function stoneGarden(m) {
  // Puril, Hungguk and Hyonhwa pagodas, Wontong stupa and Hyonhwa stele.
  const y=1.2;
  purilPagoda(m,-105.8,38.3,y);
  pagoda(m,-93.2,15.9,y,4.8,3);
  pagoda(m,-103.1,-35.8,y,8.6,7);
  m.frame(-102.2,-29.5,0,()=>{
    m.box(0,0,2.1,2.1,y-.36,y+.22,base);
    m.ring(0,0,.91,.91,y+.2,.46,.46,y+.68,stone,8);
    m.ring(0,0,.46,.46,y+.68,.77,.77,y+1.31,base,8);
    m.disc(0,0,.61,y+1.31,y+2.35,stone,8);
    m.ring(0,0,1.01,1.01,y+2.35,.25,.25,y+2.83,base,8);
    m.ring(0,0,.22,.22,y+2.83,.04,.04,y+3.28,stone,8);
    m.rect(0,0,1.9,1.9,y+3.1);
  });
  m.frame(-93.8,-21.3,-PI/2,()=>{
    marker(m,0,0,y,3.52,1.33,0x736f68);
    carving(m,0,.71,y,.89);
    m.box(0,0,1.64,.81,y+3.52,y+3.77,stone);
    m.ring(0,0,1.14,.55,y+3.77,.68,.36,y+4.13,base,4,stone,PI/4);
  });
  // A well and an octagonal stone lantern on the way back to the campus.
  m.disc(-113,-1.5,1.21,y-.46,y+.43,base,10);
  m.disc(-113,-1.5,.88,y+.43,y+.45,0x37464a,10);
  m.rect(-113,-1.5,2.18,2.18,y+.5);
  m.frame(-64,43.2,0,()=>{
    m.disc(0,0,.93,-.35,.29,base,8);
    m.ring(0,0,.85,.85,.29,.34,.34,.74,stone,8);
    m.disc(0,0,.29,.74,1.93,base,8);
    m.ring(0,0,.34,.34,1.93,.72,.72,2.26,stone,8);
    for(const e of sides)for(const f of sides)m.box(.32*e,.32*f,.19,.19,2.26,3.05,stone);
    m.ring(0,0,.95,.95,3.05,.24,.24,3.52,base,8);
    m.ring(0,0,.24,.24,3.52,.05,.05,3.93,stone,8);
    m.rect(0,0,1.66,1.66,3.8);
  });
}

function serviceRoof(m,x,z,y,w,d,azimuth) {
  m.frame(x,z,azimuth*DEG,()=>{
    m.box(0,0,w-.94,d-1.06,y-.42,y+2.51,ivory);
    m.rect(0,0,w-.94,d-1.06,y+2.51);
    if(m.near){
      const n=Math.ceil(w/3.4),b=(w-.94)/n;
      for(let i=0;i<n;i++){
        const x=b*(i-(n-1)/2);
        m.box(x-b/2,0,.13,d-.97,y,y+2.44,wood);
        panel(m,x,d/2-.5,y+.32,b*.62,1.82,'lattice');
      }
      m.box(0,0,w-.92,d-.98,y+2.23,y+2.48,wood);
    }
    roof(m,w,d,y+2.5,1.23);
  });
}
function serviceYard(m,y) {
  // Six mapped buildings. The first, fifth and sixth turn a corner.
  serviceRoof(m,-47,-13,y,15.4,5.54,-1.5);
  serviceRoof(m,-52.2,-7,y,8.5,4.86,88.5);
  serviceRoof(m,-50,-24.3,y,11.2,5.37,-88.2);
  serviceRoof(m,-37.4,-39.35,y,10.87,5.1,3.8);
  serviceRoof(m,-37.6,-46.5,y,8.9,3.4,1);
  serviceRoof(m,-49.78,-39.2,y,14,3.97,-88.3);
  serviceRoof(m,-46.9,-43.39,y,4.94,5.3,1.7);
  serviceRoof(m,-47.2,16.69,0,11.7,5.86,-1.4);
  serviceRoof(m,-50.6,19.47,0,3.2,4.8,88.6);
  serviceRoof(m,-43.1,20.4,0,5.4,3.44,88.6);
  wall(m,-55.7,-49,-55.7,-23,y);
  wall(m,-55.7,-20,-55.7,8,y);
  wall(m,-55.7,8,-55.7,28,0);
  wall(m,-55.7,28,-31.6,28,0);
  wall(m,-31,-49,-31,-19,y);
  wall(m,-31,-16,-31,8,y);
  stairs(m,-35,8.2,3,3.3,0,y,8);
}

export function songgyungwan(m) {
  const upper=1.48, shrine=upper+1.08, earth=0xc7bda6;
  // The three gates and the centre aisle gradually shift west going uphill.
  court(m,1.46,44.6,66.3,72.8,-1.62,0,earth);
  court(m,-43.68,18.12,24.1,19.84,-1.62,0,earth);
  court(m,-11.1,-30.4,89.2,77.2,-.75,upper,earth);
  run(m,1.1,10.56,3.1,81,w=>paving(m,0,0,w,2.37,.03,0x938f83));
  paving(m,1.1,10.56,38.25,1.96,.04);
  stairs(m,3.1,81,10.38,2.35,-1.19,0,7);
  for(const x of [1.35,4.85])m.beam([x,-1.04,83.35],[x,.15,81],.21,stone);
  m.frame(3.2,75.4,-1.9*DEG,()=>gate(m,0,0,0,10.34,4.07));
  wall(m,-31.6,77.9,-1.98,77.65,0);
  wall(m,8.38,77.28,34.49,77,0);
  wall(m,34.49,77,34.49,8.2,0);
  wall(m,-31.56,77.9,-31.56,53,0);
  wall(m,-31.56,50,-31.56,8.2,0);
  m.frame(-31.69,51.5,PI/2,()=>stairs(m,0,0,2.7,2.7,-1.19,0,7));
  wall(m,33.23,8.2,33.23,-69,upper);
  wall(m,-55.7,-49,-48.6,-49,upper);
  wall(m,-48.6,-49,-48.6,-69,upper);
  wall(m,-48.6,-69,33.23,-69,upper);
  marker(m,-4,81.86,-1.19,2.04,.89);
  if(m.near){
    m.box(-4,82.08,.7,.06,-.82,.62,0x384240);
    m.box(10.48,82.026,1.23,.08,-.94,.43,0xbeb7a7);
    plaque(m,-8.5,41.66,0,'ginkgo');
    stoneSeats(m,-17.7,43.1);
    stoneSeats(m,18.6,43.12);
  }
  marker(m,10.48,81.67,-1.19,1.87,1.49);
  wing(m,28.5,27.15,88.2,0,29,5.48,9);
  wing(m,-25.9,29.8,-92.6,0,26.4,5.48,9);

  // Myongryun Hall. Three short flights meet the broad timber floor.
  for(const x of [-4.47,1.1,6.82])stairs(m,x,8.2,3.2,2.72,0,upper,8);
  for(const x of [-18,20.2])stairs(m,x,8.2,3.74,2.94,0,upper,8);
  paving(m,.88,1.1,20.72,13.84,upper+.035);
  court(m,0,0,19.87,9.97,upper,upper+.18,wood);
  hall(m,19.3,9.34,upper+.18,5,3.34,3.79,'lecture');
  wing(m,-19,-.1,0,upper,6.25,3.58,3);
  wing(m,18.05,-1.04,.1,upper,5.74,3.78,3);
  wall(m,-31,-13.7,-27.98,-13.7,upper);
  wall(m,-21.7,-13.7,-3.05,-13.7,upper);
  wall(m,4.05,-13.7,23,-13.7,upper);
  wall(m,29,-13.7,33.23,-13.7,upper);
  gate(m,.51,-13.65,upper,7.06,3.27);
  for(const f of sides){
    wing(m,f<0?-24.95:26.25,f<0?-30.65:-32.4,f<0?-89:91,upper,34.26,4.54,11);
    if(m.near){
      paving(m,.72+f*2.36,-32.04,2.62,15.28,upper+.02,0x9a994f,1,TEX.paint);
      paving(m,.72+f*10.92,-19.96,19.6,3.52,upper+.02,0x9a994f,1,TEX.paint);
      paving(m,.72+f*13.02,-39.68,15.44,1.86,upper+.04);
    }
  }
  paving(m,.72,-23.48,1.98,32.31,upper+.06,0x888678);
  paving(m,.72,-23.04,42.27,2.06,upper+.04,0xada796);

  // Taesong Hall. A granite terrace, two carved heads and paired side stairs.
  court(m,1.2,-51.6,22.25,19.1,upper,shrine,0xbab19f);
  for(const x of [-6.29,.72,8.05])stairs(m,x,-42.05,2.27,2.42,upper,shrine,6,false);
  for(const f of sides){
    m.frame(1.2+f*11.125,-43.49,-f*PI/2,()=>stairs(m,0,0,2.15,2.1,upper,shrine,6,false));
    carving(m,.89+f*3.86,-38.4,upper,1.05);
  }
  m.frame(1.2,-52.05,0,()=>{
    court(m,0,0,15.93,10.9,shrine,shrine+.16,stone);
    hall(m,14.69,9.75,shrine+.16,5,2.68,4.35,'temple');
  });
  wing(m,-38.96,-62.17,.4,upper,9.6,4.56,3);
  wall(m,-48.6,-51.5,-41.2,-51.5,upper);
  wall(m,-36.76,-51.5,-33.1,-51.5,upper);
  serviceYard(m,upper);
  stoneGarden(m);
  for(const [x,z,h,c] of [[-8.6,69,13,0x788237],[14,67,12,0x68803b],[-11.7,38,20,0x6c8036],
    [13.4,34.7,30,0x798436],[-15.7,57,9,0x827f3a],[23.6,58,9.4,0x567640]])tree(m,x,z,0,h,c);
  tree(m,-15.3,-34.6,upper,6.1,0x50663a);
  tree(m,17,-32.1,upper,5.3,0x516935);
}

// Worn arrises are cut into the stone. The top stays on the surveyed slope
// between the two bearing beams, including on the companion footbridge.
function hewn(m,x,z,w,d,a,b,depth,c,bays=0) {
  const l=x-w/2, r=x+w/2, u=z-d/2, v=z+d/2;
  const q=.065+.009*sin(7*x+4*z);
  const p=[[l,u,a,q,0],[l,u,a,0,q],[l,v,a,0,-q],[l,v,a,q,0],
    [r,v,b,-q,0],[r,v,b,0,-q],[r,u,b,0,q],[r,u,b,-q,0]];
  const top=p.map(([i,j,y,dx,dz])=>[i+(dx||Math.sign(x-i)*.025),y,j+(dz||Math.sign(z-j)*.025)]);
  const edge=p.map(([i,j,y,dx,dz])=>[i+dx,y-.035,j+dz]);
  const toe=p.map(([i,j,y,dx,dz])=>[i+dx,y-depth,j+dz]);
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    m.wall(toe[i],toe[j],edge[i],edge[j],tint(c,.78+.065*cos(i*7+x+z)),i%2&&bays?TEX.stone:0,bays);
    m.face(edge[i],edge[j],top[j],top[i],tint(c,.93));
  }
  for(let i=1;i<7;i++){
    m.tri(top[0],top[i],top[i+1],c);
    m.tri(toe[0],toe[i],toe[i+1],tint(c,.62));
  }
}

// Nomination fig. 29 records four uneven bays, a short apron, and ten
// posts. The number and widths of the slabs change at each transverse beam.
// https://encykorea.aks.ac.kr/Article/E0028936
function graniteBridge(m) {
  const xs=[-4.175,-2.6,-.73,1.44,3.27,4.175];
  const ys=[0,.073,.17,.115,.046,0];
  const joints=[
    [0,.45,.82,1.22,1.46,1.94,2.41,2.76,3.36],
    [0,.5,.97,1.43,1.92,2.39,2.81,3.36],
    [0,.54,1.11,1.63,2.12,2.72,3.36],
    [0,.5,.86,1.36,1.82,2.41,2.87,3.36],
    [0,.5,.84,1.3,1.66,2.1,2.55,2.84,3.36]
  ];
  function span(i,z,cuts,camber) {
    const a=xs[i],b=xs[i+1],u=ys[i]*camber,v=ys[i+1]*camber;
    const main=camber===1, w=cuts.at(-1);
    // Follow the camber with steps of at most 28 mm, keeping the original
    // landings and the full 1.88 m width of the pedestrian bypass.
    const n=Math.max(1,Math.ceil(Math.abs(v-u)/.028));
    for(let k=0;k<n;k++){
      const t=(k+.5)/n;
      m.tread(a+(b-a)*t,z,(b-a)/n,w,u+(v-u)*t);
    }
    for(let j=1;j<cuts.length;j++){
      const l=cuts[j-1],r=cuts[j],wave=sin(i*21+j*5);
      const c=tint(main?0xb0ada5:0xbab8ae,1+wave*.057);
      hewn(m,(a+b)/2,z+(r+l-w)/2,b-a,r-l,u,v,(main?.316:.264)+.024*wave,c);
    }
    // Recessed bedding is visible at the chipped corners. Fill the two
    // abutment joints too, where the flags meet the paved banks.
    m.box(a,z,.18,w-.12,u-.25,u-.038,0x787469);
    if(i===xs.length-2)m.box(b,z,.18,w-.12,v-.25,v-.038,0x787469);
    if(!i)return;
    const h=u-(main?.29:.24);
    hewn(m,a,z,.41,w+.08,h,h,.24,0x999489);
    for(const off of main?[-1.28,0,1.28]:[-.59,.59]){
      const p=a+.032*cos(i+off);
      m.box(p,z+off,.35,.42,-.81,h-.19,0x817e76);
      m.box(p,z+off,.38,.46,-1.15,-.81,0x555951);
    }
  }
  if(m.near){
    for(let i=0;i<5;i++){
      span(i,0,joints[i],1);
      span(i,3.17,[0,.41,.9+.05*sin(i),1.372,1.88],.72);
    }
  }else{
    m.box(0,0,8.35,3.36,-.32,.08,stone);
    m.box(0,3.17,8.35,1.88,-.29,.04,stone);
  }

  function pier(x,z,y){
    const w=.601+.053*cos(x*5), d=.567+.046*sin(z+x);
    const h=y+(Math.abs(x)>3?.47:.35);
    if(!m.near){
      m.box(x,z,.344,.344,.07,h+.812,stone);
      return [x,h+.15,z];
    }
    hewn(m,x,z,w,d,y+.086,y+.086,.138,0x98948a);
    hewn(m,x,z,w-.055,d-.049,h,h,h-y-.081,0xaca9a2);
    hewn(m,x,z,.327,.339,h+.303,h+.303,.303,0xbebbb3);
    const t=h+.302;
    m.ring(x,z,.146,.146,t,.138,.138,t+.354,0xc3c0b6,8,null,PI/8);
    m.ring(x,z,.151,.151,t+.349,.15,.15,t+.388,0x98948c,8,null,PI/8);
    m.ring(x,z,.159,.159,t+.388,.132,.132,t+.483,0xbebcb3,8,null,PI/8);
    m.ring(x,z,.132,.132,t+.483,.053,.053,t+.542,0xc4c2ba,8,0xc4c2ba,PI/8);
    m.rect(x,z,w,d,t+.54);
    return [x,h+.15,z];
  }
  const rows=[
    [[-3.64,-1.23,.02],[-.86,-1.23,.16],[1.78,-1.19,.1],[3.46,-1.2,.03]],
    [[-3.48,1.2,.03],[-.84,1.2,.16],[1.56,1.2,.11],[3.26,1.2,.04]]
  ].map(row=>row.map(p=>pier(...p)));
  function rail(a,b){
    m.beam(a,b,.248,0xaaa8a1,m.near?8:4);
    run(m,a[0],a[2],b[0],b[2],w=>m.rect(0,0,w,.26,Math.max(a[1],b[1])+.13));
  }
  for(const row of rows)for(let i=0;i<3;i++)rail(row[i],row[i+1]);
  for(const i of [0,3]){
    const p=rows[0][i],q=rows[1][i],r=pier((p[0]+q[0])*.5,0,.03);
    rail(p,r);rail(r,q);
  }
}
function pavilion(m,x,z,y) {
  m.frame(x,z,0,()=>{
    marker(m,0,0,y,1.3,.58,0x685e55);
    m.box(0,-.78,2.03,.18,y,y+2.23,red);
    for(const s of sides){
      m.box(s*.92,0,.18,1.53,y,y+2.23,red);
      post(m,s*.92,.77,y,2.23,.122);
    }
    m.rect(0,0,2.06,1.53,y+2.3);
    tie(m,1.87,1.54,y+2.17,1,.24);
    roof(m,2.92,2.62,y+2.23,.89);
  });
}
// The two granite plinths have different covers. One has broad overlapping
// plates, the other a tighter pattern of incised hexagons (nomination fig. 28).
function turtleShell(m,y,north) {
  const n=north?8:10, grey=0xb9b7ae, shade=0x8c8c86;
  hewn(m,0,0,2.58,3.45,y+.158,y+.158,.18,0xafa99c);
  hewn(m,0,0,2.36,3.2,y+.26,y+.26,.11,0xb9b8b2);
  for(const e of sides)for(const f of sides){
    m.frame(.78*e,.99*f,(f<0?PI:0)-e*f*.36,()=>{
      m.ring(0,0,.339,.413,y+.237,.269,.341,y+.514,grey,8);
      for(let k=0;k<4;k++){
        const x=(k-1.5)*.117;
        m.beam([x,y+.324,.203],[x*1.13,y+.29,.486],.108,grey,5);
        m.ring(x*1.13,.493,.038,.048,y+.227,.055,.065,y+.328,0xbab8ae,5);
      }
    });
  }
  m.ring(0,0,1.061,1.32,y+.26,1.149,1.42,y+.49,shade,2*n,null);
  m.ring(0,0,1.149,1.42,y+.49,1.206,1.537,y+.56,0x777771,2*n,null);
  m.ring(0,0,1.206,1.537,y+.56,1.17,1.49,y+.69,grey,2*n,null);
  const spot=(i,r)=>[1.17*r*cos(PI*i/n),y+1.29-.6*r*r,1.49*r*sin(PI*i/n)];
  const bands=north?[[.079,-.018,shade],[.18,.011,grey],[.286,.006,0xa29f96]]:
                    [[.11,-.022,shade],[.19,.005,grey],[.274,0,0x989890],[.356,.02,grey]];
  for(let i=0;i<2*n;i+=2){
    const mid=spot(i+1,.621),a=north?.29:.4,b=north?.92:.83;
    const rim=[spot(i,a),spot(i+1,.241),spot(i+2,a),spot(i+2,b),spot(i+1,1),spot(i,b)];
    for(const [l,j] of [[0,i],[2,i+2]]){
      m.tri(spot(i,0),rim[l],rim[1],grey);
      m.tri(spot(j,1),rim[5-l],rim[4],0xaca99f);
    }
    if(north){
      rim.splice(3,0,spot(i+2,.639));
      rim.push(spot(i,.639));
    }
    let outer=rim;
    for(const [k,r,c] of bands){
      const inner=rim.map(p=>p.map((v,j)=>v+(mid[j]-v)*k+(j===1?r:0)));
      for(let j=0;j<rim.length;j++){
        const next=(j+1)%rim.length;
        m.face(outer[j],outer[next],inner[next],inner[j],c);
      }
      outer=inner;
    }
    for(let j=0;j<rim.length;j++)m.tri(outer[j],outer[(j+1)%rim.length],mid,grey);
  }
}

// Cross sections run from the collar to the upturned snout. The mouth
// recess is cut into the same contour as the lips and the rounded cheeks.
function turtleHead(m,y,north) {
  const pale=0xc4c1b7, grey=0xaeaca3, shade=0x96948a;
  const rise=z=>(north?.04:.17)*(z-1.2);
  let prev;
  for(let i=0;i<6;i++)for(const cut of [0,1]){
    const z=1.11+i*.105+.043*cut,h=.68+.044*i+.011*cut,r=.463-.019*i;
    const loop=Array.from({length:12},(_,j)=>[cos(PI*j/6)*(r-.018*cut),y+h+rise(z)+sin(PI*j/6)*(.371-.019*cut),z]);
    if(prev)for(let k=0;k<12;k++)m.face(prev[k],prev[(k+1)%12],loop[(k+1)%12],loop[k],cut?shade:grey);
    else for(let k=1;k<11;k++)m.tri(loop[0],loop[k],loop[k+1],grey);
    prev=loop;
  }
  // Distance, half width, brow, upper lip, lower lip, chin.
  const profile=[
    [1.49,.35,1.207,.877,.851,.55],[1.66,.38,1.336,.866,.839,.541],
    [1.78,.39,1.388,.884,.828,.538],[1.93,.385,1.359,.93,.823,.562],
    [2.05,.346,1.291,.977,.846,.591],[2.21,.316,1.283,1.032,.902,.65],
    [2.36,.266,1.432,1.113,.995,.739],[2.47,.185,1.426,1.17,1.081,.843],
    [2.523,.147,1.334,1.21,1.129,.934]
  ];
  function sample(z){
    let i=1;
    while(i<profile.length-1 && profile[i][0]<z)i++;
    const a=profile[i-1],b=profile[i],u=(z-a[0])/(b[0]-a[0]);
    return a.map((v,j)=>v+(b[j]-v)*u);
  }
  for(const e of sides){
    function section([z,w,t,a,b,h]){
      const p=(u,v)=>[e*u*w,y+v+rise(z),z];
      return [p(0,t),p(.52,t-.18*(t-a)),p(.797,a+.57*(t-a)),p(.976,a+.19*(t-a)),p(1,a),
        p(.834,a),p(.834,b),p(.981,b),p(.94,b-.24*(b-h)),p(.676,h+.19*(b-h)),p(0,h)];
    }
    let last=section(profile[0]);
    for(const row of profile.slice(1)){
      const next=section(row);
      for(let j=0;j<10;j++){
        const c=j===5?0x65635d:j===4||j===6?shade:j===3||j===7?pale:grey;
        m.face(last[j],last[j+1],next[j+1],next[j],c);
      }
      last=next;
    }
    for(const j of [0,1,2,3,5,7,8,9]){
      const p=last[j],q=last[j+1],c=j===5?0x65635d:grey;
      if(j)m.tri(p,q,[0,p[1],p[2]],c);
      if(j!==9)m.tri([0,p[1],p[2]],q,[0,q[1],q[2]],c);
    }
    // Beads carved along the inner lip and a scroll surrounding each eye.
    for(let i=0;i<6;i++){
      const [z,w,,a,b]=sample(1.928+i*.084);
      const h=y+rise(z);
      for(const s of sides){
        const v=s>0?h+a:h+b;
        const p=[e*w*.895,v-s*.042,z-.017],q=[e*w*.895,v-s*.042,z+.017];
        const left=[e*w*.952,v+s*.014,z-.032],right=[e*w*.952,v+s*.014,z+.032];
        const back=[e*w*.78,v+s*.015,z];
        m.face(left,right,q,p,pale);
        m.tri(p,left,back,grey);
        m.tri(q,right,back,grey);
        m.tri(p,q,back,grey);
      }
    }
    let edge;
    for(const [r,d,c] of [[1,-.045,grey],[.874,.023,grey],[.716,.061,pale],[.438,.042,grey],[.258,.076,shade]]){
      const loop=Array.from({length:10},(_,i)=>{
        const a=i*PI/5,z=1.948+r*(.146*cos(a)-.052),v=1.136+r*(.207*sin(a)+.044);
        const [,w,t,h]=sample(z),f=(v-h)/(t-h);
        const x=w*(f<.57?.98-.32*f:1.215-.735*f)+d;
        return [e*x,y+v+rise(z),z];
      });
      if(edge)for(let i=0;i<10;i++)m.face(loop[i],loop[(i+1)%10],edge[(i+1)%10],edge[i],c);
      edge=loop;
    }
    for(let j=1;j<9;j++)m.tri(edge[0],edge[j],edge[j+1],0x858279);
    m.ring(.105*e,2.407,.106,.137,y+1.231+rise(2.4),.112,.124,y+1.409+rise(2.4),grey,8,null);
    m.ring(.105*e,2.407,.112,.124,y+1.409+rise(2.4),.057,.051,y+1.48+rise(2.4),pale,8);
    m.ring(.132*e,2.511,.048,.063,y+1.316+rise(2.4),.051,.052,y+1.383+rise(2.4),shade,6);
  }
}
function steleCap(m,t) {
  // Short gabled caps with lifted tips. The four carved dragons under
  // each roof are interpreted in low relief. No inscription is transcribed.
  const grey=0xb3b0a7,pale=0xd1cbbe;
  m.box(0,0,1.17,.69,t,t+.1,pale);
  for(const e of sides)for(const f of sides) {
    function edge(r) {
      const lift=.127*r**3, x=e*.996*r;
      return [[x,t+.054,.293*f],[x,t+.177+lift,.606*f],[x,t+.278+lift,.606*f],
              [x,t+.517+lift,0]];
    }
    const stop=edge(1);
    let a=edge(0);
    for(const r of [.56,.84,1]){
      const b=edge(r);
      if(f===1)m.beam(a[3],b[3],.078,pale);
      for(let j=0;j<3;j++)m.face(a[j],a[j+1],b[j+1],b[j],[grey,pale,grey][j]);
      a=b;
    }
    m.face([e*.58,t+.054,.293*f],stop[0],[e*.996,t+.054,0],[e*.58,t+.054,0],grey);
    m.tri([e*.996,t+.054,0],stop[0],stop[1],grey);
    m.tri([e*.996,t+.054,0],stop[1],stop[3],pale);
    m.tri(stop[1],stop[2],stop[3],pale);
    // The coiled bodies follow the soffit as it turns upward at each corner.
    function relief(x,z,cut=.024){
      return [e*x,t+.054+(.123+.127*x**3)*(z-.293)/.313-cut,f*z];
    }
    const spine=[[.228,.35],[.292,.47],[.39,.512],[.514,.499],[.576,.402],[.628,.354],[.736,.391],[.797,.497]];
    for(let i=1;i<spine.length;i++)
      m.beam(relief(...spine[i-1]),relief(...spine[i]),.089,pale,6);
    for(const [x,z] of [[.339,.487],[.561,.422],[.707,.386]])
      m.beam(relief(x,z),relief(x+.082,z+.088,.048),.051,grey);
    m.ring(e*.827,f*.507,.105,.084,t+.096,.085,.09,t+.208,pale,7);
    m.ring(e*.887,f*.561,.061,.072,t+.096,.078,.075,t+.164,grey,6);
    m.beam(relief(.789,.493,.068),relief(.658,.559,.045),.053,grey);
    m.beam(relief(.838,.489,.068),relief(.909,.416,.037),.055,pale);
  }
}
function tortoise(m,x,y,h) {
  m.frame(x,0,0,()=>{
    const t=y+1.3+h;
    m.rect(0,0,2.58,3.45,t+.66);
    m.rect(0,2.12,.77,.82,y+1.71);
    m.box(0,0,.94,.48,y+1.3,t,0x343637);
    if(!m.near){
      m.box(0,0,2.46,3.4,y,y+.24,stone);
      m.ring(0,0,1.17,1.51,y+.24,.49,.51,y+1.3,stone,8);
      m.beam([0,y+.68,1],[0,y+1.17,2.41],.69,stone);
      m.box(0,0,1.93,1.17,t,t+.28,stone);
      for(const e of sides)
        m.face([-1,t+.24,.59*e],[1,t+.24,.59*e],[1,t+.59,0],[-1,t+.59,0],stone);
      return;
    }
    const north=x>0;
    turtleShell(m,y,north);
    turtleHead(m,y,north);
    hewn(m,0,0,1.23,.794,y+1.3,y+1.3,.19,0xbfbeb6);
    for(const e of sides){
      // Faint marks suggest the worn vertical lettering on the marble.
      for(let i=-3;i<=3;i++)for(let j=0;j<17;j++) {
        const v=sin(34*i+17*j+5*i*j);
        if(v<-.48)continue;
        const a=t-.28-j*(h-.42)/17,u=i*.108+.013*v,w=.048+.012*v;
        m.face([u-w/2,a,e*.26],[u+w/2,a,e*.26],[u+w*.38,a+.062-.021*v,e*.26],[u-w*.4,a+.072,e*.26],v>.55?0x50514d:0x404342);
      }
    }
    steleCap(m,t);
  });
}
function pairOfStelae(m) {
  const floor=2.61, posts=5.98;
  court(m,0,0,12,7.77,1.67,floor,0xb6ab93);
  tortoise(m,2.7,floor,3.17);
  tortoise(m,-2.7,floor,3.58);
  // Timber screens admit light between thin uprights behind the two stelae.
  for(const s of sides){
    for(const x of [-5.39,0,5.39])post(m,x,s*3.28,floor,posts,.21,.4);
    m.box(0,3.28*s,10.85,.18,floor,floor+.51,ivory);
    m.rect(0,3.28*s,10.85,.22,floor+posts);
    m.box(5.39*s,0,.19,6.62,floor,floor+.51,ivory);
    m.rect(5.39*s,0,.2,6.62,floor+posts);
    if(m.near){
      // White mortar joints in the low screen under each outer bay.
      for(const x of [-4.03,4.03])for(const i of [-.59,.59])
        panel(m,x+i,s*3.388,floor+.059,1.18,.387,'wall');
      for(const h of [1.74,3.32,4.84]){
        m.box(0,3.28*s,10.83,.12,floor+h,floor+h+.1,wood);
        m.box(5.39*s,0,.12,6.6,floor+h,floor+h+.1,wood);
      }
      function bars(w,z){
        for(let i=-w/2+.14;i<w/2;i+=.262){
          const a=floor+.49,b=floor+5.66;
          m.face([i,a,z],[i+.065,a,z],[i+.065,b,z],[i,b,z],wood);
        }
      }
      for(const x of [-2.68,2.68])post(m,x,s*3.28,floor,posts,.148,.4);
      bars(10.78,s*3.28);
      m.frame(0,0,PI/2,()=>bars(6.56,s*5.39));
    }
  }
  tie(m,10.78,6.56,floor+posts,4,.55);
  roof(m,14.91,10.07,floor+posts+.19,2.62,true);
  stairs(m,0,3.885,4.6,1.9,1.79,floor,5);
}

export function sonjuk(m) {
  // The channel sits below the 10 m terrain mesh. Both granite aprons
  // restore the banks, leaving an uninterrupted road to the west.
  court(m,-7.17,0,5.99,38,-2.85,0,0xb6ad95);
  court(m,-10.84,0,1.35,38,-1.41,-.1,stone);
  court(m,13.13,0,17.91,38,-2.84,0,0x9c9c6a);
  paving(m,-7.1,0,5.73,37.94,.023,0xc7c3b5);
  paving(m,8.7,0,9,37.94,.023,0xb8b4a3);
  paving(m,17.57,-.51,8.6,11.04,.034,0xbab29c);
  m.face([-4.21,-.89,-17.76],[-4.21,-.89,17.7],[4.21,-.89,17.7],[4.21,-.89,-17.76],0x506f68);
  for(const f of sides){
    if(m.near){
      for(let i=f<0?0:16;i<(f<0?16:31);i++){
        const u=2.28*sin(i*8),v=-15+i*1.02;
        const l=.36+cos(i)*.13;
        m.tri([u,-.866,v],[u+l,-.866,v+.055],[u-l*.7,-.866,v+.16],i%2?0x658078:0x43635e);
      }
      for(const [a,b] of [[-17.78,-1.8],[4.21,17.78]]) {
        m.box(f*4.29,(a+b)/2,.23,b-a,-.13,.075,0x969389);
        for(let z=a+.27;z<b-.15;z+=1.28)
          m.box(f*4.29,z,.19,.207,.075,.18,0xdbd8ce);
      }
    }
    // The openings stop at the actual slab edges. The narrow slot between
    // the two decks must not drop walkers through the 10 m terrain mesh.
    m.rect(0,f<0?-9.85:11.59,8.34,f<0?16.34:14.96,.79);
  }
  m.rect(0,1.955,8.34,.55,.79);
  graniteBridge(m);

  pavilion(m,11.65,-8.57,0);
  pavilion(m,20.33,-8.48,0);
  for(const [x,z,h] of [[13.1,-6.68,1.26],[10.12,-6.7,1.4],[8.49,-7.3,1.37],[5.99,-7.2,1.14]])
    marker(m,x,z,0,h,.51);
  marker(m,7.3,-7.18,0,1.52,.62,0xb0938a);
  panel(m,7.3,-7.012,.2,.61,1.28,'bridge');
  tree(m,15.45,-6.34,0,8.7,0x60783e);
  tree(m,20.33,7.1,0,7.4,0x6a7334);

  m.frame(-54,-2.1,4.5*DEG,()=>{
    const y=1.79;
    court(m,0,0,37,26,-.16,y,0x98975a);
    paving(m,1,0,32,3.18,y+.026,0xc1b9a3);
    for(const s of sides){
      wall(m,-18,s*12.5,15,s*12.5,y);
      wall(m,15,s*12.5,15,s*4.17,y);
      for(let i=0;i<3;i++)tree(m,-13+i*11,9.66*s,y,6.76+cos(i)*1.5,0x526936);
      if(m.near)for(let i=0;i<7;i++){
        const x=-4+i*2.44;
        m.ring(x,2.37*s,.72,.66,y-.12,.83,.78,y+.45,0x536738,7,null);
        m.ring(x,2.37*s,.83,.78,y+.45,.45,.39,y+.87,0x5c713d,7);
      }
    }
    wall(m,-18,-12.5,-18,12.5,y);
    m.frame(15,0,-PI/2,()=>gate(m,0,0,y,8.2,4.05));
    m.frame(-9.18,.43,-PI/2,()=>pairOfStelae(m));
  });
}

export function sungyang(m) {
  // The main axis climbs the hillside. The dormitories occupy the middle
  // terrace and the path continues through the central bays of the hall.
  const first=-3.3,second=-2.08,third=-.26,upper=3.09;
  const sand=0xbdb194, centre=-.22;
  court(m,0,29.02,32.4,11.64,-5.2,first,sand);
  stairs(m,centre,34.84,5.43,2.49,-4.56,first,7);
  gate(m,centre,31.38,first,6.38,2.25,true);
  plaque(m,4.54,35.4,-4.56,'academy');
  for(const f of sides)wall(m,centre+f*3.24,32.29,f*16.15,32.3,first);
  paving(m,centre,29.05,2.91,11.5,first+.023,stone);

  court(m,0,15.81,32.4,11.54,-5.14,second,sand);
  for(const x of [-4,centre,3.56])stairs(m,x,21.58,2.15,2.58,first,second,7);
  wing(m,11.5,16.2,89.7,second,10.23,3.14,5);
  wing(m,-11.44,15.66,-90.4,second,11.18,3.83,6);
  paving(m,centre,15.86,2.56,11.53,second+.021,0xbeb69d);

  court(m,0,.74,32.4,12.28,-3.96,third,0xb8a987);
  for(const x of [-5.43,centre,5.28])stairs(m,x,6.88,x===centre?2.47:1.88,3.74,second,third,10);
  m.frame(.38,1.56,0,()=>{
    court(m,0,0,13.73,7.28,third,third+.17,wood);
    hall(m,12.78,6.4,third+.17,5,2.87,2.46,'academy');
  });

  // Fig. 23 shows three independent flights from the rear of the lecture
  // court. Retaining walls stop at each opening, including the two side ways.
  court(m,0,-22.78,32.4,20.26,-.88,upper,0xb2a786);
  const openings=[-9.9,centre,9.32];
  // Retained ground between the three flights, stepped along the slope.
  function garden(x,v){
    for(let i=0;i<4;i++){
      const top=third+(i+1)*.8375;
      court(m,(x+v)/2,-6.31-i*1.815,v-x,1.82,-.84,top,i%2?0x78814e:0x82875c);
    }
  }
  let left=-16.16;
  for(const x of openings) {
    const w=x===centre?2.28:1.85;
    garden(left,x-w/2-.09);
    wall(m,left,-12.74,x-w/2,-12.74,upper,1.44);
    stairs(m,x,-12.65,w,7.27,third,upper,19);
    left=x+w/2;
  }
  garden(left,16.16);
  wall(m,left,-12.74,16.16,-12.74,upper,1.44);
  for(const f of sides){
    const x=f*16.1;
    marker(m,x*.87,-10.55,2.25,1.77,.65);
    for(const [a,b,y] of [[32.3,21.57,first],[21.57,6.87,second],[6.87,-5.4,third],[-12.65,-32.82,upper]])
      wall(m,x,a,x,b,y,1.68);
    for(let i=0;i<4;i++)wall(m,x,-5.4-1.81*i,x,-7.21-1.81*i,third+(i+1)*.84,1.54);
  }
  wall(m,-16.12,-32.82,16.12,-32.82,upper,1.67);
  // The surveyed plan gives 9.745 m across four irregular bays.
  court(m,-.09,-22.34,13.45,8.25,upper,upper+.72,stone);
  for(const x of [-4,0,4.04])stairs(m,x,-18.215,1.47,1.54,upper,upper+.72,4);
  m.frame(-.09,-22.34,-.1*DEG,()=>hall(m,9.745,4.83,upper+.72,4,2.85,2.13,'shrine'));
  tree(m,-10.2,27.2,first,10.7,0x536837);
  tree(m,11.64,28.6,first,8.68,0x47673a);
  tree(m,-11.26,-25.13,upper,7.49,0x607b41);
  tree(m,12.75,-28.34,upper,8.18,0x546840);
}
