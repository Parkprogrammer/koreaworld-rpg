// Surviving stonework in Kaesong. The Kaesong nomination, map 6 and
// figures 3 to 10, gives survey dimensions, surviving footings and breaks
// in the walls. The missing timber halls are intentionally left open.
import { PI, TAU, sin, cos, DEG, TEX, tint } from './model-kit.mjs';

const grey=0xbeb59d,limestone=0xd5cab4,moss=0x73884b,clay=0x997e61;
const sides=[-1,1],quarter=PI/2;
const list=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const variation=(x,z)=>.5+.5*sin(x*41.543+z*27.197);

const grain=(x,z)=>{
  const value=sin(x*12.9898+z*78.233)*43758.5453;
  return value-Math.floor(value);
};

// Individual plinths have a darker, buried foot and a worn crown.
// The standing area is inset from the chipped and rounded corners.
function block(m,x,z,w,d,y,top,c,cut=.082,foot=false) {
  if(!m.near){
    m.box(x,z,w,d,y,top,c);
    return;
  }
  const a=x-w/2,b=x+w/2,p=z-d/2,q=z+d/2;
  const l=i=>cut*(.74+.72*variation(x+i,z));
  const pts=[[a+l(0),q],[b-l(1),q],[b,q-l(2)],[b,p+l(3)],
    [b-l(4),p],[a+l(5),p],[a,p+l(6)],[a,q-l(7)]];
  const point=(i,h,k=1)=>[x+(pts[i][0]-x)*k,h,z+(pts[i][1]-z)*k];
  const worn=foot&&w>.978&&d>.738;
  const rim=i=>point(i,top,worn?.855+.079*variation(i,x):1);
  const edge=i=>point(i,worn?top-.041-.031*variation(z,i):top);
  const core=[x,top,z];
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    if(worn){
      m.face(edge(i),edge(j),rim(j),rim(i),tint(c,.904+.141*variation(z,i)));
      shadeFace(m,[rim(i),tint(c,.854+.184*variation(x,i))],[rim(j),tint(c,.854+.184*variation(x,j))],[core,tint(c,1.05)]);
    }else m.tri(rim(i),rim(j),core,c);
    m.face(point(i,y),point(j,y),edge(j),edge(i),tint(c,worn?.727+.091*variation(i,x):i%2?1.035:.93));
    if(y>2&&!foot)m.tri(point(j,y),point(i,y),[x,y,z],tint(c,.79));
  }
  if(foot){
    const trim=1.38*cut+(worn?.071:0);
    m.tread(x,z,w-trim,d-trim,top);
  }
}

function blend(a,b,t) {
  t=Math.min(1,Math.max(0,t));
  const channel=i=>Math.round(((a>>i)&255)*(1-t)+((b>>i)&255)*t);
  return channel(16)<<16|channel(8)<<8|channel(0);
}

function shadeFace(m,...points) {
  for(const [p,c]of points)m.vertex(p,c,0,[.5,.5]);
}

// A continuous field of vertex colours leaves no patches above the
// grass. Border vertices remain on the apron and stair edges.
function meadow(m,x,z,w,d,h,scale,shade,slope=0) {
  const nx=Math.ceil(w/scale),nz=Math.ceil(d/scale);
  const vertex=(i,j)=>{
    const a=grain(i+x,j+z),b=grain(j+1.77,i+.43);
    const u=w*((i+(i&&i<nx?.47*(a-.5):0))/nx-.5);
    const v=d*((j+(j&&j<nz?.47*(b-.5):0))/nz-.5);
    return [[x+u,h+slope*v,z+v],shade(x+u,z+v,a,b)];
  };
  let row=list(nx+1,i=>vertex(i,0));
  for(let j=0;j<nz;j++){
    const next=list(nx+1,i=>vertex(i,j+1));
    for(let i=0;i<nx;i++){
      const a=row[i],b=row[i+1],c=next[i+1],e=next[i];
      if(variation(i,j)<.5){shadeFace(m,a,e,c);shadeFace(m,a,c,b);}
      else {shadeFace(m,a,e,b);shadeFace(m,b,e,c);}
    }
    row=next;
  }
}

function lawn(m,x,z,w,d,h,c,depth=2,field) {
  if(!m.near||!field)m.box(x,z,w,d,h-depth,h,0xa99c87,m.near?TEX.stone:0,2.42,.53,c);
  else{
    for(const s of sides){
      const f=z+s*d*.5,g=x+s*w*.5;
      const edge=(a,b,u,v,n)=>m.wall([a,h-depth,b],[u,h-depth,v],[a,h,b],[u,h,v],0xa99c87,TEX.stone,n/2.42,depth/.53);
      edge(x-w*.5,f,x+w*.5,f,w);
      edge(g,z-d*.5,g,z+d*.5,d);
    }
    meadow(m,x,z,w,d,h,...field);
  }
  m.tread(x,z,w,d,h);
}

function tuft(m,x,z,y) {
  for(let i=0;i<5;i++){
    const a=i*2.39+x,v=variation(i+z,x);
    const u=x+v*.13*cos(a),w=z+v*.14*sin(a);
    const dx=.042*cos(a),dz=.042*sin(a);
    m.tri([u-dx,y,w-dz],[u+dx,y,w+dz],[u+2*dz,y+.084+.113*v,w-2*dx],
      tint(i%2?0x60732e:0x909a4b,.935+.173*v));
  }
}

// The survey distinguishes larger round column seats from rectangular
// stones. Some rows have no central stones, some stop at a surviving corner.
function seat(m,x,z,h,w=1.04,round=false) {
  const k=variation(x,z),d=w*(.88+.18*k),t=h+.108+.065*k;
  if(!m.near){
    if(w>1.06){
      const cap=(a,b)=>[x+a*w,t,z+b*d];
      m.face(cap(-.5,-.5),cap(.5,-.5),cap(.5,.5),cap(-.5,.5),0xbab8ad);
    }
    return;
  }
  const tinting=blend(0xada590,0xabaeae,grain(x,z));
  const c=tint(tinting,.847+.219*k);
  block(m,x,z,w,d,h,t,c,w*(.079+.065*k),true);
  if(k>.716)tuft(m,x+w*.347,z+d*.532,h);
  if(round){
    const r=w*(.247+.032*grain(x,z)),head=t+.054;
    // The surviving shallow circular boss is integral with its square
    // footing. Vary the worn lip and keep a level seat across the centre.
    const v=(i,outer)=>{
      const a=i*TAU/12;
      const radius=r*(.968+.061*grain(i%12+x,z))-(outer?0:.038);
      return [x+radius*cos(a),outer?t:head,z+radius*sin(a)];
    };
    for(let i=0;i<12;i++){
      const a=v(i,false),b=v(i+1,false);
      m.face(v(i,true),v(i+1,true),b,a,tint(c,.751+.136*grain(i,x)));
      shadeFace(m,[a,c],[b,c],[[x,head,z],tint(c,.828+.179*k)]);
    }
  }
}

// Shallow strips end below the stone seats. Stagger the perpendicular
// joints by one mesh increment and omit the buried underside.
function sill(m,x,z,w,d,y,colour=grey) {
  const t=y+(w>d?.081:.058);
  const corners=[[x-w*.5,t,z+d*.5],[x+w*.5,t,z+d*.5],
    [x+w*.5,t,z-d*.5],[x-w*.5,t,z-d*.5]];
  if(m.near)for(let i=0;i<4;i++){
    const a=corners[i],b=corners[(i+1)%4];
    m.wall([a[0],y,a[2]],[b[0],y,b[2]],a,b,colour,TEX.stone,(i%2?d:w)/1.43);
  }
  m.face(...corners,tint(colour,1.018));
}

// A stair is drawn from the highest landing toward local +Z. Its walking
// strip includes the shallow kerbs, so a wheel or foot cannot slip down
// between the outside of a flight and the earth on the other side.
function stairs(m,x,z,w,run,num,top,bottom,grand=false) {
  const l=x-w/2,r=x+w/2,h=(top-bottom)/num,d=run/num;
  const kerb=grand?.36:.21;
  if(!m.near){
    m.face([l,bottom,z+run],[r,bottom,z+run],[r,top,z],[l,top,z],0xb9b4aa);
  }else for(let i=0;i<num;i++){
    const f=z+d*(i+1),y=top-i*h;
    const n=grand?(i%3===0?5:4):Math.max(1,Math.floor(w/1.48));
    // Use the same profiles on both sides of each joint. The service
    // surface stays level behind the worn nose of the granite slab.
    const profile=(u,k)=>{
      const lip=grand?.028+.049*k:.031;
      return [[u,y,f-d],[u,y,f-lip],[u,y-(grand?.031+.039*k:.019),f],[u,y-h,f]];
    };
    let a=profile(l,variation(x,i));
    const edge=(b,c,grout)=>{
      for(let j=0;j<3;j++){
        const tone=grout?0x817a6d:j===1?tint(c,1.076):j?tint(c,.862):c;
        m.face(a[j],b[j],b[j+1],a[j+1],tone);
      }
      a=b;
    };
    for(let j=0;j<n;j++){
      const k=variation(j+i,x+2.32*i),warm=variation(j+x,i);
      const c=tint(blend(0xb8b5ab,0xc7bdaa,warm),.875+.167*k);
      const b=j===n-1?r:l+w*(j+1)/n+(k-.5)*.71;
      const ridge=variation(j+x,i*1.104);
      if(j===n-1)edge(profile(b,ridge),c);
      else{
        edge(profile(b-.031,ridge),c);
        edge(profile(b,ridge),c,true);
      }
    }
    if(grand){
      // Keep the 33 measured risers over 7.8 m. A foot straddling the
      // rounded nose meets the worn lip before it lands on the flat slab.
      const toe=.17;
      m.tread(x,f-(d+toe)/2,w+kerb*2,d-toe,y);
      m.tread(x,f-toe/2,w+kerb*2,toe,y-.04);
    } else m.tread(x,f-d/2,w+kerb*2,d,y);
    if(grand&&variation(x,i+3.18)>.726){
      const a=i%2?r-.172:l+.172;
      tuft(m,a,f-d*.73,y);
    }
  }
  for(const s of sides){
    const a=x+s*w/2,b=a+s*kerb;
    const n=grand&&m.near?5:1;
    const at=(u,f,k=0)=>[u,top+(bottom-top)*f+k,z+run*f];
    const base=(u,f)=>[u,bottom-.36,z+run*f];
    const cap=grand?.129:h*.5;
    for(let i=0;i<n;i++){
      const p=i/n,q=(i+1)/n,c=tint(limestone,.858+.16*variation(i,b));
      const g=s*(m.near&&grand?.043:0);
      m.face(at(a+g,p,cap),at(a+g,q,cap),at(b-g,q,cap),at(b-g,p,cap),c);
      for(const u of [a,b]){
        const inner=u===a?u+g:u-g;
        if(g)m.face(at(inner,p,cap),at(inner,q,cap),at(u,q,.109),at(u,p,.109),tint(c,1.081));
        const corner=g?.109:cap;
        m.face(at(u,p,corner),at(u,q,corner),at(u,q,-.24),at(u,p,-.24),tint(c,.916));
        if(u===b)m.wall(base(u,p),base(u,q),at(u,p,-.24),at(u,q,-.24),grey,m.near?TEX.stone:0,2,Math.max(1,(top-bottom)*(1-q)/.39));
      }
    }
    for(const f of [0,1])m.face(base(a,f),base(b,f),at(b,f,cap),at(a,f,cap),grey);
  }
}

// Tight horizontal masonry, with staggered courses and darker recessed
// joints. The back and front walls stop against the outside of the kerbs.
function facing(m,x,z,w,y,h) {
  const t=h-y,rows=Math.max(1,Math.round(t/.357));
  const edge=(a,b,v)=>[a,b,z+v];
  m.face(edge(x-w/2,y,0),edge(x+w/2,y,0),edge(x+w/2,h,0),edge(x-w/2,h,0),m.near?0x686152:grey);
  if(!m.near)return;
  for(let i=0;i<rows;i++){
    const n=Math.max(2,Math.round(w/1.28)+(i%3)-1);
    let l=x-w/2;
    for(let j=0;j<n;j++){
      const k=variation(i+x,j+z),u=y+t*i/rows+.012,v=y+t*(i+1)/rows-.02;
      const b=j===n-1?x+w/2:x-w/2+w*(j+1)/n+(k-.5)*.48;
      const f=.033+.053*k,c=tint(0xaea99c,.836+.198*k);
      const a=edge(l+.019,u,f),d=edge(b-.016,u,f),e=edge(b-.039,v,f),g=edge(l+.04,v,f);
      m.face(a,d,e,g,c);
      m.face(g,e,edge(b-.018,v+.021,0),edge(l+.013,v+.021,0),tint(c,1.21));
      m.face(a,g,edge(l+.013,v+.021,0),edge(l+.01,u,0),tint(c,.825));
      if(k>.71)m.tri(edge(l+.019,u,f+.024),edge(l+.18,u,f+.024),edge(l+.11,u+.093,f+.024),tint(moss,.816));
      l=b;
    }
  }
}

function bank(m,a,b,z,d,h,t) {
  if(!m.near)m.face([a,t,z+d],[b,t,z+d],[b,h,z],[a,h,z],moss);
  else{
    const shade=(x,v,u,k)=>{
      const margin=Math.min(x-a,b-x,v-z,z+d-v);
      const wear=.11*cos(x*.976+v*.44)+.12*sin(x*1.21-v*.784)+.54*u+.42*k;
      const tone=blend(0x667b3c,0x988c50,wear-.16);
      return tint(tone,(margin<.31?.846:.965)+k*.101);
    };
    meadow(m,(a+b)*.5,z+d*.5,b-a,d,(h+t)*.5,.727,shade,(t-h)/d);
    for(let i=0;i<83;i++){
      const u=variation(i*1.77,a),v=variation(3.17*i,b);
      const x=a+.18+(b-a-.36)*u,f=.031+.939*v;
      tuft(m,x,z+d*f,h+(t-h)*f-.017);
    }
  }
  for(const x of [a,b])m.tri([x,h,z],[x,t,z+d],[x,t,z],0x807555);
  const n=Math.ceil((h-t)/.157);
  for(let i=0;i<n;i++)m.tread((a+b)/2,z+(i+.5)*d/n,b-a,d/n,h+(t-h)*(i+.5)/n);
}

function crown(m,x,z,y,r,h,phase,c) {
  const n=m.near?6:5;
  const rim=(i,level)=>{
    const a=phase+TAU*(i+.19*level)/n,k=variation(i%n+level,phase);
    const t=r*(.84+.318*k)*(1-.27*level);
    return [x+t*cos(a),y+h*(.21+level*.485+.21*k),z+t*.96*sin(a)];
  };
  for(let i=0;i<n;i++){
    const a=rim(i,0),b=rim(i+1,0),top=[x+r*.16*cos(phase),y+h,z];
    m.tri(a,b,[x,y,z],tint(c,.704));
    if(!m.near)m.tri(b,a,top,c);
    else{
      const d=rim(i+1,1),e=rim(i,1);
      m.face(b,a,e,d,tint(c,.924+.17*variation(phase,i)));
      m.tri(d,e,top,tint(c,1.08));
    }
  }
}

function tallTree(m,x,z,y,h,phase,fir=false) {
  const tx=x+.48*sin(phase),tz=z+.32*cos(phase);
  const tinting=grain(x,z),c=fir?0x37563b:blend(0x677b35,0x47653e,tinting);
  const bark=fir?0x644d37:0x5b503f;
  const leaf=(...params)=>{
    if(fir)crown(m,...params);
    else m.foliage(()=>crown(m,...params));
  };
  m.rect(x,z,.48,.48,y+h*.6);
  if(!m.near){
    m.beam([x,y,z],[tx,y+h*.884,tz],.43,bark,4);
    if(!fir)for(const s of sides)m.beam([x,y+h*.253,z],[tx+s*h*.207,y+h*.59,tz],.153,bark);
    leaf(tx,tz,y+.316*h,h*(fir?.248:.373),.684*h,phase,c);
    return;
  }
  // A flared foot, a leaning trunk and smaller forks carry the uneven
  // crown. Deciduous foliage follows the game's seasonal draw range.
  const fork=[x+.133*sin(phase),y+h*.321,z+.096*cos(phase)];
  m.ring(x,z,.343,.341,y-.059,.22,.216,y+.91,bark,7,null);
  m.beam([x,y+.27,z],fork,fir?.326:.403,bark,6);
  m.beam(fork,[tx,y+h*.904,tz],fir?.213:.247,tint(bark,1.15),5);
  for(let i=0;i<5;i++){
    const a=phase+i*2.39,k=.5+grain(i,x)*.37;
    m.beam([x,y+.275,z],[x+k*cos(a),y-.073,z+k*sin(a)],.135,bark);
  }
  for(let j=0;j<9;j++){
    const a=phase+j*2.394,f=.294+.054*j,dy=y+f*h;
    const px=x+f*(tx-x)/.88,pz=z+f*(tz-z)/.88;
    const d=h*(fir?.197-.017*j:.257-.012*j);
    const u=px+d*cos(a),v=pz+d*sin(a);
    const r=h*(fir?.159-.011*j:.185-.007*j);
    const col=tint(c,.794+.283*grain(u,v));
    const mid=[px+(u-px)*.48,dy+h*.098,pz+(v-pz)*.48];
    m.beam([px,dy,pz],mid,.182-.013*j,tint(bark,1.036));
    m.beam(mid,[u,dy+h*.216,v],.095,bark);
    leaf(u,v,dy+h*.147,r,h*(fir?.15:.213),a,col);
    if(fir)leaf(px,pz,dy+h*.126,r*1.38,h*.169,a+.31,col);
    else{
      const b=a+.97,k=d*.731;
      const outer=[px+k*cos(b),dy+h*.237,pz+k*sin(b)];
      m.beam(mid,outer,.074,bark);
      const tip=[u+r*.533*cos(a),dy+h*.192,v+r*.545*sin(a)];
      m.beam([u,dy+h*.216,v],tip,.058,tint(bark,1.19),3);
      m.beam(outer,[outer[0]+cos(b)*.711,outer[1]+.646,outer[2]+sin(b)*.711],.047,bark,3);
      leaf(outer[0],outer[2],dy+h*.183,r*.817,h*.193,b,tint(col,1.09));
    }
  }
  leaf(tx,tz,y+h*.742,h*(fir?.096:.183),h*.258,phase,tint(c,1.13));
}

// The palace panel stands on a waisted pedestal. The observatory panel
// sits on a long stone foot. The abbreviated site names and inventory
// numbers are modelled. Rows suggest the longer text.
function heading(m,x,y,star) {
  // A two centimetre stroke is one unit in the stored mesh.
  const glyphs={
    man:['11110010','10010010','10010011','10010010','11110010','00000000','01000000','01000000','01111111'],
    wol:['01100010','10010010','01101110','11111010','00100010','00000000','01111110','00000010','01111110','01000000','01111110'],
    dae:['00000000','11110101','10000101','10000101','10000111','10000101','10000101','11110101','00000101'],
    chom:['01100010','00000010','11110110','01100010','10010010','00000000','01111110','01000010','01111110'],
    song:['01000010','01000010','10101110','10010010','00000010','00111000','01000100','01000100','00111000']
  };
  const letters=star?['chom','song','dae']:['man','wol','dae'];
  const mark=(rows,l,z,h,col)=>{
    const x0=Math.round(l*50)/50,y0=Math.round(h*50)/50;
    rows.forEach((row,j)=>{
      const v=y0-j*.02;
      for(const group of row.matchAll(/1+/g)){
        const a=x0+group.index*.02,b=a+group[0].length*.02;
        m.face([a,v,z],[b,v,z],[b,v+.02,z],[a,v+.02,z],col);
      }
    });
  };
  const red=0x90463d;
  letters.forEach((letter,i)=>{
    const rows=glyphs[letter];
    mark(rows,x+(i-1)*.32-.08,.157,y+(star?1.32:1.69)-(11-rows.length)*.01,0x253858);
    mark(rows,-.08,.144,y+.829-i*.239,red);
  });
  const number=star?
    ['1011101','1000101','1011101','1000101','1011101']:
    ['101110111','100010001','101110111','101000100','101110111'];
  mark(number,star?-.07:-.09,.144,y+1.042,red);
}

function markers(m,y,star=false) {
  const board=star?1.84:-2.47,tablet=star?-1.8:2.09;
  const pale=0xd0cfc5,dark=0x4e534e,ink=0xb5aa89;
  const slab=(x,w,d,b,t,c=pale)=>m.box(x,0,w,d,y+b,y+t,c);
  const panel=(x,t,w,h,z,c)=>{
    const l=x-w*.5,r=x+w*.5,b=y+t;
    m.face([l,b,z],[r,b,z],[r,b+h,z],[l,b+h,z],c);
  };
  // Keep a separate footprint for each stone and leave both gaps open.
  m.rect(board,0,1.6,.37,y+(star?1.43:1.74));
  m.rect(0,0,.24,.24,y+1.32);
  m.rect(tablet,0,1.24,.4,y+2.16);
  if(!m.near){
    slab(board,1.44,.27,star?0:.84,star?1.43:1.74);
    if(!star)slab(board,.62,.34,0,.84);
    slab(0,.24,.24,0,1.32);
    slab(tablet,1.24,.4,0,2.16);
    panel(tablet,.72,.94,1.13,.23,dark);
    return;
  }
  if(star){
    slab(board,1.91,.56,0,.19,grey);
    slab(board,1.5,.24,.19,1.43);
  }else{
    slab(board,1.96,.68,0,.08);
    slab(board,1.7,.52,.08,.16,grey);
    const level=(w,h)=>[[board-w,y+h,.18],[board+w,y+h,.18],[board+w,y+h,-.18],[board-w,y+h,-.18]];
    for(const [a,b]of [[level(.44,.16),level(.24,.49)],[level(.24,.49),level(.44,.8)]]){
      for(let i=0;i<4;i++){
        const j=(i+1)%4;
        m.face(a[i],a[j],b[j],b[i],pale);
      }
    }
    const diamond=[[0,.36],[.13,.49],[0,.62],[-.13,.49]];
    for(let i=0;i<4;i++){
      const p=(j,k)=>[board+diamond[j][0]*k,y+.49+(diamond[j][1]-.49)*k,.218];
      const j=(i+1)%4;
      m.face(p(i,1),p(j,1),p(j,.74),p(i,.74),0x817b70);
    }
    slab(board,1.59,.44,.8,.94,0xe1ddd4);
    slab(board,1.4,.24,.94,1.74);
  }
  heading(m,board,y,star);
  const count=star?9:6;
  for(let i=0;i<count;i++){
    const b=(star?1.03:1.44)-i*.077;
    panel(board-.419,b,.334,.023,.155,i===0?0x97473e:0x68717a);
    panel(board+.164,b,.79-.156*variation(i,board),.023,.155,0x6d7781);
  }
  slab(0,.58,.51,0,.083);
  slab(0,.36,.33,.083,.166,grey);
  slab(0,.225,.221,.166,1.25);
  m.ring(0,0,.161,.161,y+1.25,.046,.046,y+1.32,pale,4,limestone,PI/4);
  for(const x of [-.043,.043])panel(x,1.137,.048,.043,.14,0x9f4f49);
  slab(tablet,1.24,.4,0,2);
  slab(tablet,.88,.31,2,2.1,0xb2ad9f);
  slab(tablet,1.47,.55,2.1,2.17);
  panel(tablet,.736,.94,1.14,.225,0x333f40);
  panel(tablet,.14,.94,.37,.225,0xb7b5ab);
  panel(tablet,.161,.888,.322,.25,pale);
  for(const v of [1.03,.955,.88,1.21,1.14])panel(tablet,v,.69+.12*sin(v*59),.022,.251,ink);
  // Two small gold motifs on the dark inset, following the 2021 photograph.
  const a=tablet-.205,b=tablet+.192;
  for(let i=-2;i<=2;i++)panel(a+i*.061,1.51,.025,.143,.25,ink);
  for(const v of [1.46,1.68])panel(a,v,.322,.024,.25,ink);
  m.tri([a-.16,y+1.717,.25],[a+.16,y+1.717,.25],[a,y+1.782,.25],ink);
  for(const [n,r]of [[10,.151],[4,.098]]){
    const p=(i,u)=>[b+u*cos(TAU*i/n),y+1.598+u*sin(TAU*i/n),.25];
    for(let i=0;i<n;i++)m.face(p(i,r),p(i+1,r),p(i+1,r-.026),p(i,r-.026),ink);
  }
}

// UNESCO 1278rev, figure 10, section A-A. Read the vertical chain as
// 160 + 2444 + 298 + 83 = 2985 mm. The top slab sits in a rebate.
// The two cut profiles follow the survey at its drawing resolution.
const starLevel={foot:.16,bearing:2.604,bed:2.852,lip:2.902,top:2.985};
const starPatches={
  shaft:[4,4,62,252],shadow:[68,4,126,252],edge:[132,4,252,63],
  soffit:[132,69,252,146],plain:[132,152,252,252]
};
function starUV(key,u,v){
  const [x,y,a,b]=starPatches[key];
  return [((x+u*(a-x))/256-.009)/.982,1-((b+v*(y-b))/256-.009)/.982];
}
function dressed(m,a,b,c,d,key,color) {
  m.face(a,b,c,d,color,TEX.ivy,[[0,0],[1,0],[1,1],[0,1]].map(q=>starUV(key,...q)));
}

// Localised grain in the standing stone. The atlas contains the smaller
// inclusions. Keep continuous streaks and irregular lichen in the vertices.
function granite(m,[x,z],[u,v],lo,hi,c,seed) {
  const w=Math.hypot(u-x,v-z),h=hi-lo;
  const tall=h>1, key=tall?(seed>3?'shadow':'shaft'):'edge';
  const nx=Math.max(1,Math.round(w/.104)),ny=Math.max(1,Math.round(h/.143));
  const p=(i,j)=>{
    const a=grain(i+seed,j+1.71),b=grain(j+8.51,i+seed);
    const t=(i+(i&&i<nx?.412*(a-.5):0))/nx,f=(j+(j&&j<ny?.427*(b-.5):0))/ny;
    const k=.318*sin(12*t+seed+1.8*cos(8*f+seed))+.14*sin(f*7.1*h-2*t+seed)+a*.385+b*.361;
    const wet=!tall?.21:f>.841?.257:f<.114?.134:t<.16||t>.864?.101:0;
    const patina=k+wet;
    const color=patina>.86?tint(0xb3b5a8,1.366-.397*patina):tint(c,.937+.091*b+.063*a-wet*.301);
    const q=tall?t:.074+.857*t;
    return [[x+t*(u-x),lo+h*f,z+t*(v-z)],color,starUV(key,q,f)];
  };
  const draw=(...vs)=>{
    for(const [pos,color,uv] of vs)m.vertex(pos,color,TEX.ivy,uv);
  };
  let row=list(nx+1,i=>p(i,0));
  for(let j=0;j<ny;j++){
    const next=list(nx+1,i=>p(i,j+1));
    for(let i=0;i<nx;i++){
      const a=row[i],b=row[i+1],c=next[i+1],d=next[i];
      if(grain(i+seed,j)<.5)draw(a,b,c,a,c,d);
      else draw(a,b,d,b,c,d);
    }
    row=next;
  }
}

// Irregular footprints traced approximately from B-B, relative to each
// pier. The broad south-west base has a lopped corner on its north edge.
const starBases=[
  [[-.43,.39],[.04,.371],[.405,.409],[.493,.305],[.471,.074],[.459,-.31],
   [.373,-.39],[-.238,-.416],[-.429,-.373],[-.486,-.17],[-.455,.166]],
  [[-.388,.32],[-.041,.347],[.331,.354],[.397,.268],[.423,-.211],
   [.379,-.317],[.144,-.355],[-.295,-.382],[-.405,-.328],[-.418,.176]],
  [[-.336,.364],[.051,.353],[.324,.31],[.466,.292],[.47,.149],
   [.407,-.085],[.429,-.317],[.327,-.37],[-.25,-.371],[-.419,-.327],
   [-.397,-.082],[-.45,.187],[-.426,.304]],
  [[-.43,.443],[-.284,.488],[.119,.459],[.458,.478],[.562,.414],
   [.549,.18],[.54,-.293],[.391,-.457],[.174,-.568],[-.238,-.637],
   [-.437,-.618],[-.552,-.519],[-.545,-.264],[-.502,-.016],[-.536,.293]],
  [[-.41,.379],[-.267,.461],[.089,.407],[.33,.459],[.418,.396],
   [.396,.059],[.436,-.23],[.381,-.389],[.167,-.461],[-.343,-.483],
   [-.472,-.419],[-.471,-.205],[-.455,.21]]
];
function granitePost(m,x,z,w,d,bw,bd,index) {
  const {foot,bearing}=starLevel;
  const color=tint(0xf8f6f0,.973+.036*variation(x,z));
  m.rect(x,z,w,d,bearing);
  if(!m.near){
    m.box(x,z,bw,bd,-.025,foot,grey);
    m.box(x,z,w,d,foot,bearing,0xbebcaf);
    return;
  }
  const base=starBases[index];
  const pt=(i,t,f)=>[x+base[i][0]*f,t,z+base[i][1]*f];
  const rim=i=>pt(i,(index===3?.048:.081)+.031*variation(i,z+x),.991);
  const top=i=>pt(i,foot,(index===3?.778:.842)+.075*variation(i+x,z));
  for(let i=0;i<base.length;i++){
    const j=(i+1)%base.length;
    dressed(m,pt(i,-.027,.972),pt(j,-.027,.972),rim(j),rim(i),'soffit',0xb4ad9d);
    dressed(m,rim(i),rim(j),top(j),top(i),'plain',tint(0xd6cebd,.865+.154*variation(i,z)));
    const map=t=>starUV('plain',.5+.74*base[t][0],.5+.74*base[t][1]);
    m.tri(top(i),top(j),[x,foot,z],0xd1c8ae,TEX.ivy,[map(i),map(j),starUV('plain',.5,.5)]);
  }
  const l=x-w*.5,r=x+w*.5,a=z-d*.5,b=z+d*.5;
  const cut=i=>.034+.022*variation(x+i,z);
  const post=[[l+cut(0),b],[r-cut(1),b],[r,b-cut(2)],[r,a+cut(3)],
    [r-cut(4),a],[l+cut(5),a],[l,a+cut(6)],[l,b-cut(7)]];
  const at=(i,t,k=1)=>[x+(post[i][0]-x)*k,t,z+(post[i][1]-z)*k];
  const lo=foot+.061,hi=bearing-.055;
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    dressed(m,at(i,foot,.918),at(j,foot,.918),at(j,lo),at(i,lo),'soffit',0xbcb6a5);
    if(i%2)dressed(m,at(i,lo),at(j,lo),at(j,hi),at(i,hi),'shaft',0xe7e5db);
    else granite(m,post[i],post[j],lo,hi,color,x*1.85+z*3.77+1.53*i);
    dressed(m,at(i,hi),at(j,hi),at(j,bearing,.89),at(i,bearing,.89),'edge',0xd1cdbc);
  }
  if(index!==3)m.tread(x,z,bw-.216,bd-.216,foot);
  else{
    // The north-west shoulder of the south-west footing is broad
    // enough to catch a foot outside the post. Match its sloping rim.
    m.tread(x,z,.813,.819,foot);
    m.tread(x-.129,z-.457,.831,.296,.058);
    m.tread(x+.382,z+.338,.299,.254,.058);
    m.tread(x-.238,z-.453,.412,.201,.106);
    m.tread(x-.407,z-.387,.195,.206,.106);
  }
}


// The opposing sockets flare out on either side of a dark recessed
// joint. The photograph resolves the shape of the empty stone cut-outs.
function cramp(m,x,c) {
  const row=[[0,.022],[.031,.021],[.059,.021],[.101,.055],[.136,.038],[.155,.019]];
  const {bearing,lip}=starLevel, y=bearing+.146;
  for(const s of sides){
    const pt=(i,h,back=false)=>[x+s*row[i][0],h,back?1.249:i?1.302:1.273];
    for(let i=0;i<row.length-1;i++){
      const j=i+1,cut=(k,d,inset)=>pt(k,y+d*row[k][1],inset);
      for(const d of sides){
        const level=d>0?lip:bearing;
        dressed(m,pt(i,level),pt(j,level),cut(j,d),cut(i,d),'edge',tint(c,i?1:.67));
        m.face(cut(i,d),cut(j,d),cut(j,d,true),cut(i,d,true),d>0?0x574e3c:0x948770);
      }
      m.face(cut(i,1,true),cut(j,1,true),cut(j,-1,true),cut(i,-1,true),0x443c31);
    }
    const k=row.length-1;
    m.face(pt(k,y-.019),pt(k,y+.019),pt(k,y+.019,true),pt(k,y-.019,true),0x756852);
  }
}

// Corner sockets are reported as 120 mm in diameter and 90 mm deep.
// Use the same estimate for the two inner sockets on the northern member.
function socket(m,x,z,y,width,r,drop,c) {
  const square=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
  const rim=i=>[x+width*square[i][0],y,[.918,z,1.212][square[i][1]+1]];
  const at=(i,t,d)=>[x+t*cos(i*PI/4),y-d,z+t*sin(i*PI/4)];
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    dressed(m,rim(i),rim(j),at(j,r+.021,0),at(i,r+.021,0),'plain',c);
    m.face(at(i,r+.021,0),at(j,r+.021,0),at(j,r,.026),at(i,r,.026),0x948e80);
    m.face(at(i,r,.026),at(j,r,.026),at(j,r,drop),at(i,r,drop),0x655b4b);
    m.tri(at(i,r,drop),at(j,r,drop),[x,y-drop,z],0x494133);
  }
}

function beamFace(m,k) {
  const c=tint(0xf9f7f2,.966+.034*cos(k)),r=1.302;
  const {bearing:y,bed,lip:t,top}=starLevel;
  const short=k%2;
  if(short){
    for(const s of sides){
      cramp(m,s*.94,c);
      granite(m,[s*1.095,r],[s*1.266,r],y,t,c,k+s*1.38);
    }
    granite(m,[-.785,r],[.785,r],y,t,c,k+6);
  }else granite(m,[-1.266,r],[1.266,r],y,t,c,.61+k);
  dressed(m,[1.266,y,r],[r,y,1.266],[r,t,1.266],[1.266,t,r],'edge',c);
  const span=(x,y,z,v,w,d,col,key='soffit')=>
    dressed(m,[-x,y,z],[x,y,z],[v,w,d],[-v,w,d],key,col);
  // Butt the short side members into the through beams. Their seams
  // continue from the dovetail recesses onto the underside at each end.
  if(short){
    span(.926,y,r,.926,y,.842,0xddd3c2);
    for(const s of sides){
      const ledge=(x,h,z)=>[s*x,h,z];
      m.face(ledge(.926,y,r),ledge(.954,y,r),ledge(.954,y,.842),ledge(.926,y,.842),0x655c4c);
    }
  }else{
    span(1.302,y,1.266,1.302,y,.954,0xe1d7c8);
    span(1.266,y,r,1.266,y,1.266,0xe1d7c8);
    for(const s of sides)m.tri([1.266*s,y,r],[r*s,y,1.266],[1.266*s,y,1.266],0xaba28e);
    span(.842,y,.954,.842,y,.842,0xd8cdb9);
  }
  // Two distinct bearing levels leave the upper six flagstones seated
  // in the supporting frame. Each exposed top margin has a weathered lip.
  span(.842,y,.842,.842,bed,.842,0xccc0ad);
  span(.842,bed,.842,.918,bed-.027,.918,0xbeb19b);
  span(1.266,t,r,1.212,t,1.212,0xf2efe9,'edge');
  m.tri([1.266,t,r],[r,t,1.266],[1.212,t,1.212],0xb4ae9c);
  span(1.212,t,1.212,1.212,top,1.212,c,'edge');
  if(short){
    span(.918,top,.965,.918,top,1.212,0xe7e2cf,'plain');
    span(.918,bed,.965,.918,top,.965,0xb8b0a1);
  }else{
    const centers=k===0?[-1.093,1.093]:[-1.093,-.394,.4,1.093];
    const cap=(a,b)=>dressed(m,[a,top,.918],[b,top,.918],[b,top,1.212],[a,top,1.212],'plain',0xeee9d7);
    let a=-1.212;
    for(const x of centers){
      const w=.10;
      cap(a,x-w);
      socket(m,x,1.091,top,w,.06,.09,0xe9e2d4);
      a=x+w;
    }
    cap(a,1.212);
    span(.965,bed,.918,.965,top,.918,0xb8b0a1);
  }
}

// The chip on one transverse slab and the notch on the opposite edge
// follow the plan. Their depth and the colours inside the joints are estimates.
function starSlab(m,l,r,u,v,kind,colour) {
  const {bed,top}=starLevel;
  const cut=kind===3?.11:kind===5?.083:.044;
  const shape=[[l+.048,u],[r-.046,u],[r,u+.049],[r,v-cut],[r-cut,v],[l+.043,v],[l,v-.041],[l,u+.053]];
  if(kind===5)shape.splice(5,0,[l+.326,v],[l+.266,v-.048],[l+.136,v-.053]);
  if(kind===3)shape.splice(3,2,[r,v-.216],[r-.119,v-.151],[r-.224,v]);
  const x=(l+r)/2,z=(u+v)/2;
  const at=([i,j],y)=>[i,y,j];
  const coord=([i,j],key)=>starUV(key,(i-l)/(r-l),(j-u)/(v-u));
  for(let i=0;i<shape.length;i++){
    const a=shape[i],b=shape[(i+1)%shape.length];
    dressed(m,at(a,bed),at(b,bed),at(b,top),at(a,top),'soffit',0xbeb197);
    for(const h of [bed,top]){
      const key=h===bed?'soffit':'plain';
      m.tri(at(a,h),at(b,h),[x,h,z],colour,TEX.ivy,[coord(a,key),coord(b,key),starUV(key,.5,.5)]);
    }
  }
}
function starDeck(m) {
  const {bearing,bed,top}=starLevel;
  if(!m.near){
    m.box(0,0,2.606,2.606,bearing,top,0xa9a694);
    return;
  }
  for(let k=0;k<4;k++)m.frame(0,0,k*quarter,()=>beamFace(m,k));
  // The broad lower surface of the middle bearer rests on the fifth
  // post. Only the narrow ridge projects between the two rows of three.
  const box=(s,h)=>[.842*s,h,.224];
  for(const s of sides){
    const at=(x,y)=>[x,y,.224*s];
    dressed(m,at(-.842,bearing),at(.842,bearing),at(.842,bed),at(-.842,bed),'soffit',0xd3c5ab);
    dressed(m,at(-.842,bed),at(.842,bed),[.928,bed-.027,.121*s],[-.928,bed-.027,.121*s],'soffit',0xc4b69f);
  }
  dressed(m,box(-1,bearing),box(1,bearing),[.842,bearing,-.224],[-.842,bearing,-.224],'soffit',0xe2d8c5);
  starSlab(m,-.94,.94,-.119,.119,0,0xe7deca);
  for(const s of sides){
    const cuts=s<0?[-.973,-.172,.426,.972]:[-.973,-.331,.373,.973];
    for(let i=1;i<cuts.length;i++){
      const a=cuts[i-1],b=cuts[i];
      const c=tint(0xf0e8d3,.861+.04*i+.021*s);
      if(i>1)m.box(a,s*.53,.068,.604,bed+.036,top-.031,0x645846);
      const l=i===1?a+.033:a+.012,r=i===3?b-.033:b-.012;
      starSlab(m,l,r,s>0?.137:-.906,s>0?.897:-.137,i+(s<0?0:3),c);
    }
  }
}


function bollard(m,x,z) {
  const c=tint(0xc8c4b6,.91+.12*variation(x,z));
  m.rect(x,z,.238,.238,.749);
  if(!m.near){
    // Retain the outline while the detailed collision posts stream in.
    m.face([x-.12,0,z],[x+.12,0,z],[x+.12,.731,z],[x-.12,.731,z],c);
    m.face([x,0,z-.12],[x,0,z+.12],[x,.731,z+.12],[x,.731,z-.12],c);
    return;
  }
  const pigment=tint(0xe4e3dd,.97+.086*variation(x,z));
  // The pairs of old chain holes face the next post in each row.
  m.frame(x,z,Math.abs(x)>3.5?0:quarter,()=>{
    const h=.702;
    const rim=[[-.12,.12],[.12,.12],[.12,-.12],[-.12,-.12]];
    for(let i=0;i<4;i++){
      const [a,b]=rim[i],[d,e]=rim[(i+1)%4];
      m.tri([a,h,b],[d,h,e],[0,.751,0],tint(c,1+.042*i));
    }
    for(const s of sides){
      const a=s*.12;
      dressed(m,[a,0,-.12],[a,0,.12],[a,h,.12],[a,h,-.12],'plain',pigment);
      const at=(x,y)=>[x,y,a];
      for(const [b,t]of [[0,.115],[.232,.474],[.592,h]])
        dressed(m,at(-.12,b),at(.12,b),at(.12,t),at(-.12,t),'plain',pigment);
      for(const [b,t]of [[.115,.232],[.474,.592]]){
        const y=(b+t)/2;
        const contour=(k,z,r=.047)=>[r*cos(k*PI/3),y+r*sin(k*PI/3),z];
        const edges=[[.12,y],[.12,t],[-.12,t],[-.12,y],[-.12,b],[.12,b]];
        for(let i=0;i<6;i++){
          const j=(i+1)%6;
          dressed(m,at(...edges[i]),at(...edges[j]),contour(j,a),contour(i,a),'plain',pigment);
          const inner=(k,e)=>contour(k,e*.094,.034);
          m.face(contour(i,a),contour(j,a),inner(j,s),inner(i,s),0x90826e);
          if(s>0)m.face(inner(i,1),inner(j,1),inner(j,-1),inner(i,-1),0x574e41);
        }
      }
    }
  });
}

// Each outer edge meets the undisturbed ground about 20 cm below the
// path. Three narrow strips carry a walker down the same shallow slope.
function verge(m,field,a,b,c,d) {
  const at=(r,f)=>{
    const x=a[0]+r*(b[0]-a[0]),z=a[1]+r*(b[1]-a[1]);
    const u=c[0]+r*(d[0]-c[0]),v=c[1]+r*(d[1]-c[1]);
    return [x+f*(u-x),-.24*f,z+f*(v-z)];
  };
  for(let i=0;i<3;i++){
    const p=i/3,q=(i+1)/3;
    const bounds=[at(0,p),at(0,q),at(1,p),at(1,q)];
    const limits=k=>[Math.min(...bounds.map(t=>t[k])),Math.max(...bounds.map(t=>t[k]))];
    const [l,r]=limits(0),[u,v]=limits(2);
    m.tread((l+r)/2,(u+v)/2,r-l,v-u,-.08*(i+.5));
  }
  const tone=(r,f)=>{
    const [x,y,z]=at(r,f),k=grain(x,z);
    const colour=f?tint(0x737e48,.886+.211*k):field(x,z,k,grain(z,x));
    return [[x,y,z],colour];
  };
  const n=24;
  for(let i=0;i<n;i++){
    const r=i/n,s=(i+1)/n;
    shadeFace(m,tone(r,0),tone(s,0),tone(r,1));
    shadeFace(m,tone(s,0),tone(s,1),tone(r,1));
    if(grain(i,c[0]+d[1])>.46){
      const [x,y,z]=at((r+s)/2,.17+.47*grain(i+c[1],r));
      tuft(m,x,z,y-.035);
    }
  }
}

// Low bushes visible on the grassy rise beyond the fence. The exact
// pattern varies between photographs. Leave the track to the east open.
function brush(m,x,z,w,h) {
  const y=-.237;
  if(!m.near){
    m.foliage(()=>crown(m,x,z,y,w,h,x,0x64733e));
    return;
  }
  for(let i=0;i<7;i++){
    const a=x+2.395*i,k=grain(i,z);
    const u=x+w*.681*cos(a),v=z+.634*w*sin(a);
    const t=h*(.521+.399*k);
    const root=[u,y-.094,v],fork=[u+.082,y+t*.32,v-.035];
    m.beam(root,fork,.063,0x5f4632);
    for(const side of [-1,1]){
      const end=[u+.31*t*cos(a+side),y+t*.76,v+.312*t*sin(a+side)];
      m.beam(fork,end,.054,0x764f37);
    }
    m.foliage(()=>crown(m,u,v,y,w*(.446+.315*k),t,a,tint(0x637a3d,.829+.31*k)));
  }
  m.foliage(()=>crown(m,x,z,y,w*.654,h,z,0x556b38));
}

// Kaesong Chomsongdae. The extant granite platform and five footings.
// The original observing equipment has not survived.
export function kaecheom(m) {
  // Sand is exposed between the posts. Grass survives in islands around
  // the low stone curb, with a narrow entrance from the track to the east.
  const field=(x,z,a,b)=>{
    const radius=Math.hypot(.98*x,1.07*z);
    const soil=Math.max((3.53-radius)*.78,1.15-Math.abs(x+.28*z-1.22)*.65-Math.max(0,-z));
    const shadow=Math.min(1.13,Math.max(.66,.6+.21*radius));
    const dust=blend(0x80804c,0xbca57c,soil+.151*sin(x*.91+z*1.57)+.34*(a-.5));
    return tint(dust,shadow*(.955+.093*b));
  };
  m.turf(()=>lawn(m,-1.87,.87,13.02,12.05,0,0x85864f,1.5,[.485,field]));
  m.frame(-6.76,-.32,-quarter,()=>markers(m,0,true));
  for(const args of [[-9.39,-3.85,1.17,1.62],[-3.72,-7.31,1.38,1.156],[2.62,-7.93,1.51,1.78]])
    brush(m,...args);
  if(m.near){
    for(const s of sides){
      const a=.87+s*6.025,b=-1.87+s*6.51;
      const v=a+s*.85,u=b+(s>0?.53:-.7);
      m.turf(()=>verge(m,field,[-8.38,a],[4.64,a],[-9.08,v],[5.17,v]));
      m.turf(()=>verge(m,field,[b,-5.155],[b,6.895],[u,-6.005],[u,7.745]));
      for(let j=0;j<10;j++){
        const z=-3.99+.884*j;
        for(let i=0;i<4;i++){
          const k=variation(i+j,s+i);
          tuft(m,s*(2.13+1.97*k),z-.47+i*.26,0);
          if(k>.38)tuft(m,(j-4.5)*.91+.129*(i-1),s*(2.51+k*1.95),0);
        }
        for(let i=0;i<3;i++)tuft(m,-5.11+s*(1.1+.79*variation(j,i)),z,0);
      }
    }
    for(let i=0;i<9;i++){
      const x=-7.33+i*1.287,k=variation(x,i);
      block(m,x,-4.88,1.24,.38,0,.106+.081*k,tint(grey,.781+.142*k),.068,true);
      if(i<4)m.foliage(()=>crown(m,x+.117,-4.97,.053,.589,.456+.42*k,k,0x65743e));
    }
  }
  for(const [index,row] of [[-1.088,-1.052,.396,.386,.96,.81],[1.059,-1.052,.412,.397,.79,.78],
    [0,0,.447,.423,.88,.73],[-1.088,1.063,.412,.414,1.092,1.087],[1.059,1.063,.419,.4,.86,.86]].entries())
    granitePost(m,...row,index);
  starDeck(m);
  m.rect(0,0,2.606,2.606,starLevel.top,starLevel.bearing);
  for(const s of sides){
    for(let i=-3;i<=3;i++)bollard(m,s*3.62,i*1.325);
    for(let i=-2;i<=2;i++)if(i||s<0)bollard(m,i*1.206,s*3.975);
    sill(m,s*3.62,0,.116,7.96,0,grey);
    sill(m,s*1.81,-3.975,3.62,.116,0,grey);
    sill(m,s*2.41,3.975,2.42,.116,0,grey);
  }
}

// Add the surveyed bay widths to retain the differences between spans.
// A dot is an empty position in the excavated grid, O a round seat on a slab.
function bays(start,widths) {
  const xs=[start];
  for(const w of widths)xs.push(xs[xs.length-1]+w);
  return xs;
}

function grid(m,xs,zs,rows,h,w=1) {
  for(let j=0;j<rows.length;j++)for(let i=0;i<xs.length;i++){
    const r=rows[j][i];
    if(!r||r==='.')continue;
    seat(m,xs[i],zs[j],h,w*(r==='O'?1.19:r==='s'?.71:1),r==='O');
  }
}

// At the buried edges some facing stones are missing. Keep the breaks
// and the shallow entrance slots visible, especially at Hoegyong Hall.
function coping(m,w,d,t,opening) {
  const major=opening==='hoegyong';
  for(const sign of sides){
    const xhalf=w*.5,zhalf=d*.5;
    const edge=(span,z,face,exterior)=>{
      const connects=opening===(sign>0?'south':'north');
      const gaps=!exterior?[]:connects?[[0,4.69]]:major?
        (sign>0?[[13.56,1.31],[5.21,1.67]]:[[13.25,1.33],[0,2.01]]):[];
      const n=Math.round(span/1.427);
      let x=-span*.5;
      for(let i=0;i<n;i++){
        const r=grain(w+i,d+z),k=grain(z,i);
        const end=(i+1)*span/n-span*.5+(i===n-1?0:(k-.5)*.298);
        const v=(end+x)*.5;
        if(k>(major?.117:.276)&&!gaps.some(([a,r])=>Math.abs(Math.abs(v)-a)<r)){
          const height=t+.044+.045*r,depth=.182+.117*k;
          const c=tint(0xbab6a8,.792+.243*r);
          const a=x+.019,b=end-.018,f=z+face*.023,g=z-face*depth;
          m.face([a,height,f],[b,height,f],[b-.047,height,g],[a+.039,height,g],c);
          m.face([a,t,f],[b,t,f],[b,height,f],[a,height,f],tint(c,.8));
          m.face([a+.039,t,g],[b-.047,t,g],[b-.047,height,g],[a+.039,height,g],tint(c,.776));
          for(const [u,v]of [[a,a+.039],[b,b-.047]])
            m.face([u,t,f],[v,t,g],[v,height,g],[u,height,f],tint(c,.742));
        }
        x=end;
      }
    };
    edge(w,sign*zhalf,sign,true);
    m.frame(0,0,-quarter,()=>edge(d-.574,sign*xhalf,sign,false));
  }
}

function podium(m,x,z,w,d,y,t,c=moss,opening) {
  const tone=(u,v,a,b)=>{
    const edge=Math.min(w*.5-Math.abs(u-x),d*.5-Math.abs(v-z));
    const patch=blend(c,0x9d8c60,.086+.287*a+.087*sin(u*1.98+v*.46));
    return tint(patch,(edge<.24?.844:.957)+b*.12);
  };
  lawn(m,x,z,w,d,t,c,t-y+.05,[opening==='hoegyong'?1.84:2.27,tone]);
  if(m.near&&opening!=='bridge')m.frame(x,z,0,()=>coping(m,w,d,t,opening));
}

function hoegyong(m) {
  // Figure 5. Only the two ends of row 3 survive. The rear sill also
  // carries two transverse keys and the outer stones of the north stair.
  m.frame(46.42,58.1,0,()=>{
    const t=.54;
    podium(m,0,0,42.235,23.01,0,t,0x708447,'hoegyong');
    const xs=bays(-19.45,[4.534,4.534,2.569,4.837,5.366,4.988,2.645,4.459,4.534]);
    const zs=bays(-8.525,[4.412,3.698,3.873,4.246]);
    grid(m,xs,zs,['xxxxxxxxxx','xxxOOOOOOx','x........x','xOxOOOOxOx','xOxOOOOxOx'],t,1.18);
    const front=[[-13.7,2.35],[-5.26,3.02],[5.13,3.04],[13.41,2.36]];
    for(const [x,w] of front)stairs(m,x,11.505,w,1.36,3,t,0);
    m.frame(0,0,PI,()=>{
      for(const x of [-13.25,0,13.25])stairs(m,x,11.505,x?2.4:3.79,1.36,3,t,0);
    });
    sill(m,-.23,-8.53,38.59,.31,t);
    sill(m,-.44,-4.11,5.02,.24,t);
    sill(m,9.07,-3.68,.26,9.46,t);
    sill(m,-10.7,-.1,.27,1.89,t);
    for(const x of [-19.45,19.02])sill(m,x,-1.1,.28,14.38,t);
    if(!m.near)return;
    for(const x of [-1.32,.917])block(m,x,-8.53,.631,1.404,t,t+.142,grey,.077,true);
    for(const [x,z]of [[-19.95,-10.37],[-8.36,-10.18],[-20.21,10.99]])seat(m,x,z,t,.91,true);
    block(m,-9.59,8.32,.34,1.03,t,t+.126,grey,.076,true);
    // The broad front plinth is still legible between the stair returns.
    for(let i=0;i<25;i++){
      const u=(i-12)*1.678;
      if(front.some(([x,w])=>Math.abs(u-x)<w*.5+.726))continue;
      const k=grain(i,3.82),v=k>.184?t-.035:t*.63;
      const left=u-.812,right=u+.81,z=11.563+k*.041;
      const c=tint(0xaaa69e,.841+.21*k);
      m.face([left,.01,z],[right,.01,z],[right-.028,v,z],[left+.043,v,z],c);
      m.face([left+.043,v,z],[right-.028,v,z],[right-.01,v+.042,11.505],[left+.019,v+.042,11.505],tint(c,1.16));
      if(k>.62)tuft(m,left+.13,z+.093,0);
    }
  });
  if(m.near){
    // The long side corridors are legible as two lines of scattered bases.
    for(const s of sides)for(let i=0;i<19;i++){
      const z=45.18+i*3.81;
      seat(m,46.4+s*27.23,z,0,.82);
      if(i%7!==4)seat(m,46.4+s*23.65,z,0,.77);
    }
  }
}

function janghwa(m) {
  // Front hall and paired wings. The rear section runs on a second axis.
  m.frame(74.7,-29.55,5.28*DEG,()=>{
    const y=1,t=1.38;
    podium(m,0,8.95,40.11,14.71,y,t,0x7e8e4f,'north');
    podium(m,0,-11.85,42.91,8.72,y,t,0x8b8754,'south');
    const link=t-.021;
    podium(m,-.08,-2.9475,8.92,9.085,y,link,0x9a945d,'bridge');
    const xs=bays(-19.025,[4.696,4.569,2.133,4.799,5.439,4.906,2.174,4.438,4.479]);
    grid(m,xs,[3.98,6.71,9.35,11.97,14.58],
      ['xxOOxxOxxx','xxxOxxOxxx','s..s..s..s','xOxxxxxOxx','OxxOxxOxOO'],t,.97);
    grid(m,[-2.54,2.73],[-3.86,.37],['xx','xx'],link,.99);
    grid(m,[-20.77,-16.76,-12.57,-8.62,-6.62,-2.46,2.74,7.39,9.33,13.21,17.42,20.82],
      [-14.04,-8.94],['ssxssxxOxsss','xxxxxOOxxOxx'],t,.84);
    for(const x of [-13.42,-5.01,4.89,12.75])stairs(m,x,16.305,2.45,.86,2,t,y);
    for(const s of sides){
      sill(m,s*13.13,4.06,12.02,.25,t);
      sill(m,s*13.13,6.74,12.02,.25,t);
      sill(m,s*18.91,9.26,.29,10.47,t);
      sill(m,s*7.57,5.43,.29,2.91,t);
      m.frame(s*20.055,13.93,-s*quarter,()=>stairs(m,0,0,1.68,.86,2,t,y));
    }
    m.frame(20.055,4.04,-quarter,()=>stairs(m,0,0,1.51,.86,2,t,y));
    sill(m,0,3.98,15.09,.31,t);
    sill(m,0,6.71,5.27,.28,t);
    sill(m,8.13,-11.56,.25,7.32,t);
    if(m.near){
      // The narrow passage links the two foundations on the same axis.
      for(const s of sides){
        sill(m,s*4.23,-2.95,.325,8.85,link);
        sill(m,s*13.472,-12.01,13.61,.256,t);
        sill(m,s*5.96,4.913,.254,3.99,t);
      }
      for(const x of [-5.74,-4.26,-2.19,-.38,1.61,3.29])
        block(m,x,-12.015,.62,.81,t,t+.133,grey,.064,true);
      for(const s of sides)for(let i=0;i<13;i++)seat(m,s*23.7,-17.09+3.77*i,y,.73);
      for(let i=0;i<11;i++)seat(m,(i-5)*3.99,34.15,y,.81);
    }
  });
}

function wondok(m) {
  // Only a broken run of foundations north of Janghwa is shown on map 6.
  m.frame(82.51,-81.6,5.28*DEG,()=>{
    const t=3.16;
    podium(m,0,0,31.7,11.84,t,t+.21,0x888b51);
    grid(m,[-13.83,-10.11,-6.37,-2.54,2.01,5.81,9.54,13.21],
      [-4.19,-.61,3.84],['ss..ss.s','x.x..s.x','xOxxOxxx'],t+.21,.87);
    for(const s of sides){
      sill(m,s*10.34,3.79,7.06,.27,t+.21);
      sill(m,s*14.13,-.34,.28,7.45,t+.21);
    }
    for(let i=0;i<8;i++)seat(m,-19.21+3.58*i,10.83,t,.76);
  });
}

function gateOfHoegyong(m) {
  m.frame(46.45,119.24,0,()=>{
    const t=.36,xs=bays(-19.376,[3.319,3.242,2.935,3.891,3.73,4.284,3.384,3.412,3.198,3.555,3.902]);
    podium(m,0,0,39.84,8.73,0,t,0x918955);
    grid(m,xs,[-2.64,.07,3.017],['sssOOOOOOsss','...xOxxOx...','sssOO.OOOsss'],t,.86);
    sill(m,-.49,.07,18.71,.33,t);
    for(const i of [3,8])sill(m,xs[i],.171,.275,5.67,t);
    if(m.near){
      for(const i of [0,1,2,9,10,11])block(m,xs[i],2.187,.571,1.264,t,t+.104,grey,.057,true);
      sill(m,-1.51,-3.94,28.07,.237,t);
    }
    for(const x of [-6.34,6.02])stairs(m,x,4.365,6.29,.84,2,t,0);
    m.frame(0,0,PI,()=>stairs(m,0,4.365,5.02,.84,2,t,0));
  });
}

function changhap(m) {
  m.frame(47.1,159,0,()=>{
    const y=-7.8,t=y+.23;
    const xs=bays(-9.67,[3.774,3.648,4.105,3.668,4]);
    podium(m,0,0,22.152,13.51,y,t,0x8a835a);
    grid(m,xs,[-4.41,-.045,3.96],['OOOOOO','OxOOOO','OOOOOO'],t,1.06);
    for(const i of [0,1,4,5])sill(m,xs[i],2,.29,4,t);
    for(const x of [-5.87,5.64])sill(m,x,0,7.22,.28,t);
    if(m.near){
      for(const s of sides)m.frame(11.017*s,-5.77,PI*.25,()=>{
        block(m,0,0,1.27,1.26,y,t-.028,grey,.087,true);
        seat(m,0,0,t-.028,.918,true);
      });
      for(const i of [1,2,3,4])block(m,xs[i]+(i%2?.813:-.813),-.09,.36,1.31,t,t+.104,grey,.063,true);
    }
    stairs(m,-.19,6.755,3.82,.84,3,t,y);
  });
}

function sinbong(m) {
  // The outer gate is now separated from the stairs by a modern road.
  m.frame(47.93,230.8,0,()=>{
    const y=-10.2;
    lawn(m,0,0,38,26,y,moss);
    const xs=bays(-13.389,[3.15,4.329,3.822,4.262,3.89,4.146,3.179]);
    const zs=bays(-6.237,[3.368,3.039,2.85,3.216]);
    grid(m,xs,zs,['OOOOOOOO','xOOxOxxO','xx....xx','.xOxOOxx','..xOOxx.'],y,1.14);
    for(const i of [0,1,6,7])sill(m,xs[i],-1.51,.34,9.22,y);
    sill(m,1.8,3.05,22.41,.3,y);
    sill(m,-.76,-8.82,4.01,.37,y);
  });
}

// The exposed west walls break into separate courses.
function brokenWall(m,x,z,angle,w,y) {
  m.frame(x,z,angle,()=>{
    const n=Math.floor(w/1.4),span=w/n;
    const base=y+(angle?.072:.098);
    if(!m.near){
      const a=w*.5;
      m.face([-a,base,-.385],[a,base,-.385],[a,base,.385],[-a,base,.385],clay);
      return;
    }
    m.box(0,0,w,.77,y-.032,base,clay);
    for(let i=0;i<n;i++){
      const u=(i+.5)*span-w/2,k=variation(x+i,z);
      if(k<.184)continue;
      const t=y+.129+.103*k;
      block(m,u,.118*(k-.5),span-.052,.52+.17*k,y+.058,t,tint(grey,.77+.26*k),.076,true);
      if(k>.67)block(m,u,.118*(k-.5),span*.646,.318,t,t+.11,tint(grey,.841),.071,true);
    }
  });
}

// Short runs of surviving paving and stones lining a narrow drain. Their
// treatment follows the joint excavation photographs of groups 1 and 2.
// Exposed details within the west group are illustrative in position.
function finds(m,x,z,y) {
  for(let i=0;i<12;i++)for(let j=0;j<6;j++){
    const a=x+i*.344+(j%2)*.172,b=z+j*.33,k=grain(a,b);
    if(k+(Math.abs(i-5.5)+Math.abs(j-2.5))*.063>.941)continue;
    const c=tint(0xa4896e,.785+.265*grain(b,a));
    const h=y+.029;
    m.face([a,h,b],[a+.315,h,b],[a+.309,h,b+.299],[a+.026,h,b+.299],c);
  }
  for(let i=0;i<6;i++){
    const r=grain(i,x),a=x+1.01+i*.531+r*.096,b=z+1.93+.5*grain(z,i);
    block(m,a,b,.219+.243*r,.247+.132*r,y,y+.064+.047*r,0xb39a81,.059);
  }
}

function trench(m,x,z,w,h) {
  m.frame(x,z,0,()=>{
    m.face([-.174,h+.028,-w],[.174,h+.028,-w],[.174,h+.028,w],[-.174,h+.028,w],0x6a5847);
    const n=Math.ceil(w*2/1.41),d=2*w/n;
    for(let i=0;i<n;i++){
      const a=i*d-w,b=a+d-.04,t=h+.052+.022*grain(i,z);
      for(const s of sides){
        const u=.18*s,v=.417*s,c=tint(0xaf9b81,.818+.131*grain(i,s));
        m.face([u,t,a],[v,t,a],[v,t,b],[u,t,b],c);
        for(const x of [u,v])m.face([x,h,a],[x,h,b],[x,t,b],[x,t,a],tint(c,.736));
      }
    }
  });
}

function westExcavation(m) {
  // Local orientations follow map 6. No buildings have been inferred on
  // unexcavated ground. Low courses and the extent of exposed soil vary.
  const soil=(half,x,z,angle)=>{
    const c=cos(angle),s=sin(angle);
    return (u,v,a,b)=>{
      const r=Math.abs((v-z)*c-(u-x)*s);
      const tinting=blend(0x7d854c,0xa28564,half-r+.45+.75*(a-.5));
      return tint(tinting,.885+.139*b+.08*a);
    };
  };
  // Read the offsets and unequal widths of the upper row from map 6.
  // Only stretches of its platform and scattered seats are drawn. The
  // individual west-group bases cannot be surveyed from this map scale.
  lawn(m,6,-151,90,36,4.2,0x8c8a52,3.1,[2.63,soil(7.95,7.5,-155,7.1*DEG)]);
  m.frame(7.5,-149,7.1*DEG,()=>{
    const y=4.2;
    const stretch=(x,z,w,d,rows)=>{
      brokenWall(m,x,z-d*.5,0,w,y);
      brokenWall(m,x+.387,z+d*.5,0,w-.822,y);
      brokenWall(m,x+w*.5,z,quarter,d-.923,y);
      const xs=list(rows[0].length,i=>x+(w-1.89)*(i/(rows[0].length-1)-.5));
      const zs=list(rows.length,i=>z+(d-1.91)*(i/(rows.length-1)-.5));
      grid(m,xs,zs,rows,y,.826);
    };
    stretch(-37.77,-5.71,12.65,6.11,['.xxs','sx.x']);
    stretch(-20.63,-9.11,20.42,10.98,['s.xxsxx','x..x..x','sxxx.xx','..sxxxs']);
    stretch(-2.94,-5.71,7.67,10.24,['.sx','sx.','sx.']);
    stretch(8.66,-4.88,12.88,7.04,['xx.xs','s..xx','xss.x']);
    stretch(22.82,-2.82,13.53,7.37,['.xxxx','sx..x','xxs.x']);
    stretch(34.21,-2.63,6.58,6.11,['xxs','x.x']);
    if(m.near){
      finds(m,-26.98,-9.93,y);
      finds(m,7.5,-5.28,y);
      trench(m,-8.387,-6.43,8.932,y);
    }
  });
  // In the lower range the northern part of the court is open. The
  // easternmost courses disappear where the ground rises to the next pad.
  lawn(m,7.8,-97.8,47,42,1.15,0x898e50,2,[2.15,soil(9.613,7.4,-93.2,8.78*DEG)]);
  m.frame(7.4,-97.5,8.78*DEG,()=>{
    const y=1.15;
    brokenWall(m,-18.94,-.88,quarter,31.43,y);
    brokenWall(m,20.55,-.83,quarter,30.31,y);
    brokenWall(m,.79,14.35,0,38.51,y);
    brokenWall(m,.71,-6.49,0,38.27,y);
    brokenWall(m,.883,10.63,0,33.26,y);
    for(const [x,w]of [[-9.89,11.19],[2.26,9.87],[8.75,10.64],[16.07,9.61]])
      brokenWall(m,x,4.67,quarter,w,y);
    grid(m,[-16.47,-12.19,-8.65,-4.12,.63,4.39,9.82,13.48,18.43],
      [-14.16,-8.44,-3.96,1.34,8.92,12.57],
      ['x.......s','x.......x','sx.xs..xs','sxx.x.xss','x..xs.xsx','xsx.xs.xs'],y,.85);
    if(m.near){
      trench(m,-17.54,0,12.17,y);
      trench(m,19.47,1.27,10.913,y);
      finds(m,-8.79,4.19,y);
    }
  });
  lawn(m,-44,32,32,28,-6,0x83864e);
  m.frame(-44,32,-39.2*DEG,()=>{
    const y=-6;
    brokenWall(m,-7.04,0,quarter,14.76,y);
    brokenWall(m,6.84,.07,quarter,13.21,y);
    brokenWall(m,-.095,-7.47,0,12.963,y);
    grid(m,[-5.3,-1.7,1.78,5.4],[-5.83,-1.84,2.31,6.23],['sxxs','x.xx','x..x','xxss'],y,.74);
  });
}

function greatStairs(m) {
  // Four sets of 33 steps in the 60 m front. The positions of individual
  // joints, the flight widths and the side wall heights are estimates.
  const foot=-7.8;
  const shade=(x,z,a,b)=>{
    const width=Math.max(0,1-Math.abs(z-140)*.071)*9.34;
    const turf=(Math.abs(x-46)-6.3-width)*.13+.13*sin(x*.46+z*.73)+.23*(a-.5);
    const soil=blend(0xb39a74,0x84824e,turf);
    return tint(soil,.936+.124*b-.033*cos(.343*x+.195*z));
  };
  lawn(m,46,152.6,60,54.8,foot,0x978461,2,[2.18,shade]);
  // The walking strip descends by 30 cm onto the existing approach.
  if(m.near)meadow(m,46,181.52,60,3.04,foot-.162,1.64,shade,-.324/3.04);
  else m.face([16,foot,180],[76,foot,180],[76,foot-.324,183.04],[16,foot-.324,183.04],0x978461);
  for(let i=0;i<3;i++)m.tread(46,180+3.04*(i+.5)/3,60,3.04/3,foot-.108*(i+.5));
  for(const s of sides){
    stairs(m,46+25.71*s,125.2,7.86,12.22,33,0,foot,true);
    stairs(m,46+8.035*s,125.2,7.17,12.22,33,0,foot,true);
    const x=46+16.7*s;
    facing(m,x,125.2,9.44,-3.99,0);
    bank(m,x-4.72,x+4.72,125.2,11.49,-3.91,-6.51);
    facing(m,x,136.69,9.44,foot,-6.51);
  }
  bank(m,41.91,50.09,125.2,12.22,0,foot);
  // The present inscription stones share a shallow apron between the
  // middle flights. Photographs from before inscription show fewer signs.
  m.box(46,138.4,8.13,1.924,foot,foot+.137,grey,m.near?TEX.stone:0,1.09,.16,0xc8bca7);
  m.tread(46,138.4,8.13,1.924,foot+.137);
  m.frame(46,138.2,0,()=>markers(m,foot+.137));
  if(m.near){
    for(let i=0;i<9;i++)block(m,42.4+i*.9,139.24,.868,.233,foot+.136,foot+.186,tint(limestone,.894+.11*variation(i,4)),.033);
    for(const s of sides){
      const x=46+s*16.7;
      for(let j=0;j<8;j++){
        const v=variation(j,x),z=125.98+v*.92;
        crown(m,x+s*(1.23+j*.398),z,-4.32-(z-126)*.23,.54+.264*v,.829+.594*v,
          j*.357,tint(0x516837,.83+.31*v));
      }
      for(let i=0;i<27;i++){
        const z=139.71+38.9*variation(i+.38,s);
        const u=46+s*(15.82+13.26*variation(i+.13,z));
        tuft(m,u,z,foot);
      }
    }
  }
  for(const [x,z,h,fir] of [[16.86,146.41,12.8],[26.36,138.92,10.93,true],[32.21,141.55,13.78],
    [62.73,141.47,13.44],[74.41,153.17,12.39,true],[21.74,169.47,10.34],
    [25.97,158.76,14.16],[66.87,161.82,14.84]])
    tallTree(m,x,z,foot,h,x*.22,fir);
}

export function manwoldae(m) {
  const grass=(u,v,a,b)=>{
    const wear=Math.max(0,1-Math.abs(u-45.49+sin(v*.143)*1.65)/4.52);
    return tint(blend(0x738246,0x9c8d54,wear*.37+.38*a),.91+.155*b);
  };
  lawn(m,46,73.6,60,103.2,0,0x6c8248,8.16,[3.24,grass]);
  lawn(m,76.5,-22,60,76,1,0x74884e);
  lawn(m,82.5,-83.5,57,47,3.16,moss,3.35);
  // Narrow links across changes in grade are distinct from the great stairs.
  lawn(m,62,19,28,6,0,moss);
  stairs(m,61.92,16,5.14,2.13,5,1,0);
  stairs(m,79.33,-60,4.85,4.68,12,3.16,1);
  greatStairs(m);
  changhap(m);
  sinbong(m);
  gateOfHoegyong(m);
  hoegyong(m);
  janghwa(m);
  wondok(m);
  westExcavation(m);
  if(m.near){
    for(let i=0;i<27;i++){
      const x=27.41+38*variation(i,2),z=73.92+38*variation(2,i);
      tuft(m,x,z,.002);
    }
  }
}
