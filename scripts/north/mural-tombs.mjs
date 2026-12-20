// Present-day exteriors of three Koguryo mural tombs. The short passage at
// Tokhung-ri ends at the inner door. The paintings are inside sealed chambers.
// Sources include the diagrams and protection maps in UNESCO nomination 1091,
// the NAHF site descriptions and the AKS photographs. Surface wear, planting
// and unmeasured outlines are estimates. Local +Z faces the main approach.
import { PI, TAU, sin, cos, min, max, abs, hypot, tint, TEX } from './model-kit.mjs';

const sides=[-1,1], list=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const moss=0x85924c, meadow=0x97a15c, pale=0xc1b45f;
const pine=0x435936, larch=0x677a39, bark=0x624637;
const loam=0x88744f, sand=0xb4a078, rock=0xb2ada1;
const ivory=0xeae6da, lime=0xdddaca;
function noise(a,b) {
  const t=43758.5453*sin(a*13.1921+b*78.231);
  return t-Math.floor(t);
}
const point=(x,z,r,h,a)=>[x+r*cos(a),h,z+r*sin(a)];
const blend=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const rect=(x,z,w,d,y)=>[
  [x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],
];

// Each printed 120 px square has a four-pixel margin. The atlas already
// insets each 256 px cell by .009 when packing its texture coordinates.
const turf=0,granite=1,terracotta=2,ashlar=3;
const uv=(k,u,v)=>[(1.696+128*(k%2)+120*u)/251.392,
  1-(1.696+128*(k>>1)+120*v)/251.392];
function skin(m,p,color,patch=turf,u=0,v=1,s=1,t=0) {
  if(!m.near)return m.face(...p,color);
  m.face(...p,color,TEX.screen,[uv(patch,u,v),uv(patch,s,v),uv(patch,s,t),uv(patch,u,t)]);
}

// The grass continues just below the terrain around the walking rectangle.
function lawn(m,x,z,w,d,color,open=[]) {
  const p=rect(x,z,w,d,0);
  m.tread(x,z,w,d,0);
  if(m.near){
    const n=Math.ceil(w/3.88),k=Math.ceil(d/3.88);
    for(let i=0;i<n;i++)for(let j=0;j<k;j++){
      const a=x-w/2+w*(i+.5)/n,b=z-d/2+d*(j+.5)/k;
      const c=tint(color,.987+.027*noise(a,b));
      skin(m,rect(a,b,w/n,d/k,0),c,turf,i%2,j%2,1-i%2,1-j%2);
    }
  }else m.face(...p,color);
  for(let i=0;i<4;i++){
    if(open.includes(i))continue;
    const a=p[i],b=p[(i+1)%4];
    const lower=([u,,v],k)=>[u+(u-x)*k*2/w,-.328,v+(v-z)*k*2/d];
    const n=m.near?Math.ceil((i%2?d:w)/1.84):1;
    const margin=list(n+1,j=>lower(blend(a,b,j/n),j===0||j===n ? .63:.48+1.11*noise(j+x,i+z)));
    for(let j=0;j<n;j++)
      skin(m,[margin[j],margin[j+1],blend(a,b,(j+1)/n),blend(a,b,j/n)],tint(color,.939));
  }
}

// Irregular patches of exposed earth and low plants follow the paths.
function scatter(m,x,z,y,rx,rz,c) {
  const n=7;
  const p=list(n,i=>{
    const k=.63+.45*noise(x+i,z);
    return [x+rx*k*cos(i*TAU/n),y,z+rz*k*sin(i*TAU/n)];
  });
  for(let i=1;i<n-1;i++)m.tri(p[0],p[i+1],p[i],c);
}
function tufts(m,x,y,z,h,c,n=5) {
  if(!m.near)return;
  const seed=noise(x,z);
  for(let i=0;i<n;i++){
    const a=seed*TAU+i*2.399,d=.043+.32*h*noise(i+x,z);
    const dx=d*cos(a),dz=d*sin(a),w=.48+.45*noise(y+i,x);
    const u=(.018+h*.04)*cos(a),v=(.018+h*.04)*sin(a);
    const p=[x+dx,y,z+dz],q=[x+dx*2,y+h*w,z+dz*2];
    m.tri([p[0]-v,p[1],p[2]+u],[p[0]+v,p[1],p[2]-u],
      [q[0]-dz*h,q[1],q[2]+dx*h],tint(c,.83+.33*noise(y-i,z)));
  }
}
function fronds(m,x,y,z,h,tone) {
  for(let j=0;j<6;j++){
    const a=2.399*j+noise(x,z),w=h*(.095+.04*noise(j,z));
    const u=w*cos(a),v=w*sin(a),p=[x,y-.033,z];
    const q=point(x,z,h*.39,y+h*(.46+.28*noise(x,j)),a);
    const r=point(x,z,h*.77,q[1]+h*.18*sin(a*5),a);
    const lo=[q[0]+v,q[1]-.041,q[2]-u],hi=[q[0]-v,q[1]-.031,q[2]+u];
    const c=tint(tone,.89+.32*noise(j,x));
    m.tri(p,lo,q,c);
    m.tri(p,q,hi,tint(c,.82));
    m.tri(lo,r,q,tint(c,1.16));
    m.tri(q,r,hi,c);
  }
}
function worn(m,x,z,w,d,c) {
  if(!m.near)return;
  for(let i=0;i<16;i++){
    const a=x+w*(noise(x,i)-.5),b=z+d*(noise(i,z)-.5);
    if(i%4===0)scatter(m,a,b,.034,.18+noise(z,i)*.35,.11+noise(x,i)*.13,tint(c,.92));
    else tufts(m,a,.012,b,.18+.09*noise(x+i,z),i%2?pale:moss,4);
  }
}
function path(m,points,c,clipped=false) {
  const rims=points.map(([x,z,w],i)=>{
    const a=points[max(0,i-1)],b=points[min(i+1,points.length-1)];
    const f=(b[2]-a[2])*.016,angle=Math.atan2(b[1]-a[1],b[0]-a[0])+PI/2+f;
    return sides.map(s=>point(x,z,s*w/2,.029,angle));
  });
  for(let i=1;i<rims.length;i++){
    const [a,b]=rims[i-1],[u,v]=rims[i];
    skin(m,[a,b,v,u],tint(c,.966+.066*noise(i,c)));
    if(!m.near)continue;
    for(const [p,q] of [[a,u],[b,v]]){
      const n=Math.ceil(hypot(p[0]-q[0],p[2]-q[2])/.44);
      for(let j=0;j<n;j++){
        const r=blend(p,q,(j+.34)/n);
        tufts(m,r[0],.014,r[2],clipped ? (i===1&&j<2 ? .074:.129+.072*noise(j,i)):.19+.15*noise(j,i),j%3?moss:pale,4);
      }
    }
  }
}

// A weathered stone or a mass of small leaves. The irregular rim and a much
// narrower crest keep the bushes low and distinct from the stone courses.
function lump(m,x,z,y,rx,rz,h,c,seed,stone=false) {
  const n=stone?6:7;
  const ring=(r,t,k)=>list(n,i=>{
    const a=TAU*(i+k)/n,delta=stone ? .85+.21*noise(i,seed):.73+.47*noise(i,seed);
    return [x+r*rx*delta*cos(a),y+h*(t+.17*noise(i-seed,k)),z+r*rz*delta*sin(a)];
  });
  const base=ring(.83,-.12,0),belt=ring(1,.34,.16),cap=ring(.67,.75,.22);
  for(let i=0;i<n;i++){
    const j=(i+1)%n,C=tint(c,.8+.27*noise(seed,i));
    if(m.near){
      const p=[base[j],base[i],belt[i],belt[j]],q=[belt[j],belt[i],cap[i],cap[j]];
      if(stone){
        skin(m,p,tint(C,.84),granite);
        skin(m,q,C,granite);
      }else{
        m.face(...p,tint(C,.72));
        m.face(...q,C);
      }
    }else m.face(base[j],base[i],cap[i],cap[j],C);
    m.tri(cap[j],cap[i],[x,y+h,z],tint(c,.98+.1*noise(i,z)));
    if(!stone)m.tri(base[i],base[j],[x,y-h*.22,z],tint(c,.63));
  }
}
function shrub(m,x,z,y,s,seed,c=larch) {
  if(!m.near)return lump(m,x,z,y,s,.76*s,.86*s,c,seed);
  for(let i=0;i<4;i++){
    const a=i*2.39+seed,r=i===3?0:s*.54;
    const u=x+r*cos(a),v=z+r*sin(a),h=(.61+.42*noise(x,i))*s;
    if(i<3)m.beam([x,y-.27,z],[u,y+h*.38,v],.073*s,bark);
    lump(m,u,v,y+.06,.55*s,.53*s,h,tint(c,.86+.27*noise(i,seed)),i+seed);
    for(let j=0;j<4;j++){
      const p=point(u,v,.3*s,y+h*.75,j*1.53+.24*i);
      tufts(m,p[0],p[1],p[2],.37*s,tint(c,1.24),3);
    }
  }
}

function tree(m,x,z,y,h,seed,evergreen) {
  const c=evergreen?pine:larch,k=.025*h;
  const a=[x,y-.5,z],b=point(x,z,k,y+h*.37,seed);
  const d=point(x,z,k*2,y+h*.68,seed+.23);
  m.beam(a,b,k*1.53,bark,6);
  m.beam(b,d,k,bark,5);
  m.rect(x,z,k*1.8,k*1.8,y+h*.73);
  if(!m.near){
    lump(m,d[0],d[2],y+h*.37,h*.327,h*.33,h*.63,c,seed);
    return;
  }
  const crown=point(d[0],d[2],k,y+h*.91,seed);
  m.beam(d,crown,k*.58,bark,5);
  for(let i=0;i<8;i++){
    const f=i/8,t=seed+i*2.4,u=.19+.74*noise(i,seed);
    const r=h*(.157+.099*u)*(1-.45*f);
    const p=f<.5?blend(b,d,f*1.87):blend(d,crown,(f-.5)*1.8);
    const elbow=point(p[0],p[2],r*.47,p[1]+k*(evergreen?1:3),t-.17);
    const tip=point(p[0],p[2],r,elbow[1]+k*(1.38+u),t);
    m.beam(p,elbow,k*.69,bark);
    m.beam(elbow,tip,k*.44,tint(bark,1.17));
    const w=h*(.159+.043*u)*(1-.37*f);
    lump(m,tip[0],tip[2],tip[1]-.65*k,w,w*.85,w*(evergreen ? .83:1.36),tint(c,.84+.3*f),seed+i);
    const v=point(tip[0],tip[2],w*.62,tip[1]+k*.58,t+.61);
    lump(m,v[0],v[2],v[1],w*.63,w*.68,w*.76,tint(c,.99+.28*f),seed-i);
  }
  lump(m,crown[0],crown[2],crown[1]-k*3,h*.137,h*.137,h*.154,tint(c,1.16),seed);
}

// Samples on actual slope triangles anchor flowers and grass to the ground,
// including the steepest portions of an eroded shoulder.
function surface(m,p,color,i,j,growth) {
  const a=p[0],b=p[1],c=p[2],d=p[3];
  const k=.984+.036*noise(i*.36,j*.41);
  skin(m,p,tint(color,k),turf,i%2,j%2,1-i%2,1-j%2);
  if(!m.near||!growth)return;
  const width=hypot(b[0]-a[0],b[2]-a[2]);
  const n=Math.floor(noise(i-1,j)+min(7,growth*width*(.39+.73*noise(i,j))));
  for(let l=0;l<n;l++){
    const u=noise(i+l,j-10),v=noise(j+l,i-.51);
    const [x,y,z]=u+v<1?blend(blend(a,b,u/(1-v)),d,v):blend(blend(c,b,(1-v)/u),d,1-u);
    const h=.16+.19*noise(x,z)*min(growth,2);
    if(growth>1&&noise(x,z)>.78)fronds(m,x,y-.026,z,h,noise(i,z)>.34?larch:pine);
    else tufts(m,x,y-.025,z,h,noise(x,z)>.85?pale:moss,4);
  }
}

function seal(m,ring,top,c) {
  const n=ring.length;
  const tex=i=>uv(turf,.5-.48*cos(i*TAU/n),.5+.48*sin(i*TAU/n));
  for(let i=0;i<n;i++)m.tri(ring[(i+1)%n],ring[i],top,c,
    m.near?TEX.screen:0,[tex(i+1),tex(i),uv(turf,.5,.5)]);
}

function earthen(m,x,z,levels,rx,rz,h,power,color,growth,rough,bushes=[]) {
  const n=m.near?56:24;
  const arc=(v,q)=>Math.sign(v)*abs(v)**(2/q);
  const rings=levels.map(([r,t],j)=>{
    const shift=rough*r*(1-r);
    return list(n,i=>{
      const a=(i+.5)*TAU/n,k=r*(1+rough*(.031*sin(3*a+.4)+.032*sin(7*a)+.026*noise(i,j)));
      const f=power-(power-2)*t*.89;
      return [x+rx*(k*arc(cos(a),f)-.18*shift),h*(t+.037*shift*sin(6*a+.77*j)),
        z+rz*(k*arc(sin(a),f)+.16*shift)];
    });
  });
  for(let j=1;j<rings.length;j++){
    const a=rings[j-1],b=rings[j];
    for(let i=0;i<n;i++){
      const u=(i+1)%n;
      surface(m,[a[u],a[i],b[i],b[u]],tint(color,1-.099*cos(j*.39)),i,j,growth);
    }
  }
  seal(m,rings.at(-1),[x,h,z],tint(color,1-.099*cos((rings.length-1)*.39)));
  for(const [step,angle,size] of bushes){
    const q=angle*n;
    const p=blend(rings[step][Math.floor(q)],rings[step][(Math.floor(q)+1)%n],q%1);
    shrub(m,p[0],p[2],p[1]-.15,size,angle*17.6,step%2?pine:larch);
  }
  // Intersect the skirt with the walking plane. Its bottom ring extends
  // underground, so using the whole ring would leave an invisible barrier.
  return rings[0].map((a,i)=>{
    const b=rings[1][i];
    const [u,,v]=blend(a,b,-a[1]/(b[1]-a[1]));
    return [u,v];
  });
}

// Twin Column Tomb. The historic photograph shows a low grassy rise with
// brush on the crown. At its southeast corner the field meets the mapped
// road, so the southern edge narrows before the bend (OSM w1119965123).
export function ssangyong(m) {
  lawn(m,-3.72,-4.65,29.4,29.08,meadow);
  lawn(m,-5.88,13.94,19.92,8.1,meadow,[2]);
  lawn(m,-3,21.02,10,6.06,meadow,[2]);
  const rings=[[1,-.046],[.94,.064],[.84,.185],[.746,.348],[.624,.51],
    [.517,.691],[.413,.808],[.298,.89],[.2,.953],[.1,.989]];
  const edge=earthen(m,-1.66,-3.2,rings,11.36,11.66,3.25,2.27,0x969e52,
    m.near?1.93:0,.91,[[3,.123,.74],[5,.201,1.01],[7,.31,.93],[8,.249,1.33],
      [8,.405,.8],[5,.361,.66],[7,.76,.75],[2,.645,.93],[4,.91,.83]]);
  m.block(edge,3.25);
  path(m,[[1.7,23.54,.62],[-.11,21.03,1.37],[-1.79,18.31,1.53],
    [-2.08,15.24,1.57],[-2.63,12.37,1.69],[-3.84,11.13,1.36],[-5.7,10.5,.92],
    [-8.6,9.64,.86],[-10.2,8.4,.63],[-11.8,6.73,.3]],0xb5a276);
  for(const [x,z,d,seed] of [[-14.1,14.22,1.21,1.3],[-12.29,15.08,.82,1.04],
    [-16.37,6.19,1.13,3],[4.5,8.66,.69,4],[8.7,5.33,.84,5],
    [6.8,-16.26,1.21,9],[-9.6,-17.51,.95,8.45]])
    shrub(m,x,z,0,d,seed);
  tree(m,-16.9,-10.65,0,5.44,2.714,false);
  tree(m,9.24,-15.97,0,6.38,.47,true);
  tree(m,-13.3,16.2,0,4.53,4.2,false);
  if(!m.near)return;
  for(const [x,z,k] of [[-7.74,7.51,.38],[-8.57,7.74,.55],[-9.36,7.15,.26],
    [-12.1,11.87,.4],[7.26,6.93,.53],[6.77,7.93,.26],[-13.58,-12.01,.59]]){
    lump(m,x,z,-.06,k,k*.64,k*.63,tint(rock,.82+noise(k,x)*.28),z,true);
    tufts(m,x+k,.013,z,.36,pale,6);
  }
  worn(m,-1.8,18.11,3.74,9.2,sand);
  worn(m,-5.37,10.86,3.56,1.68,sand);
  for(let i=0;i<168;i++){
    const x=-17.99+28.5*noise(i,1),z=-18.7+28.1*noise(i,2);
    if(hypot(x+1.66,z+3.2)<11.9)continue;
    tufts(m,x,0,z,.27+.41*noise(x,z),noise(i,z)>.72?pale:pine,7);
  }
  for(let i=0;i<28;i++){
    const a=i*TAU/28,x=-1.66+11.88*cos(a),z=-3.2+12.28*sin(a);
    fronds(m,x,0,z,.27+.253*noise(i,8),i%3?larch:pine);
  }
}

// Uneven, partially buried facing stones at Honam-ri. Heights vary along
// each run and only short stretches of a second course remain exposed.
function footstones(m) {
  for(let side=0;side<4;side++){
    m.frame(0,0,side*PI/2,()=>{
      const start=-15.046,span=30.09;
      const lip=.598+.096*sin(2.1*side);
      for(let j=0;j<(m.near?2:1);j++){
        let x=start,i=0;
        while(x<start+span-.05){
          const k=noise(i+side*15,j+.47);
          const r=min(start+span,x+.642+.79*k);
          const w=r-x;
          if(w>.19&&(!j||noise(i+side,5)>.73)){
            const y=j ? .168:-.176,h=(j ? .251:.403)+.127*noise(x,j);
            const a=15.045-.12*j+.137*noise(j,x);
            const c=tint(rock,.77+.32*noise(x,side));
            if(m.near){
              const b=x+.048+.05*k,q=r-.035-.046*noise(x,y);
              const front=[[x+.01,y,a],[r-.01,y,a-.032],
                [q,y+h-.058*k,a-.122],[b,y+h+.09*(k-.25),a-.12]];
              const back=front.map(([u,v,z])=>[u,v+.029,z-lip]);
              skin(m,front,c,granite);
              skin(m,[front[3],front[2],back[2],back[3]],tint(c,1.094),granite);
              skin(m,[back[0],front[0],front[3],back[3]],tint(c,.84),granite);
              skin(m,[front[1],back[1],back[2],front[2]],tint(c,.93),granite);
            }else m.box((x+r)/2,a-.27,w-.016,.54,y,y+h,c);
            if(m.near&&!j){
              if(k<.66)tufts(m,x+.3*w,.008,a+.12,.33+.24*k,moss,7);
              if(k<.28)lump(m,x+.39*w,a+.18,-.06,.18,.11,.167,c,i+.5,true);
              if(k>.81)fronds(m,x+.47*w,.002,a+.19,.424,larch);
              if(k<.51)scatter(m,x+.52*w,a+.29,.026,.36,.21,0x9e925f);
            }
          }
          i++;x=r;
        }
      }
    });
  }
}

// Two additional low mounds correspond to the two mapped neighbours on
// the southeast slope. No modern entrances have been inferred for them.
function neighbour(m,x,z,y,rx,rz,h,seed) {
  m.frame(x,z,0,()=>{
    const n=m.near?30:16;
    const levels=[[1,-.78],[.991,-.15],[.918,.2],[.73,.486],[.518,.79],[.246,.952]];
    const rings=levels.map(([r,t],j)=>list(n,i=>{
      const a=TAU*i/n,k=r*(1+.035*sin(3*a+seed)+.026*cos(7*a));
      return [rx*k*cos(a),y+t*h+.087*sin(a+j),rz*k*sin(a)];
    }));
    for(let j=1;j<levels.length;j++){
      const a=rings[j-1],b=rings[j];
      for(let i=0;i<n;i++){
        const k=(i+1)%n;
        surface(m,[a[k],a[i],b[i],b[k]],j<2?loam:j<4?moss:meadow,i,j,j>1 ? .74:0);
      }
    }
    seal(m,rings.at(-1),[0,y+h,0],meadow);
    m.block(rings[1].map(([a,,b])=>[a,b]),y+h);
    if(m.near){
      for(const i of [1,5,13,17]){
        const [u,v,w]=rings[3][i];
        shrub(m,u,w,v-.17,.73,i*seed);
      }
    }
  });
}

export function honam(m) {
  lawn(m,0,0,41.85,44.05,0x949c54);
  const levels=[[1,-.041],[.997,.038],[.963,.143],[.914,.292],[.837,.438],
    [.746,.606],[.643,.762],[.511,.89],[.35,.968],[.16,.996]];
  earthen(m,0,0,levels,15,15,7.6,8.4,0x969c50,m.near ? .96:0,.214,
    [[1,.078,.74],[1,.179,.89],[3,.271,.67],[5,.347,.72],[2,.395,.79],[1,.471,.92],
      [3,.694,.89],[5,.841,.66],[4,.563,.86],[7,.389,.61],
      [6,.159,.83],[6,.184,.64],[4,.22,.71],[4,.353,.92],[7,.633,.73]]);
  footstones(m);
  m.rect(0,0,30.37,30.37,7.6);
  path(m,[[-17.68,21.63,.71],[-13.8,19.21,1.21],[-8.6,18.5,1.51],
    [-4.14,17.92,1.67],[1.28,17.62,1.48],[8.22,17.83,1.27],[13.12,18.39,.92],
    [16.38,19.73,.77],[17.69,21.72,.51]],0xb6a377);
  for(const [x,z,h,a] of [[-19.24,-19.36,6.58,.7],[-15.68,-20.52,5.19,2],
    [-9.42,-20.74,7.24,1.95],[6.86,-19.78,5.91,.96],[13.73,-20.13,6.46,4.21],
    [18.44,-15.57,5.36,3.24],[-19.27,1.57,4.86,6.34],[19.06,7.52,6.18,5.21]])
    tree(m,x,z,0,h,a,a>1);
  for(const [x,z,i] of [[-18.6,-4.61,4],[18.37,-6.6,1],[19.04,12.4,5],
    [-18.73,13.04,6],[-13.27,-18.85,3],[-2.65,-20.11,7]])
    shrub(m,x,z,0,1.22,i);
  if(m.near){
    worn(m,-2.06,17.82,18.5,1.52,sand);
    for(let i=0;i<173;i++){
      const x=-20.4+40.8*noise(i,62),z=-21.51+43.12*noise(i,56);
      if(max(abs(x),abs(z))<15.5||z>16&&z<19)continue;
      tufts(m,x,0,z,.3+.23*noise(i,x),noise(x,z)<.78?larch:pale,6);
    }
  }
  neighbour(m,31.97,50.61,-5.83,8.5,8.73,3.54,.6);
  neighbour(m,47.41,72.6,-8.26,9.67,9.18,3.87,2.5);
}

// The Tokhung-ri forecourt is set into the earth bank. Its two sloping
// retaining walls define the cut, rather than a facade laid on a solid hill.
function tokhungBank(m) {
  // Height, lateral and rear radii, half width and front of the cut.
  const levels=[
    [-.21,16.62,17.76,5.49,14.38],[1.08,15.8,17.1,5.5,14.38],
    [1.96,14.78,15.88,3.77,12.6],[2.815,13.53,14.82,1.98,10.88],
    [3.129,13.028,14.35,1.98,10.46],[3.88,11.79,13.17,1.93,9.45],
    [4.732,10.58,11.64,1.77,8.36],[5.39,9.17,10.18,1.65,7.03],
    [6.034,7.79,8.64,1.49,5.87],[6.58,6.17,6.62,1.24,4.41],
    [6.884,4.37,4.81,.93,3.03],[7.046,2.43,2.75,.54,1.43],
  ];
  const n=m.near?64:24,cz=-1.24;
  const arch=levels.map(([y,r,d,w,z],j)=>{
    const e=3.76-1.64*j/(levels.length-1);
    const a=Math.asin((w/r)**(e/2)),f=(z-cz)/cos(a)**(2/e);
    return list(n+1,i=>{
      const t=a+(TAU-2*a)*i/n,s=sin(t),c=cos(t);
      const k=1+.012*cos(7*t)*sin(PI*i/n);
      const side=min(1,min(i,n-i)/(n/21));
      const apron=j<2&&c>0?side*c*(j===0 ? .949:.38):0;
      const level=j>0&&j<5?y+side*(.101*sin(4*t+j)-.073*cos(9*t+j)):y;
      const foot=j===1?1-.016*side:1;
      return [r*k*Math.sign(s)*abs(s)**(2/e)*foot,level,
        cz+(c>0?f:-d)*k*abs(c)**(2/e)*(j===1&&c<0?foot:1)+apron];
    });
  });
  for(let j=1;j<arch.length;j++){
    const a=arch[j-1],b=arch[j],c=tint(meadow,.876+j*.011);
    for(let i=0;i<n;i++)surface(m,[a[i],a[i+1],b[i+1],b[i]],c,i,j,j<5 ? .29:0);
    if(j>4)surface(m,[a[n],a[0],b[0],b[n]],c,n,j,0);
  }
  const top=arch.at(-1);
  seal(m,top.slice().reverse(),[0,7.12,cz],meadow);
  const rim=arch[0].map(([x,,z])=>[x,z]);
  m.block([...rim.reverse(),[1.914,10.77],[.731,10.77],[.731,9.38],
    [-.731,9.38],[-.731,10.77],[-1.914,10.77]],7.12);
}

// Entrance coordinates in metres along a sloping wing. Positive offsets
// point out of the stone facing toward the observer.
const wingRun=3.54,wingDepth=3.626,length=hypot(wingRun,wingDepth);
function wingPoint(s,t,y,a) {
  return [s*(1.891+(wingRun*t-wingDepth*a)/length),y,
    10.807+(wingDepth*t+wingRun*a)/length];
}
const parapet=t=>2.858-1.724*t/length;

function ivy(m,s) {
  const p=(t,y,d)=>wingPoint(s,t,y,d);
  function leaf(t,y,d,seed) {
    const r=.087+.082*noise(t,seed),a=.55+2.26*noise(seed,y);
    const q=(u,v,f)=>p(t+r*(u*cos(a)+v*sin(a)),y+r*(v*cos(a)-u*sin(a)),d+f);
    const c=[0x65702a,0x829536,0x899441,0x526224,0x9b803d][seed%5];
    const stem=q(-.41,0,0),tip=q(1,0,.038);
    const up=q(-.08,.61,.015),down=q(-.05,-.56,.028);
    const fold=q(.2,0,.066);
    m.foliage(()=>{
      m.tri(stem,up,fold,c);
      m.tri(up,tip,fold,tint(c,1.23));
      m.tri(stem,fold,down,tint(c,.86));
      m.tri(down,fold,tip,tint(c,1.04));
    });
  }
  // Vines divide near each end of the wing. Leaves fold away from the wall.
  for(let i=0;i<15;i++)for(let j=0;j<3;j++){
    const t=(j+.58)*.097+.061*sin(i*.47),y=2.75-.142*i+.136*noise(i,j);
    leaf(t,y,.144+.061*noise(j,i),29*j+i);
  }
  for(let j=0;j<13;j++){
    const start=j%3===0 ? .16+.72*noise(s,j):length-.17-.88*noise(j,s);
    const end=j<4 ? .11+.72*noise(j,4):.16+(length-.32)*noise(j,3);
    const height=(parapet(end)-.12)*(.34+.66*noise(j,s*2));
    const d=.073+.02*(j%5),phase=j+1.14*s;
    const n=9;
    let last;
    for(let i=0;i<=n;i++){
      const f=i/n,t=start+(end-start)*f+.125*sin(16*f+phase);
      const y=i===0 ? .053:height*f+.047*sin(8*f+phase);
      const next=[p(t-.022,y,d),p(t+.022,y,d)];
      if(last)m.face(last[0],last[1],next[1],next[0],0x61532a);
      last=next;
      if(i===0)continue;
      for(let k=0;k<3;k++){
        const u=max(.07,min(length-.08,t+(k-1)*.107+.069*cos(i+k)));
        leaf(u,max(.14,min(parapet(u),y+.146*sin(i*3+k+j))),d+.019,k+j*7+i*3);
      }
    }
    const t=.093+(length-.19)*j/13;
    if(s<0)for(let k=0;k<8;k++){
      const u=t+.325*noise(k,j),h=.124+.486*noise(j,k);
      leaf(u,h,.175+.077*noise(j,k+8),j*16+k);
    }
    for(let i=0;i<6;i++){
      const u=t+.18*noise(i,j),h=parapet(u)+.095-.68*i/6*(.1+.85*noise(j,s));
      leaf(u,h,.14+.06*noise(j,i),i+j*13);
    }
  }
}
// Weather stains follow the drip edge of each slab. The horizontal joints
// in the facing continue straight under the sloping cap.
function wingFinish(m,s){
  const p=(t,y,d=.033)=>wingPoint(s,t,y,d);
  for(let i=0;i<14;i++){
    const t=.113+length*i/14,u=t+.046+.092*noise(i,s);
    const y=parapet(t)-.028,v=parapet(u)-.028;
    const h=.174+.245*noise(s,i);
    m.face(p(t,y),p(u,v),p(u-.021,v-h),p(t,y-.473*h),
      tint(0xc9c3b1,.93+.138*noise(i,4)));
    if(i%3!==1)continue;
    const a=.067+.101*noise(i,3);
    m.tri(p(t-a,y-.13),p(t,y-.11),p(t-.048,y-h-.23),0xbfb8a9);
  }
  for(let i=1;i<8;i++){
    const t=i*(length+.092)/7,y=parapet(t);
    if(t>length)break;
    m.face(p(t-.018,y-.026,.101),p(t+.018,y-.026,.101),
      p(t+.018,y+.13,.101),p(t-.018,y+.13,.101),0xbdbbad);
    m.face(p(t-.018,y+.153,.101),p(t+.018,y+.153,.101),
      p(t+.018,y+.153,-.48),p(t-.018,y+.153,-.48),0xd5d1c4);
  }
  for(let j=0;j<4;j++){
    const x=s*5.523,t=.044+j*.254;
    skin(m,[[x-.312,t,14.753],[x+.312,t,14.753],[x+.312,t+.246,14.753],
      [x-.312,t+.246,14.753]],tint(lime,.925+.078*noise(j,s)),granite);
  }
  m.box(s*5.525,14.433,.643,.611,1.026,1.074,0xc3bead);
  ivy(m,s);
}

// A few stems run back along the underside of the beam. Leave the gate
// and its recessed lock visible from the centre of the approach.
function climbers(m,s){
  const x=s*1.855;
  for(let i=0;i<5;i++){
    const u=.032+i*.139,b=2.83-i*.08;
    const f=t=>[x-s*t*(.548+u*.72),b+.06*sin(t*7+u*14)-t*.188,11.07+.114*cos(u+t*3.34)];
    for(let n=0;n<8;n++){
      const t=n/8,a=f(t),q=f(t+.125);
      m.face(a,q,[q[0],q[1]+.032,q[2]],[a[0],a[1]+.032,a[2]],0x684e32);
      if(s>0&&i*4+n>13)continue;
      m.foliage(()=>{
        const [x,y,z]=a,c=tint(larch,.742+.536*noise(n,i));
        const r=.082+.066*noise(i,n),u=n%2===0?1:-1;
        const tip=[x+.68*u*r,y-r,z+.019],fold=[x,y-r*.48,z+r*.535];
        const l=[x-r*(.422-.173*u),y-.36*r,z],b=[x+r*(.436+.128*u),y-r*.526,z];
        m.tri(a,l,fold,c);
        m.tri(l,tip,fold,tint(c,1.17));
        m.tri(a,fold,b,tint(c,.803));
        m.tri(b,fold,tip,c);
      });
    }
  }
}

function lockTrim(m,s){
  // The inner door stays closed. Only the projecting latch and the
  // shadows of raised rails can be seen at the back of the short recess.
  const x=s*.363,c=0x594735;
  for(const j of sides)m.box(x+j*.247,9.566,.048,.071,.298,1.116,c);
  for(const a of [.297,1.067])m.box(x,9.5514,.452,.061,a,a+.056,0x675440);
  for(const a of [.391,1.764]){
    m.box(.682*s,9.568,.05,.089,a,a+.137,0x817a67);
    m.box(.635*s,9.561,.118,.066,a+.046,a+.094,0x69604f);
  }
  for(const a of [.959,1.148])m.box(.101*s,9.584,.061,.072,a,a+.056,0x85704a);
  m.box(.101*s,9.601,.052,.047,.999,1.18,0xae955f);
  for(let i=0;i<3;i++){
    const a=10.864+i*.229;
    const t=1.296*s;
    skin(m,rect(t,a,1.344,.226,.18),tint(lime,.956+.05*noise(i,s)),granite);
  }
  for(let i=0;i<4;i++){
    const x=(.259+.513*i)*s;
    skin(m,[[x-.256,.028,11.412],[x+.256,.028,11.412],[x+.256,.16,11.412],
      [x-.256,.16,11.412]],tint(lime,.92+.088*noise(i,s)),granite);
  }
}

function courtEntry(m){
  // Terminate the unpaved path at the edge of w1081936345. The apron
  // climbs the small difference between the terrain and grass tread.
  const sections=[[-27.176,-18.24,-.119,1.68],[-24.94,-17.421,-.094,1.92],
    [-23.176,-16.789,-.069,1.93],[-22.6,-16.55,-.051,1.93],[-22.158,-16.388,.029,1.99],
    [-21.29,-15.76,.029,1.33]];
  const rims=sections.map(([x,z,y,w])=>sides.map(s=>[x,y,z+s*.5*w]));
  const b=Math.atan2(23.978,64.88)+PI/2;
  rims[0]=sides.map(s=>point(-27.176,-18.24,s*.84,-.119,b));
  const a=Math.atan2(3.45,.91)+PI/2+.63*.016;
  rims[5]=sides.map(s=>point(-21.29,-15.76,s*1.33/2,.029,a));
  for(let i=1;i<rims.length;i++){
    const [a,b]=rims[i-1],[c,d]=rims[i];
    skin(m,[a,c,d,b],tint(0xbaa982,.925+.018*i));
  }
}

function wing(m,s) {
  const p=(t,y,a=0)=>wingPoint(s,t,y,a);
  const right=length+.092,top=parapet(right),h=parapet(0);
  const p0=p(0,.012),p1=p(right,.012),q0=p(0,h),q1=p(right,top);
  const c=tint(lime,s>0?1.026:.95);
  for(let i=0;i<3;i++){
    const a=i/3,b=(i+1)/3;
    const pts=[blend(p0,p1,a),blend(p0,p1,b),blend(q0,q1,b),blend(q0,q1,a)];
    if(m.near)m.face(...pts,c,TEX.screen,[uv(ashlar,0,1),uv(ashlar,1,1),
      uv(ashlar,1,1-parapet(b*right)/h),uv(ashlar,0,1-parapet(a*right)/h)]);
    else m.face(...pts,c);
  }
  m.face(q0,q1,p(right,top,-.61),p(0,h,-.61),c);
  m.face(p1,p(right,.01,-.59),p(right,top,-.61),q1,tint(c,.84));
  const n=m.near?7:1;
  for(let i=0;i<n;i++){
    const a=i*right/n,b=(i+1)*right/n;
    const u=parapet(a),v=parapet(b);
    const lo=p(a,u-.025,.071),hi=p(a,u+.133,.071);
    const r=p(b,v-.025,.071),t=p(b,v+.133,.071);
    const tone=tint(ivory,1.024-.088*noise(i,s));
    m.face(lo,r,t,hi,tone);
    m.face(hi,t,p(b,v+.133,-.483),p(a,u+.133,-.483),tint(tone,1.045));
    if(i===n-1)m.face(r,p(b,v-.025,-.483),p(b,v+.133,-.483),t,tone);
  }
  m.box(5.523*s,14.434,.608,.582,.015,1.076,c);
  m.box(5.535*s,14.447,.692,.673,1.076,1.218,ivory);
  m.block([p0,p1,p(right,.01,-.57),p(0,.01,-.57)].map(([x,,z])=>[x,z]),3.06);
  m.rect(5.535*s,14.447,.692,.673,1.218);
  if(m.near)wingFinish(m,s);
}

function pilaster(m,s) {
  const x=s*1.263,z=10.879;
  // Compact stepped base and projecting capital with a recessed shaft.
  const bands=[[.157,.302,.387,.247],[.302,.372,.348,.198],
    [.372,.438,.321,.173],[.438,2.115,.261,.13],[2.115,2.18,.313,.173],
    [2.18,2.231,.352,.209],[2.231,2.311,.311,.163],
    [2.311,2.389,.389,.238],[2.389,2.458,.46,.276]];
  for(const [y,t,w,d] of bands)m.box(x,z,w,d,y,t,tint(ivory,.96+.068*noise(y,s)));
  for(const j of sides)m.box(x+.086*j,z+.071,.038,.036,.453,2.103,ivory);
  m.box(x,z+.063,.105,.024,.479,2.089,0xd3cfbf);
  m.rect(x,z,.37,.24,2.455);
}
function tokhungGate(m) {
  const z=10.824;
  const light=0xf9f7ee,buff=0xcec7b2;
  m.box(0,10.348,4.051,2.064,-.09,.159,0xe9e5d8);
  m.tread(0,10.348,4.05,2.064,.159);
  // The first airtight lock hides the turns and descending stairs on
  // diagram 11. Only the shallow space open to the forecourt is modeled.
  m.box(0,9.367,1.516,.187,.155,2.229,0x27231f);
  m.rect(0,9.462,1.526,.279,2.229);
  for(const s of sides){
    m.box(1.342*s,10.025,1.201,1.6,.16,2.383,0xd1cbb9);
    m.rect(1.342*s,10.025,1.201,1.6,2.383);
    m.box(.785*s,10.801,.135,.142,.159,2.29,light);
    m.box(1.674*s,z,.458,.084,.159,2.399,0xccc5b4);
    if(m.near){
      pilaster(m,s);
      const x=.358*s;
      m.box(x,9.482,.684,.074,.176,1.225,0x42382f);
      m.box(x,9.531,.526,.041,.311,1.088,0x332d26);
      m.box(x,9.47,.661,.054,1.239,2.185,0x222729);
      for(let i=-2;i<=2;i++){
        m.box(x+.155*i,9.525,.04,.038,1.19,2.195,0x634b38);
        m.box(x,9.526,.684,.046,1.702+.226*i,1.741+.226*i,0x70543c);
      }
      m.box(.041*s,9.55,.055,.052,.182,2.221,0x654a33);
      lockTrim(m,s);
      climbers(m,s);
      m.box(s*.71,10.047,.044,1.434,.159,.256,0xaaa494);
      m.box(1.054*s,z+.024,.355,.053,.16,2.449,buff);
    }
    wing(m,s);
  }
  m.box(0,10.08,3.872,1.489,2.219,2.451,buff);
  m.rect(0,10.08,3.872,1.489,2.451,2.219);
  m.box(0,10.825,1.693,.137,2.199,2.331,light);
  m.box(0,10.711,3.954,.662,2.451,2.591,ivory);
  m.box(0,10.549,4.081,.962,2.591,2.823,buff);
  m.box(0,10.707,4.41,.937,2.726,2.836,ivory);
  m.box(0,10.34,5.032,1.931,2.836,3.169,0xcfcdbf);
  if(m.near){
    for(let i=0;i<9;i++){
      const x=(i-4)*.552;
      skin(m,[[x-.276,2.84,11.335],[x+.276,2.84,11.335],[x+.276,3.16,11.335],
        [x-.276,3.16,11.335]],tint(lime,.95+.071*noise(i,4)),granite);
    }
    m.box(0,10.91,4.018,.517,2.518,2.574,0xd9d3c5);
    m.box(0,10.627,3.861,.553,2.439,2.492,0xe9e2cc);
    m.box(0,10.76,4.191,.674,2.633,2.675,0xe9e3d3);
    m.box(0,10.777,4.213,.852,2.731,2.766,0xf1ecda);
  }
}

function forecourt(m) {
  const w=19.2,d=14.4,y=.047,z=18.06;
  m.tread(0,z,w,d,y);
  if(!m.near){
    m.face(...rect(0,z,w,d,y),0xc9bca2);
    return;
  }
  // Ribs change direction every square. The darker diamonds are laid
  // between the entrance walls and the lighter border on the terrace.
  for(let j=0;j<6;j++)for(let i=0;i<8;i++){
    const x=-8.4+i*2.4,v=12.06+j*2.4;
    skin(m,rect(x,v,2.4,2.4,y),tint(0xddd1bb,.977+.043*noise(i,j)),terracotta);
  }
  const tile=(x,z,c)=>{
    const p=[[x,.076,z+.228],[x+.225,.076,z],[x,.076,z-.228],[x-.225,.076,z]];
    m.face(...p,c);
  };
  for(let j=0;j<14;j++){
    const z=11.48+j*.23;
    for(let i=-13;i<=13;i++){
      const x=.46*i+(j%2)*.23;
      if(abs(x)>2.27+j*.223)continue;
      tile(x,z,tint(0xcdb89d,.944+.089*noise(i,j)));
    }
  }
  for(const x of [-8.94,-5.32,-2.47,2.47,5.32,8.94]){
    for(let i=0;i<24;i++)
      m.face(...rect(x,14.771+i*.4454,.224,.432,.088),tint(0xf1e9d6,.94+.054*noise(x,i)));
  }
  for(const a of [14.421,17.494,21.05,24.536]){
    for(let i=0;i<39;i++)
      m.face(...rect((i-19)*.463,a,.446,.197,.112),tint(0xeee6d3,.941+.061*noise(i,a)));
  }
  for(const s of sides){
    const x=s*9.68;
    for(let i=0;i<6;i++){
      const u=s*(6.117+.638*i),h=.194+.023*noise(i,s);
      m.box(u,14.541,.622,.217,-.049,h,tint(lime,.961+.061*noise(s,i)));
      if(i===4)tufts(m,u-.214,0,14.691,.197,moss,5);
    }
    for(let j=3;j<12;j++){
      const z=11.53+j*1.19;
      if(j>6&&j<10&&s<0)continue;
      m.box(x,z,.171,1.167,-.09,.178,tint(lime,.95+.064*noise(j,s)));
    }
  }
}

// A belt of trees edges the rectangular clearing in the NRICH aerial.
// Use open, forked branches so the south facade stays visible through
// the deciduous crowns in winter. The individual trees are estimates.
function courtTree(m,x,z,h,seed,fir){
  const y=abs(x)<22.155&&z>-23.66&&z<25.76?0:-.15;
  const k=.022*h,dx=.016*h;
  const a=[x,y-.42,z],b=point(x,z,dx,y+max(2.32,h*.397),seed);
  const d=point(x,z,.33,y+h*.699,seed+1);
  const e=point(x,z,.265,y+h*.898,seed-.5);
  const color=tint(fir?0x476033:0x697c38,.89+.22*noise(x,z));
  m.rect(x,z,k*2.25,k*2.25,y+h*.77);
  m.beam(a,b,k*1.76,bark,m.near?6:3);
  m.beam(b,d,k*1.19,bark,m.near?5:3);
  if(m.near){
    m.beam(d,e,k*.76,bark,4);
    if(!y&&abs(x)<21.31&&z>-22.56&&z<24.41)
      scatter(m,x,z,.022,.891,.773,0x726c40);
    for(let i=0;i<4;i++){
      const u=seed+i*1.57,tip=point(x,z,k*3.4,y-.084,u);
      const low=point(x,z,k,y+.076,u-.3),high=point(x,z,k,y+.076,u+.37);
      m.tri(low,tip,[x,y+.45,z],0x503c2b);
      m.tri(tip,high,[x,y+.45,z],0x725139);
      tufts(m,tip[0],y,tip[2],.17,tint(color,1.29),3);
    }
  }
const crown=fn=>fir?fn():m.foliage(fn);
  if(!m.near){
    const n=6;
    const contour=(level,r,offset)=>list(n,i=>{
      const t=seed+(i+offset)*TAU/n;
      return point(d[0],d[2],h*r*(.873+.187*noise(i,seed)),
        y+h*(level+.082*noise(seed,i)),t);
    });
    const low=contour(fir ? .454:.536,.397,0);
    const high=contour(.776,.283,.29);
    const under=[b[0],b[1]+.349,b[2]],top=[e[0],e[1]+h*.148,e[2]];
    if(!fir)for(let i=0;i<n;i++){
      const p=blend(b,d,i/n);
      m.tri([p[0],p[1]-.125,p[2]],blend(p,high[i],.865),
        [p[0],p[1]+.122,p[2]],bark);
    }
    crown(()=>{
      for(let i=0;i<n;i++){
        const j=(i+1)%n;
        m.tri(under,low[i],low[j],tint(color,.8));
        m.face(low[j],low[i],high[i],high[j],color);
        m.tri(high[j],high[i],top,tint(color,1.19));
      }
    });
    return;
  }
  function spray(center,w,h,t,c){
    const [u,v,q]=center,n=6;
    const top=[u+.094*w,v+h,q-.071*w],root=[u,v-h*.43,q];
    const rim=list(n,j=>{
      const alpha=t+j*TAU/n,f=.791+.38*noise(t,j);
      return [u+w*f*cos(alpha),v+h*(.037+.272*noise(j,t)),q+w*.87*f*sin(alpha)];
    });
    for(let i=0;i<n;i++){
      const r=rim[i],s=rim[(i+1)%n];
      m.tri(root,r,s,tint(c,.689+.13*noise(i,t)));
      m.tri(s,r,top,tint(c,.96+.197*noise(t,i)));
    }
  }
  const n=8;
  for(let i=0;i<n;i++){
    const f=i/n;
    const u=noise(i,seed),alpha=seed+2.3993*i;
    const p=f<.61?blend(b,d,f/.61):blend(d,e,(f-.61)/.39);
    const w=h*(.182+.076*u)*(1-f*.44);
    const elbow=point(p[0],p[2],w*.621,p[1]+h*(fir ? .013:.073),alpha+.249);
    const tip=point(p[0],p[2],w,p[1]+h*(fir ? .087:.154),alpha);
    const fork=point(elbow[0],elbow[2],w*.425,tip[1]+h*.022,alpha+1.224);
    m.beam(p,elbow,k*.62,bark,3);
    m.beam(elbow,tip,k*.389,0x644e38,3);
    m.beam(elbow,fork,k*.297,0x543e2d,3);
    crown(()=>{
      const A=tint(color,.929+.213*f);
      const r=h*.177*(1-.24*f);
      spray(tip,r,fir?r*.754:r*1.034,alpha,A);
      spray(fork,r*.821,r*(fir ? .587:.966),alpha+.384,tint(A,1.034));
    });
  }
  crown(()=>spray(e,h*.154,h*.149,seed,tint(color,1.101)));
}

function treeBelt(m){
  const belt=[
    // A small gap on the west side leads out to the mapped track.
    [-19.42,18.11,6.73,2.22],[-20.73,15.36,5.12,2.48],[-21.35,7.31,6.54,1.13],
    [-23.749,10.921,7.219,3.89],[-22.886,2.329,7.514,3.18],[-24.031,-1.459,6.32,4.29],
    [-22.858,-6.086,7.627,1.561],[-24.338,-10.359,6.919,4.956],
    [-22.135,-20.034,7.492,4.44],[-18.069,-17.03,6.64,2.03],[-17.997,-23.06,6.072,3.056],
    [-11.05,-20.75,6.9,3.31],[-7.762,-23.476,7.662,2.244],[-2.54,-22.26,5.33,4.83],
    [1.236,-23.923,6.818,3.04],[6.145,-22.613,7.571,1.734],[10.819,-23.591,6.522,4.76],
    [13.76,-18.98,6.53,1.62],[16.935,-21.266,6.414,3.271],[21.151,-17.252,7.386,4.881],
    [23.167,-12.814,6.69,2.343],[22.634,-8.343,7.836,1.82],[19.98,-4.52,5.19,4.92],
    [22.641,-.911,6.943,3.499],[21.286,3.668,7.201,1.815],[17.82,7.53,6.24,1.21],
    [22.257,9.264,7.618,3.159],[16.93,12.55,4.92,2.65],[21.6,14.597,6.229,3.92],
    [18.26,18.41,4.73,.13],[21.594,19.975,7.782,4.414],[18.257,23.414,6.336,4.309],
    [14.486,25.636,7.529,.312],[10.118,26.781,6.315,4.18],[4.978,27.68,7.312,2.928],
    [-4.657,26.915,5.963,1.046],[-8.435,26.05,6.514,4.167],[-13.373,24.992,7.342,4.71],
    [-17.497,25.056,6.521,2.21],[-21.673,21.221,7.233,4.544]
  ];
  for(const [x,z,h,a] of belt)courtTree(m,x,z,h,a,a>2.35);
}

export function tokhung(m) {
  lawn(m,0,1.05,44.31,49.42,0x899954);
  tokhungBank(m);
  courtEntry(m);
  path(m,[[-21.29,-15.76,1.33],[-20.38,-12.31,1.96],
    [-19.24,-5.2,2.25],[-18.7,3.43,2.22],[-18.1,9.1,2.32],[-16.1,16.34,2.4],
    [-14.16,19.43,2.55],[-12.28,20.68,2.73],[-9.49,21.18,2.57]],0xc3b393,true);
  forecourt(m);
  tokhungGate(m);
  treeBelt(m);
  for(const s of sides){
    shrub(m,s*14.33,13.16,0,1.31,3.17+s);
    shrub(m,s*12.9,14.02,0,.87,4.32+s);
    shrub(m,s*22.736,-11.28,-.125,1.037,s+3.9);
    if(!m.near)continue;
    for(let i=0;i<18;i++){
      const x=s*(10.43+3.65*noise(i,s)),z=15.12+3.56*noise(s,i);
      tufts(m,x,0,z,.164+.088*noise(x,z),moss,5);
    }
  }
}
