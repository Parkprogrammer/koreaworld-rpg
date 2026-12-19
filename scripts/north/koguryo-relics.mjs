// Three parts of UNESCO property 1091. No opening into a decorated chamber.
// The restored Jinpha-ri mounds use the arrangement in fig. 3 of the nomination.
// Registration uses the four OSM outlines, the separate royal enclosure
// and the clearings on the ridge. Five other centres are estimates.
// The Yaksu-ri willow follows the UNESCO conservation survey (document 9119,
// p. 39). The broad mound at Ryonggang follows the museum's Ansong images.
import { TAU, PI, sin, cos, abs, min, max, hypot, mix, TEX, tint } from './model-kit.mjs';

const sides=[-1,1];
const pine=0x39572d, spruce=0x536c31, bark=0x6a4934, grass=0x92a455;
const straw=0xbab45d, soil=0x947f64, lime=0xf6efe3, ash=0xbab5a7;
const times=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const random=(x,z)=>{
  const a=sin(77.1*x+61.93*z)*73961.7;
  return a-Math.floor(a);
};
const radial=(x,z,y,r,a)=>[x+r*cos(a),y,z+r*sin(a)];
const low=([x,y,z],d)=>[x,y-d,z];
const ground=([x,,z])=>[x,z];
const rect=(x,z,w,d,y)=>[[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2]];

// Keep a small gutter around each swatch inside the cell inset.
const swatches=[
  [4,4,120,120], [4,131,120,58], [4,196,120,56], [132,4,56,120],
  [196,4,56,120], [132,132,56,120], [195,132,30,120], [228,132,24,120]
];
function shade(m,pts,c,k=0,u=0,v=1,s=1,t=0){
  if(!m.near)return m.face(...pts,c);
  const [a,b,w,d]=swatches[k];
  const uv=(x,z)=>[((a+x*w)/256-.009)/.982,1-((b+z*d)/256-.009)/.982];
  m.face(...pts,c,TEX.arch,[uv(u,v),uv(s,v),uv(s,t),uv(u,t)]);
}

function grassClump(m,x,y,z,h,col,n=5,sink=.028){
  if(!m.near)return;
  const start=TAU*random(x,z);
  for(let i=0;i<n;i++){
    const a=start+i*2.4,b=.08+h*.31,t=.04+h*.027,k=.6+random(i,z)*.55;
    const u=cos(a)*b,v=sin(a)*b,f=cos(a)*t,g=sin(a)*t;
    m.tri([x+u+g,y-sink,z+v-f],[x+u-g,y-sink,z+v+f],
      [x+u*1.84-v*.34,y+h*k,z+v*1.84+u*.34],tint(col,.86+.28*random(x,i)));
  }
}

// Short trails branch off the mapped footpaths. Keep both original paths
// through the pine groves and the cart track at Ryonggang on the terrain.
function trail(m,y,line,c,short=false){
  const edge=line.map(([x,z,w,level=y,slope=0],i)=>{
    const a=line[max(0,i-1)],b=line[min(line.length-1,i+1)];
    const dir=i?Math.atan2(b[1]-a[1],b[0]-a[0])+PI*.5:PI;
    return sides.map(s=>{
      const p=radial(x,z,level,s*w*.5,dir);
      p[1]+=(p[2]-z)*slope;
      return p;
    });
  });
  for(let i=1;i<edge.length;i++){
    const [a,b]=edge[i-1],[p,q]=edge[i];
    shade(m,[a,b,q,p],tint(c,.94+.082*random(a[0],p[0])),2);
    if(!m.near)continue;
    for(const [u,v,l,r] of [[a,p,b,q],[b,q,a,p]]){
      // Bury the rolled edge of the trail in the soil.
      const inset=([x,y,z],[a,,b])=>[x+.164*(x-a),y-.111,z+.164*(z-b)];
      shade(m,[u,v,inset(v,r),inset(u,l)],tint(c,.894),2);
      const n=Math.ceil(hypot(u[0]-v[0],u[2]-v[2])/.66);
      for(let k=0;k<n;k++){
        const [x,h,z]=mix(u,v,(k+.26)/n);
        if(short)grassClump(m,x,h-.088,z,.057+.043*random(z,k),k%4?grass:straw,4);
        else grassClump(m,x,h-.047,z,.093+.13*random(z,k),k%4?grass:straw,4);
      }
    }
  }
}

// A low mat of branches. The same outline is kept at a distance.
function foliage(m,x,y,z,w,h,c,seed){
  const n=6;
  const layer=(t,rad,delta)=>times(n,i=>{
    const a=TAU*(i+delta)/n+.661*seed;
    return radial(x,z,y+h*(t+.198*random(i+seed,delta)),
      w*rad*(.803+.359*random(seed,i)),a);
  });
  const belt=layer(.258,1,.137);
  const crown=layer(.623,.763,.53);
  const tip=[x+.212*w*sin(seed),y+h,z-.14*w*cos(seed)],foot=[x,y,z];
  for(let i=0;i<n;i++){
    const j=(i+1)%n,p=belt[i],q=belt[j],k=tint(c,.86+.212*random(i,seed));
    if(m.near){
      m.face(q,p,crown[i],crown[j],k);
      m.tri(crown[i],crown[j],tip,tint(k,1.194));
      m.tri(foot,q,p,tint(k,.758));
    }else if(i%2===0){
      // Reuse every second point of the upper tier at a distance.
      const e=belt[(i+2)%n],f=crown[(i+2)%n];
      m.tri(p,q,crown[i],k);
      m.tri(q,e,f,k);
      m.tri(foot,q,p,tint(k,.758));
      m.tri(foot,e,q,tint(k,.758));
      m.tri(crown[i],f,tip,k);
      m.tri(q,f,crown[i],k);
    }
  }
}

// Tapered, leaning trunks. The pointed branches are deliberately finer
// than the trunk where they divide, so that one can see between the pines.
function trunk(m,p,q,r,t,c,n=6){
  const ring=([x,y,z],w)=>times(n,k=>radial(x,z,y,w,TAU*k/n));
  const a=ring(p,r),b=ring(q,t);
  for(let i=0;i<n;i++){
    const k=(i+1)%n;
    shade(m,[a[k],a[i],b[i],b[k]],tint(c,.89+.16*random(r,i)),3);
  }
}
function redPine(m,x,y,z,h,id){
  const dir=id*2.399,dx=cos(dir)*h*.154,dz=sin(dir)*h*.154;
  const p=[x,y-.5,z],mid=[x+.71*dx,y+h*.29,z+.22*dz];
  const a=[x+.52*dx,y+h*.57,z+.86*dz],b=[x+dx,y+h*.843,z+dz],w=h*.0221;
  const tone=tint(id%3?pine:spruce,.87+.32*random(id,h));
  if(m.near){
    for(let i=0;i<3;i++){
      const f=dir+TAU*i/3;
      m.beam([x,y+.19,z],radial(x,z,y-.09,w*2.87,f),.106,bark);
    }
  }
  const n=m.near?6:4;
  trunk(m,p,mid,w*1.32,w*.94,bark,n);
  trunk(m,mid,a,w*.94,w*.741,0x84563b,n);
  trunk(m,a,b,w*.741,w*.29,0x814831,n);
  m.rect(x,z,w*2.67,w*2.67,y+h*.42);
  for(let i=0;i<4;i++){
    const angle=dir+i*2.4;
    const r=h*(.214-i*.044);
    const first=mix(a,b,i*.264);
    const centre=radial(first[0],first[2],y+h*(.612+i*.074),r,angle);
    const [u,v,k]=centre;
    if(m.near){
      const fork=mix(first,centre,.665);
      m.beam(first,fork,w*.79,bark,3);
      m.beam(fork,[u,v+.075*h,k],w*.46,bark,3);
      m.beam(fork,radial(u,k,v+.061*h,h*.096,angle+1.68),w*.34,bark,3);
      if(i%2===0)foliage(m,u+h*.144*cos(angle+1.52),v-.023*h,k+h*.144*sin(angle+1.52),
        h*.118,h*.121,tint(tone,.925),id+i);
    }
    foliage(m,u,v-.031*h,k,h*.208,h*.162,tint(tone,.938+i*.047),i+34*id);
  }
}

function marker(m,x,z,y,angle,two=false,park=false){
  // The chamfered markers are modern interpretive stones.
  m.frame(x,z,angle,()=>{
    if(park&&!m.near){
      m.box(0,0,.653,.337,y-.269,y+1.477,0xe7e1d4);
      return;
    }
    m.box(0,0,.953,.512,y-.29,y+.113,ash);
    m.box(0,0,.782,.378,y+.113,y+.188,0xd9d5c7);
    const w=.308,b=y+.188,t=y+1.387,top=y+1.492,d=.117;
    const edge=[[-w,b],[-w,t],[-.195,top],[.198,top],[w,t],[w,b]];
    for(let i=0;i<5;i++){
      const [u,v]=edge[i],[p,q]=edge[i+1];
      m.face([u,v,-d],[p,q,-d],[p,q,d],[u,v,d],i===2?lime:ash);
    }
    for(const s of sides){
      const k=s*d;
      shade(m,[[-w,b,k],[w,b,k],[w,t,k],[-w,t,k]],0xece8df,2);
      m.face([-w,t,k],[w,t,k],[.198,top,k],[-.195,top,k],0xd6d2c9);
    }
    if(m.near){
      if(park)markerBase(m,y,two);
      const a=two ? .166 : .108;
      shade(m,[[-a,b+.027,.142],[a,b+.027,.142],[a,t,.142],[-a,t,.142]],0xf1ede1,two?6:7);
    }
    m.rect(0,0,.79,.408,top);
  });
}
// A narrow flight leads to the upper portal in the hilltop photograph.
// Lower steps are weathered dark blocks. Shorter, pale steps meet the grass.
function steps(m,y,start,p,foot){
  const w=2.23,d=.409,n=10,h=p.rise/n,end=start+n*d;
  for(let i=0;i<n;i++){
    const v=y+p.rise-i*h,a=start+d*i,b=a+d;
    const color=p.park?(i<4?0xbeb6a1:0x696758):(i<4?0xc5bdae:0x817e6d);
    if(m.near){
      const cut=.27*w*sin(i*2.35);
      for(const [l,r] of [[-w/2,cut-.012],[cut+.012,w/2]]){
        const t=tint(color,l===-w/2 ? .964 : 1.041);
        shade(m,[[l,v,b-.05],[r,v,b-.05],[r,v,a],[l,v,a]],tint(t,1.13),2);
        shade(m,[[l,v-h,b],[r,v-h,b],[r,v-.032,b],[l,v-.032,b]],t,2);
        m.face([l,v-.032,b],[r,v-.032,b],[r,v,b-.05],[l,v,b-.05],tint(t,1.23));
      }
      m.face([cut-.017,v-.024,b-.042],[cut+.017,v-.024,b-.042],
        [cut+.017,v-.024,a],[cut-.017,v-.024,a],0x464233);
      m.face([cut-.017,v-h,b-.026],[cut+.017,v-h,b-.026],
        [cut+.017,v-.024,b-.026],[cut-.017,v-.024,b-.026],0x45412f);
      m.tread(0,a+d/2,w,d,v);
      if(p.park)treadWear(m,v,b,w,i);
    }else{
      m.face([-w/2,v,b],[w/2,v,b],[w/2,v,a],[-w/2,v,a],color);
      m.face([-w/2,v-h,b],[w/2,v-h,b],[w/2,v,b],[-w/2,v,b],tint(color,.841));
    }
  }
  m.tread(0,end+.503,w,1.008,y);
  for(const s of sides){
    const a=s*w/2,b=s*p.a;
    const upper=[a,y+p.rise,start],lower=[a,y-.058,end],side=[b,y+p.rise,start];
    const out=[s*(p.a+1.32),y-.234,foot+.16];
    shade(m,[lower,upper,side,out],0x849146);
    m.tri(side,out,[b,y-.36,foot+.24],0x7f8b45);
    m.tri(upper,lower,[a,y-.16,start],0x797465);
    m.block([[a,start],[a,end],[out[0],out[2]],[b,start]],y+p.rise+.24);
    if(m.near)for(let j=1;j<9;j++){
      const v=j/9;
      grassClump(m,a+s*(.291+.33*random(j,start)),y+p.rise*(1-v),start+v*(end-start),.16,grass,5,.148);
    }
  }
  return end;
}

function entrance(m,y,p,foot,lip){
  const {a,rise,h,finish}=p;
  const level=y+rise,top=level+h,from=lip+.074;
  const width=finish===2?1.32:1.22,half=width/2;
  const end=foot-(foot-lip)*rise/(h+rise);
  const reservoir=finish===2;
  if(p.park&&!m.near){
    m.face([-a,level,from],[a,level,from],[a,top+.113,from],[-a,top+.113,from],0xe7dfcd);
    const z=from+.143;
    m.face([-half,level,z],[half,level,z],[half,top-.193,z],[-half,top-.193,z],finish?0xb7885d:0xb9ab95);
    for(const s of sides){
      const x=a*s;
      m.tri([x,level,end],[x,level,lip],[x,top,lip],0xd4ccba);
      m.face([x-.149,level,end],[x+.149,level,end],[x+.149,top+.147,lip],[x-.149,top+.147,lip],lime);
    }
    m.face(...rect(0,(lip+end)*.5,2*a,end-lip,level),rise?0xbfb8a3:0xa2a659);
    if(!rise)return end;
    const d=end+4.09;
    m.face([-1.115,y,d],[1.115,y,d],[1.115,level,end],[-1.115,level,end],0x938b78);
    for(const s of sides)m.face([1.115*s,y,d],[(a+1.31)*s,y,foot],[a*s,level,end],[1.115*s,level,end],0x809047);
    return d;
  }
  // Shade within the shallow rebate behind the protective door.
  m.face([-a,y-.35,lip],[a,y-.35,lip],[a,top,lip],[-a,top,lip],0x655c50);
  for(const s of sides){
    const x=s*a;
    m.face([x,y-.4,lip],[x,y-.4,foot],[x,y,foot],[x,top,lip],0x94897b);
    const c=reservoir?0x959e8c:lime;
    const jamb=half+.212;
    if(m.near){
      // The returns are in short, staggered courses below a sloping cap.
      for(let j=0;j<7;j++){
        const t=j/7,v=(j+1)/7;
        const at=t=>[x-s*.038,level+t*h,end+(lip-end)*t];
        const q=[x-s*.038,level+t*h,lip],u=[x-s*.038,level+v*h,lip];
        const r=at(t),b=at(v);
        const k=tint(c,.901+.05*sin(j*16));
        const run=.984*(r[2]-lip)/(end-lip),stop=.984*(b[2]-lip)/(end-lip);
        const tex=(l,t)=>[(4+l*120-2.304)/251.392,1-(131+58*t-2.304)/251.392];
        const a1=tex(0,t),a2=tex(run,t),a3=tex(stop,v),a4=tex(0,v);
        m.tri(q,r,u,k,TEX.arch,[a1,a2,a4]);
        if(j<6)m.tri(r,b,u,k,TEX.arch,[a2,a3,a4]);
      }
      shade(m,[[s*jamb,level,from],[x,level,from],[x,top,from],[s*jamb,top,from]],c,1);
      m.box(s*(half+.142),from+.106,.366,.398,level-.057,top-.096,0xd1c8b7);
      shade(m,[[s*(half-.041),level,from+.342],[s*(half+.335),level,from+.342],
        [s*(half+.335),top-.143,from+.342],[s*(half-.041),top-.143,from+.342]],c,2);
      m.box(s*(half-.084),from+.131,.089,.177,level+.066,top-.232,0x82725f);
    }else{
      m.tri([x,level,end],[x,level,lip],[x,top,lip],ash);
      m.face([x,level,from],[s*half,level,from],[s*half,top,from],[x,top,from],ash);
    }
    m.box(s*(a+jamb)*.5,lip+.105,a-jamb+.087,.356,top-.053,top+.121,ash);
    // A narrow cap with closed end faces. Its foot is partly buried.
    const shape=[[level-.117,end+.051],[level+.083,end+.142],
      [top+.152,lip+.067],[top-.065,lip+.003]];
    const edge=dx=>shape.map(([y,z])=>[x+dx,y,z]);
    const inside=p.park?.071:.124;
    const left=edge(s>0?-inside:-.124),right=edge(s<0?inside:.124);
    m.face(...left,tint(c,.927));
    m.face(...right,tint(c,.927));
    for(const i of [0,1,2]){
      const j=i+1;
      m.face(left[i],right[i],right[j],left[j],tint(c,i===1 ? .97 : .839));
    }
  }
  m.box(0,from+.151,width+.84,.576,top-.179,top+.213,reservoir?0xc3c5ad:0xe8e3d4);
  const leaf=reservoir?0x597884:finish===1?0xc4975d:0xe5ddd0;
  const z=from+.113;
  shade(m,[[-half,level,z],[half,level,z],[half,top-.175,z],[-half,top-.175,z]],leaf,5);
  m.rect(0,z,width+.668,.531,top);
  if(m.near){
    m.box(0,z+.055,width+.076,.23,level-.037,level+.102,ash);
    m.box(0,z+.028,width-.236,.117,top-.264,top-.187,0x786a55);
    if(p.park)portalStone(m,p,level,from,lip,end,half);
    else{
      for(const u of [.24,.71]){
        const v=level+u*h;
        m.box(half-.154,z+.094,.126,.084,v,v+.088,0x766651);
      }
      m.box(-half+.183,z+.081,.089,.077,level+.71,level+.932,reservoir?0x444d4e:0x776049);
    }
    if(reservoir){
      for(const v of [.257,.613,1.359])m.box(0,z+.04,width-.304,.055,level+v,level+v+.047,0x465963);
    }
  }
  const length=end-lip;
  shade(m,rect(0,(lip+end)*.5,2*a,length,level),rise?0xbfb8a3:0xa2a659,rise?2:0);
  m.tread(0,(lip+end)*.5,2*a,length,level);
  if(rise)return steps(m,y,end,p,foot);
  return end;
}

// Rings are cut back exactly to the two stone cheeks when a conservation
// entrance is documented. The footprint uses the same gap. On untouched
// mounds the lower rings follow the hillside and there is no opening.
function mound(m,rx,rz,y,h,color,id,opts={}){
  const {gate,power=.932,sx=0,sz=0}=opts;
  const n=opts.broad ? (m.near?36:18) : gate ? (m.near?30:opts.park?14:16) : m.near?24:opts.park?12:14;
  const pow=x=>Math.sign(x)*abs(x)**power;
  const cut=gate?gate.rise+gate.h:h*.53;
  const a=gate?gate.a:0;
  const rCut=gate?1.038-.77*cut/h:.66;
  const arc=(r,v,edge)=>{
    const start=Math.acos((edge/(rx*r))**(1/power));
    const t=v/h;
    return times(n+1,i=>{
      const b=start-(PI+2*start)*i/n;
      const lump=sin(b*3+id)*.025+sin(b*5+id*7)*.013;
      const f=1+lump*(gate?sin(PI*i/n):1);
      const x=r*rx*pow(cos(b))*f,z=r*rz*pow(sin(b))*f;
      const shift=(sx*x+sz*z)*(1-max(t,0)*.48);
      return [x,y+v+shift,z];
    });
  };
  const rings=m.near?[-.74,0,.27,.72,1]:[-.74,.433,1];
  const rows=[];
  if(opts.broad){
    const profile=m.near?
      [[1.048,-.117],[1,0],[.939,.154],[.776,.487],[.576,.83],[.487,.934],[.403,.978],[.254,.993]]:
      [[1.048,-.117],[.795,.435],[.474,.952],[.268,.992]];
    for(const [r,v] of profile)rows.push(arc(r,v*h,0));
  }else{
    for(const t of rings){
      const r=t<0?1.054:1-(1-rCut)*t;
      rows.push(arc(r,t<=0?t:t*cut,a));
    }
    for(const [k,d] of (m.near?[[.7,.42],[.442,.752],[.241,.923],[.103,.986]]:[[.531,.64],[.205,.973]]))
      rows.push(arc(rCut*k,cut+(h-cut)*d,a*k));
  }
  const lip=gate?rows[rings.length-1][0][2]:0;
  for(let j=1;j<rows.length;j++){
    const cur=rows[j],before=rows[j-1];
    for(let i=0;i<n;i++){
      const c=tint(color,.948+.079*sin(i*1.246+id)*.52+.06*j/rows.length+.04*random(i,j));
      shade(m,[before[i],before[i+1],cur[i+1],cur[i]],c,0,i%2,j%2,1-i%2,1-j%2);
    }
    if(gate&&j>=rings.length)shade(m,[before[n],before[0],cur[0],cur[n]],color);
  }
  // Anchor tufts on the sloping triangles of the bank.
  // The village mound has coarser, less evenly cut grass than the restored ones.
  if(m.near&&(opts.broad||gate)){
    const count=opts.broad?5:2;
    for(let i=0;i<n;i++)for(let j=0;j<count;j++){
      const k=1+(opts.broad&&j%3===0?1:0);
      const t=random(i*1.57+j,id),v=random(j+id,i+.51);
      const p=mix(rows[k][i],rows[k][i+1],t);
      const [x,y,z]=mix(p,rows[k+1][i],.72*v);
      grassClump(m,x,y-.046,z,opts.broad ? .164+.187*t : .127+.072*t,
        tint(color,.712+.473*random(v,j)),4,.167);
    }
  }
  if(m.near&&opts.park){
    // Small patches follow the individual slope triangles. Cut grass is
    // lower on the crest than on the two shoulders of each mound.
    for(let i=0;i<n;i++)for(let j=0;j<(gate?3:2);j++){
      const k=2+(i+j*3+id)%5;
      const u=.139+.741*random(i,id*j+3);
      const t=.124+.677*random(j,i+id*.337);
      const a=mix(rows[k][i],rows[k][i+1],u),p=mix(a,rows[k+1][i],t);
      const c=tint(color,.691+.552*random(i+j,id));
      grassClump(m,p[0],p[1]-.019,p[2],.118-.009*k,c,3,.133);
    }
  }
  const top=[0,y+h,0],tip=rows.at(-1);
  for(let i=0;i<n;i++)m.tri(tip[i],tip[i+1],top,tint(color,1.032));
  if(gate)m.tri(tip[n],tip[0],top,tint(color,1.021));
  if(m.near){
    const shape=arc(.998,0,a).map(ground);
    if(gate)shape.push([-a,lip+.162],[a,lip+.162]);
    else shape.pop();
    m.block(shape,y+h);
  }
  if(gate)return entrance(m,y,gate,arc(1,0,a)[0][2],lip);
}
function boulder(m,x,y,z,r,c,id) {
  const side=times(6,j=>{
    const a=j*TAU/6;
    return radial(x,z,y+r*(.28+.31*random(id,j)),r*(.7+.38*random(j,id)),a);
  });
  const tip=[x-.1*r,y+r*.7,z+.23*r];
  for(let j=0;j<6;j++){
    const p=side[j],q=side[(j+1)%6];
    m.tri(p,q,tip,tint(c,.885+.21*random(id+j,r)));
    if(m.near)m.face(low(p,r*.91),low(q,r*.91),q,p,tint(c,.753));
    else m.tri([x,y-r*.82,z],p,q,tint(c,.81));
  }
  if(r>.54)m.rect(x,z,1.45*r,1.36*r,tip[1]);
}
function verge(m,x,z,y,w,d,col,id,count,short=false) {
  if(!m.near)return;
  for(let i=0;i<count;i++){
    const a=x+(random(id,i)-.5)*w,b=z+(random(i+1,id)-.5)*d;
    const f=random(id+i,b);
    if(short){
      grassClump(m,a,y-.014,b,.085+.05*f,i%5?col:straw,4);
      if(!(i%4)){
        const st=radial(a,b,y+.105+.027*f,.11,1.344*i);
        m.tri([a-.026,y-.03,b],[a+.036,y-.03,b],st,0x998f58);
      }
      continue;
    }
    grassClump(m,a,y,b,.17+.159*f,i%5?col:straw,4);
    if(i%4===0){
      const st=radial(a,b,y+.292+.064*f,.181,1.344*i);
      m.tri([a-.026,y-.03,b],[a+.036,y-.03,b],st,0x989154);
      m.tri([st[0]-.043,st[1]-.08,st[2]],[st[0]+.027,st[1]-.103,st[2]],
        [st[0]+.063,st[1]+.04,st[2]+.06],0xc8b267);
    }
  }
}

// Seven courses flank the closed leaves on the hill and on the lower
// ochre portal. The staggered stone on the returns meets the sloped coping.
// None of these joints continues into a passage behind the closure.
function portalStone(m,p,level,from,lip,end,half) {
  const {a,rise,h,finish}=p,top=level+h,cap=from+.464;
  const chalk=finish===1?0xede4ce:0xe8e2d6;
  const stone=(j,i,s)=>tint(chalk,.92+.111*random(j+s,i));
  const panel=(x,z,y,t,w,c)=>m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,t,z],[x-w/2,t,z],c);
  for(const s of sides){
    const base=half+.333,x=s*(a-.074);
    for(let j=0;j<7;j++){
      const y=level+j*h/7,t=y+h/7;
      const z=from+.036;
      let left=base;
      for(let i=0;left<a-.083;i++){
        let v=left+.673+random(j,i)*.207-(!i&&j%2?.379:0);
        if(v>a-.384)v=a-.086;
        if(v-left<.067)break;
        const u=s*(left+.013),k=s*(v-.013),c=stone(i,j,s);
        m.face([u,y+.016,z],[k,y+.016,z],[k,t-.016,z],[u,t-.016,z],c);
        m.face([u,t-.016,z],[k,t-.016,z],[k,t-.019,z-.031],[u,t-.019,z-.031],tint(c,.844));
        left=v;
      }
      const below=lip+(end-lip)*(1-(j+.065)/7);
      const above=lip+(end-lip)*(1-(j+.943)/7);
      let w=from+.066;
      for(let i=0;w<above-.071;i++){
        let b=w+.673+random(j+9,i)*.277-(!i&&j%2?.259:0);
        if(b>above-.346)b=above;
        const u=w+.018,v=b-.014;
        const q=b===above?v+(below-above)*.782:v;
        m.face([x,y+.019,u],[x,y+.019,q],[x,t-.018,v],[x,t-.018,u],stone(j+3,i,s));
        w=b;
      }
    }
    const heel=s*(half+.147);
    panel(heel,from+.373,level+.033,top-.181,.297,finish?0xe0d5c0:0xe1dbce);
    const outside=s*(half+.302),inside=s*(half+.056);
    for(const u of [outside,inside])panel(u,from+.371,level+.027,top-.159,.033,0xc1b9a9);
    m.box(heel,from+.36,.348,.089,level-.028,level+.068,0xbab29f);
    // A shallow drip edge and a broken damp line above the final course.
    m.box(s*(a+base)*.5,from+.223,a-base,.137,top-.084,top-.035,0x817b6b);
    for(let i=0;i<8;i++){
      if(random(i,s+a)<.451)continue;
      const x=s*(base+(a-base)*(.29+i)/8),z=from+.069;
      m.tri([x-.022,top-.093,z],[x+.019,top-.093,z],[x+.009,top-.124-random(i,a)*.072,z],0xcfbfa2);
    }
  }
  panel(0,cap,top-.149,top+.174,2*half+.809,0xe3ded3);
  panel(0,cap+.011,top-.163,top-.11,2*half+.779,0xb9af9c);
  const left=-half-.427,right=half+.427;
  m.face([left,top+.174,cap],[right,top+.174,cap],
    [right,top+.235,cap-.071],[left,top+.235,cap-.071],0xf2ead9);
  for(let i=0;i<11;i++){
    const x=-.876+i*.168;
    if(random(i,h)<.57)panel(x,cap+.028,top-.123,top-.091+random(i,x)*.063,.026,0xd1ccbd);
  }
  // Leave the documented weathering on the two pale doors distinct from
  // the darker, ochre-coloured closure on the eastern approach.
  const z=from+.156;
  for(const s of sides){
    panel(s*(half-.124),z,level+.109,top-.18,.052,0x847662);
    panel(s*(half-.186),z,level+.113,top-.182,.031,finish?0xa57547:0xc5b7a1);
  }
  panel(0,z+.043,top-.372,top-.225,2*half-.339,finish?0x956737:0xbcb39f);
  panel(0,z+.049,top-.271,top-.19,2*half-.289,0x625744);
  for(let i=0;i<12;i++){
    const x=(i-5.5)*.068;
    const c=finish?0xba8c59:rise?0xb9a389:0xbbaa8f;
    const v=.151+.262*random(x,a);
    m.tri([x-.027,level+.108,z],[x+.025,level+.108,z],[x+.023,level+v,z],tint(c,.919+.145*random(i,x)));
  }
  if(finish===1){
    m.box(-.316,z+.047,.058,.071,level+.753,level+.856,0x564837);
    m.beam([-.316,level+.788,z+.06],[-.316,level+.788,z+.164],.051,0x625337,6);
  }else for(const u of [.226,.724]){
    const t=level+u*h,q=half-.156;
    m.box(q,z+.061,.076,.088,t,t+.098,0x786e57);
    panel(q-.063,z+.108,t+.026,t+.062,.103,0x978970);
  }
}

function treadWear(m,y,z,w,i) {
  const v=z-.062;
  for(const s of sides){
    const u=s*(w/2-.071-.195*random(s,i));
    const c=i>3?0x565543:0x8d8a62;
    m.tri([u-.126,y+.024,v],[u+.122,y+.024,v],[u-.025,y+.025,v-.206],c);
    if(i%3!==1)grassClump(m,u+s*.268,y-.026,v-.133,.043,0x758039,3,.086);
  }
  for(let j=0;j<7;j++){
    if(random(i+.55,j)<.58)continue;
    const x=(j-3)*.287+.074*sin(i*6.21+j);
    const d=.024+.057*random(j,i),t=y-.043-.024*random(j,i);
    m.tri([x-d,t,z+.024],[x+d,t,z+.024],[x,t-.078*random(i,j)-.027,z+.024],
      i>3?0x4e4d3c:0x938762);
  }
}

function markerBase(m,y,two) {
  // A low irregular bedding stone and a recut shoulder beneath each marker.
  const at=(j,b,h)=>[b*.662*cos(j*TAU/8),y+h,b*.394*sin(j*TAU/8)];
  for(let i=0;i<8;i++){
    const a=at(i,.932,.047),b=at(i+1,.932,.047);
    m.face(a,b,at(i+1,1,-.13),at(i,1,-.13),i%2?0x968e7b:0xa79d8a);
    m.tri(a,b,[0,y+.072,0],0xbeb5a1);
  }
  for(const s of sides){
    for(const f of sides){
      const a=(t,v,k)=>[s*t,y+v,f*k];
      m.face(a(.471,.096,.258),a(.39,.182,.188),a(.387,.182,-.001),a(.471,.096,-.001),0xc9beaa);
      m.face(a(0,.096,.258),a(.471,.096,.258),a(.39,.182,.194),a(0,.182,.194),0xdbd2c5);
    }
    m.face([s*.296,y+.201,.143],[s*.327,y+.201,.102],[s*.327,y+1.38,.102],[s*.296,y+1.38,.143],0xccc3b3);
    m.face([s*.296,y+1.38,.143],[s*.327,y+1.38,.102],[s*.198,y+1.491,.095],[s*.191,y+1.492,.143],0xd9d2c1);
  }
  for(let i=0;i<11;i++){
    const x=-.236+.047*i,y0=y+.213,z=.169;
    const w=.021+.009*random(i,two?13:19);
    m.tri([x-w,y0,z],[x+w,y0,z],[x,y0+.126*random(i,8)+.043,z],0xc3b099);
  }
}

// Compact radial profiles replace the overlapping branch surfaces at a distance.
// The lower stems in the grove tilt in different directions before turning
// up towards the light. Keep the bases clear of all three entrance walks.
function needleSpray(m,x,y,z,w,h,c,j,n=6,cross=true) {
  const belt=times(n,i=>{
    const a=TAU*i/n+j;
    return radial(x,z,y+h*(.42+.209*sin(2.467*i+j)),w*(.907+.228*sin(8.211*i+j*.747)),a);
  });
  const tip=[x+w*.121*cos(j+.31),y+h,z+w*.133*sin(j+.31)];
  if(!m.near){
    // Four radial profiles retain the widest sprays. Alternate layers
    // carry two horizontal chords for the view looking down from a hill.
    const d=v=>(v[0]-x)**2+(v[2]-z)**2;
    const edge=belt.slice().sort((a,b)=>d(b)-d(a));
    for(const p of edge.slice(0,n===6?4:3))m.tri(p,[x,y,z],tip,c);
    if(n===6&&cross){
      m.tri(belt[0],belt[2],belt[4],tint(c,.826));
      m.tri(belt[1],belt[3],belt[5],c);
    }
    return;
  }
  for(let i=0;i<n;i++){
    const p=belt[i],q=belt[(i+1)%n];
    m.tri(p,q,tip,tint(c,.914+.166*random(i,j)));
    m.tri(q,p,[x,y,z],tint(c,.661+.162*random(j,i)));
  }
}

function gravePine(m,x,z,y,h,i) {
  const k=i*2.396,w=h*.0213,c=tint(i%4?0x405e35:0x566c3b,.84+.298*random(i,h));
  const dx=h*.129*cos(k),dz=h*.133*sin(k),a=[x,y-.421,z];
  const b=[x+dx*.371,y+h*.262,z+dz*.27];
  const p=[x+dx*.56,y+h*.471,z+dz*.747],q=[x+dx,y+h*.839,z+dz];
  if(!m.near){
    for(const [u,v] of [[w*1.09,0],[0,w*1.09]]){
      m.face([x-u,y-.181,z-v],[x+u,y-.181,z+v],[q[0]+u*.47,q[1],q[2]+v*.47],[q[0]-u*.47,q[1],q[2]-v*.47],bark);
    }
  }else{
    const X=.303*(b[0]-x),Z=.303*(b[2]-z);
    m.rect(x+X,z+Z,w*2.648+abs(2*X),w*2.648+abs(2*Z),y+h*.402);
    trunk(m,a,b,w*1.428,w*.984,0x584737,6);
    trunk(m,b,p,w*.985,w*.812,0x795139,6);
    trunk(m,p,q,w*.814,w*.437,0x835034,5);
    // Low exposed roots and the dark furrows on the near side of the trunk.
    for(let j=0;j<3;j++){
      const angle=k+j*TAU/3;
      const toe=radial(x,z,y-.184,w*(2.19+.684*random(j,i)),angle);
      m.beam([x,y+.369,z],toe,.148,0x5f462e,3);
      const at=(r,u,h)=>radial(x+(b[0]-x)*h,z+(b[2]-z)*h,y+(b[1]-y)*h,w*r,u+angle);
      m.tri(at(1.423,-.196,.04),at(1.439,.21,.065),at(1.11,.238,.642),0x3f372e);
    }
  }
  for(let j=0;j<6;j++){
    const t=j*.187,f=k+2.417*j;
    const start=j?mix(p,q,t):mix(b,p,.539);
    const r=h*(.281-j*.041),u=start[0]+cos(f)*r,v=start[2]+sin(f)*r;
    const Y=y+h*(.443+.086*j),x0=(start[0]+u)*.5,z0=(start[2]+v)*.5;
    const fork=[x0,Y-.031*h,z0];
    if(m.near){
      m.beam(start,fork,w*(.821-.094*j),0x6f4631,3);
      m.beam(fork,[u,Y+.077*h,v],w*.383,0x755137,3);
    }
    const shade=tint(c,.912+.047*j);
    const factor=m.near?1:1.055;
    needleSpray(m,u,Y,v,h*(.253-j*.022)*factor,h*(.17-.003*j)*factor,shade,1.744*k+j,6,j<5);
    if(j===0||j===2){
      const f0=f+1.314,U=u+h*.159*cos(f0),V=v+h*.159*sin(f0);
      if(m.near)m.beam(fork,[U,Y+.017*h,V],w*.36,0x5a452d,3);
      needleSpray(m,U,Y-.038*h,V,h*.149,h*.112,tint(shade,.868),k+j,5);
    }
  }
}

// Pine litter lies in low islands on the cleared, gently sloping ground.
// The level offsets follow the terrain inside the three entrance clearings.
function needleBed(m,x,z,y,w,d,id,dry=false,slope=0) {
  if(!m.near)return;
  const n=14,c=dry?0x978e50:0x788741;
  const point=(a,b,h)=>[x+a*w,y+h+zGrade(b),z+b*d];
  const zGrade=b=>slope*b*d;
  const ext=times(n,i=>{
    const a=i*TAU/n,r=.84+.159*sin(i*3.873+id);
    return point(cos(a)*r,sin(a)*r,.024);
  });
  for(let i=0;i<n;i++){
    const a=ext[i],b=ext[(i+1)%n];
    m.tri(a,b,point(.022,.041,.041),tint(c,.933+.114*random(id,i)));
    const outer=p=>[x+(p[0]-x)*1.166,p[1]-.004,z+(p[2]-z)*1.166];
    m.face(a,b,outer(b),outer(a),tint(dry?0x969a5e:0x89964e,.943+.092*random(i,id)));
    for(let j=0;j<3;j++){
      const r=.811*random(i*3+j,id),a=2.437*(3*i+j)+id;
      const [u,h,v]=point(r*cos(a),r*sin(a),.049);
      const dx=.071*cos(2.93*a),dz=.071*sin(2.93*a);
      m.tri([u-dx,h,v-dz],[u+dx,h,v+dz],[u+dz*.36,h+.024,v-dx*.36],j%2?0xb4a164:0x837344);
      if(j!==2)continue;
      grassClump(m,u,h-.039,v,.102,dry?0xa69553:0x687237,4);
    }
  }
}

function clearingMargins(m) {
  for(const [i,[x,z,y,w,d,dry,slope]] of [
    [-10.6,12.27,-.156,5.61,3.61,true,-.008],[-5.11,13.44,-.167,3.53,2.48,true,-.01],
    [6.484,10.522,-.15,4.49,2.641,true,-.003],[10.99,14.34,-.177,3.869,2.573,true,-.01],
    [7.42,17.78,-.211,4.57,2.787,true,-.01],[-5.59,18.33,-.218,5.55,2.571,true,-.01],
    [12.941,8.26,-.15,3.535,5.845,false],[14.11,-1.536,-.15,2.981,4.16,false],
    [72.81,-84.113,9.246,4.974,3.284,false],[84.55,-83.537,9.25,3.641,2.603,false],
    [86.141,-80.538,9.25,3.87,2.069,false],[74.656,-80.773,9.25,4.882,2.832,false],
    [211.64,52.642,-9.35,4.41,2.929,true],[215.472,54.42,-9.35,3.18,2.011,true],
    [225.394,54.568,-9.35,4.114,3.138,true],[230.832,52.85,-9.35,3.822,3.483,true],
    [234.142,46.637,-9.35,4.014,4.678,false]
  ].entries())needleBed(m,x,z,y,w,d,i,dry,slope);
}

export function jinpa(m){
  // The tomb numbers in older excavation reports and at the site differ.
  // Offsets start at the western OSM outline.
  const restored=(x,z,y,rx,rz,h,c,id,gate)=>{
    let end;
    m.frame(x,z,0,()=>{end=mound(m,rx,rz,y,h,c,id,{gate:{...gate,park:true},park:true});});
    return z+end;
  };
  const west=restored(.51,-1.63,-.064,10.53,10.23,4.48,0x8b9b4e,7,
    {a:1.99,rise:0,h:1.941,finish:0});
  const east=restored(220.8,39.6,-9.255,14.62,14.18,5.42,0xa29e51,1,
    {a:2.68,rise:0,h:2.078,finish:1});
  const north=restored(79.4,-97.7,9.306,12.89,12.42,6.164,0x819c4a,4,
    {a:2.442,rise:1.64,h:2.012,finish:0});
  // The uncut mounds follow gradients sampled from the game terrain.
  for(const [x,z,y,rx,rz,h,sx,sz,c,id] of [
    [220.9,-6.85,-3.98,9.06,9.7,3.46,.002,-.116,0x8c9b49,2],
    [174.2,-5.7,-5.04,16.19,15.08,5.12,.045,-.153,0x97a858,3],
    [39.8,-41.5,5.35,10.54,9.83,4.37,-.012,-.099,0x9fa851,5],
    [84.41,-39,3.65,11.12,10.9,4.51,-.055,-.111,0x93a250,6],
    [31.8,11.9,-.95,9.02,8.77,3.84,-.018,-.135,0x83984a,8],
    [54.4,-6.2,.94,10.67,10.04,4.22,-.029,-.142,0x9eab59,9]
  ])m.frame(x,z,0,()=>mound(m,rx,rz,y,h,c,id,{sx,sz,park:true}));
  // Marker at the lower eastern entrance, the stone stair above the fork
  // and a much smaller stone in the pine grove beside the western trail.
  marker(m,227.9,53.04,-9.313,-.105,false,true);
  marker(m,85.37,-85.13,9.244,-.078,true,true);
  marker(m,38.12,20.641,-2.326,-.052,false,true);
  // The three short connections reach the mapped paths. The extra
  // ordinates follow the changes of slope at the edges of the clearings.
  trail(m,9.309,[[79.4,north,2.25],[79.49,-81.04,2.14],[80.241,-79.47,1.913],
    [81.658,-78.084,1.71,9.283,-.037],[82.501,-77.312,1.541,9.243,-.1],
    [84.47,-75.386,1.32,9.05,-.102],[86.435,-73.921,1.14,8.837,-.102]],0x5e5747,true);
  trail(m,-.074,[[.51,west,2.086],[.47,10.124,1.85],[.083,11.27,1.64],
    [.24,13.561,1.26,-.091],[.83,16.751,1.37,-.121],[1.42,20.812,1.23,-.166],
    [1.837,22.073,1.17,-.196,-.139],[2.5,24.177,1.05,-.838,-.306],
    [3.28,26.763,1.17,-1.617,-.306],[4.1,29.37,1.18,-2.412,-.306],
    [4.68,32.07,1.174,-3.221,-.161],[5.167,34.122,1.31,-3.403,-.059]],0x958863,true);
  trail(m,-9.254,[[220.8,east,1.87],[220.61,54.82,1.75],[219.38,56.11,1.35],
    [217.22,57.54,1.012],[214.474,58.253,1],[211.723,57.067,.87],[209.23,55.708,.72,-9.34]],0x9b935d,true);
  // Additional trees fill the gaps between the forest clearings, behind
  // the mounds and beside the western path. Heights follow the terrain grid.
  clearingMargins(m);
  for(const [i,[x,z,y,h]] of [
    [-10.9,12.5,-0.154,11.4],[-5.94,20.6,-0.235,12.12],[12.2,9.25,-0.15,11.48],
    [20.83,-2.3,0.559,10.41],[21.74,16.75,-1.181,12.31],[35.72,24.06,-2.525,9.65],
    [43.13,18.55,-2.247,11.64],[47.55,12.87,-1.586,10.53],[10.44,-14.23,1.115,9.4],
    [20.91,-21.34,2.954,11.3],[44.7,-22.63,3.38,10.6],[63.77,-23.25,2.97,10.8],
    [95.3,-85.9,9.25,10.5],[67.51,-80.26,9.25,10.24],[64.73,-99.92,9.25,9.53],
    [87.7,-115.3,9.398,10.88],[71.35,-114.8,9.388,11.1],[154.57,-16.74,-3.998,11.98],
    [159.41,4.41,-7.438,10.42],[190.72,9.42,-6.699,9.9],[202.76,43.12,-9.409,11.44],
    [212.37,18.12,-8.317,10.88],[235.44,24.91,-9.35,11.72],[238.12,43.05,-9.35,10.814],
    [227.42,13.3,-6.806,10.554],[-8.13,-15.27,1.102,9.421],[-15.4,-5.4,-0.15,11.871],
    [31.62,-1.811,0.907,11.37],[28.73,-8.99,1.673,10.97],[23.7,3.633,-0.007,12.04],
    [94.253,-109.3,9.287,10.35],[97.64,-98.45,9.255,9.886],[80.994,-116.68,9.425,11.154],
    [62.852,-90.97,9.246,10.77],[202.361,31.44,-9.359,10.718],[230.421,20.473,-8.864,11.13],
    [244.471,27.865,-9.198,12.136],[4.66,19.43,-0.223,11.24],[-15.9,21.54,-0.244,13.67],
    [-16.39,4.02,-0.15,12.94],[1.26,-19.28,1.901,12.78],[18.96,-11.82,1.268,11.36],
    [-16.32,-14.65,0.551,12.45],[5.59,10.65,-0.15,13.42],[11.29,17.85,-0.208,9.97],
    [-4.51,13.38,-0.163,11.83],[18.71,8.9,-0.232,12.18],[8.76,-19.96,2.133,10.92],
    [-16.63,11.51,-0.15,13.71],[-10.45,-9.6,0.138,11.13],[58.87,24.81,-3.463,10.86],
    [31.99,-19.29,3.249,13.26],[53.11,-18.58,2.723,12.0],[26.11,25.58,-2.448,13.66],
    [55.31,8.27,-1.175,9.56],[41.16,-13.59,2.367,10.54],[46.04,3.53,-0.233,12.34],
    [50.83,25.88,-3.192,10.06],[36.2,-7.62,1.626,11.68],[56.4,-82.44,9.126,13.2],
    [63.04,-110.57,9.314,13.79],[102.11,-79.99,9.25,13.42],[56.23,-99.84,9.321,11.75],
    [101.91,-105.61,9.327,11.65],[101.47,-113.31,9.44,11.25],[99.42,-91.75,9.25,12.45],
    [95.06,-116.42,9.438,10.96],[56.21,-113.41,9.696,13.08],[94.42,-79.46,9.25,9.63],
    [57.55,-106.13,9.427,13.78],[243.09,51.79,-9.35,11.02],[198.74,54.62,-9.978,10.4],
    [199.28,23.26,-9.248,12.36],[198.93,13.33,-7.285,13.16],[242.28,36.42,-9.35,10.38],
    [221.56,19.29,-8.565,12.28],[235.76,14.13,-7.084,9.64],[242.04,20.16,-8.867,12.27],
    [207.49,23.21,-9.35,12.73],[28.98,-33.81,4.608,9.6],[53.71,-35.36,4.387,10.41],
    [72.19,-55.47,5.94,10.48],[62.81,-48.99,5.568,11.93],[38.79,-29.45,4.194,10.55],
    [72.85,-30.31,3.404,13.15],[227.11,-18.99,-2.777,11.58],[219.89,-30.96,-2.321,10.11],
    [208.7,-18.55,-2.485,10.53],[218.31,-21.53,-2.542,10.31],[197.21,-29.2,-1.764,12.17],
    [72.9,-77.71,9.234,10.61]
  ].entries())gravePine(m,x,z,y,h,i+13);
  for(const s of sides){
    verge(m,.51+s*4.84,10.22,-.115,6.38,2.62,grass,56+s,19,true);
    verge(m,79.4+s*4.6,-82.313,9.248,5.47,3.22,0x809046,37+s,18,true);
    verge(m,220.8+s*5,55.1,-9.322,5.14,2.5,0x8e9743,14+s,18,true);
    verge(m,79.63+s*6.3,-79.944,9.216,6.25,3.41,0x969b51,79+s,21,true);
    verge(m,.41+s*5.352,13.241,-.133,5.89,3.451,0x8c9546,35+s,19,true);
    if(m.near)for(let i=0;i<6;i++){
      const k=.124+.132*random(i,s),c=i%3?0xaea48a:0x928777;
      boulder(m,.51+s*(2.86+i*1.245),-.12,9.89+random(i,4),k,c,i);
      boulder(m,79.4+s*(3.24+i*.974),9.21,-84.3+random(i,2),k,c,i);
    }
  }
}

// Umbrella crown, bifurcating boughs and pendulous shoots. The willow is
// offset from the closed front of the tomb as in the conservation image.
function willow(m,x,z){
  const root=[x,-.602,z],trunk1=[x+.28,2.407,z-.15],fork=[x-.33,5.63,z+.29];
  trunk(m,root,trunk1,.498,.33,bark,8);
  trunk(m,trunk1,fork,.331,.239,0x594333,8);
  m.rect(x+.092,z,.89,.91,5.42);
  if(m.near)for(let i=0;i<7;i++)
    m.beam([x+.08,.357,z],radial(x,z,-.178,.837+.45*random(i,z),i*2.39),.164,bark);
  for(let i=0;i<9;i++){
    const a=TAU*i/9+.147,r=3.47+1.27*random(i,z),h=7.377+1.56*random(z,i);
    const v=radial(x,z,5.83+.54*sin(i),r*.527,a-.23);
    const q=radial(x,z,h,r,a);
    const c=tint(0x6c883f,.93+.184*sin(11*i));
    if(m.near){
      m.beam(i%3?fork:trunk1,v,.265,bark,5);
      m.beam(v,q,.183,bark,5);
      m.beam(v,radial(x,z,h-.17,r*.95,a+.258),.095,bark);
    }else{
      m.beam(i%3?fork:trunk1,v,.263,bark,3);
      m.beam(v,q,.181,bark,3);
    }
    foliage(m,q[0],h-.304,q[2],2.44,3.06,c,i+3);
    const n=16;
    for(let j=0;j<n;j++){
      const theta=a+(j/n-.5)*1.162,k=i*n+j;
      const outward=1.549+1.321*random(i,j),span=(m.near ? .212 : .241)*(.794+.517*random(j,i));
      const tip=max(2.178,h-2.655-4.01*random(k,j));
      const point=(dr,y,s,w)=>{
        const f=theta+.216*sin(y*.728+k);
        const sw=.247*sin(y*1.58+k);
        return [q[0]+cos(theta)*dr-(s*w+sw)*sin(f),y,q[2]+sin(theta)*dr+(s*w+sw)*cos(f)];
      };
      const b=tip+.309*random(k,3.58);
      const C=tint(c,.874+.521*random(8,k));
      const t=.337+.207*random(k,1);
      const rows=[[outward*.45,h+1.97,span*.711],[outward*.915,h+.986,span],
        [outward,h-1.152,span*.827]];
      if(m.near)rows.push([outward-.274,b+.917,span*t]);
      const ribbon=rows.map(([p,y,d])=>sides.map(s=>point(p,y,s,d)));
      for(let l=0;l<ribbon.length-1;l++)shade(m,[...ribbon[l+1],ribbon[l][1],ribbon[l][0]],C,4,0,(l+1)/3,1,l/3);
      m.tri(...ribbon.at(-1),point(outward-.277,b,1,.04),tint(C,.89));
    }
  }
  foliage(m,x,7.693,z,4.616,4.321,0x7b964d,83);
  foliage(m,x-.59,9.34,z+.053,3.46,3.32,0x879d4f,19);
}

// Flowering rushes by the reservoir. Leave the narrow path west of
// the willow open, including its turn between the exposed roots and bank.
function reeds(m,x,z,id){
  if(!m.near)return;
  for(let i=0;i<10;i++){
    const p=x+1.384*(random(i,id)-.5),q=z+1.412*(random(id,i)-.5);
    const h=.203+.111*random(i+.64,id),j=i*.427+id;
    grassClump(m,p,-.142,q,h,tint(0x95903a,.773+.441*random(j,id)),6);
    const tip=radial(p,q,h-.084,.157,j);
    m.tri([p-.019,-.147,q],[p+.023,-.147,q],tip,0x726530);
    const [a,b,c]=tip;
    m.tri([a-.035,b-.062,c],[a+.034,b-.043,c],[a+.016,b+.045,c+.046],0xd1bc6c);
  }
}

export function yaksu(m){
  const end=mound(m,8.13,8.1,-.06,3.31,0xa29c57,17,
    {power:.751,gate:{a:1.354,rise:0,h:1.779,finish:2}});
  willow(m,-2.167,9.89);
  for(const [i,[x,z]] of [[-5.14,8.35],[-4.28,9.23],[-3.687,10.76],
    [2.672,9.2],[4.137,9.592],[4.742,10.83],[6.44,8.036],[7.94,7.35],
    [-8.917,6.761],[-8.243,5.337]].entries())reeds(m,x,z,7+i);
  for(const [x,z,r,c] of [[-10.33,3.62,.745,0xe2daba],[-9.814,3.912,.386,ash],
    [7.093,7.128,.483,0x927e62],[7.42,6.61,.356,0xaea384],[-6.87,8.76,.287,0x978467]])
    boulder(m,x,-.114,z,r,c,8*x);
  trail(m,-.064,[[.012,end,1.76],[.153,9.954,1.521],[.47,11.535,1.536],
    [-.677,12.514,1.48],[-4.12,12.843,1.536],[-8.22,11.873,1.682],
    [-11.52,9.16,1.473],[-14.8,5.442,1.315],[-17.45,.34,.84,-.156]],0xb3a582);
  for(const s of sides){
    verge(m,s*8.484,10.012,-.124,6.5,4.1,0x8e8537,52+s,31);
    verge(m,s*11.321,.711,-.14,3.97,8.3,0x93974c,31+s,36);
    verge(m,s*3.822,-10.28,-.119,6.8,3.42,0x879450,13+s,26);
    for(let i=0;i<8;i++){
      const a=s*(9.336+random(s,i)*1.526),b=5.68-2.79*i;
      const h=1.079+random(a,i)*.84,k=tint(spruce,.862+.27*random(i,b));
      foliage(m,a,-.51,b,.714+random(i,s)*.475,h,k,i);
      if(m.near)foliage(m,a+.238,-.471,b+1.062,.849,h*.766,tint(k,1.19),i+.713);
      else m.ring(a+.238,b+1.062,.819,.838,-.146,.414,.421,h*.687-.452,tint(k,1.126),4);
    }
  }
  for(let i=0;i<3;i++){
    const x=-15.36+2.39*i,z=-3.58-3.16*i,h=7.69+2.186*cos(4*i);
    m.beam([x,-.297,z],[x+.37,h*.77,z],.262,bark);
    m.rect(x,z,.397,.397,h*.65);
    for(let j=0;j<7;j++)
      foliage(m,x+.512*sin(3*j+i),h*(.222+j*.089),z+.462*cos(j+2*i),
        1.35-j*.064,h*(.287+.005*j),tint(0x426d36,.897+.057*j),j+i*3);
  }
}

// Museum views show a broad flat crown and a steep bank above the village.
// Neither the old survey fence nor a cut into the chamber can be verified
// as a permanent part of the present landscape.
export function ryongdaechong(m){
  mound(m,15.41,14.38,-.109,4.739,0x9a9e4f,41,{broad:true,power:.664});
  redPine(m,-18.16,-.138,6.221,8.27,37);
  redPine(m,16.93,-.131,-10.14,6.417,25);
  // Twin ruts fading into grass on the south side of the bank.
  for(const s of sides){
    trail(m,-.083,[[s*.54-.05,14.64,.394],[s*.61+.35,16.31,.421],
      [s*.703+1.39,18.33,.455],[s*.711+2.92,20.14,.418,-.09],
      [s*.639+3.821,22.89,.512,-.361,-.097],[s*.659+3.987,24.871,.516,-.552,-.096],
      [s*.681+4.195,26.927,.514,-.746,-.089],[s*.707+4.417,28.663,.479,-.907,-.087],
      [s*.726+4.482,29.998,.433,-1.039,-.233],[s*.692+4.58,30.742,.396,-1.415,-.449]],soil);
    for(let j=0;j<4;j++){
      const x=s*(8.63+3.046*j);
      verge(m,x,17.125,-.129,3.72,4.42,0x999446,45+j*s,20);
      for(let i=0;i<5;i++){
        const a=x-.312+.806*random(x,i),b=14.221+.154*i-.87*j;
        if(m.near||i===2)boulder(m,a,-.215,b,.221+.251*random(i,j),i%3?0x98886e:0xb7a988,i+j*3);
      }
    }
    for(let j=0;j<5;j++){
      const z=-11.731+j*4.69;
      verge(m,s*17.85,z,-.132,3.72,5.22,0x81894b,19+j,13);
      if(j%2===0){
        const x=s*(16.633+.51*sin(j+3));
        foliage(m,x,-.373,z,.817,.964+.326*cos(j),spruce,9+j);
        if(m.near)foliage(m,x,-.224,z+.85,.793,.72+.17*cos(j),0x64813b,26+j);
      }
    }
  }
  // Patches of dry grass extend inwards over the field edge.
  for(const s of sides){
    verge(m,s*4.97,16.532,-.143,3.55,2.921,0x8a9343,17+s,41);
    verge(m,s*5.743,19.252,-.153,3.481,2.044,0xa29b53,63+s,28);
  }
  // A raised grassy shoulder separates the coarse stony soil from the plots.
  for(const s of sides){
    const low=-.244;
    for(let j=0;j<7;j++){
      const a=5.832+j*1.72,b=a+1.72,z=18.152-.61*cos(a*.37);
      const v=18.152-.61*cos(b*.37),h=.017+.11*sin(b*.72)**2;
      const m1=[s*a,.017+.11*sin(a*.72)**2,z],m2=[s*b,h,v];
      for(const f of sides)
        shade(m,[m1,m2,[s*b,low,v+f*.726],[s*a,low,z+f*.726]],f===1?0xa1984d:0x7a863c);
    }
  }
}
