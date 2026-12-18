// Pakyon valley. The Kaesong visitor map and photographs, pp. 38 to 46,
// identify the north gate and distinguish the two temple sites. The stair
// alignments, rock profiles and unseen elevations are interpretations.
import { PI, TAU, DEG, sin, cos, tint, mix, TEX } from './model-kit.mjs';

const sides=[-1,1], ivory=0xeee3cd, timber=0x614332, red=0x843e2e, ink=0x3d2920;
const jade=0x356257, tile=0x525858, ash=0x9c9383, stone=0xbfb6a4, earth=0xc2ac89;
const art={
  flower:[4,5,40,121], screen:[46,5,82,121], tablet:[87,4,165,31],
  beam:[87,34,165,53], eave:[87,56,165,75], soffit:[87,78,165,123],
  poem:[169,4,201,122], water:[205,5,243,121], wick:[247,116,252,122]
};
function patch(m,a,b,c,d,key,tone=0xffffff){
  const [l,t,r,h]=art[key], uv=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
  m.face(a,b,c,d,tone,TEX.dorm,[uv(l,h),uv(r,h),uv(r,t),uv(l,t)]);
}
function panel(m,x,z,w,y,h,key,c){
  const a=x-w/2,b=x+w/2;
  patch(m,[a,y,z],[b,y,z],[b,y+h,z],[a,y+h,z],key,c);
}
function slab(m,x,z,w,d,bottom,y,c=stone){
  m.box(x,z,w,d,bottom,y,ash,m.near?TEX.stone:0,.94,.46,c);
  m.tread(x,z,w,d,y);
}
function flag(m,x,z,w,d,y,c=stone){
  if(!m.near)return;
  const a=x-w/2,b=x+w/2,p=z+d/2,q=z-d/2;
  m.wall([a,y,p],[b,y,p],[a,y,q],[b,y,q],c,TEX.paving,w/.84,d/.66);
}
// Local +Z points downhill. Each nosing shares its endpoints with its
// footprint to avoid fissures at the junctions of differently rotated runs.
function steps(m,x,z,w,d,low,high,n,depth=1.1){
  const a=x-w/2,b=x+w/2;
  if(!m.near){
    m.face([a,low,z+d],[b,low,z+d],[b,high,z],[a,high,z],stone);
  }else for(let i=0;i<n;i++){
    const y=high-(high-low)*i/n,t=y-(high-low)/n,p=z+i*d/n,q=z+(i+1)*d/n;
    m.face([a,y,q],[b,y,q],[b,y,p],[a,y,p],i%2?0xbbaf9a:stone);
    m.face([a,t,q],[b,t,q],[b,y,q],[a,y,q],i%3?ash:0x8e8576);
    m.tread(x,(p+q)/2,w,q-p,y);
    if(w>2&&i%3!==0){
      const k=x+w*(i%4-1.5)*.097;
      m.face([k,y+.016,q],[k+.024,y+.016,q],[k+.024,y+.016,p],[k,y+.016,p],ash);
    }
  }
  for(const u of [a,b]){
    m.face([u,low-depth,z+d],[u,low,z+d],[u,high,z],[u,high-depth,z],ash);
    if(m.near)m.beam([u,low+.08,z+d],[u,high+.08,z],.17,0xb4a792);
  }
}
// Low poly granite, root balls and foliage share the same irregular facets.
function crag(m,x,z,rx,rz,y,h,c,seed=0,n=6){
  const point=(i,k)=>{
    const a=TAU*i/n+.12*k+.18*seed,j=sin(a*3+seed),r=[.82,1,.64][k]*(1+.12*j);
    return [x+rx*(r*cos(a)+k*.079*sin(seed)),y+h*([0,.49,.85][k]+.09*j),z+rz*(r*sin(a)+k*.081*cos(seed))];
  };
  const a=[x,y+h,z],b=[x,y-h*.05,z];
  for(let i=0;i<n;i++){
    const u=point(i,0),v=point(i+1,0),p=point(i,1),q=point(i+1,1);
    if(!m.near){
      m.tri(a,p,q,c);
      m.tri(b,q,p,tint(c,.79));
      continue;
    }
    const s=point(i,2),t=point(i+1,2);
    m.tri(b,v,u,tint(c,.64));
    m.face(u,v,q,p,tint(c,.79+.065*sin(i+seed)));
    m.face(p,q,t,s,tint(c,.97+.084*cos(i+seed)));
    m.tri(a,s,t,tint(c,1.09));
  }
}
function boulder(m,x,z,w,d,y,h,c,k=0){
  crag(m,x,z,w,d,y-.32,h+.32,c,k);
  if(h>.6)m.rect(x,z,w*1.46,d*1.43,y+h);
}
function bush(m,x,z,r,y,c,k){
  if(m.near)crag(m,x,z,r,r*.8,y-.16,r*1.26,c,k,5);
}
function tree(m,x,z,y,h,k,old=false,pine=false){
  const r=h*(old ? .049 : .019),lean=sin(k)*h*.053,c=pine?0x34513c:[0x526937,0x58703e,0x405e39,0x446443][k%4];
  const p=[x+lean,y+h*.49,z];
  m.beam([x,y-1,z],p,r*1.54,0x604934,5);
  m.rect(x,z,r*1.86,r*1.86,y+h*.41);
  if(!m.near){
    crag(m,x+lean,z,h*.38,h*.34,y+h*.37,h*.65,c,k);
    return;
  }
  if(old){
    m.ring(x,z,r*1.6,r*1.6,y-.12,r*.87,r*.87,y+h*.28,0x705139,9,null);
    for(let j=0;j<7;j++){
      const a=j*TAU/7+k;
      m.beam([x+r*.79*cos(a),y+1.6,z+r*.79*sin(a)],[x+r*3.7*cos(a),y-.02,z+r*3.7*sin(a)],r*.45,0x614a37,5);
    }
  }
  for(let i=0;i<4;i++){
    const a=k+2.15*i,w=i===3?0:h*.21;
    const u=x+lean+w*cos(a),v=z+w*sin(a),s=y+h*(.56+.095*i);
    m.beam(p,[u,s,v],r*.63,0x594534,4);
    crag(m,u,v,h*.263,h*.25,s-h*.08,h*(pine ? .215 : .32),tint(c,.89+i*.066),k+i,5);
  }
}

// Nested courses share the same lifted corners. A full hip closes to a
// short ridge, a pavilion exposes a timber gable above the lower courses.
function roof(m,w,d,y,rise,kind='gable'){
  const a=w/2,b=d/2,stop=kind==='hip'?1:kind==='gable'?0:.56;
  const cut=stop*Math.min(b*.84,a*.72),lift=Math.min(.68,rise*(stop ? .244 : .099));
  const span=t=>a-(stop?cut*Math.min(1,t/stop):0);
  const base=t=>y+rise*(.39*t+.61*t*t);
  const e=(u,t)=>lift*Math.abs(u)**4*(1-.72*t);
  const point=(s,u,t)=>[u*span(t),base(t)+e(u,t),s*b*(1-t)];
  const edge=(s,u,t)=>[s*span(t),base(t)+e(1,t)*((1-t/stop)*Math.abs(u)**4+t/stop),u*b*(1-t)];
  const lower=([x,h,z],dy)=>[x,h-dy,z];
  const rows=m.near?[0,.28,.56,1]:stop===.56?[0,.56,1]:[0,1];
  const n=m.near?Math.max(4,Math.ceil(w/5)*2):2;
  function lip(p,q,r,s){
    const u=lower(p,.26),v=lower(q,.26),inner=([x,h,z])=>[x,Math.min(y-.18,h-.39),z];
    patch(m,u,v,q,p,'eave');
    patch(m,u,v,inner(s),inner(r),'soffit');
  }
  for(const s of sides){
    for(let j=1;j<rows.length;j++){
      const t=rows[j-1],v=rows[j];
      for(let i=0;i<n;i++){
        const l=2*i/n-1,r=l+2/n;
        const p=point(s,l,t),q=point(s,r,t),u=point(s,l,v),k=point(s,r,v);
        m.face(p,q,k,u,tint(tile,.96+.17*t),m.near?TEX.tile:0);
        if(m.near&&j===1)lip(p,q,u,k);
      }
      if(t<stop){
        const count=m.near?4:2;
        for(let i=0;i<count;i++){
          const l=2*i/count-1,r=l+2/count;
          const p=edge(s,l,t),q=edge(s,r,t),u=edge(s,l,v),k=edge(s,r,v);
          if(v===1)m.tri(p,q,k,tile,m.near?TEX.tile:0);
          else m.face(p,q,k,u,tile,m.near?TEX.tile:0);
          if(m.near&&j===1)lip(p,q,u,k);
        }
      }
      for(const f of sides){
        const p=point(f,s,t),q=point(f,s,v);
        if(t>=stop){
          const g=point(1,s,stop),k=[g[0],g[1]-.24,0];
          m.tri(k,p,q,red);
          if(t===stop)m.tri(p,lower(p,.24),k,timber);
          if(m.near)m.beam(lower(p,.13),lower(q,.13),.14,ivory);
        }
        if(m.near)m.beam(p,q,.196,stop&&t<stop?0x939488:tile);
      }
    }
    if(!m.near)continue;
    const high=point(1,s,1),p=point(1,s,stop);
    if(stop!==1){
      m.beam([p[0],p[1]-.2,0],high,.19,red);
      m.beam([p[0],p[1]-.2,p[2]], [p[0],p[1]-.2,-p[2]],.18,ink);
    }
    m.beam(high,[high[0]+s*.19,high[1]+.23,0],.217,tile);
  }
  if(!m.near)return;
  for(let i=0;i<4;i++)m.beam(point(1,i/2-1,1),point(1,(i+1)/2-1,1),.27,0x565754);
  const u=span(.28),v=.72*b;
  m.face([-u,y-.182,-v],[-u,y-.182,v],[u,y-.182,v],[u,y-.182,-v],0x493328);
}
function post(m,x,z,y,h,rich=false,pale=false){
  const c=pale?0xc7b899:red;
  m.rect(x,z,.38,.38,y+h,y-.12);
  if(!m.near){
    m.beam([x,y,z],[x,y+h,z],.29,c);
    return;
  }
  const r=rich ? .225 : .164;
  m.box(x,z,2.46*r,2.46*r,y,y+.16,stone);
  m.ring(x,z,r*.95,r*.95,y+.16,r,r,y+h*.36,c,8,null);
  m.ring(x,z,r,r,y+h*.36,r*.81,r*.81,y+h,tint(c,.89),8,null);
  for(let i=0;i<(rich?3:1);i++){
    const t=y+h-.25-i*.17,u=.67-.122*i;
    m.box(x,z,u,.31,t,t+.13,i===1?red:jade);
    m.box(x,z,.22,u*1.34,t+.068,t+.223,i===1?jade:red);
  }
}
function lintel(m,w,d,y,n=3){
  const a=w/2,b=d/2;
  m.box(0,0,w+.41,d+.39,y-.25,y,ink);
  if(!m.near)return;
  for(const s of sides)for(let i=0;i<n;i++){
    const t=(i+.5)/n-.5;
    panel(m,w*t,s*(b+.22),w/n,y-.274,.26,'beam');
    m.frame(s*(a+.23),d*t,PI/2,()=>panel(m,0,0,d/n,y-.274,.26,'beam'));
  }
}
function shrine(m,w,d,y,h,n=3,rich=false){
  const b=d/2,bay=w/n;
  m.box(0,0,w+.56,d+.55,y-.2,y,timber);
  m.tread(0,0,w+.56,d+.55,y);
  for(const s of sides){
    m.box(s*(w/2-.08),0,.16,d,y,y+h-.14,ivory);
    m.rect(s*(w/2-.08),0,.16,d,y+h);
    if(m.near){
      for(const t of [-1/6,1/6])m.box(s*(w/2+.032),t*d,.11,.17,y,y+h-.24,timber);
      m.box(s*(w/2+.025),0,.078,d,y+h-.9,y+h-.74,ink);
    }
    for(let i=0;i<=n;i++){
      const x=(i-n/2)*bay;
      if(s===1||rich)post(m,x,b*s,y,h,rich);
      if(i===n||s===1&&rich&&i===1)continue;
      const u=x+bay*.5;
      m.box(u,s*(b-.082),bay-.11,.164,y,y+h-.14,ivory);
      m.rect(u,s*(b-.082),bay,.19,y+h);
      if(m.near){
        m.box(u,s*(b+.031),bay-.31,.111,y+.02,y+h-.66,ink);
        for(let j=-1;j<=1;j++)panel(m,u+j*(bay-.42)/3,s*(b+.109),(bay-.47)/3,y+.08,h-.81,
          rich&&(s>0||i===1)?'flower':'screen',s<0?0xb59f8f:n>3?0x9fb8a9:0xffffff);
      }
    }
  }
  lintel(m,w,d,y+h,n);
  if(rich){
    m.box(0,0,w+.88,d+.81,y+h,y+h+.45,timber);
    // The centre bay opens on the altar. The outer leaves remain in place.
    for(const s of sides){
      const x=s*(bay/2-.39);
      m.box(x,b,.58,.12,y,y+h-.28,ivory);
      m.rect(x,b,.58,.16,y+h);
      if(m.near)panel(m,x,b+.083,.53,y+.072,h-.77,'screen');
    }
    if(m.near){
      for(let i=0;i<7;i++){
        const x=(i-3)*1.372;
        for(let j=0;j<3;j++){
          const u=1.36-.26*j,v=y+h+.063+.145*j;
          m.box(x,b+.12,.22,u,v-.21,v-.076,j===1?jade:red);
          m.box(x,b+.24,.36,u*.72,v-.086,v,j===1?red:jade);
        }
      }
      m.box(0,b+.73,1.91,.14,y+h-.56,y+h+.076,ink);
      panel(m,0,b+.82,1.87,y+h-.526,.569,'tablet');
    }
  }
}
function house(m,x,z,angle,w,d,y,wide=false){
  m.frame(x,z,angle*DEG,()=>{
    const h=wide?3.36:2.94,fw=w-2.55,fd=d-2.48;
    slab(m,0,0,fw+1.45,fd+1.4,y-.6,y+.19);
    shrine(m,fw,fd,y+.34,h,wide?4:3);
    m.rect(0,0,fw,fd,y+h);
    roof(m,w,d,y+h+.48,wide?2.26:1.95,wide?'pavilion':'gable');
  });
}


// Each storey has a stepped bearing and a single broad stone roof.
// The corners lift slightly, as in the courtyard photograph.
function pagoda(m,x,z,y){
  m.frame(x,z,0,()=>{
    m.box(0,0,1.81,1.81,y,y+.22,ash);
    m.box(0,0,1.51,1.51,y+.22,y+.67,0x938d7f);
    m.box(0,0,1.77,1.77,y+.67,y+.8,stone);
    let t=y+.8;
    for(let i=0;i<7;i++){
      const a=.88-.065*i,h=i ? .391-i*.025 : .51,b=a*.49;
      m.box(0,0,2*b,2*b,t,t+h,0xa29988);
      if(m.near)for(const s of sides)for(const j of sides)
        m.box(s*(b-.044),j*(b-.044),.118,.118,t,t+h,stone);
      t+=h;
      m.box(0,0,1.47*a,1.47*a,t,t+.081,ash);
      if(m.near){
        for(let j=0;j<4;j++)m.frame(0,0,j*PI/2,()=>{
          for(const s of sides){
            const p=[s*a,t+.182,a],q=[0,t+.124,a],r=[0,t+.244,b],u=[s*b,t+.244,b];
            m.face(p,q,r,u,stone);
            m.face([s*a,t+.1,a],[0,t+.055,a],q,p,ash);
          }
        });
      }else m.box(0,0,2*a,2*a,t+.081,t+.219,stone);
      t+=.243;
    }
    m.ring(0,0,.18,.18,t,.159,.159,t+.26,stone,7);
    m.ring(0,0,.14,.14,t+.26,.046,.046,t+.49,ash,7);
    m.rect(0,0,1.72,1.72,t+.49);
  });
}
function figure(m,y,c,halo=false){
  // The limestone figure in the western cave rests its head on one hand.
  const fold=tint(c,.79),line=tint(c,.58);
  function shell(x,z,rows,colour,n=9){
    for(let i=1;i<rows.length;i++){
      const [p,a,b]=rows[i-1],[q,u,v]=rows[i];
      m.ring(x,z,a,b,y+p,u,v,y+q,colour,n,i===rows.length-1?colour:null);
    }
  }
  if(halo){
    m.box(0,-.22,1.31,.11,y+.26,y+1.78,0x90352b);
    for(let i=0;i<16;i++){
      const p=TAU*i/16,q=p+TAU/16;
      m.tri([0,y+1,-.142],[.523*cos(p),y+1+.72*sin(p),-.142],[.523*cos(q),y+1+.72*sin(q),-.142],0xd5a43d);
    }
  }
  shell(0,0,[[0,.355,.275],[.26,.416,.335],[.48,.333,.302],[.62,.24,.18],[.9,.31,.182],[1.08,.27,.155],[1.153,.096,.09]],c,11);
  shell(0,.035,[[1.13,.075,.098],[1.22,.108,.112],[1.337,.124,.118],[1.441,.112,.103]],c,10);
  shell(0,.025,[[1.42,.12,.12],[1.525,.162,.14],[1.6,.14,.122],[1.643,.094,.1]],fold,11);
  for(const s of sides){
    m.beam([.271*s,y+1.042,.047],[s*.288,y+.75,.156],.124,fold,7);
    m.beam([s*.107,y+1.323,.051],[s*.133,y+1.186,.068],.045,c,6);
    m.beam([s*.018,y+1.312,.17],[s*.078,y+1.327,.145],.024,line);
    m.beam([s*.024,y+1.356,.164],[s*.085,y+1.353,.146],.022,fold);
    m.beam([s*.106,y+1.079,.154],[0,y+1.021,.19],.033,fold);
    m.beam([s*.128,y+1.08,.138],[0,y+.946,.203],.032,fold);
    for(let i=0;i<3;i++){
      const h=y+.237+i*.082;
      m.beam([s*.34,h+.078,.124],[0,h,.326],.036,fold);
      m.beam([s*(.142+.032*i),y+1.068,.142],[s*(.112+.026*i),y+.628,.193],.029,fold);
    }
    for(let i=0;i<5;i++){
      const a=PI*(i+.5)/5;
      m.beam([s*.122*sin(a),y+1.45,.144*cos(a)+.027],[s*.155*sin(a),y+1.564,.143*cos(a)+.028],.032,c);
    }
  }
  m.beam([0,y+1.322,.163],[0,y+1.278,.188],.033,c);
  m.beam([-.034,y+1.23,.164],[.034,y+1.23,.164],.033,fold);
  m.beam([-.288,y+.75,.156],[-.184,y+.569,.278],.098,c,6);
  m.beam([-.184,y+.569,.278],[.088,y+.58,.249],.078,c,6);
  if(halo){
    m.beam([.288,y+.75,.156],[.184,y+.569,.278],.098,c,6);
    m.beam([.184,y+.569,.278],[-.051,y+.623,.264],.078,c,6);
    return;
  }
  m.beam([.288,y+.75,.156],[.256,y+.91,.205],.118,c,7);
  m.beam([.256,y+.91,.205],[.149,y+1.149,.169],.094,c,7);
  m.beam([.149,y+1.149,.169],[.119,y+1.251,.09],.08,c,6);
}
function lamps(m,z,y,n){
  for(let i=0;i<n;i++){
    const x=(i-(n-1)*.5)*.221,v=y+.312+.021*(i%3);
    m.disc(x,z,.05,y,v,0xba4b25,6);
    for(const a of [0,PI/2])m.frame(x,z,a,()=>{
      patch(m,[-.037,v,0],[.037,v,0],[.01,v+.102,0],[-.012,v+.102,0],'wick');
    });
  }
}
function sanctum(m,y){
  m.frame(0,-2.14,0,()=>{
    m.box(0,0,4.74,1.68,y,y+.782,0x823d2b);
    m.box(0,0,4.91,1.76,y+.782,y+.9,0x985638);
    m.rect(0,0,4.83,1.74,y+3.45);
    if(!m.near)return;
    for(let i=0;i<5;i++)for(let j=0;j<3;j++)panel(m,(i-2)*.88,.857,.78,y+.065+j*.235,.18,'beam',0xe7b370);
    figure(m,y+.91,0xc98d41,true);
    for(const s of sides)m.disc(s*1.57,0,.14,y+.9,y+2.76,red,7);
    for(let i=0;i<4;i++)m.box(0,0,3.45-.23*i,1.72-.08*i,y+2.76+.141*i,y+2.9+.141*i,i%2?red:0xb16b39);
    lamps(m,.67,y+.91,3);
  });
}
function grotto(m){
  m.frame(-4.44,-18.53,0,()=>{
    slab(m,0,1.22,9,7.4,-.63,.166,0x8d7e66);
    m.rect(0,-1.81,10,1.46,6.94);
    m.rect(0,.57,9.25,6.14,7.64,2.68);
    m.box(0,-1.94,10.12,1.46,-.64,3.02,0x37342e);
    for(const s of sides){
      boulder(m,s*5.35,1.05,2.3,4.15,0,4.48,0x776c5b,3+s);
      crag(m,s*6.94,-1.26,4.64,4.03,-.83,6.72,0x958570,5+s);
      tree(m,s*7.8,2.54,0,7.38,4+s);
    }
    // A continuous undercut across the granite slab leaves headroom below.
    const strata=[[-5.2,2.32,3.25,5.69],[-3.9,2.69,3.57,6.28],[-1.23,2.83,3.48,7.26],
      [1.48,2.91,3.91,7.09],[4.22,2.43,3.51,6.32],[5.63,2.14,3.68,5.57]];
    const cut=([x,h,z,t])=>[[x,h-.16,-2.67],[x,h,z],[x,h+1.07,z+.097],[x,t,z-1.29],[x,t+.14,-4.1],[x,-1,-6]];
    for(let i=1;i<strata.length;i++){
      const p=cut(strata[i-1]),q=cut(strata[i]);
      for(let j=0;j<5;j++)m.face(p[j],q[j],q[j+1],p[j+1],tint([0x3b3935,0x877968,0xa29482,0x908671,0x665f53][j],1+.068*cos(i)));
    }
    if(!m.near)return;
    for(let i=0;i<8;i++){
      const x=(i-3.5)*1.21;
      crag(m,x,-1.61,.98,.83,.08,2.84+.19*sin(i),0x4d473a,i,5);
      if(Math.abs(x)>1.36)crag(m,x,-.53,.75,.62,.15,.41+.19*cos(i),0x675f50,i,5);
    }
    m.box(0,0,1.67,1.3,.166,.35,0x72614d);
    m.ring(0,0,.87,.64,.35,.768,.568,.736,0x9a8060,12);
    for(let i=0;i<10;i++){
      const x=.756*cos(TAU*i/10),z=.545*sin(TAU*i/10);
      m.ring(x,z,.148,.112,.41,.11,.08,.71,0xb19472,6);
    }
    m.box(0,0,1.55,1.14,.72,.786,0xc0a77f);
    figure(m,.786,0xc4ac88);
    for(const s of sides)m.box(s*.51,.87,.047,.047,.166,.844,ink);
    m.box(0,.87,1.13,.12,.83,.876,ink);
    lamps(m,.87,.877,5);
    m.rect(0,.12,1.84,1.84,2.43);
    // Offering stone at the entrance.
    m.box(-1.25,5.22,1.19,.71,-.28,.75,ash);
    m.box(-1.25,5.22,1.41,.88,.75,.87,stone);
    m.rect(-1.25,5.22,1.41,.88,.87);
  });
}

export function kwanumsa(m){
  // West is local -Z. The statue's independent map point is 18.53 m west
  // and 4.44 m south of the temple reference.
  slab(m,0,1.75,41,28.5,-4.65,.063,earth);
  slab(m,-4.4,-14.04,11.2,3.2,-.8,.082,earth);
  slab(m,1.2,-2.62,15,11.54,.063,1.521,stone);
  steps(m,1.2,3.15,1.69,2.94,.063,1.521,8);
  m.frame(1.2,-2.68,0,()=>{
    shrine(m,8.4,6.61,1.68,3.43,3,true);
    roof(m,13.29,11.26,5.72,2.78,'hip');
    sanctum(m,1.68);
  });
  pagoda(m,-2.55,7.63,.063);
  grotto(m);
  house(m,15.27,1.75,90,11.9,8.47,.063);
  house(m,-15.23,-2.17,-90,9.66,7.23,.063);
  for(const s of sides){
    for(let i=0;i<6;i++)bush(m,1.2+s*(1.87+i),3.19,.63+.16*cos(i),.12,0x48603a,i+2);
    tree(m,s*17,12,.064,9+s,5+s);
    tree(m,s*14,-10,.063,9.8,2+s,false,true);
  }
  // Three stone flights descend towards the lane east of the monastery.
  const drops=[[16,25.8,.063,-4.38,25],[27.52,37.11,-4.38,-8.94,26],[39.11,48.92,-8.94,-13.65,26]];
  for(const [i,[z,p,hi,lo,n]] of drops.entries()){
    steps(m,3,z,2.64,p-z,lo,hi,n,4.17);
    if(i+1<drops.length){
      const next=drops[i+1][0];
      slab(m,3,(p+next)/2,4.44,next-p,lo-4.17,lo);
    }
    for(const s of sides){
      const u=3+s*1.26,v=3+s*2.62;
      m.face([u,hi-.12,z],[v,hi-.35,z],[v,lo-.34,p],[u,lo-.12,p],0x777154);
      m.face([v,hi-.35,z],[v,hi-4.24,z],[v,lo-4.24,p],[v,lo-.34,p],ash);
      for(let i=0;i<4;i++){
        const t=(i+.5)/4;
        bush(m,3+s*1.95,z+(p-z)*t,.86,hi+t*(lo-hi)-.42,0x50623c,i);
      }
    }
  }
  slab(m,3,52.46,6.6,7.08,-14.36,-13.65,earth);
}


// The former school on the upper valley floor has a long straight stair
// with a mature tree growing immediately alongside it. The other five
// footprints follow OSM. Their use and connecting passages are inferred.
export function taehungsa(m){
  slab(m,7.5,6.72,44.8,26.84,-.84,.068,earth);
  slab(m,8.5,-18.82,43,24.36,-.93,3.41,earth);
  steps(m,1,-6.64,2.73,7.66,.068,3.41,18);
  flag(m,1,-9.35,3.12,5.38,3.43);
  tree(m,5.4,-1.93,.068,14.15,5,true);
  tree(m,-8.8,-3.7,.068,10.8,4,false,true);
  for(const s of sides)for(let i=0;i<8;i++){
    const x=1+s*(2.5+1.37*i);
    bush(m,x,-6.44,1.12+.28*cos(i),.03,0x415835,i);
    bush(m,x,-6.69,.97,2.5,0x53633c,i+2);
  }
  if(m.near){
    for(let i=0;i<5;i++){
      const x=7+i*1.72;
      boulder(m,x,.51-.73*i,.96,.48,.07,.38+.084*cos(i),0xa89e8c,i);
    }
  }
  m.frame(1,-8.24,0,()=>{
    for(const s of sides)for(const t of sides)post(m,s*1.57,t*.66,3.41,2.56);
    lintel(m,3.14,1.32,5.97,2);
    roof(m,4.87,3.24,6.14,1.12);
  });
  house(m,.539,-21.74,-3,14.31,9.1,3.41,true);
  house(m,23.26,-13.85,-4.1,11.76,9.81,3.41);
  tree(m,12.5,-24.48,3.41,9.71,4);
  tree(m,-9.52,-16.52,3.41,7.94,2);
  tree(m,25,-24.2,3.41,10.65,1,false,true);
  // West court and the transverse path up to it.
  slab(m,-71.5,-30.7,41,44.6,5.3,7.55,earth);
  house(m,-61.71,-43.72,18.9,12.48,7.94,7.55);
  house(m,-81.62,-35.96,-76.5,14.09,10.02,7.55);
  house(m,-65.36,-15.34,12.2,15.65,9.21,7.55);
  tree(m,-73.75,-26.32,7.55,10.8,2);
  tree(m,-87.39,-13.92,7.55,9.36,6);
  tree(m,-54.01,-32.16,7.55,8.82,5);
  // Fieldstone edges and undergrowth soften the ends of the clearings.
  if(m.near)for(const [x,z,y,n] of [[-88,-9.61,7.55,9],[-87.5,-51,7.55,7],[-9,-29.82,3.41,8],[16,17.4,.068,3]]){
    for(let i=0;i<n;i++){
      const u=x+3.66*i,v=z+.71*cos(i*.83);
      if(i%3===1)crag(m,u,v,.98,.77,y-.26,.72,tint(ash,.92),i);
      else bush(m,u,v,.77+.29*sin(i),y,0x486239,i);
    }
  }
  m.frame(-13,-25,-PI/2,()=>{
    slab(m,0,-8.65,3.2,17.3,-.83,3.41);
    steps(m,0,-21.62,2.67,4.32,3.41,5.44,11,3.61);
    slab(m,0,-22.63,3.68,2.02,2.28,5.44);
    steps(m,0,-28.76,2.67,5.12,5.44,7.55,12,2.98);
    slab(m,0,-33.38,3.34,9.24,4.13,7.55);
  });
  // Lower outbuilding near the approach from the mapped valley lane.
  m.frame(29.9,8.76,-PI/2,()=>{
    slab(m,0,1.95,3.13,3.9,-2,.068);
    steps(m,0,3.9,2.6,6.25,-2.31,.068,14,1.86);
    slab(m,0,17.11,3.18,13.92,-4.5,-2.31);
    steps(m,0,24.07,2.6,9.22,-6.02,-2.31,20,2.5);
    slab(m,0,40.7,3.46,14.82,-7.21,-6.02);
  });
  slab(m,76.3,13.17,4.71,5.37,-7.28,-6.02);
  slab(m,81.7,25.14,22.8,18.66,-7.31,-6.02,earth);
  house(m,81.75,28.96,4.9,10.82,9.6,-6.02);
  tree(m,89,19.44,-6.02,7.41,3);
  tree(m,74.32,31.77,-6.02,9.73,1,false,true);
}


// A vaulted masonry passage, including the soffit and cut voussoirs.
// No upper tread covers the opening. Footing remains on the road below.
function gatehouse(m){
  const r=1.85,h=2.06,top=5.89,b=2.77,n=m.near?16:8;
  const arch=(i,z,R)=>[R*cos(PI*i/n),h+R*sin(PI*i/n),z];
  for(const s of sides){
    const w=6.58-r;
    m.box(s*(r+w/2),0,w,2*b,-.8,top,0x968e79,m.near?TEX.stone:0,.84,.52);
    m.rect(s*(r+w/2),0,w,2*b,top);
    if(m.near){
      for(let i=0;i<4;i++)for(const j of sides)
        m.box(s*(r+.226),j*(b+.017),.479,.147,i*h/4,i*h/4+.498,stone);
      m.box(s*2.14,0,.586,5.72,h-.102,h+.031,ash);
    }
  }
  for(let i=0;i<n;i++){
    const p=arch(i,-b,r),q=arch(i+1,-b,r),u=arch(i,b,r),v=arch(i+1,b,r);
    m.wall(p,u,q,v,0x706957,m.near?TEX.stone:0,6,1);
    for(const s of sides){
      const a=arch(i,s*b,r),c=arch(i+1,s*b,r);
      m.wall(a,c,[a[0],top,a[2]],[c[0],top,c[2]],0xa29a84,m.near?TEX.stone:0,1,4);
      if(m.near){
        const z=s*(b+.083);
        m.face(arch(i,z,r),arch(i+1,z,r),arch(i+1,z,r+.472),arch(i,z,r+.472),i%3?stone:0xaba08b);
      }
    }
  }
  m.rect(0,0,2*r,2*b,top,h+1.02);
  m.box(0,0,13.53,5.82,top,top+.177,ash);
  for(const s of sides){
    for(let i=-3;i<=3;i++){
      if(i%2===0)continue;
      post(m,i*1.08,s*1.61,top+.177,2.63);
    }
    m.box(0,s*1.56,6.4,.125,top+.18,top+2.66,timber);
    if(m.near){
      for(let i=-4;i<=4;i++)panel(m,i*.68,s*1.646,.61,top+.421,1.799,'screen',0x887967);
      m.box(0,s*1.692,6.54,.085,top+1.109,top+1.225,red);
      m.box(0,s*1.696,6.54,.082,top+2.191,top+2.336,jade);
      m.box(s*3.24,0,.117,3.08,top+.19,top+2.63,red);
    }
  }
  lintel(m,6.48,3.22,top+2.96);
  roof(m,9.22,6.09,top+3.121,2.17,'pavilion');
}
function wallRun(m,x,z,angle,w,t,k){
  m.frame(x,z,angle,()=>{
    m.box(0,0,w,3.42,-6,t,0x8e8874,m.near?TEX.stone:0,.98,.473);
    m.rect(0,0,w,3.42,t+1.04);
    m.box(0,1.29,w,.8,t,t+.512,0x868167);
    const n=Math.round(w/2);
    for(let i=0;i<n;i++){
      const a=w*((i+.5)/n-.5);
      m.box(a,1.28,w/n-.28,.851,t+.51,t+1.107,ash,m.near?TEX.stone:0,.84,.31);
      if(m.near)m.box(a,1.28,w/n-.131,.99,t+1.103,t+1.193,stone);
      if(m.near&&(i+k)%3!==1){
        for(let j=0;j<2+(i+k)%3;j++)bush(m,a+.36*sin(i+j),1.8,1.22-.12*j,t-.961*j-.38,0x475740,i+j);
      }
    }
  });
}
export function taehunggate(m){
  slab(m,0,-3.55,17.44,15.1,-5.64,0,earth);
  flag(m,0,-3.47,3.22,14.85,.021,0xafa58e);
  gatehouse(m);
  for(const s of sides){
    wallRun(m,s*10.12,.46,-s*.142,7.75,5.82,1+s);
    wallRun(m,s*17.93,-1.1,-s*.242,8.56,5.41,3+s);
    wallRun(m,s*26.37,-3.98,-s*.382,9.64,4.87,5+s);
    for(let i=0;i<5;i++){
      const x=s*(3.31+i*1.41);
      bush(m,x,2.83,1.26,3.97+.57*sin(i),0x405436,i);
    }
    tree(m,s*8.94,4.44,-2.67,10.34,3+s);
    tree(m,s*12.87,-6.16,-.86,8.77,2+s,false,true);
    tree(m,s*5.52,-9.04,-.32,10.62,4+s);
  }
  // Kaesong Kumgang. Four landings break the long ascent from Pomsa.
  // The south end of the shared landing is 202.70 m above sea level.
  for(let i=0;i<5;i++){
    const z=4+14*i,h=-5.96*i,t=h-5.96;
    steps(m,0,z,3.03,12.4,t,h,33,5.57);
    slab(m,0,z+12.4+(i===4?2.7:.8),i===4?4.83:4.01,i===4?5.4:1.6,t-5.15,t);
    if(!m.near)continue;
    for(const s of sides){
      for(let j=0;j<5;j++){
        const k=i*5+j,f=(j+.5)/5,x=s*(3.08+.23*cos(k)),p=z+f*12.4,y=h-5.96*f;
        crag(m,x,p,1.72,2.2,y-4.95,5.28+.73*cos(k+s),0x8f8974,k);
        if(j%2||k%5===0)bush(m,x,p,1.26+.28*sin(k),y-.71,0x51613b,k);
      }
      const v=i*3+(s+1);
      tree(m,s*(7.41+.45*cos(v)),z+4.65,t+.26,9.61+1.19*sin(v),v,false,i%2===0);
    }
  }
}


// Stations follow the exposed granite above Komo. The lip recedes by ten
// metres. Close courses at the two ledges create shadows below the slab.
const cliffs=[
  [-42,24,24,16],[-37,17,32,8],[-32,11,36,3],[-28,7,37,-2],[-24,3,40,-5],
  [-18,1,39,-6],[-14,.1,38,-7],[-10,-1,37.3,-8],[-7,-.6,36.9,-8.5],
  [-4.3,-1.4,37.1,-9.3],[-1.65,-2.2,37,-10],[1.65,-2.2,37,-10],
  [4.7,-1.1,37.7,-9.7],[8,.33,38.5,-8.3],[12,1.2,39.3,-7.4],[16,2.8,40.7,-5.8],
  [19,5.5,39.3,-2.5],[23,10,35.3,3.6],[26,17,28,10.2],[31,19,22.5,14]
];
// The pale cap above the drop weathers into darker, damp plates below.
// Project local granite grain onto each sloping triangle, so even vertical
// edges keep their streaks. Hand-placed joints stay on the same plane.
function rockFace(m,a,b,c,tone,seed){
  if(!m.near)return m.tri(a,b,c,tone);
  const points=[a,b,c];
  const u=points.map(([x,y,z])=>x+.28*z-.13*y);
  const v=points.map(([x,y,z])=>y+.31*z+.018*x);
  const x=Math.min(...u),y=Math.min(...v);
  const w=Math.max(...u)-x,h=Math.max(...v)-y;
  const flip=sin(seed*6.189)>.17;
  const grain=(s,t)=>[((4+92*s)/256-.009)/.982,1-((252-120*t)/256-.009)/.982];
  const cool=(col,f)=>{
    const mix=(i,k)=>Math.min(255,Math.round(((col>>i)&255)*f*k));
    return mix(16,1.04)<<16|mix(8,1.12)<<8|mix(0,1.22);
  };
  for(let i=0;i<3;i++){
    const p=points[i],r=(u[i]-x)/Math.max(2,w),s=(v[i]-y)/Math.max(2,h);
    const damp=.17*Math.exp(-Math.abs(p[0]+2)*.36)*Math.min(1,Math.max(0,(28-p[1])*.15));
    const shade=1+.044*cos(p[0]*2.17+p[1]*.531)-damp;
    m.vertex(p,cool(tone,shade),TEX.dorm,grain(flip?1-r:r,s));
  }
  if(w<1.8||h<1.7||sin(seed*2.813)<-.24)return;
  // Small branching cracks follow the weight-bearing edge of the slab.
  const line=(t,v)=>{
    const [px,py,pz]=mix(mix(a,b,t),c,v);
    return [px,py,pz+.058];
  };
  for(let k=0;k<(w*h>26?2:1);k++){
    const o=seed*.541+2.761*k, first=.47+.36*sin(o);
    const cut=j=>first+.092*sin(o*3+j*.512)+.043*cos(j*2.34+o);
    for(let j=0;j<5;j++){
      const s=.131*j,t=s+.131;
      const f=cut(j),g=cut(j+1),a=.008+.006*cos(s),b=a-.002;
      m.face(line(f,s),line(f+a,s),line(g+b,t),line(g,t),tint(tone,k===1?1.19:.66));
    }
  }
}
function escarpment(m){
  const levels=[-.028,.085,.108,.198,.219,.45,.488,.514,.56,.611,.649,.689,.704,.847,1];
  const offsets=[-.52,-.67,.85,1.52,.13,.77,-.18,1.43,1.2,1.16,2.08,1.24,1.98,.64,0];
  const palette=[0x4b483d,0x696354,0x847a64,0x59554b,0x74685c,0x60594c,0x514f43,
    0x958874,0xa49882,0x988d7c,0x766e62,0x665f52,0xbdb7a8,0xd1c8b7];
  const stations=cliffs.map(([x,z,h,b],i)=>levels.map((t,j)=>{
    const q=Math.min(1,Math.abs(x)*.19),k=Math.min(1,(1-t)*6)*q;
    const u=x+k*(.68*sin(j*1.43+i*.73)+.86*cos(i*2+t*5.21));
    const y=j?t*h+k*(1.52*sin(i*.927+2*t)+2.36*cos(i*.665+3.1*t)):-1.76;
    const v=z+(b-z)*Math.max(t,0)**3.81+offsets[j]+k*(.61*sin(i*2+j*.476)+.55*cos(i));
    return [u,y,v];
  }));
  const rows=m.near?levels.map((_,i)=>i):[0,4,7,12,14];
  for(let i=1;i<stations.length;i++){
    const p=stations[i-1],q=stations[i];
    for(let j=1;j<rows.length;j++){
      const k=rows[j-1],l=rows[j];
      const tone=tint(palette[k],.86+.07*cos(i*2)+.046*sin(k+i*7)+.11*cos(i*.862));
      rockFace(m,p[k],q[k],p[l],tone,17*i+k);
      rockFace(m,q[k],q[l],p[l],tint(tone,.997+.063*sin(i*k)),.72+17*i+k);
      if(m.near&&k>0&&((i+2*k)%4===1||k===6||k===11)){
        const low=([x,y,z])=>[x,y-.13,z+.024],high=([x,y,z])=>[x,y+.055,z+.037];
        m.face(low(p[k]),low(q[k]),high(q[k]),high(p[k]),tint(tone,.558));
      }
    }
    const cap=([x,h,z])=>[x,Math.abs(x)<=12?36.72:Math.min(36.71,h-.2),-34.4];
    const bury=([x])=>[x,-2,-34.4];
    const u=p.at(-1),v=q.at(-1);
    m.face(u,v,cap(v),cap(u),i>7&&i<15?0xa39c88:0x79805a);
    m.face(cap(u),cap(v),bury(v),bury(u),ash);
  }
  for(const nodes of [stations[0],stations.at(-1)]){
    const x=nodes.at(-1)[0];
    for(let j=1;j<rows.length;j++){
      const p=nodes[rows[j-1]],q=nodes[rows[j]];
      m.face(p,q,[x,q[1],-34.4],[x,p[1],-34.4],0x746c59);
    }
  }
  m.block([...cliffs.map(([x,z])=>[x,z+1.74]),[31,-31],[-42,-31]],36.8);
  // Small Pakyon basin and the solitary rock at the lip.
  slab(m,0,-22.38,14.4,24.76,35.97,36.91,0xb5aa93);
  m.ring(0,-14.02,4.03,4,36.91,4.03,4,37,0x507e70,20,0x416e63);
  m.rect(0,-14.02,7.09,7.19,38.1);
  crag(m,.48,-14.62,1.16,.88,36.82,.72,0xb6a88f,5);
  for(const s of sides){
    boulder(m,5.26*s,-10.46,2.87,1.55,36.74,1.62,0xaaa28f,3+s);
    m.rect(7.22*s,-21.75,.57,21.46,38.44);
  }
  for(const i of [1,2,4,5,6,14,15,16,18]){
    const [x,,h,z]=cliffs[i];
    tree(m,x,z-1.63,h-.65,6.96+1.56*sin(i),i,false,i%2===0);
  }
  if(!m.near)return;
  for(const i of [1,2,3,4,5,15,16,17,18]){
    const j=4+(i*7)%8,[x,y,z]=stations[i][j];
    crag(m,x,z-.24,1.93,1.48,y-.96,1.84,0x606048,i);
    bush(m,x,z,1.53,y+.05,0x425939,i);
    bush(m,x+1,z-.33,.98,y+.78,0x536b44,i+2);
  }
  // Dark, narrow mineral lines on the recessed faces below the pale rock.
  for(let i=3;i<17;i++){
    if(i>8&&i<12)continue;
    const a=stations[i],b=stations[i+1];
    const streak=(j,t)=>{
      const [x,y,z]=mix(a[j],b[j],t);
      return [x,y,z+.061];
    };
    for(let k=0;k<1+i%3;k++){
      const t=.16+.17*k+.084*sin(i+k),w=.009+.007*cos(i);
      const u=j=>t+.105*sin(j*2.67+i);
      for(let j=2+(i+k)%4;j<=6+i%3;j++)
        m.face(streak(j,u(j)),streak(j,u(j)+w),streak(j+1,u(j+1)+w),streak(j+1,u(j+1)),0x584d40);
    }
  }
}
// Fallen and projecting plates break the continuous face into the broad
// left overhang, the slanting fractures below it and the steep west flank.
function ledges(m){
  function plate(center,rim,c){
    const back=([x,y,z])=>[x,y+.18,z-4.63];
    for(let i=0;i<rim.length;i++){
      const a=rim[i],b=rim[(i+1)%rim.length];
      rockFace(m,a,b,center,tint(c,.93+.084*cos(i)),i+center[0]);
      m.face(a,b,back(b),back(a),tint(c,.646+.134*sin(i)));
    }
  }
  plate([-7.26,19.4,2.33],[[-11.9,22.2,-.4],[-9.62,23.1,1.5],[-4.34,22.1,.02],
    [-2.97,20.36,.65],[-4.56,18,.75],[-6.85,17.51,1.91],[-11.44,18.84,.43]],0xaba18b);
  plate([-8.55,14.5,.79],[[-10.01,18.22,1.35],[-4.64,17.1,.81],[-3.93,9.33,.64],
    [-9.21,7.48,1.84],[-11.94,12.3,.15]],0x857b69);
  plate([6.91,13.38,2.13],[[1.18,17.3,-.44],[4.76,19.82,.57],[7.28,19.1,1.67],
    [12.36,14.6,2.38],[12.9,9.01,3.15],[9.61,8.94,2.51],[3.81,12.17,1.05]],0x7b7366);
  plate([14.22,18.07,4.16],[[9.33,23.3,1.59],[15.4,25,2.86],[18.44,24.1,3.83],
    [20.1,15.76,6.55],[14.32,10.97,4.62],[10.67,12.6,2.41]],0x918678);
  for(let i=0;i<3;i++){
    const h=1.32*i,u=i*.77;
    plate([9.43-u,4.82+h,3.34],[[2.03+u,9.56+h,.69],[8.5-u,6.44+h,2.96],[13.96+2*u,2.91+h,4.61+.67*i],
      [13.41+u,1.34+h*.67,4.55],[9.33,4.15+h,3.26],[4.61-u,6.63+h,1.03]],0x796c59+i*0x080807);
  }
  plate([-18.4,12.7,3.21],[[-23,18.92,3.6],[-18.7,18.12,2.03],[-16.3,14.9,1.63],
    [-13.3,5.6,.86],[-18.1,4.2,1.37],[-21.6,8.11,2.64]],0x685d4f);
  plate([-21.2,6.04,4.41],[[-25.8,11.1,5.31],[-19.9,8.78,3.11],[-18.91,3.1,1.43],
    [-22.5,.52,3.1],[-26.45,1.83,5.44]],0x706753);
  crag(m,-39,16.01,7.82,14,-2,19,0x787861,4);
  crag(m,-41.4,9.38,8.47,10.54,8,19.44,0x686d54,7);
  crag(m,29.71,18.31,8.37,10.61,.07,19.15,0x7f7a66,2);
  m.rect(-38.9,18.5,9.25,18.52,17.4);
  m.rect(29.74,18.83,12,15.18,15.47);
  if(!m.near){
    for(const s of sides)for(let j=0;j<4;j++){
      const x=s*(s<0?32:24);
      crag(m,x,16-j*3.82,8.14,9.35,4.32+j*6.36,11.21,0x435d37,j);
    }
    return;
  }
  const crown=(x,y,z,r,i)=>{
    const c=[0x49613d,0x355437,0x42623b,0x455d33,0x546a40,0x3b533d][i%6];
    crag(m,x,z,r,r*.91,y,r*1.38,c,i,5);
  };
  // Plants cling to ledges and form a continuous canopy on each flank.
  for(let i=0;i<43;i++){
    const x=-40.1+1.67*i;
    if(Math.abs(x)<7&&i%2===0)continue;
    const t=cliffs.findIndex(q=>q[0]>x),p=cliffs[t-1]||cliffs[0],q=cliffs[t]||cliffs.at(-1);
    const h=p[2]+(q[2]-p[2])*(x-p[0])/(q[0]-p[0]||1);
    crown(x,h-.92,p[3]-4-9.5*(i%3)+1.2*cos(i),4.24+1.13*sin(i),i);
  }
  for(const s of sides)for(let j=0;j<6;j++)for(let i=0;i<4;i++){
    const x=s*((s<0?31.54:22.45)+2.72*i+.77*sin(j*1.26));
    const y=1.32+j*4.39+1.64*sin(i+3*j);
    const z=(s===1?17.2:15.45)+i*1.72-j*1.94+1.27*cos(i*3+j);
    crown(x,y,z,4.04+.83*cos(i+j*.55),i+j);
  }
  for(let i=0;i<24;i++){
    const x=-26+i*.52,y=20+.411*i,z=3.71-3.5*i/24;
    crown(x,y+2.78*sin(i),z+1.47*cos(i),1.09+.46*cos(i*.85),i);
  }
}
function spout(m){
  const [l,t,r,b]=art.water;
  m.jet=[TEX.dorm,l,t,r-l,b-t];
  // x, elevation, z, half-width, half-thickness. Flow hugs the upper
  // rock, then breaks clear of the overhang and spreads towards impact.
  const sections=[[0,37,-10.42,1.17,.052],[0,36.96,-9.48,.977,.117],
    [-.155,35.3,-7.66,.819,.135],[-.54,31.42,-4.33,.71,.163],
    [-.86,28.34,-1.51,.649,.173],[-1.19,26.08,-.26,.633,.233],
    [-1.41,24.74,.65,.54,.342],[-1.74,19.31,2.22,.59,.442],
    [-1.98,15.4,3.17,.74,.603],[-2.31,9.23,4.22,1.05,.762],
    [-2.61,4.84,4.97,1.429,.964],[-2.81,1.59,5.34,1.827,1.02],[-3,.014,5.57,2.07,1.21]];
  const n=m.near?12:6;
  function at(i,j){
    const [x,y,z,w,d]=sections[i],a=TAU*j/n;
    const r=1+.125*sin(i*1.9+3*a);
    return [x+r*w*cos(a),y+(i===0?-.04*sin(a):0),z+r*d*sin(a)];
  }
  for(let i=1;i<sections.length;i++)for(let j=0;j<n;j++){
    const p=at(i,j),q=at(i,j+1),v=at(i-1,j+1),u=at(i-1,j);
    if(m.near)patch(m,p,q,v,u,'water',tint(0xfdfdfb,.93+.087*sin(i+j*1.616)));
    else m.face(p,q,v,u,0xe5efed);
  }
  if(!m.near)return;
  for(let i=0;i<24;i++){
    const k=2+i%7,j=9+i%4,a=TAU*i/24,w=.022+.028*(i%3);
    const face=(n,t)=>{
      const [x,y,z,r,d]=sections[n],f=1.08+.14*sin(i*1.53)+.23*(n-k)/(j-k);
      return [x+r*f*cos(a)+t,y,z+d*f*sin(a)];
    };
    for(let v=k;v<j;v++)m.face(face(v,w),face(v,-w),face(v+1,-w),face(v+1,w),i%2?0xefefeb:0xbdced0);
  }
  // Thin impact fans and short, detached droplets. No transparent planes.
  for(let i=0;i<74;i++){
    const a=TAU*i/74,s=sin(a),c=cos(a);
    const at=(r,h,t)=>[-3+1.38*r*c+t*s,h,5.57+r*s-t*c];
    const u=1.24+.38*sin(i*2.82),h=.37+.6*sin(i*4.61)**2;
    m.tri(at(u,.024,-.195),at(u,.024,.195),at(u+.47,h,0),i%3?0xe9f1ef:0xc2dcdb);
    if(i%4!==1){
      const y=h+.19+.72*cos(i)**2,r=u+.68+.41*sin(i);
      m.tri(at(r,y,-.064),at(r,y,.064),at(r+.118,y+.161,0),0xf0f8f0);
    }
  }
}
// Golden shallows to the east, a dark pool under the cliff and jade
// green around the fall. The lower pool is about forty metres across.
function pool(m){
  const n=m.near?44:20,X=-2,Z=20.94;
  const edge=i=>{
    const a=TAU*i/n,k=1+.032*sin(3*a)+.034*cos(5*a)+.016*sin(11*a);
    return [X+20.61*cos(a)*k,Z+20.0*sin(a)*k];
  };
  const ring=(i,r,h)=>{
    const [x,z]=edge(i);
    return [X+(x-X)*r,h,Z+(z-Z)*r];
  };
  // Keep the ripple pattern continuous along the rings of the pool.
  const glints=([x,,z])=>[((219+1.32*(x-X))/256-.009)/.982,1-((153+.82*(z-Z))/256-.009)/.982];
  const surface=(a,b,c,color)=>{
    if(!m.near)return m.tri(a,b,c,color);
    m.tri(a,b,c,tint(color,1.13),TEX.dorm,[glints(a),glints(b),glints(c)]);
  };
  const intervals=m.near?[0,.32,.59,.82,.918,.968,1,1.135]:[0,.77,1,1.135];
  const outline=[];
  for(let i=0;i<n;i++){
    outline.push(edge(i));
    const a=TAU*(i+.5)/n,east=cos(a)<-.38;
    const gradient=east?[0x396653,0x566e52,0x787950,0x868357,0xa09369,0xaa9d77,0xb5a885]:
      [0x346551,0x345e4a,0x355843,0x47644a,0x607153,0x788064,0xa7987b];
    for(let j=1;j<intervals.length;j++){
      const r=intervals[j-1],s=intervals[j],h=s>1 ? .11 : 0;
      const colour=tint(gradient[m.near?j-1:[0,3,6][j-1]],.993+.028*sin(i*1.61+3*j));
      const p=ring(i,r,0),q=ring(i+1,r,0),u=ring(i+1,s,h),v=ring(i,s,h);
      if(r>0)surface(p,q,v,colour);
      surface(q,u,v,colour);
    }
  }
  m.block(outline,2.01);
  // Bow waves around the white impact patch.
  const loops=m.near?8:2;
  for(let k=0;k<loops;k++){
    const p=(i,j)=>{
      const a=TAU*i/n,r=1.34+.069*sin(11*a)+.62*k+j*(k ? .16 : .38);
      return [-3+r*1.67*cos(a),.047,5.57+r*sin(a)];
    };
    for(let i=0;i<n;i++){
      if(k&&sin(i*2.62+k)<-.82+.258*k)continue;
      if(!k)m.tri([-3,.047,5.57],p(i,0),p(i+1,0),0xdef3ee);
      m.face(p(i,0),p(i+1,0),p(i+1,1),p(i,1),k?0x8db7a0:0xc5e0d9);
    }
  }
  if(!m.near)return;
  for(let i=0;i<222;i++){
    const a=2.4*i,r=Math.sqrt(i/222)*.983;
    const x=X+19.7*r*cos(a),z=Z+18.6*r*sin(a),s=.075+.376*cos(i*4.9)**2;
    m.tri([x-s,.027,z],[x+s,.027,z+.024],[x+.05,.027,z+.094],i%6?0x87a288:0xd2d5b6);
  }
}


// Gallery visible on the east bank. The steel span reaches an isolated
// granite outcrop. Its deck height also clears the water's collision rim.
function gallery(m){
  const y=2.61,blue=0x365456;
  crag(m,-19.42,14.83,4.25,3.42,-.24,2.98,0x938979,3,8);
  slab(m,-19.69,14.97,4.28,2.94,1.87,y,0xafa99d);
  m.rect(-19.7,14.92,5.38,4.36,2.48);
  slab(m,-32,17.76,2.44,7.42,-.42,y,0xa79d8b);
  steps(m,-32,21.47,2.27,6.07,-.062,y,15);
  m.box(-26.305,15,8.95,1.72,2.39,y,blue,0,1,1,0x8d948d);
  m.tread(-26.305,15,8.95,1.72,y);
  if(!m.near)return;
  for(const s of sides){
    const z=15+s*.77;
    m.rect(-26.305,z,8.96,.103,3.58);
    m.beam([-30.86,3.59,z],[-21.77,3.59,z],.085,0x517867);
    m.beam([-30.86,2.93,z],[-21.77,2.93,z],.051,blue);
    for(let i=0;i<=12;i++)m.beam([-30.79+i*.74,y,z],[-30.79+i*.74,3.59,z],.057,blue);
    const bow=t=>[-30.83+t*9,1.64+2.63*t*(1-t),z];
    for(let i=0;i<6;i++)m.beam(bow(i/6),bow((i+1)/6),.122,blue);
  }
}
function verseRock(m){
  // Two lines of Li Bai's poem, traditionally attributed here to a
  // sixteenth-century calligrapher. The exact cut and letter forms vary.
  m.frame(17.61,21.42,-.39,()=>{
    crag(m,-.71,-1.04,3.13,1.98,-.35,2.57,0xa59c8d,2,7);
    m.rect(0,0,5.26,4.55,2.16);
    const cut=(x,y)=>[x,y,2.3-.624*y];
    const p=cut(-1.17,.17),q=cut(1.18,.29),u=cut(-1.04,1.88),v=cut(1.14,1.81);
    m.face(p,q,v,u,0xaaa18e);
    m.face(p,u,[-1.34,1.37,-1.44],[-1.85,-.14,1.16],0x998e78);
    m.face(q,v,[1.82,1.22,-.95],[2.04,-.24,1.61],0x837865);
    m.face(u,v,[1.82,1.22,-.95],[-1.34,1.37,-1.44],0xb8ac98);
    m.face(p,q,[2.04,-.24,1.61],[-1.85,-.14,1.16],0x786d5b);
    if(m.near)patch(m,[-.29,.36,2.13],[.33,.36,2.13],[.33,1.7,1.295],[-.29,1.7,1.295],'poem');
  });
}
function pomsa(m){
  // A second, narrow flight joins the gate landing at local (52, 67).
  m.frame(35.7,49.73,PI/2,()=>steps(m,0,0,2.72,20.2,.077,9.28,50,5.27));
  slab(m,40.9,42.34,10.4,8.82,3.1,9.28,0xb5ad92);
  slab(m,38.85,49.675,6.3,5.85,3.1,9.28,0xb5ad92);
  m.frame(39.56,62.7,PI,()=>steps(m,0,0,2.77,10.1,9.28,11.7,14,4.34));
  slab(m,45.5,66.2,15.6,7,6.3,11.7,earth);
  m.frame(40.91,42.77,-.33,()=>{
    slab(m,0,0,6.96,4.91,9.28,9.45,0xc3b999);
    m.box(0,0,6.22,4.16,9.45,9.62,timber);
    m.tread(0,0,6.22,4.16,9.62);
    for(const s of sides){
      for(const x of [-2.83,0,2.83])post(m,x,s*1.79,9.62,2.81,false,true);
      if(m.near){
        m.box(s*2.78,0,.36,2.86,9.66,10.02,timber);
        m.rect(s*2.78,0,.36,2.86,10.2);
      }
    }
    lintel(m,5.66,3.58,12.58,2);
    roof(m,8.16,6.42,12.86,2.11,'pavilion');
  });
  for(const s of sides)for(let i=0;i<6;i++){
    const t=(i+.45)/6;
    bush(m,15.5+t*20.2,49.73+s*1.97,1.23,t*9.21-.34,0x58693e,2+i+s);
    if(m.near)crag(m,15.5+t*20.2,49.73+s*2.12,2.53,1.28,t*9.21-4.91,5.11,0x928a75,i);
  }
  tree(m,36.92,46.51,9.23,8.7,4,false,true);
  tree(m,45.55,39.32,9.22,9.71,5);
  tree(m,46.2,64,11.4,9.82,2);
}
export function pakyon(m){
  slab(m,-7.24,25.15,59.93,57.1,-.82,-.062,0xb2a484);
  slab(m,-5.45,48.24,48.15,11.04,-.061,.077,0xc0ad90);
  escarpment(m);
  ledges(m);
  pool(m);
  spout(m);
  gallery(m);
  verseRock(m);
  pomsa(m);
  for(const [x,z,h,k] of [[-35.1,27.7,10,3],[-33.79,31,8.3,5],[-28.4,6.8,10,2],
    [-25.5,7.83,9.7,4],[21.72,13.34,9.21,1],[21.94,29.61,8.47,7],
    [20.62,33.48,10.4,2],[20.22,42.28,9.41,5],[-32.26,45.78,8.55,8],
    [-23.8,48.21,9.11,3],[-19.72,51.28,7.3,5]])tree(m,x,z,-.075,h,k);
  for(const [x,z,w,d,h] of [[-26,11,2.21,1.78,1.54],[-23,33,1.77,1.87,1.36],
    [-17,37.5,2.1,1.46,1.14],[14,32,2.8,1.69,1.34],[18,16,2.38,1.44,1.08],
    [18.8,35.1,1.7,1.34,.91]])boulder(m,x,z,w,d,-.12,h,0x8f8571,Math.round(d*9));
  for(let i=0;i<19;i++){
    const x=i%2?20.77:-35.51,z=13+i*1.68;
    if(i%2===0||i<5||i>9)bush(m,x,z,1.43+.46*sin(i),-.11,0x46613f,i);
  }
}
