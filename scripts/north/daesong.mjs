// South Gate of Taesong Fortress, Kwangbopsa and the two Jongro shrines.
// OSM w1222100886, w974980487-92, w235166330 and w235166419. Local +z
// faces the entrance. The two temple courts rise towards the mountain.
import { PI, TAU, TEX, abs, cos, sin, min, max, hypot, mix, tint } from './model-kit.mjs';

const sides=[-1,1], grey=0xbab6a8, granite=0xe6dfce, pale=0xeee5cf, plaster=0xf2e9d9;
const pine=0x20473f, jade=0x357061, brick=0x9a4932, vermilion=0x9e4231, dark=0x3f2320;
const wood=0x69362c, gilt=0xc38e48, tile=0x505155, slate=0x343a40, sand=0xc3ac87;
const up=([x,y,z],h)=>[x,y+h,z];
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const bays=(span,n)=>n===3?[-.5,-.19,.19,.5].map(v=>v*span):seq(n+1,i=>(i/n-.5)*span);
function patch(x,y,w,h) {
  const u=q=>(q-2.304)/251.392,v=q=>1-u(q);
  return [[u(x),v(y+h)],[u(x+w),v(y+h)],[u(x+w),v(y)],[u(x),v(y)]];
}
// Borrow just the roof edge, tie beams and joinery from the existing atlas.
const drip=patch(3,203,250,31), rafters=patch(3,237,250,16);
const blossom=patch(121,4,128,32), corbel=patch(120,67,46,63);
const flowers=patch(3.5,4,53,129), lattice=patch(61.5,4,53,129);
const grid=patch(54,79,47,86), planks=patch(106,78,52,88);
function panel(m,x,z,w,y,h,c,uv,tex=TEX.arch){
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],c,uv?tex:0,uv);
}
function stone(m,x,z,w,d,y,t,c=granite){
  m.box(x,z,w,d,y,t,c,m.near?TEX.stone:0,.98,.41);
}
function floor(m,x,z,w,d,h,c=granite,base=-.68,pave=true){
  stone(m,x,z,w,d,base,h,c);
  if(pave&&m.near){
    const y=h+.03;
    m.wall([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],c,TEX.paving,w/.69,d/.54);
  }
  m.tread(x,z,w,d,h+(pave?.03:0));
}
function flight(m,x,z,w,d,y,h,n,side=.18) {
  const r=(h-y)/n,t=d/n,a=x-w/2,b=x+w/2;
  if(!m.near){
    m.face([a,h,z],[b,h,z],[b,y,z+d],[a,y,z+d],granite);
    return;
  }
  for(let i=0;i<n;i++){
    const Y=h-r*i,Z=z+t*i;
    m.face([a,Y,Z],[b,Y,Z],[b,Y,Z+t],[a,Y,Z+t],i%2?granite:0xd6d1c3);
    m.face([a,Y,Z+t],[b,Y,Z+t],[b,Y-r,Z+t],[a,Y-r,Z+t],grey);
    m.tread(x,Z+t/2,w,t,Y);
  }
  for(const s of sides){
    const u=x+s*(w+side)/2;
    m.tri([x+s*w/2,h,z],[x+s*w/2,y,z+d],[x+s*w/2,y,z],grey);
    m.beam([u,h+.03,z],[u,y+.03,z+d],side,granite);
  }
}

// The cream and black name boards face out in traditional reading order.
// Stroke paths use a 20-unit square, with tapered ends in the baked mesh.
const strokes={
  大:[[1,9,19,7],[10,1,9,10,6,15,1,19],[10,9,14,14,19,18]],
  雄:[[1,6,9,5],[6,1,5,9,1,15],[6,10,3,17,9,15],[7,13,10,18],[14,1,11,6,9,9],[11,6,11,19],[15,1,17,4],[11,6,19,5],[15,6,15,17],[12,10,18,9],[12,13,18,13],[11,18,19,17]],
  天:[[4,4,16,3],[1,10,19,9],[10,4,9,12,6,16,1,19],[10,10,15,16,19,18]],
  王:[[3,4,17,3],[5,10,15,9],[10,4,10,17],[1,18,19,17]],
  解:[[4,1,1,7],[3,3,8,3,6,6],[1,19,3,13,3,7,9,7,9,18,7,17],[6,7,6,16],[3,10,9,10],[2,13,9,13],[11,3,18,2,17,8,15,7],[14,3,13,6,11,8],[12,9,10,14],[12,11,18,11],[15,9,15,19],[10,15,19,14]],
  脫:[[1,18,3,11,3,3,8,2,8,18,5,17],[3,8,8,7],[3,12,8,11],[10,2,13,5],[18,1,15,6],[11,7,18,6,18,11,11,12,11,7],[13,12,12,16,9,19],[16,11,16,18,19,18,19,15]],
  門:[[2,19,2,2,8,2,8,9,2,9],[2,5,8,5],[12,9,12,2,18,2,18,18,14,16],[12,5,18,5],[12,9,18,9]],
  南:[[1,4,19,3],[10,1,9,7],[3,19,3,7,17,7,17,18,14,17],[6,9,8,11],[13,8,11,11],[5,11,15,11],[5,14,15,14],[10,11,10,19]],
  殿:[[1,18,3,12,3,2,10,2,10,5,3,5],[3,9,10,9],[5,6,5,13],[8,6,8,13],[3,13,11,13],[6,15,3,18],[8,15,11,18],[12,8,13,6,13,2,17,2,17,7,19,7],[12,10,18,10,15,16,11,19],[12,12,15,16,19,18]],
  靈:[[4,1,16,1],[2,7,2,4,18,4,18,7],[10,1,10,8],[4,6,7,6],[12,6,16,6],[2,9,5,9,5,12,2,12,2,9],[8,9,12,9,12,12,8,12,8,9],[15,9,18,9,18,12,15,12,15,9],[2,14,18,14],[10,14,10,19],[5,15,3,17],[5,15,7,17],[14,15,12,17],[14,15,17,17],[1,19,19,19]],
  崇:[[4,2,4,5,16,5,16,2],[10,1,10,5],[10,6,10,8],[2,10,2,8,18,8,18,10],[6,11,14,11],[3,14,17,14],[10,14,10,19,7,18],[6,15,2,18],[14,15,18,18]],
  仁:[[7,2,4,7,1,11],[5,7,5,19],[10,5,17,4],[8,16,19,15]]
};
function board(m,name,z,y,w,h,light=false){
  if(!m.near)return;
  const c=light?0x292521:0xf4e6c4;
  m.box(0,z,w+.13,.15,y-.08,y+h+.08,light?wood:0xa58146);
  panel(m,0,z+.107,w,y,h,light?pale:0x251f1b);
  const span=w*.92/name.length;
  [...name].forEach((ch,i)=>{
    const x=(i+.5-name.length/2)*span;
    for(const p of strokes[ch])for(let j=2;j<p.length;j+=2){
      const a=p[j-2],b=p[j-1],u=p[j],v=p[j+1],l=hypot(u-a,v-b);
      const R=1.03/l,dx=u-a,dy=v-b;
      const tip=(q,r,t)=>[x+(q-10+(r-10)*.062)*span/20,y+h*(.5-(r-10)*.042),z+.145+t*.02];
      const corner=(s,t)=>tip((t?u:a)+R*(s*dy+(t?.42:-.53)*dx),(t?v:b)+R*(-s*dx+(t?.42:-.53)*dy),t);
      m.face(corner(.67,0),corner(-.67,0),corner(-1,1),corner(1,1),c);
    }
  });
}

// Hip, gable and half-hip roofs have distinct sections. The lower tier of
// a double roof is a skirt with an actual opening for the next storey.
function roof(m,w,d,e,h,style='paljak',opening){
  const X=w/2,Z=d/2,hip=style==='hip',gable=style==='gable',twin=!!opening;
  const k=twin||hip?1:gable?0:.47, G=twin?opening[0]/2:X-min(.59*X,(hip?.91:k)*Z);
  const B=twin?opening[1]/2:0, curl=min(.91,Z*(gable?.074:.139));
  const y=t=>e+h*(.39*t+.61*t*t), t0=m.near?.24:.29;
  const ext=t=>X+(G-X)*(k?min(t/k,1):0), drop=t=>Z+(B-Z)*t;
  const Y=(t,u)=>y(t)+curl*(1-(hip?.83:.55)*t)*abs(u)**3;
  const n=span=>m.near?2*Math.ceil(span/4.36):4;
  const top=(p,q,a)=>{
    m.beam(up(p,.38*a),up(q,.38*a),a,hip?granite:0xbdb9ab);
    if(m.near)m.beam(up(p,.92*a),up(q,.92*a),a*.52,slate);
  };
  const low=k?(m.near?[0,.51*k,k]:[0,k]):[0];
  const profile=hip||twin?low:[...low,...(m.near?(gable?[.32,.69]:[.74]):[]),1];
  for(let j=0;j<4;j++)m.frame(0,0,j*PI/2,()=>{
    const side=j%2;
    if(side&&gable)return;
    const levels=side?low:profile, count=n(side?d:w);
    const at=(u,t)=>side?[drop(t)*u,Y(t,hip&&t===1?1:u),ext(t)]:[ext(t)*u,Y(t,u),drop(t)];
    for(let i=0;i<count;i++){
      const u=2*i/count-1,v=2*(i+1)/count-1;
      for(let p=1;p<levels.length;p++){
        const t=levels[p-1],r=levels[p],a=at(u,t),b=at(v,t),c=at(v,r),d0=at(u,r);
        const taper=side&&hip&&r===1;
        const color=tint(tile,1-.1*(p===1)+.025*(i%3));
        if(taper)m.tri(a,b,c,color,TEX.tile);
        else m.face(a,b,c,d0,color,TEX.tile);
        const f=up(a,-t0),g=up(b,-t0),q=up(c,-t0),l=up(d0,-t0);
        if(m.near) {
          if(taper)m.tri(f,g,q,pine);
          else m.face(f,g,q,l,0xe1cfad,TEX.tower,rafters);
        }
        if(p===1){
          m.face(f,g,b,a,m.near?0xfff6e1:pine,m.near?TEX.tower:0,drip);
          if(m.near)for(const frac of [.22,.72]){
            const p0=up(mix(f,g,frac),-.035),p1=up(mix(l,q,frac),-.057);
            m.beam(p0,p1,.109,style==='gable'?wood:pine);
          }
        }
      }
    }
    if(side)return;
    for(const s of sides){
      for(let i=1;i<low.length;i++)top(at(s,low[i-1]),at(s,low[i]),.247);
      if(!m.near){
        if(!hip&&!twin){
          m.tri([s*G,y(k)-.26,0],at(s,k),at(s,1),wood);
          m.beam(at(s,k),at(s,1),.16,wood);
        }
        continue;
      }
      const p=at(s,0);
      m.beam(p,[p[0]+s*.12,p[1]+.43,p[2]+.14],.17,slate);
      // A small pendant bell with a fish-shaped clapper at each upturned corner.
      if(!hip&&!twin&&!gable){
        const [x,y,z]=p;
        m.beam([x,y-.14,z],[x,y-.68,z],.041,wood);
        m.ring(x,z,.13,.13,y-.74,.079,.079,y-.55,0x7c7654,6,null);
        m.tri([x,y-.69,z],[x-.12,y-.94,z],[x+.12,y-.92,z],jade);
      }
      if(hip||twin)continue;
      // Timber gable. The curved lower edge follows the return of the hip.
      const centre=[s*G,y(k)+h*.28,0];
      const rim=profile.filter(t=>t>=k);
      for(let i=1;i<rim.length;i++){
        const a=at(s,rim[i-1]),b=at(s,rim[i]);
        m.tri(centre,a,b,0x753829);
        top(a,b,.212);
        m.beam(up(a,-.19),up(b,-.19),.13,gilt);
      }
      const base=t=>[s*G,Y(k,t),drop(k)*t];
      if(gable){
        const a=[s*G,e-.31,0],b=at(s,0);
        m.tri(a,b,centre,wood);
        m.beam(a,b,.23,wood);
      }else{
        for(let i=0;i<n(d)/2;i++)m.tri(centre,base(i*2/n(d)),base((i+1)*2/n(d)),0x753829);
        m.beam(base(0),base(1),.14,gilt);
      }
      m.beam([s*G,y(k),0],[s*G,y(1)+curl*.44,0],.19,pine);
      m.beam([s*G,y(k)+h*.17,0],at(s,gable?.32:.74),.11,vermilion);
    }
  });
  if(twin)return;
  const point=u=>[G*u,Y(1,u),0],count=n(w);
  for(let i=0;i<count;i++)top(point(i*2/count-1),point((i+1)*2/count-1),.29);
  for(const s of sides){
    const p=point(s);
    const a=[p[0]+s*.1,p[1]+.45,0],b=[p[0]-s*.11,p[1]+(hip?.79:.58),0];
    m.beam(p,a,.27,slate);
    m.beam(a,b,.21,slate);
    if(m.near&&hip){
      m.beam(up(p,.27),[p[0]-s*.34,p[1]+.32,0],.26,slate);
      m.beam(b,[b[0]-s*.21,b[1]-.04,0],.13,slate);
    }
  }
}

// A barrel-shaped post. At Sungin the four corner feet are set back
// from the upright heads by eight centimetres along each diagonal.
function post(m,x,z,y,t,r,c,lean=false){
  const a=lean?Math.sign(x)*.057:0,b=lean?Math.sign(z)*.057:0;
  if(!m.near){
    m.beam([x+a,y,z+b],[x,t,z],r*1.81,c);
    return;
  }
  const h=y+min(.24,(t-y)*.07);
  m.ring(x+a,z+b,r*1.27,r*1.27,y,r*1.14,r*1.14,h,grey,8,granite);
  const at=(i,f,R)=>[x+a*(1-f)+R*cos(i*PI/4),h+(t-h)*f,z+b*(1-f)+R*sin(i*PI/4)];
  for(let i=0;i<8;i++)for(const [u,v,A,B] of [[0,.35,.94,1],[.35,1,1,.83]])
    m.face(at(i,u,A*r),at(i+1,u,A*r),at(i+1,v,B*r),at(i,v,B*r),tint(c,1-.046*(i%2)));
  m.rect(x,z,1.84*r,1.84*r,t,y>.9?y:undefined);
}

// The south gate has triangular braces and split cheomcha. At the shrine
// the multicolour ends stop short of an exposed, plain timber centre.
function frame(m,w,d,n,k,y,e,r,{early=false,quiet=false,gable=false,tilt=false,upper=false}={}){
  const col=early?0x62312d:quiet?wood:0x762f2d;
  for(let j=0;j<4;j++)m.frame(0,0,PI*j/2,()=>{
    const side=j%2, list=bays(side?d:w,side?k:n);
    const z=(side?w:d)/2, span=side?d:w;
    const lift=u=>tilt?abs(2*u/span)**2*.12:0;
    for(const x of list.slice(1))post(m,x,z,y,e-.53+lift(x),r,col,tilt&&x===span/2);
    const h=e-(upper?1.02:1.29);
    m.box(0,z,span+.36,.36,h,e+.03,quiet?wood:pine);
    if(!m.near)return;
    m.box(0,z+.15,span+.48,.28,h-.05,h+.12,early?pine:brick);
    m.box(0,z+.18,span+.58,.2,e-.24,e-.11,quiet?dark:jade);
    for(let i=0;i<list.length;i++){
      const x=list[i], Y=e+lift(x);
      if(i+1<list.length){
        const pitch=list[i+1]-x,u=x+pitch/2;
        const c=early?0xf0d59c:0xfff9e3;
        panel(m,u,z+.34,pitch-.08,h+.07,.31,c,early?patch(3,162,250,38):blossom,early?TEX.tower:TEX.arch);
        if(quiet)panel(m,u,z+.38,pitch*.59,h+.07,.32,wood);
        else{
          panel(m,u,z+.25,pitch-.08,e-.45,.31,0xfff7dd,blossom);
          if(early){
            for(const s of sides){
              const a=[u+s*.73,h+.38,z+.24],b=[u+s*.23,e-.31,z+.24];
              m.beam(a,b,.147,brick);
              m.beam([u+s*.77,h+.38,z+.35],[u+s*.25,e-.29,z+.35],.052,gilt);
            }
          }else panel(m,u,z+.39,.56,h+.31,.72,0xeadabf,corbel);
        }
      }
      if(gable&&side)continue;
      // A pair of projecting arms. The ends turn up before meeting the purlin.
      for(let a=0;a<2;a++){
        const H=Y-.84+.34*a,L=.64+.38*a;
        const p=[x,H,z+.15],q=[x,H,z+L],b=[x,H+.22,z+L+.21];
        m.beam(p,q,.215,a?pine:brick);
        m.beam(q,b,.194,a?jade:wood);
        m.beam(up(p,.11),up(q,.11),.073,gilt);
        m.beam([x-.38-a*.14,H+.13,z+L],[x+.38+a*.14,H+.13,z+L],.146,a?brick:pine);
      }
      panel(m,x,z+.91,.31,Y-.96,.33,pale,corbel);
    }
  });
}
function screen(m,x,z,w,y,h,type='lattice'){
  const plain=type==='grid',colored=type==='flowers';
  panel(m,x,z,w,y,h,plain?0xd4b087:0xf3e9d8,plain?grid:colored?flowers:lattice,plain?TEX.rim:TEX.arch);
  if(!m.near)return;
  m.box(x+w/2,z+.027,.071,.086,y,y+h,plain?0x9d7741:jade);
  if(!colored)return;
  // Blue and red flower lattice above two dark green, oval lower panels.
  const dx=w*.246,dy=h*.109;
  for(let i=-1;i<=1;i++)for(let j=0;j<5;j++){
    const X=x+dx*i,Z=z+.056,Y=y+.42*h+dy*j;
    const R=dx*.49,T=dy*.52;
    const c=(i+j)%2?0x4c99ab:0xda7b57;
    m.face([X-R,Y,Z],[X,Y-T,Z],[X+R,Y,Z],[X,Y+T,Z],c);
    m.tri([X-.04,Y-.03,Z+.03],[X+.04,Y-.03,Z+.03],[X,Y+.052,Z+.03],pale);
  }
  for(const Y of [.06,.28,.95])panel(m,x,z+.04,w-.03,y+Y*h,.066,jade);
}
function row(m,x,z,w,y,h,n,type){
  if(!m.near){
    panel(m,x,z,w,y,h,type==='flowers'?0x745345:0x463931);
    return;
  }
  const pitch=w/n;
  for(let i=0;i<n;i++)screen(m,x+(i+.5-n/2)*pitch,z,pitch,y,h,type);
}
function shrub(m,x,z,y,r,h,c,scale=.86){
  const q=r*scale;
  m.ring(x,z,r*.73,q*.78,y-.16,r,q,y+h*.59,tint(c,.92),7,null);
  m.ring(x,z,r,q,y+h*.59,r*.46,q*.47,y+h,c,7,tint(c,1.1));
  m.rect(x,z,r*1.57,q*1.41,y+h*.84);
}
function cedar(m,x,z,y,h,seed){
  const u=x+sin(seed)*.47,v=z+cos(seed)*.42;
  m.beam([x,y-.51,z],[u,y+h*.82,v],.26,0x594132,5);
  m.rect(x,z,.31,.31,y+h*.86);
  const wide=h>7.9,spread=wide?.231:.163;
  for(let j=0;j<6;j++){
    const a=j*2.4+seed,r=h*spread*(1-.051*j);
    const dx=r*(j===5?.21:wide?.81:.56);
    const X=u+dx*cos(a),Z=v+dx*sin(a),H=y+h*((wide?.49:.31)+j*(wide?.071:.101));
    const c=[0x354f35,0x43633a,0x516a3e,0x466038][(j+seed)%4];
    if(j!==5)m.beam([x+(u-x)*.67,H-.2*h,z+(v-z)*.67],[X,H,Z],.134,0x564638);
    m.ring(X,Z,r*.39,r*.33,H-r*.51,r,r*.87,H,tint(c,.84),6,null,a);
    m.ring(X,Z,r,r*.87,H,r*.49,r*.42,H+r*(wide?.74:1.16),c,6,tint(c,1.09),a);
  }
}

// Fortress, AKS E0014506 and E0059958. The tall opening has curved,
// narrowing jambs and a straight lintel. The projecting wings frame it.
const terrace=7.35;
function portal(m) {
  const d=6.87,H=terrace,R=2.31;
  const profile=[[R,-.61],[R,1.78],[2.18,2.99],[1.91,4.04],[1.53,4.94],[1.04,5.65]];
  for(const s of sides){
    const span=12.45-R,u=s*(R+span/2);
    stone(m,u,0,span,2*d,-1.21,H);
    m.tread(u,0,span,2*d,H);
    for(let i=1;i<profile.length;i++){
      const [r,y]=profile[i-1],[q,t]=profile[i];
      m.wall([s*r,y,-d],[s*r,y,d],[s*q,t,-d],[s*q,t,d],grey,TEX.stone,12,2);
      if(i===1)continue;
      for(const v of sides){
        const z=v*d;
        const a=[s*r,y,z],b=[s*q,t,z],c=[s*R,t,z];
        if(i===2)m.tri(a,b,c,granite);
        else m.face(a,b,c,[s*R,y,z],granite);
      }
    }
    // The game resolves a single walking level at a time. Keep the upper
    // galleries on the stone piers with a balustrade beside the open span.
    if(m.near){
      const x=s*2.52;
      for(const h of [.42,.93])m.box(x,0,.14,12.39,H+h,H+h+.14,wood);
      for(let j=-4;j<=4;j++)m.box(x,j*1.54,.14,.15,H,H+1.11,brick);
      m.rect(x,0,.23,12.5,H+1.14,H);
    }
  }
  m.box(0,0,2*R,d*2,5.65,H,granite,TEX.stone,1.04,.41);
  m.rect(0,0,2*R,d*2,H,5.62);
  if(!m.near)return;
  for(const s of sides)m.frame(0,0,s>0?0:PI,()=>{
    for(const v of sides){
      // The stone surround widens towards the crown.
      for(let i=1;i<profile.length;i++){
        const edge=(j,a)=>[v*(profile[j][0]+a*(.46+.02*j)),profile[j][1]+a*max(0,j-1)*.084,d+.043];
        m.face(edge(i-1,0),edge(i-1,1),edge(i,1),edge(i,0),i%2?grey:0xcfc8b7);
      }
      for(let u=1;u<6;u++){
        const x=v*(.36+u*1.98);
        m.box(x,d+.085,.39,.29,H-.53,H-.13,grey);
        panel(m,x,d+.26,.19,H-.44,.2,0x756f62);
      }
    }
    m.face([-1.04,5.65,d+.06],[1.04,5.65,d+.06],[1.6,5.99,d+.06],[-1.6,5.99,d+.06],0xc4bda9);
  });
  for(const z of [-4.21,0,4.21]){
    m.box(0,z,2.38,.44,5.55,5.81,grey);
    for(const s of sides){
      for(let i=1;i<profile.length;i++){
        const p=j=>[s*profile[j][0],profile[j][1],z];
        m.beam(p(i-1),p(i),.23,0xb7b5ae);
      }
    }
  }
}
function parapet(m,x,z,w,n,slits){
  const y=terrace,d=.38,h=slits?.41:1.07;
  if(!m.near){
    m.box(x,z,w,.43,y,y+1.14,granite);
    return;
  }
  stone(m,x,z,w,d,y,y+h,0xeee8d9);
  m.rect(x,z,w,d,y+1.15,y-.04);
  if(!slits){
    m.box(x,z,w+.04,.49,y+h,y+h+.093,grey);
    return;
  }
  const count=n*7-1,pitch=w/count;
  for(let i=0;i<count;i+=2){
    const X=x-w/2+pitch*(i+.5);
    m.box(X,z,pitch+.083,d,y+.41,y+1.05,(i%3)?granite:0xd4cfc2);
  }
  for(let j=0;j<n;j++){
    const u=x-w/2+pitch*(3+7*j);
    m.box(u,z,pitch*6,.47,y+1.05,y+1.21,granite);
  }
}
function wing(m,s){
  const h=terrace;
  // A rectangular bastion on each side, the inner walls framing the court.
  const wall=(x,z,w,d)=>{
    stone(m,s*x,z,w,d,-1,h);
    m.tread(s*x,z,w,d,h);
  };
  wall(17.15,14.37,10.28,14.92);
  wall(18.11,4.05,11.32,5.72);
  parapet(m,s*17.15,21.65,10.28,3,true);
  parapet(m,s*18.11,1.37,11.32,1,false);
  m.frame(0,0,PI/2,()=>{
    parapet(m,14.37,-s*12.2,14.53,1,false);
    parapet(m,14.37,-s*22.1,14.56,1,false);
    parapet(m,4.05,-s*23.56,5.64,1,false);
  });
  if(m.near)m.frame(s*23.78,4.05,-s*PI/2,()=>{
    for(let j=0;j<2;j++)for(const side of sides){
      const z=.034,x=side*1.19,y=.13+3.25*j,w=1.95;
      panel(m,x,z,w,y,2.78,0x706963);
      panel(m,x,z+.03,w-.23,y+.16,2.45,side<0&&!j?0x5b4f66:0x454145);
      m.box(x,z+.08,.09,.08,y+.13,y+2.64,grey);
      m.box(x,z+.08,w,.08,y+1.32,y+1.45,grey);
    }
  });
  m.frame(s*12.45,-.96,-s*PI/2,()=>{
    const run=12.52,width=2.92,land=1.31,far=land+run;
    floor(m,0,land/2,width,land,h,granite,-.8,false);
    flight(m,0,land,width,run,.035,h,42);
    for(const sign of sides){
      const a=sign*width/2,b=sign*(sign===s?5.64:2.15);
      const body=0x8b883f;
      m.face([a,h,0],[b,h,0],[b,h,land],[a,h,land],body);
      for(let j=0;j<2;j++){
        const t=j*.5,r=t+.5,z=land+run*t,q=land+run*r;
        const p=u=>[u,h*(1-t),z],v=u=>[u,h*(1-r),q];
        m.face(p(a),p(b),v(b),v(a),j?0x817f44:body);
      }
      // Stone courses on the sloping cheek, level with the tower footing.
      for(let j=0;j<3;j++){
        const t=j/3,q=(j+1)/3;
        const p=(f,l)=>[b,f*h,land+(l?run*(1-f):0)];
        const uv=[[0,0],[1-t,0],[1-q,.84],[0,.84]];
        if(j===2)m.tri(p(t,0),p(t,1),p(q,1),granite,TEX.stone,uv);
        else m.face(p(t,0),p(t,1),p(q,1),p(q,0),granite,TEX.stone,uv);
      }
      m.beam([b,h,land],[b,0,far],.137,grey);
      m.wall([b,-.75,0],[b,-.75,land],[b,h,0],[b,h,land],granite,TEX.stone,2,16);
      m.face([b,-.75,land],[b,-.75,far],[b,0,far],[b,0,land],grey);
      m.rect((a+b)/2,far/2,abs(b-a),far,h+.1);
      if(!m.near)continue;
      const x=sign*1.23;
      stone(m,x,.18,.36,.63,h,h+2.36);
      m.rect(x,.18,.38,.65,h+2.36,h-.14);
      panel(m,x,.54,.17,h+.18,1.92,0xbdb7ab);
    }
    m.box(0,.17,3.05,.84,h+2.36,h+2.63,granite);
  });
}
function gateTower(m) {
  const h=terrace;
  frame(m,18.81,8.78,5,2,h,11.94,.315,{early:true});
  frame(m,15.73,6.88,5,2,11.78,15.85,.253,{early:true,upper:true});
  roof(m,25.67,14.54,11.94,1.06,'skirt',[15.69,6.84]);
  roof(m,22.34,11.78,15.85,2.62,'hip');
  for(const s of sides)m.frame(0,0,s>0?0:PI,()=>{
    parapet(m,0,6.65,23.99,6,true);
    board(m,'門南',4.99,10.02,2.15,1.07,true);
    if(!m.near)return;
    for(const h of [13.12,13.87])m.box(0,3.48,15.81,.123,h,h+.087,wood);
    for(let j=-20;j<=20;j++)m.box(j*.376,3.48,.071,.09,13.19,13.88,brick);
    // The continuous red-flower band below the two rows of braces.
    for(const [span,z,y] of [[18.83,4.39,9.95],[15.76,3.44,14.03]]){
      m.box(0,z,span,.21,y,y+.28,jade);
      for(let i=0;i<5;i++){
        const x=(i-2)*span/5;
        panel(m,x,z+.19,span/5,y,.29,0xffe6b3,blossom);
      }
      for(let i=-7;i<=7;i++)m.box(i*span/15,z,.087,.097,y+.25,y+.81,wood);
    }
    for(const v of sides){
      post(m,v*2.1,2.25,h,15.26,.28,wood);
      m.beam([v*7,11.71,3.73],[v*8.78,10.87,4.15],.21,jade);
    }
  });
  m.box(0,0,15.68,6.9,11.63,11.91,wood);
}
export function daesong(m) {
  m.frame(.34,-10.56,0,()=>{
    portal(m);
    for(const s of sides)wing(m,s);
    gateTower(m);
  });
  if(!m.near)return;
  floor(m,.09,-2.62,4.28,40.52,.036,0xcac5b5);
  for(const s of sides){
    const x=s*7.09;
    m.box(x,3.6,8.64,12.17,-.68,.113,0x8e915d);
    shrub(m,x,3.67,.125,1.51,4.18,0x3a6038);
    shrub(m,x+s*2.45,.56,.124,.96,1.59,0x45603a);
    shrub(m,x-s*2.36,-.31,.121,.86,1.74,0x637943);
    stone(m,x,9.76,8.95,.43,-.29,.44,grey);
    for(const u of sides)stone(m,x+u*4.32,3.59,.32,12.11,-.26,.33,grey);
  }
}

// Kwangbopsa, AKS E0005131 and E0070846. A 5.6 m octagon with two
// lotus courses, a niche on the first body and double stepped bearings.
const court=1.72;
function pagoda(m){
  const y=court;
  const ring=(a,r,b,R,c=granite)=>m.ring(0,0,r,r,y+a,R,R,y+b,c,8,null,PI/8);
  ring(-.06,1.21,.14,1.21,grey);
  ring(.14,1.21,.17,1.07);
  ring(.17,1.07,.34,1.07);
  ring(.34,1.07,.58,.65);
  ring(.58,.65,.65,.57);
  ring(.65,.57,1.21,.57);
  ring(1.21,.57,1.31,.64);
  ring(1.31,.64,1.6,1.11,0xd4cebe);
  ring(1.6,1.11,1.7,1.11);
  ring(1.7,1.11,1.72,.49);
  m.rect(0,0,2.18,2.18,y+2.15);
  if(m.near)for(let i=0;i<8;i++)m.frame(0,0,i*PI/4,()=>{
    for(const s of sides)m.box(.19*s,.537,.055,.04,y+.67,y+1.19,0xeeeae1);
    for(const a of [-1,0,1]){
      // Each petal stands proud of a bevelled stone face.
      const x=a*.266,v=x*.59;
      for(const high of [true,false]){
        const b=y+(high?1.34:.57),e=y+(high?1.58:.35);
        const p=[v,b,.624],q=[x,e,1.04],t=[(x+v)/2,(b+e)/2,.894];
        for(const s of sides){
          const u=[x+s*.127,e,1.02];
          m.tri(t,p,u,s>0?granite:pale);
          m.tri(t,u,q,s>0?pale:granite);
        }
      }
    }
  });
  let b=1.72;
  for(const [index,H] of [2.61,3.34,3.97,4.49,4.94].entries()){
    const r=.49-index*.05,R=.86-index*.1,A=H-.34+index*.023;
    ring(b,r,A,r,0xe5ded1);
    ring(A,r,A+.056,r+.045,grey);
    ring(A+.056,r+.045,A+.105,R*.88);
    const count=m.near?4:2;
    for(let j=0;j<8;j++)m.frame(0,0,j*PI/4,()=>{
      if(m.near)for(const s of sides){
        const x=r*.31*s;
        panel(m,x,r*.924+.013,.045,y+b,A-b,pale);
      }
      const p=(u,w,h,c)=>[u*w*sin(PI/8),y+h+c*abs(u)**3,w*cos(PI/8)];
      for(let k=0;k<count;k++){
        const a=2*k/count-1,v=2*(k+1)/count-1;
        const levels=[[R*.88,A+.105,0],[R,A+.132,.047],[R,H-.105,.082],[r-.05,H,0]];
        for(let t=1;t<levels.length;t++){
          const P=levels[t-1],Q=levels[t];
          m.face(p(a,...P),p(v,...P),p(v,...Q),p(a,...Q),[0,grey,granite,pale][t]);
        }
      }
    });
    b=H;
  }
  if(m.near){
    panel(m,0,.484,.206,y+1.76,.35,grey);
    panel(m,0,.516,.143,y+1.78,.29,0x868077);
  }
  ring(4.94,.24,5.04,.26);
  ring(5.04,.26,5.12,.19,grey);
  ring(5.12,.19,5.21,.32);
  ring(5.21,.32,5.31,.25);
  ring(5.31,.25,5.36,.123);
  ring(5.36,.123,5.48,.167,grey);
  ring(5.48,.167,5.59,.095);
  m.disc(0,0,.095,y+5.59,y+5.613,pale,8);
}
function daeung(m) {
  const w=11.68,d=8.83,y=court+1.23,e=y+4.64,upper=e+3.27;
  floor(m,0,0,14.25,11.24,y-.032,plaster,court-.17);
  flight(m,0,5.62,3.17,2.03,court,y,7,.21);
  for(const s of sides){
    const u=s*2.18;
    m.face([u-.49,y,5.62],[u+.49,y,5.62],[u+.49,court,7.65],[u-.49,court,7.65],granite,TEX.paving);
    m.rect(u,6.63,.98,2.03,y);
  }
  frame(m,w,d,3,3,y,e,.29);
  frame(m,9.15,6.13,3,2,e-.02,upper,.23,{upper:true});
  roof(m,17.48,14.57,e,1.12,'skirt',[9.11,6.09]);
  roof(m,14.25,11.33,upper,2.08);
  m.box(0,-.77,w-.2,d-1.63,y,e,0x4e2f29);
  m.rect(0,-.77,w-.2,d-1.63,e);
  m.box(0,0,8.95,5.98,e-.06,upper+.11,0x64362a);
  for(let j=0;j<4;j++)m.frame(0,0,j*PI/2,()=>{
    const side=j%2,W=side?d:w,Z=(side?w:d)*.5;
    const U=side?6.13:9.15,V=(side?9.15:6.13)*.5;
    const marks=bays(W,3);
    for(let i=0;i<3;i++){
      const offset=(marks[i]+marks[i+1])/2,pitch=marks[i+1]-marks[i]-.24;
      if(!j&&i===1){
        // An open central bay reveals a shadowed threshold.
        panel(m,0,Z-1.39,pitch+.13,y,2.69,0x2c1b18);
        if(m.near)for(const s of sides){
          m.frame(s*(pitch/2-.27),Z-.42,s*1.06,()=>{
            row(m,0,0,1.07,y+.14,2.42,1,'flowers');
            m.rect(0,0,1.07,.096,y+2.63);
          });
          m.box(s*1.31,Z-1.35,.17,.23,y,y+2.61,0x562922);
          panel(m,s*.86,Z-1.31,.68,y+.41,1.61,0x62554c,lattice);
          m.disc(s*.82,Z-1.19,.12,y+.14,y+.87,0x8a5d32,7);
          m.ring(s*.82,Z-1.19,.13,.13,y+.87,.197,.197,y+1.01,0xba8748,7,gilt);
        }
      }else{
        row(m,offset,Z+.012,pitch,y+.14,2.42,4,j===0?'flowers':'lattice');
        m.rect(offset,Z-.1,pitch+.11,.34,y+2.64);
      }
      if(!m.near)continue;
      panel(m,offset,Z+.063,pitch,y+.016,.19,brick);
      for(let k=0;k<4;k++){
        const x=offset+pitch*(k-1.5)/4;
        panel(m,x,Z+.076,pitch/4-.035,y+2.6,.74,pale,blossom);
        panel(m,x,Z+.082,pitch/4-.032,y+2.91,.52,0xfedcd8,corbel);
      }
    }
    if(!m.near)return;
    for(let i=0;i<7;i++){
      const x=(i-3)*U/7;
      panel(m,x,V+.03,U/7-.046,e+.91,.61,0xf6e4d8,blossom);
      panel(m,x,V+.06,U/7-.09,e+1.59,.66,pale,corbel);
    }
  });
  board(m,'殿雄大',d/2+.74,y+2.78,2.69,.88);
  if(!m.near)return;
  for(const s of sides){
    const x=5.61*s;
    m.box(x,6.49,5.64,2.33,court,court+.109,0x617039);
    stone(m,x,7.61,5.73,.2,court-.14,court+.19);
    for(let i=0;i<4;i++){
      const X=x+(i-1.5)*1.31;
      shrub(m,X,6.49,court+.12,.98,1.25+.13*sin(i+s),0x4d6739);
      for(let k=0;k<13;k++){
        const a=TAU*k/13,u=X+.74*cos(a),v=6.49+.61*sin(a);
        m.tri([u-.12,court+.78,v+.08],[u+.22,court+.78,v-.09],
          [u+.17*cos(a),court+1.44+.18*sin(i+k),v+.18*sin(a)],k%2?0x567238:0x607d41);
      }
    }
  }
}
function monksHall(m) {
  const y=court+.45,w=12.05,d=5.29,e=y+3.28;
  floor(m,0,0,13.66,6.44,y-.02,0xb18a6b,court-.2);
  frame(m,w,d,5,2,y,e,.19,{quiet:true,gable:true});
  roof(m,15.36,8.52,e,1.9,'gable');
  m.box(0,0,w-.17,d-.15,y,e,plaster);
  m.rect(0,0,w,d,e);
  for(let i=0;i<5;i++){
    const x=(i-2)*w/5,z=d/2+.048;
    if(i%2===0){
      row(m,x,z,2.06,y+.11,1.97,3,'lattice');
      flight(m,x,3.22,1.58,.88,court,y,3,.096);
    }else panel(m,x,z,1.98,y+.23,1.83,plaster);
  }
  for(const s of sides)panel(m,0,s*(d/2+.11),w,y,.13,0xd1a542);
}

// Recessed bays at Haethal and Chonwang Gates. Small riders on an elephant
// and lion and four painted guardians are visible from the open passage.
function effigy(m,y,kind){
  const guardian=kind>1,scale=guardian?1:.66,Y=y+(guardian?.19:1.04);
  const robe=[0xa04a2d,0xb48043,0x336d67,0xb45033,0x704456,0x406080][kind];
  const face=guardian?0xcc8860:0xe7bd82;
  if(!guardian){
    const c=kind?0xb28b57:0xaaa18e;
    m.ring(0,0,.53,.34,y+.34,.49,.36,y+.99,c,8,c);
    m.ring(-.42,.15,.29,.22,y+.71,.27,.23,y+1.21,tint(c,1.1),8,c);
    for(const s of sides){
      m.disc(s*.36,.19,.128,y,y+.54,c,6);
      m.box(-.42+s*.13,.38,.06,.04,y+1.01,y+1.08,dark);
    }
    if(!kind){
      m.beam([-.4,y+.94,.37],[-.54,y+.36,.56],.18,c,6);
      m.beam([-.54,y+.36,.56],[-.76,y+.51,.56],.127,c,6);
    }
  }
  const p=(x,h,z)=>[x*scale,Y+h*scale,z*scale];
  const waist=Y+.67*scale,neck=Y+1.42*scale;
  m.ring(0,0,.58*scale,.39*scale,Y,.31*scale,.24*scale,waist,robe,7,null);
  m.ring(0,0,.31*scale,.24*scale,waist,.41*scale,.255*scale,neck,robe,7,robe);
  m.disc(0,0,.36*scale,waist-.04,waist+.055,gilt,8);
  for(const s of sides){
    const a=p(s*.33,1.27,0),b=p(s*.49,1,.19),c=p(s*.3,s<0?.92:1.34,.43);
    m.beam(a,b,.31*scale,robe);
    m.beam(b,c,.22*scale,tint(robe,1.18));
    m.disc(c[0],c[2],.097*scale,c[1]-.077,c[1]+.076,face,6);
    m.beam(p(0,.82,.25),p(.31*s,1.31,.21),.063*scale,gilt);
  }
  m.ring(0,0,.17*scale,.178*scale,neck,.263*scale,.26*scale,Y+1.86*scale,face,8,face);
  m.ring(0,0,.27*scale,.28*scale,Y+1.84*scale,.111*scale,.102*scale,Y+(guardian?2.35:2.04)*scale,guardian?brick:dark,8,gilt);
  for(const s of sides){
    m.beam(p(.056*s,1.67,.264),p(.176*s,1.71,.188),.047,dark);
    if(guardian)m.beam(p(.15*s,1.91,.05),p(.33*s,2.15,0),.088,gilt);
  }
  if(guardian){
    m.tri(p(-.148,1.56,.197),p(0,1.13,.34),p(.148,1.56,.197),dark);
    m.beam(p(.32,.25,.54),p(.32,2.11,.54),.064,gilt,5);
    m.face(p(.18,2,.54),p(.36,1.95,.54),p(.46,2.34,.54),p(.31,2.21,.54),kind%2?grey:jade);
  }
}
function templeGate(m,upper){
  const w=10.21,d=upper?6.86:5.08,z=d/2,y=upper?court:.18;
  const e=y+(upper?4.52:4.19), h=e-y-1.33;
  frame(m,w,d,3,2,y,e,.233,{gable:true});
  roof(m,upper?13.64:13.42,upper?10.27:8.53,e,2.04,'gable');
  board(m,upper?'門王天':'門脫解',z+.64,e-1.46,2.16,.81);
  const r=w*.19,L=w*.5-r;
  for(const s of sides){
    const x=s*(r+L/2);
    for(const v of sides)m.frame(0,0,v>0?0:PI,()=>{
      m.box(x,z-.08,L-.13,.19,y,e-.62,plaster);
      for(const a of [.05,h*.52,h-.16])m.box(x,z+.045,L,.124,y+a,y+a+.13,wood);
      if(m.near){
        panel(m,x,z+.14,L-.23,e-1.19,.21,0xfff7db,blossom);
        if(!upper)panel(m,x,z+.073,L-.26,y+h-.56,.23,0xdac590,grid,TEX.rim);
      }
    });
    m.box(s*w*.49,0,.16,d,y,e,plaster);
    m.box(s*w*.493,0,.21,d,y+h*.51,y+h*.51+.13,wood);
    m.rect(x,0,L+.12,d,e);
    if(!m.near)continue;
    m.box(s*(r+.68),0,1.26,d-.31,y,y+.34,wood);
    m.box(s*(r+1.48),0,.16,d,y,e,0x453028);
    m.box(s*(r+.068),0,.119,d,y+.78,y+.94,wood);
    for(let i=1;i<14;i++)m.box(s*(r+.068),-z+d*i/14,.069,.068,y+.24,y+.79,wood);
    for(let j=0;j<(upper?2:1);j++)m.frame(s*(r+.85),upper?d*(j-.5)*.44:0,s*PI/2,()=>{
      effigy(m,y+.34,upper?(s<0?2:4)+j:s<0?0:1);
    });
    m.frame(s*(r-.06),z-.87,s*PI/2,()=>{
      panel(m,0,.04,1.53,y+.06,h-.21,0xb19381,planks,TEX.rim);
      m.rect(0,0,1.54,.16,y+h);
    });
  }
  if(!m.near)return;
  m.box(0,0,4.21,d,e-.34,e-.19,0xd3bd93);
  for(let i=-4;i<=4;i++)m.box(.435*i,0,.152,d,e-.415,e-.288,jade);
  for(const q of [-z+.51,0,z-.51]){
    m.box(0,q,r*2,.32,e-.91,e-.38,wood);
    panel(m,0,q+.18,r*2,e-.89,.43,pale,blossom);
  }
}
function lotusPond(m,x,z){
  const c=0x4c7368;
  m.ring(x,z,4.86,3.06,-.26,4.78,2.98,.32,grey,16,null);
  m.ring(x,z,4.78,2.98,.32,4.46,2.69,.345,granite,16,null);
  m.ring(x,z,4.34,2.6,.19,4.46,2.69,.345,0x556254,16,null);
  m.ring(x,z,4.34,2.6,-.14,4.34,2.6,.19,c,16,c);
  m.block(seq(16,i=>[x+4.8*cos(i*PI/8),z+3.01*sin(i*PI/8)]),.59);
  for(let i=0;i<28;i++){
    const t=i*2.39,r=1+.7*sin(i*1.4),u=x+r*2.01*cos(t),v=z+r*1.08*sin(t);
    m.ring(u,v,.31,.22,.22,.31,.22,.26,i%2?jade:0x799059,6,0x889f69,i);
    if(i%5===0)m.ring(u,v,.051,.05,.26,.142,.124,.45,0xf1c1b5,6,0xffdac3);
  }
}
export function kwangbop(m) {
  // OSM service lane enters at the east of the upper courtyard. Leave it
  // open. The lower court rises ten steps to the second gate.
  const axis=-8.37;
  floor(m,axis,-18.56,51.31,62.14,court,sand,-.9,false);
  floor(m,axis,7.3,11.21,9.87,court+.028,grey,court-.21);
  flight(m,axis,12.51,3.61,3.29,.09,court,10,.09);
  floor(m,axis,38.23,11.88,6.67,.147);
  m.frame(axis,-36.26,0,()=>daeung(m));
  m.frame(axis,-15.87,0,()=>pagoda(m));
  m.frame(-26.99,-16.51,-PI/2+.029,()=>monksHall(m));
  m.frame(9.91,-15.38,PI/2+.041,()=>monksHall(m));
  m.frame(axis,7.31,0,()=>templeGate(m,true));
  m.frame(axis,38.23,0,()=>templeGate(m,false));
  if(!m.near)return;
  m.box(axis,25.31,7.96,18.96,-.53,.09,sand);
  m.tread(axis,25.31,7.96,18.96,.09);
  lotusPond(m,-24.7,24.9);
  for(const s of sides){
    // Clipped hedges flanking the stair, ascending with the treads.
    const x=axis+s*2.63;
    for(let j=0;j<6;j++)shrub(m,x,12.61+.535*j,.15,.81,1.89-j*.294,0x718344);
    for(let j=0;j<4;j++){
      const u=axis+s*(4.85+j*.69),z=15.21+j*2.18;
      cedar(m,u,z,0,6.35+1.97*cos(j+s),j+1);
      shrub(m,u+s*.98,z+.23,.06,1.31,1.68+.32*sin(j),0x53693a);
    }
    for(let j=0;j<5;j++){
      shrub(m,axis+s*(4.61+2.41*j),33.41,0,1.43,1.37,0x5a773c);
      cedar(m,axis+s*(22.94+.67*sin(j)),-37.32+4.92*sin(j*2),court,8.44+cos(j),j+4);
    }
    for(let j=0;j<4;j++)cedar(m,axis+s*(2.81+j*5.64),-46.59+sin(j),court,9.54+2.23*cos(j+s),j);
    stone(m,axis+s*7.14,-17.41,.18,18.17,court-.05,court+.154);
    for(const z of [-47.4,-44.83,-42.43])shrub(m,axis+s*12.6,z,court,1.81,1.46,0x566533);
  }
  // The raised court is higher at the entrance. Cover the exposed
  // revetment with a stone facing on either side of the stair.
  for(const s of sides){
    const x=axis+14.65*s;
    stone(m,x,12.586,21.99,.17,-.39,court-.05,0xd1c9b7);
    stone(m,x,12.59,21.99,.33,court-.08,court+.045);
    for(let j=0;j<3;j++){
      const u=x+s*(j*3.52-1.12);
      shrub(m,u,13.59,0,1.37,1.69+.47*sin(j),0x58743b);
    }
  }
  // A pale inscription slab and stone foot beside the lower approach.
  const x=.44,z=30.64;
  stone(m,x,z,1.72,.81,-.25,.37,grey);
  m.box(x,z,1.21,.32,.37,2.63,granite);
  m.rect(x,z,1.72,.81,2.63);
  for(let i=-4;i<=4;i++)panel(m,x+i*.109,z+.189,.03,.94+.34*sin(i),1.29-.34*sin(i),0x887b6f);
}

// Jongro. The present halls are neighbours after Sungin's relocation in
// 1977. Its recorded spans are between posts. The OSM ring of Sungnyong
// includes the approach and gate as well as the four-bay shrine itself.
function shrine(m,older){
  const w=older?12.97:13.66,d=older?8.72:8.36,n=older?3:4;
  const y=older?1.02:.91,e=y+(older?4.16:4.35),z=d/2;
  const steps=older?3.35:4.16;
  const depth=d+2.61;
  floor(m,0,0,w+2.54,depth,y-.032,0xc9c1af);
  stone(m,0,depth/2+.044,w+2.59,.23,y-.18,y-.023,grey);
  flight(m,0,depth/2,steps,1.95,.043,y,6,.135);
  frame(m,w,d,n,3,y,e,.239,{quiet:true,tilt:older});
  roof(m,w+4.42,d+4.47,e,older?2.39:2.53);
  m.box(0,0,w-.18,d-.23,y,e,plaster);
  m.rect(0,0,w,d,e);
  const poles=bays(w,n);
  for(const s of sides)m.frame(0,0,s===1?0:PI,()=>{
    const back=s<0;
    m.box(0,z-.045,w,.26,y,y+.16,wood);
    m.box(0,z-.04,w,.26,y+2.48,y+2.63,wood);
    m.box(w/2-.03,0,.22,d,y,y+.16,wood);
    m.box(w/2-.015,0,.27,d,y+.93,y+1.053,wood);
    m.box(w/2-.015,0,.27,d,y+2.48,y+2.62,wood);
    if(back)return;
    for(let i=0;i<n;i++){
      const x=(poles[i]+poles[i+1])/2,width=poles[i+1]-poles[i];
      const span=width-(older&&i!==1?1.29:.49);
      row(m,x,z+.029,span,y+.17,2.31,4,'grid');
      if(!m.near)continue;
      const pitch=span/4;
      for(let j=0;j<4;j++){
        const X=x+pitch*(j-1.5);
        panel(m,X,z+.121,pitch-.076,y+.203,.47,0x382920);
        panel(m,X,z+.157,pitch-.144,y+.241,.359,0x987648);
        panel(m,X,z+.19,pitch-.209,y+.282,.269,0x3d2e22);
        panel(m,X,z+.23,.112,y+.348,.128,gilt);
        if(j===1||j===2)m.box(X+(j===1?.32:-.32)*pitch,z+.142,.061,.09,y+1.01,y+1.2,gilt);
      }
      for(const s of sides)m.box(x+s*span/2,z+.094,.103,.13,y+.11,y+2.56,wood);
    }
    board(m,older?'殿仁崇':'殿靈崇',z+.53,e-1.87,2.32,.837);
  });
  if(!m.near||!older)return;
  // Twelve corner rafters fan out below each hip.
  for(const u of sides)for(const v of sides){
    const p=[u*w/2,e-.061,v*d/2];
    for(let i=0;i<12;i++){
      const a=i/11*PI*.5;
      const q=[u*(w/2+2.06*cos(a)),e+.096+.275*sin(2*a),v*(d/2+2.03*sin(a))];
      m.beam(p,q,.091,i%2?dark:wood);
    }
  }
}
function enclosure(m,x,z,u,v){
  const d=hypot(u-x,v-z);
  m.frame((x+u)/2,(z+v)/2,Math.atan2(v-z,u-x),()=>{
    stone(m,0,0,d,.47,-.73,1.05,grey);
    m.box(0,0,d,.55,1.05,1.26,granite);
    m.rect(0,0,d,.59,1.46);
    const n=m.near?Math.ceil(d/2.28):1;
    for(let i=0;i<n;i++){
      const a=(i/n-.5)*d,b=a+d/n;
      for(const s of sides)m.face([a,1.25,s*.44],[b,1.25,s*.44],[b,1.47,0],[a,1.47,0],tile,TEX.tile);
    }
    m.box(0,0,d,.17,1.42,1.56,slate);
  });
}
function entryGate(m){
  const w=8.24,d=2.64,y=.32,e=3.93;
  floor(m,0,0,9.36,3.87,y-.027);
  frame(m,w,d,3,1,y,e,.18,{quiet:true,gable:true});
  roof(m,11.1,5.44,e,1.24,'gable');
  for(const s of sides)m.frame(0,0,s===1?0:PI,()=>{
    flight(m,0,1.935,3.08,.82,.055,y,2,.11);
    for(const a of sides){
      panel(m,a*2.84,.21,2.47,y+.04,2.41,0xf7d5af,planks,TEX.rim);
      if(!m.near)continue;
      for(const u of [-.88,-.31,.31,.88])m.box(a*2.84+u,.24,.066,.05,y+.033,y+2.42,wood);
      m.box(a*2.84,.282,2.48,.078,y+.68,y+.84,wood);
    }
    m.box(w/2,0,.19,d,y,e-.67,wood);
    m.box(2.84,0,2.43,.29,y,e-.19,wood);
    m.rect(w/2,0,.21,d,e);
    m.rect(2.84,0,2.56,.43,e);
    m.frame(1.47,-.56,PI/2,()=>{
      panel(m,0,.042,1.3,y+.045,2.37,pale,planks,TEX.rim);
      m.rect(0,0,1.31,.14,e);
    });
  });
}
export function sungnyong(m){
  m.frame(0,-10.91,0,()=>shrine(m,false));
  m.frame(-20.48,-18.11,.005,()=>shrine(m,true));
  m.frame(0,15.12,0,()=>entryGate(m));
  // The outer stonework follows the taper towards the street. The return
  // is left open between the two raised forecourts.
  for(const [a,b,c,d] of [
    [4.13,15.13,10.28,15.13],[10.28,15.13,10.28,-25.82],
    [10.28,-25.82,-30.04,-25.82],[-30.04,-25.82,-30.04,-.44],
    [-30.04,-.44,-11.02,4.42],[-11.02,4.42,-9.85,15.13],[-9.85,15.13,-4.13,15.13]
  ])enclosure(m,a,b,c,d);
  if(!m.near)return;
  m.box(-.17,4.18,16.67,15.28,-.52,.06,0xbbac90);
  m.tread(-.17,4.18,16.67,15.28,.06);
  floor(m,0,5.64,2.29,13.14,.049,0xb6afa1);
  floor(m,-20.46,-6.44,1.94,8.17,.042,grey);
  for(const [x,z,h] of [[-27.26,-4.36,7.89],[-10.74,-6.7,9.21],[7.82,11.87,8.77],[-7.91,8.91,6.49],[-5.74,-21.43,9.11],[4.32,-20.94,8.26],[-24.42,-1.29,6.2]]){
    cedar(m,x,z,0,h,Math.floor(h));
  }
  for(let i=0;i<5;i++)for(const s of sides){
    const x=s*(6.93+.33*cos(i)),z=.56+2.43*i;
    shrub(m,x,z,.04,1.04,.99+.44*sin(i+s),0x435e36);
  }
}
