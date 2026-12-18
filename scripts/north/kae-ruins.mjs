// Surviving stonework in Kaesong. The Kaesong nomination, map 6 and
// figures 3 to 10, gives survey dimensions, surviving footings and breaks
// in the walls. The missing timber halls are intentionally left open.
import { PI, TAU, sin, cos, DEG, TEX, tint } from './model-kit.mjs';

const gravel=0xb5a080,grey=0xbeb59d,limestone=0xd5cab4,moss=0x73884b,clay=0x997e61;
const sides=[-1,1],quarter=PI/2;
const list=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const variation=(x,z)=>.5+.5*sin(x*41.543+z*27.197);

// Chamfers and the irregular corners of the plinths are visible even at
// eye level. Use a flat cap so the same height can support a walking surface.
function block(m,x,z,w,d,y,top,c,cut=.082,foot=false,patina=false) {
  if(!m.near){
    m.box(x,z,w,d,y,top,c);
    return;
  }
  const a=x-w/2,b=x+w/2,p=z-d/2,q=z+d/2;
  const l=i=>cut*(.74+.72*variation(x+i,z));
  const pts=[[a+l(0),q],[b-l(1),q],[b,q-l(2)],[b,p+l(3)],
    [b-l(4),p],[a+l(5),p],[a,p+l(6)],[a,q-l(7)]];
  const point=(i,h)=>[pts[i][0],h,pts[i][1]];
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    if(patina && !(i%2))weather(m,pts[i],pts[j],y,top,tint(c,.955));
    else m.face(point(i,y),point(j,y),point(j,top),point(i,top),tint(c,i%2?1.035:.93));
    m.tri(point(i,top),point(j,top),[x,top,z],c);
    if(y>2 && !foot)m.tri(point(j,y),point(i,y),[x,y,z],tint(c,.79));
  }
  if(foot)m.tread(x,z,w-.045,d-.045,top);
}

function lawn(m,x,z,w,d,h,c,depth=2) {
  m.box(x,z,w,d,h-depth,h,0xa99c87,m.near?TEX.stone:0,2.42,.53,c);
  m.tread(x,z,w,d,h);
}

function floorPatch(m,x,z,y,rx,rz,c,n=8,slope=0) {
  const p=i=>{
    const a=i*TAU/n,t=.72+.33*variation(i+x,z),dz=rz*sin(a)*t;
    return [x+rx*cos(a)*t,y+dz*slope,z+dz];
  };
  for(let i=0;i<n;i++)m.tri([x,y,z],p(i+1),p(i),c);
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
  const k=variation(x,z),d=w*(.88+.18*k),t=h+.12+.06*k;
  if(!m.near){
    if(w>1.12)m.box(x,z,w,d,h,t,grey);
    return;
  }
  block(m,x,z,w,d,h,t,tint(limestone,.81+.22*k),w*(.091+.087*k),true);
  if(k>.749)tuft(m,x+w*.347,z+d*.532,h);
  if(round){
    const r=w*.278;
    m.ring(x,z,r,r,t,r-.038,r-.038,t+.063,tint(limestone,.93),10,limestone);
    if(k>.29)floorPatch(m,x-.304*w,z+.281*w,t+.019,.135*w,.087*w,tint(0x88846b,.86+.25*k),5);
  }else if(k>.62)floorPatch(m,x+.11*w,z-.15*w,t+.026,.18*w,.113*w,tint(grey,.77),6);
}

function sill(m,x,z,w,d,y,colour=grey) {
  m.box(x,z,w,d,y,y+.096,colour,TEX.stone,1.43,.26,tint(colour,1.045));
}

// A stair is drawn from the highest landing toward local +Z. Each visible
// riser, including those on the four principal flights, has its own tread.
function stairs(m,x,z,w,run,num,top,bottom,grand=false) {
  const l=x-w/2,r=x+w/2,h=(top-bottom)/num,d=run/num;
  if(!m.near){
    m.face([l,bottom,z+run],[r,bottom,z+run],[r,top,z],[l,top,z],grey);
  }else for(let i=0;i<num;i++){
    const f=z+d*(i+1),y=top-i*h;
    const n=grand?(i%3===0?5:4):1;
    let a=l;
    for(let j=0;j<n;j++){
      const k=variation(j+i,x),c=tint(limestone,.827+.185*k);
      const b=j===n-1?r:l+w*(j+1)/n+(k-.5)*.76;
      const lip=grand?.044:0,rise=grand?.038:0;
      m.face([a,y,f-lip],[b,y,f-lip],[b,y,f-d],[a,y,f-d],c);
      if(grand)m.face([a,y-rise,f],[b,y-rise,f],[b,y,f-lip],[a,y,f-lip],tint(c,1.09));
      m.face([a,y-h,f],[b,y-h,f],[b,y-rise,f],[a,y-rise,f],tint(c,.847));
      a=b;
    }
    m.tread(x,f-d/2,w,d,y);
  }
  for(const s of sides){
    const a=x+s*w/2,b=a+s*(grand?.38:.21);
    const n=grand && m.near?6:1;
    const at=(u,f,k=0)=>[u,top+(bottom-top)*f+k,z+run*f];
    const base=(u,f)=>[u,bottom-.28,z+run*f];
    const cap=grand?.29:.113;
    for(let i=0;i<n;i++){
      const p=i/n,q=(i+1)/n,c=tint(limestone,.87+.14*variation(i,b));
      m.face(at(a,p,cap),at(a,q,cap),at(b,q,cap),at(b,p,cap),c);
      for(const u of [a,b]){
        m.face(at(u,p,cap),at(u,q,cap),at(u,q,-.22),at(u,p,-.22),tint(c,.92));
        m.wall(base(u,p),base(u,q),at(u,p,-.22),at(u,q,-.22),grey,m.near?TEX.stone:0,2,Math.max(1,(top-bottom)*(1-q)/.39));
      }
    }
    for(const f of [0,1])m.face(base(a,f),base(b,f),at(b,f,cap),at(a,f,cap),grey);
  }
}

// Staggered masonry with individual facing stones, inset mortar and chips
// in the upper arrises. The slope between the inner stairs is a grass bank.
function facing(m,x,z,w,y,h) {
  const t=h-y,rows=Math.max(1,Math.round(t/.357));
  m.box(x,z-.16,w,.33,y,h,0x706557,m.near?TEX.stone:0,1.41,.38,grey);
  if(!m.near)return;
  for(let i=0;i<rows;i++){
    const n=Math.max(2,Math.round(w/1.28)+(i%3)-1);
    let l=x-w/2;
    for(let j=0;j<n;j++){
      const k=variation(i+x,j+z),u=y+t*i/rows+.014,v=y+t*(i+1)/rows-.013;
      const b=j===n-1?x+w/2:x-w/2+w*(j+1)/n+(k-.5)*.44;
      const f=z+.041+.055*k,c=tint(grey,.79+.24*k);
      m.face([l+.018,u,f],[b-.018,u,f],[b-.045,v,f],[l+.039,v,f],c);
      m.face([l+.039,v,f],[b-.045,v,f],[b-.018,v+.027,z],[l+.012,v+.027,z],tint(c,1.16));
      if(k>.71)m.tri([l+.019,u,f+.023],[l+.18,u,f+.023],[l+.11,u+.093,f+.023],tint(moss,.83));
      l=b;
    }
  }
}

function bank(m,a,b,z,d,h,t) {
  m.face([a,t,z+d],[b,t,z+d],[b,h,z],[a,h,z],moss);
  for(const x of [a,b])m.tri([x,h,z],[x,t,z+d],[x,t,z],0x807555);
  const n=Math.ceil((h-t)/.186);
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
  m.beam([x,y-.11,z],[tx,y+h*.88,tz],fir?.31:.43,0x65503c,5);
  m.rect(x,z,.48,.48,y+h*.6);
  const c=fir?0x3e5a3c:0x60723c;
  if(!m.near)return crown(m,tx,tz,y+.351*h,.31*h,.65*h,phase,c);
  for(let j=0;j<7;j++){
    const a=phase+j*2.394,f=.246+.071*j,dy=y+f*h;
    const px=x+f*(tx-x)/.88,pz=z+f*(tz-z)/.88;
    const d=h*(fir?.198-.021*j:.245-.022*j);
    const u=px+d*cos(a),v=pz+d*sin(a);
    const r=h*(fir?.195-.019*j:.205-.011*j);
    const col=tint(c,.842+.28*variation(u,v));
    const mid=[px+(u-px)*.48,dy+h*.102,pz+(v-pz)*.48];
    m.beam([px,dy,pz],mid,.167-.012*j,0x6d5341);
    m.beam(mid,[u,dy+h*.228,v],.093,0x584335);
    crown(m,u,v,dy+h*.157,r,h*(fir?.15:.209),a,col);
    if(fir)crown(m,px,pz,dy+h*.138,r*1.36,h*.192,a+.31,col);
  }
  crown(m,tx,tz,y+h*.779,h*(fir?.092:.171),h*.22,phase,tint(c,1.13));
}

// Kaesong Chomsongdae. Model the lichen and stone grain in the surface
// itself so that they still meet the stone when viewed along an edge.
function weather(m,[x,z],[u,v],y,top,c) {
  const w=Math.hypot(u-x,v-z),h=top-y;
  const nx=Math.max(1,Math.round(w/.253)),ny=Math.max(1,Math.round(h/.174));
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const p=(a,b)=>[x+(u-x)*(i+a)/nx,y+h*(j+b)/ny,z+(v-z)*(i+a)/nx];
    const k=variation(i+x,j+z),q=variation(v-j,u-i);
    const a=p(0,0),b=p(1,0),d=p(1,1),e=p(0,1);
    const stone=tint(c,.967+.054*k);
    if(variation(i-j+q,k)<.345){
      m.face(a,b,d,e,stone);
      continue;
    }
    const t=.5+.282*(k-.5),s=.5+.274*(q-.5);
    const rx=.103+.098*q,ry=.105+.099*k;
    const r0=p(t-rx,s-ry),r1=p(t+rx,s-ry);
    const r2=p(t+rx,s+ry),r3=p(t-rx,s+ry);
    const stain=ny===1 || !j || j===ny-1 ? 0x808374 : tint(c,.735+.211*k);
    m.face(a,b,r1,r0,stone);
    m.face(b,d,r2,r1,tint(c,.955+.08*q));
    m.face(d,e,r3,r2,stone);
    m.face(e,a,r0,r3,stone);
    m.tri(r0,r1,r2,tint(stain,.937+.107*q));
    m.tri(r0,r2,r3,k>.49?tint(stain,1.05):tint(stone,.96));
  }
}

function bollard(m,x,z) {
  const c=tint(0xc8c4b6,.89+.12*variation(x,z));
  m.rect(x,z,.238,.238,.749);
  if(!m.near)return;
  block(m,x,z,.238,.238,0,.709,c,.033);
  m.ring(x,z,.168,.168,.705,.071,.071,.773,c,4,tint(c,1.09),PI/4);
  m.frame(x,z,Math.abs(x)>3.5?quarter:0,()=>{
    for(const s of sides)m.box(0,s*.11,.052,.046,.148,.597,0x787668);
  });
}

// Survey section A-A and plan B-B distinguish the five posts, two shorter
// end members, two side beams and a central beam.
export function kaecheom(m) {
  lawn(m,0,.87,9.28,12.05,0,0x8d9057,1.5);
  if(m.near){
    floorPatch(m,.01,.15,.019,3.91,4.29,0x998562,19);
    for(let i=0;i<11;i++){
      const a=i*2.398,k=variation(2,i);
      floorPatch(m,(1.26+1.27*k)*cos(a),(1.28+1.53*k)*sin(a),.041,.28+.24*k,.16+.15*k,tint(clay,1+.051*sin(i)),7);
    }
    for(const s of sides)for(let j=0;j<5;j++){
      const z=-3.63+1.791*j;
      crown(m,s*(3.837+.21*sin(j)),z,-.067,.462,.358+.313*variation(j,s),j,0x6e7640);
      for(let i=0;i<4;i++)tuft(m,s*(3.26+.38*sin(i+j)),z-.81+i*.47,0);
    }
  }
  // Individual off-square footings, including the broader south-west one.
  for(const [x,z,w,d,bw,bd] of [[-1.088,-1.052,.396,.386,.96,.81],[1.059,-1.052,.412,.397,.79,.78],
    [0,0,.447,.423,.88,.73],[-1.088,1.063,.412,.414,1.092,1.087],[1.059,1.063,.419,.4,.86,.86]]){
    block(m,x,z,bw,bd,-.025,.126,0xa8a294,.127,true);
    block(m,x,z,w,d,.117,2.514,tint(0xc7c3bc,.932+.08*variation(x,z)),.047,false,true);
    m.rect(x,z,w,d,2.514);
  }
  const beam=0xaaa9a3,plate=0x625948;
  for(const s of sides){
    block(m,0,s*1.125,2.606,.356,2.514,2.812,beam,.036,false,true);
    block(m,s*1.127,0,.352,1.894,2.514,2.812,tint(beam,.95),.034,false,true);
    if(m.near)for(const q of sides){
      // Recessed iron ties across joints, below the surface of the slabs.
      m.box(s*1.303,q*.947,.04,.131,2.698,2.75,plate);
      m.box(s*1.125,q*.947,.11,.214,2.812,2.84,plate);
      m.box(s*.96,q*1.303,.04,.047,2.524,2.811,tint(plate,.86));
    }
  }
  block(m,0,0,1.902,.295,2.514,2.819,beam,.028);
  // Different seam spacing on the two rows of flagstones.
  for(const s of sides){
    const cuts=s<0?[-.964,-.163,.435,.981]:[-.964,-.322,.382,.982];
    for(let i=1;i<cuts.length;i++){
      const a=cuts[i-1],b=cuts[i];
      block(m,(a+b)/2,s*.545,b-a-.019,.784,2.745,2.895,tint(grey,.96+.043*i),.041);
    }
    block(m,0,s*1.083,2.404,.273,2.799,2.895,grey,.031);
    block(m,s*1.077,0,.202,1.879,2.799,2.895,grey,.033);
    if(m.near){
      const xs=s<0?[-1.092,-.399,.395,1.094]:[-1.092,1.094];
      for(const x of xs){
        floorPatch(m,x,s*1.091,2.917,.078,.073,plate,9);
        floorPatch(m,x,s*1.091,2.938,.048,.046,0x47443e,7);
      }
    }
  }
  block(m,0,0,1.915,.288,2.806,2.893,grey,.03);
  m.rect(0,0,2.606,2.606,2.895,2.514);
  for(const s of sides){
    for(let i=-3;i<=3;i++)bollard(m,s*3.62,i*1.325);
    for(let i=-2;i<=2;i++)if(i||s<0)bollard(m,i*1.206,s*3.975);
  }
  for(const s of sides){
    sill(m,s*3.62,0,.116,7.96,0,grey);
    sill(m,s*1.81,-3.975,3.62,.116,0,grey);
    sill(m,s*2.41,3.975,2.42,.116,0,grey);
  }
}
// Surveyed bays are cumulative, not an evenly spaced reconstruction.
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

function podium(m,x,z,w,d,y,t,c=moss) {
  m.box(x,z,w,d,y-.05,t,grey,TEX.stone,1.6,.28,c);
  m.tread(x,z,w,d,t);
  if(!m.near)return;
  for(const s of sides){
    sill(m,x,z+s*(d*.5-.125),w,.25,t,grey);
    sill(m,x+s*(w*.5-.125),z,.25,d-.5,t,grey);
  }
}

function hoegyong(m) {
  // Figure 5. The nine by four bays have only their two end stones in row 3.
  m.frame(46.42,58.1,0,()=>{
    const t=.54;
    podium(m,0,0,42.235,23.01,0,t,0x78894e);
    const xs=bays(-19.45,[4.534,4.534,2.569,4.837,5.366,4.988,2.645,4.459,4.534]);
    const zs=bays(-8.525,[4.412,3.698,3.873,4.246]);
    grid(m,xs,zs,['xxxxxOxxxx','xOOOxxOOOx','x........x','xOxOOxOxxx','OOOOOOOOOO'],t,1.18);
    for(const [x,w] of [[-13.7,2.35],[-5.26,3.02],[5.13,3.04],[13.41,2.36]])
      stairs(m,x,11.505,w,1.36,3,t,0);
    m.frame(0,0,PI,()=>{
      for(const x of [-13.25,0,13.25])stairs(m,x,11.505,x?2.4:3.79,1.36,3,t,0);
    });
    sill(m,-.23,-8.53,38.59,.31,t);
    sill(m,-.44,-4.11,5.02,.24,t);
    sill(m,9.07,-3.68,.26,9.46,t);
    sill(m,-10.7,-.1,.27,1.89,t);
    for(const x of [-19.45,19.02])sill(m,x,-1.1,.28,14.38,t);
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
    podium(m,0,8.95,40.11,14.71,y,t,0x7e8e4f);
    podium(m,0,-11.85,42.91,8.72,y,t,0x8b8754);
    podium(m,-.08,-2.95,8.92,9.13,y,t,0x9a945d);
    const xs=bays(-19.025,[4.696,4.569,2.133,4.799,5.439,4.906,2.174,4.438,4.479]);
    grid(m,xs,[3.98,6.71,9.35,11.97,14.58],
      ['xxOOxxOxxx','xxxOxxOxxx','s..s..s..s','xOxxxxxOxx','OxxOxxOxOO'],t,.97);
    grid(m,[-2.54,2.73],[-3.86,.37],['xx','xx'],t,.99);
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
    sill(m,0,3.98,15.09,.31,t);
    sill(m,0,6.71,5.27,.28,t);
    sill(m,8.13,-11.56,.25,7.81,t);
    if(m.near){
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
    grid(m,xs,[-2.64,.07,3.017],['sssOOOOOOsss','...xxxxxO...','sssxO.xxxsss'],t,.86);
    sill(m,-.49,.07,18.71,.33,t);
    for(const x of [-6.34,6.02])stairs(m,x,4.365,6.29,.84,2,t,0);
    m.frame(0,0,PI,()=>stairs(m,0,4.365,5.02,.84,2,t,0));
  });
}

function changhap(m) {
  m.frame(47.1,159,0,()=>{
    const y=-7.8,t=y+.23;
    const xs=bays(-9.67,[3.774,3.648,4.105,3.668,4]);
    podium(m,0,0,22.152,13.51,y,t,0x8a835a);
    grid(m,xs,[-4.41,-.045,3.96],['OOxOxO','xOxOxx','OxxxxO'],t,1.06);
    for(const i of [0,1,4,5])sill(m,xs[i],2,.29,4,t);
    for(const x of [-5.87,5.64])sill(m,x,0,7.22,.28,t);
    stairs(m,-.19,6.755,3.82,.84,2,t,y);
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
// Several discontinuous courses rather than a complete guessed perimeter.
function brokenWall(m,x,z,angle,w,y) {
  m.frame(x,z,angle,()=>{
    const n=Math.floor(w/1.4),span=w/n;
    m.box(0,0,w,.77,y,y+.083,clay);
    if(!m.near)return;
    for(let i=0;i<n;i++){
      const u=(i+.5)*span-w/2,k=variation(x+i,z);
      if(k<.184)continue;
      const t=y+.129+.103*k;
      block(m,u,.118*(k-.5),span-.052,.52+.17*k,y+.058,t,tint(grey,.77+.26*k),.076,true);
      if(k>.67)block(m,u-.06,-.02,span*.72,.57,t,t+.137,tint(grey,.841),.071,true);
    }
  });
}

function westExcavation(m) {
  // The west group is lower than the main palace. No buildings have been
  // inferred from unexcavated ground. These short walls are approximate.
  lawn(m,7.5,-149,84,30,4.2,0x8c8a52,3.1);
  m.frame(7.5,-149,7.1*DEG,()=>{
    const y=4.2;
    for(const x of [-28.32,-8.53,10.04,29.6]){
      floorPatch(m,x,0,y+.026,11.57,8.72,tint(clay,.98+.11*cos(x)));
      brokenWall(m,x,5.86,0,16.74,y);
      brokenWall(m,x,-4.17,0,15.63,y);
      brokenWall(m,x+7.57,.68,quarter,8.81,y);
      grid(m,[x-6.92,x-3.48,x+.17,x+3.33,x+6.95],[-3.08,1.13,4.34],
        ['sxxss','x..xs','xxsxx'],y,.81);
    }
  });
  lawn(m,9,-97.5,44,35,1.15,0x898e50);
  m.frame(9,-97.5,8.78*DEG,()=>{
    const y=1.15;
    floorPatch(m,0,0,y+.017,22.16,12.31,0xb09b74,11);
    brokenWall(m,-18.94,0,quarter,21.32,y);
    brokenWall(m,18.94,0,quarter,22.61,y);
    brokenWall(m,.4,10.51,0,34.96,y);
    brokenWall(m,1.5,-10.61,0,34.45,y);
    brokenWall(m,0,-.42,0,17.2,y);
    grid(m,[-15.54,-11.29,-7.31,-3.24,.89,5.33,9.18,13.44,16.34],[-8.52,-4.51,3.41,7.07],
      ['sxx.x.xxx','xs.xxs..s','sx.x.s.xx','xssxssxxs'],y,.85);
  });
  lawn(m,-44,32,32,28,-6,0x83864e);
  m.frame(-44,32,-39.2*DEG,()=>{
    const y=-6;
    brokenWall(m,-7.04,0,quarter,14.76,y);
    brokenWall(m,6.84,.07,quarter,13.21,y);
    brokenWall(m,-.34,-7.47,0,13.64,y);
    grid(m,[-5.3,-1.7,1.78,5.4],[-5.83,-1.84,2.31,6.23],['sxxs','x.xx','x..x','xxss'],y,.74);
  });
}

function greatStairs(m) {
  // The four flights together occupy a 60 m front, rising 7.8 m.
  // Run, wearing courses, grass banks and tree positions are estimated.
  const foot=-7.8;
  lawn(m,46,152.6,60,54.8,foot,0x978461);
  for(const s of sides){
    stairs(m,46+24.97*s,125.2,8.44,12.22,33,0,foot,true);
    stairs(m,46+7.86*s,125.2,8.16,12.22,33,0,foot,true);
    const x=46+16.35*s;
    facing(m,x,125.205,8.18,-3.99,0);
    bank(m,x-4.09,x+4.09,125.26,11.43,-3.91,-6.51);
    facing(m,x,136.69,8.18,foot,-6.51);
  }
  bank(m,42.59,49.41,125.2,12.22,0,foot);
  if(m.near){
    floorPatch(m,46,142.61,foot+.019,28.16,6.32,gravel,21);
    floorPatch(m,46.87,171.43,foot+.021,8.83,8,0xad9770,17);
    for(let j=0;j<5;j++)for(let i=0;i<13;i++){
      const k=variation(i,j),x=18.55+i*4.48+.91*sin(k),z=139.2+j*9.52+1.103*cos(j+i);
      if((z<153 || z>165) && x>33 && x<60)
        floorPatch(m,x,z,foot+.045,1.237+.47*k,.367+.15*k,tint(gravel,.911+.101*k),7);
      if(x<31 || x>61)floorPatch(m,x,z,foot+.045,1.823,.938,tint(0x807a46,.91+.189*k),8);
    }
    for(const s of sides){
      const x=46+s*16.35;
      for(let i=0;i<9;i++){
        const k=variation(i,x),z=125.82+i*.963;
        const u=46+s*(.73+1.86*k);
        const dz=z-125.2;
        if(variation(x+1,i)>.31)
          floorPatch(m,u,z,-dz*7.8/12.22+.038,.26+.479*k,.157+.186*k,tint(0x84814c,.94+.115*k),7,-7.8/12.22);
        floorPatch(m,x-2.17+4.62*k,z,-3.878-(z-125.26)*2.6/11.43,1.172,.344,0x8c8b50,7,-2.6/11.43);
      }
      for(let j=0;j<4;j++){
        const h=3.74-j*.63;
        crown(m,x+3.13*s,126.14,-4.267+j*.859,.594-.081*j,h*.474,j*.357,0x4d6134);
      }
    }
    // The small field board at the foot of the western pair of stairs.
    for(const x of [28.82,30.31])m.box(x,139.32,.105,.115,foot,foot+1.23,0x757776);
    m.box(29.56,139.32,1.82,.113,foot+.74,foot+1.77,0xe0dacf);
    m.rect(29.56,139.32,1.82,.16,foot+1.77);
    for(let i=0;i<5;i++){
      const y=foot+1.48-i*.117;
      m.face([28.81,y,139.398],[30.29,y,139.398],[30.29,y+.025,139.398],[28.81,y+.025,139.398],0xa09985);
    }
  }
  for(const [x,z,h,fir] of [[16.86,146.41,10.52],[26.36,138.92,9.37,true],[32.21,141.55,11.3],
    [62.73,141.47,7.34],[74.41,153.17,9.38,true],[21.74,169.47,8.04]])
    tallTree(m,x,z,foot,h,x*.22,fir);
}

export function manwoldae(m) {
  lawn(m,46,73.6,60,103.2,0,0x6c8248,8.16);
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
      floorPatch(m,x,z,.025,.69+.94*variation(i,4),.38+.53*variation(i,5),tint(moss,.93+.119*sin(i)),7);
      if(i%3)tuft(m,x+.93,z,.025);
    }
  }
}
