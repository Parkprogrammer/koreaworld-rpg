// 남해 가천마을 다랑이 논. 동쪽 논배미와 남쪽 농로를 항공과 사진에 맞췄다.
// 남해안 일반 계단식 논과 겹치지 않는 네 구획이다. 기존 마을과 길은 그대로 둔다.
import { model } from './steel.js';

const { abs, sin, cos, min, max, floor } = Math;
const grid = 10;
// Each column runs south, from the upper lane to the next bank. A and B
// are shared rims. Distances between them and the field divisions are estimates.
const A = [-59,-50,-42,-35,-29,-21,-14,-8,-4,-1,2,4,3,-1];
const B = [8,18,28,31,31,31,30,24];
const plots = [
  [-60,5,[-84,-80,-74,-66,-60,-54,-48,-40,-34,-28,-23,-21,-21,-21],A],
  [0,5,A.slice(6),B],
  [10,5,B.slice(1),[42,57,63,64,67,67,61]],
  [-60,7,[-34,-41,-37,-30,-24,-13],[44,51,49,47,37,21],true],
];
const fork = [-5,38];
const path = [
  [-88.3,54.5],[-86,55],[-70,57.5],[-57,59.5],[-44,58],[-29,57],[-19,62],[-9,51],
  fork,[3.6,46.3],[17.5,58.7],[29.4,75.7],[42,88],[52.4,95.8],[54,97],
];
const spur = [[-69.4,-52],[-68,-50],[-60,-47],[-50,-45],[-40,-39.5],[-30,-32.5],[-19.7,-26.9],
  [-8.9,-18],[-3,-10.2],[-4,34],fork];
// Only the 10 m terrain vertices touched by these strips and the paths.
const columns = [[5,6],[5,6],[-6,7],[-9,7],[-9,6],[-8,6],[-8,7],[-7,7],
  [-6,6],[-6,6],[-5,7],[-4,8],[-4,9],[-3,10],[-3,10],[-3,10],[-3,7]];
export function samples({x,z}) {
  return columns.flatMap(([a,b],i) =>
    Array.from({length:b-a+1},(_,j)=>[x+(i-9)*grid,z+(a+j)*grid]));
}

// Four tiles meet here. Wait for matching edges during a partial DEM load.
export function ready({x,z,height}) {
  for (const d of [-30,30]) {
    if (abs(height(x+d,z-.04)-height(x+d,z+.04))>.18 ||
        abs(height(x-.04,z+d)-height(x+.04,z+d))>.18) return false;
  }
  return true;
}

export function build({THREE,x,z,height}) {
  const {face,solid,finish}=model(THREE,0,0);
  const base=height(x,z);
  const terrain=columns.map(([a,b],i)=>
    Array.from({length:b-a+1},(_,j)=>height(x+(i-9)*grid,z+(a+j)*grid)-base));
  function y(i,j) { return terrain[i+9][j-columns[i+9][0]]; }
  // The dry inland cells of sampleTri split on x+z. No lake or sea
  // masks cross this part of the hillside.
  function ground(u,v) {
    const i=floor(u/grid), j=floor(v/grid), a=u/grid-i, b=v/grid-j;
    const h=y(i,j);
    if (!a) return b ? h+(y(i,j+1)-h)*b : h;
    const w=y(i+1,j);
    if (!b) return h+(w-h)*a;
    const s=y(i,j+1);
    if (a+b<=1) return h+(w-h)*a+(s-h)*b;
    const t=y(i+1,j+1);
    return t+(s-t)*(1-a)+(w-t)*(1-b);
  }
  const mix=(a,b,t)=>a+(b-a)*t;
  const moss=[0x788745,0x8d944f,0x788540,0x8c9347];
  const plants=[0x739040,0x94a448,0x74833a,0x667b38,0x9d994d,0x849349,0x736a40];
  const stone=[0x766f5e,0x837d6d,0x68685d,0x8a8575,0x847966,0x746951,0x5c5c52,0x82765a];
  const vertices=new Map(), fields=[], sides=new Map();
  function station(u,v) {
    const key=u+','+v;
    if (!vertices.has(key)) {
      const h=ground(u,v);
      vertices.set(key,{u,v,h,top:h+.125,key});
    }
    return vertices.get(key);
  }
  // Extrema of clearance along an uphill edge occur at the crossings
  // with the terrain grid or its diagonals. Share any lift at both ends.
  function fit(a,b) {
    let lift=.125;
    for (const d of [0,1]) {
      const p=a.v+a.u*d,q=b.v+b.u*d;
      for(let e=(floor(min(p,q)/grid)+1)*grid;e<max(p,q);e+=grid) {
        const t=(e-p)/(q-p);
        lift=max(lift,.125+ground(mix(a.u,b.u,t),mix(a.v,b.v,t))-mix(a.h,b.h,t));
      }
    }
    a.top=max(a.top,a.h+lift);
    b.top=max(b.top,b.h+lift);
  }
  // Opposite edges of adjoining fields share the same boundary. Only
  // the outside of the farm needs a skirt into the ground.
  function edge(a,b,h) {
    const back=b.key+'|'+a.key;
    if (!sides.delete(back)) sides.set(a.key+'|'+b.key,[a,b,h]);
  }
  for (const [start,n,upper,lower,western] of plots) {
    const rows=Array.from({length:n+1},(_,j)=>upper.map((from,i)=>{
      const t=j/n, u=start+i*grid;
      if (!j || j===n) return station(u,j?lower[i]:from);
      const bend=sin(Math.PI*t);
      const warp=western ? (.5-i/5)*.49*bend : 0;
      return station(u,mix(from,lower[i],t+warp)+sin(i*1.7+j*.68)*bend*.85);
    }));
    for(let j=0;j<n;j++) for(let i=0;i+1<upper.length;i++) {
      const a=rows[j][i], b=rows[j][i+1], c=rows[j+1][i+1], d=rows[j+1][i];
      fit(a,b);
      fields.push({a,b,c,d,i,j,western});
      edge(a,b); edge(b,c,b); edge(c,d); edge(d,a,a);
    }
  }
  // Follow the slope across the village. Each field is level downhill.
  // The same oblique plate supports people and the camera on every tier.
  for (const {a,b,c,d} of fields.slice().reverse()) {
    a.top=max(a.top,d.top+.085);
    b.top=max(b.top,c.top+.085);
  }
  let seed=17;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  // A drainage furrow above each crop and a raised grassy lip below it.
  // Use the same section to close the ends of exposed banks.
  const rim=[[0,0],[.058,0],[.11,.024],[.32,.024],[.55,.024],[.83,.024],
    [.894,0],[.945,.089],[1,.052]];
  const greens=[0x64813f,0x81963e,0x78803a,0x536e37,0x95853f,0x798847,0x827144];
  for (const {a,b,c,d,i,j,western} of fields) {
    const lo=min(a.h,b.h,c.h,d.h)-1.5, high=max(a.top,b.top);
    const plate=solid([a,b,c,d].map(p=>[x+p.u,z+p.v]),base+lo,base+high);
    plate.walkableRoof=true;
    plate.rise=[a.u,base+a.top,b.u,base+b.top];
    const kind=(j*3+floor((i+j)/6)+(western?2:0))%plants.length;
    const crop=plants[kind], grass=moss[(i+j*2)%moss.length];
    const paint=[0x76613d,grass,crop,greens[kind],crop,0x655336,grass,0xa8a058];
    function along(p,q,t,h) { return [p.u,p.top+h,mix(p.v,q.v,t)]; }
    let L=along(a,d,0,0),R=along(b,c,0,0);
    for(let k=1;k<rim.length;k++) {
      const l=along(a,d,...rim[k]),r=along(b,c,...rim[k]);
      if (rim[k][1]===rim[k-1][1]) face(L,l,r,R,paint[k-1]);
      else {
        face(L,l,r,r,paint[k-1]);
        face(L,r,R,R,paint[k-1]);
      }
      L=l; R=r;
    }
    // Vary the joints of the two masonry courses. Both share one
    // irregularly sloped seam, with the cap flush to the grassy lip.
    const left=[d.top,mix(d.top,a.top,.37+.27*random()),a.top+.052];
    const right=[c.top,mix(c.top,b.top,.37+.27*random()),b.top+.052];
    const point=(t,r)=>[mix(d.u,c.u,t),mix(left[r],right[r],t),mix(d.v,c.v,t)];
    for (let row=0;row<2;row++) {
      const count=row?5:6;
      let l=point(0,row),h=point(0,row+1);
      for(let k=1;k<=count;k++) {
        const end=()=>k===count?1:(k+.56*(random()-.5))/count;
        const m=point(end(),row),n=point(end(),row+1);
        face(l,m,n,h,stone[floor(random()*stone.length)]);
        l=m; h=n;
      }
    }
  }
  for(const [a,b,h] of sides.values()) {
    const foot=min(a.h,b.h)-1.5;
    if (!h) {
      face([a.u,a.top,a.v],[b.u,b.top,b.v],[b.u,foot,b.v],[a.u,foot,a.v],0x716950);
      continue;
    }
    const next=h===a?b:a;
    const start=h.top-.08;
    const end=start-min(.22,(h.top-next.top)*.22);
    const at=(t,y)=>[a.u,y,mix(h.v,next.v,t)];
    const seam=t=>at(t,mix(start,end,t));
    function wall(l,r,L,R,color) {
      if (h===a) face(l,r,R,L,color);
      else face(r,l,L,R,color);
    }
    for(let i=1;i<rim.length;i++) {
      const [t,y]=rim[i-1],[u,v]=rim[i];
      wall(at(t,h.top+y),at(u,h.top+v),seam(t),seam(u),stone[floor(i/2)]);
    }
    // Batter the dry stone below the cap. Each foot stays buried and
    // the visible lean is bounded by the clearance beside the lane.
    const spread=min(.46,.36/(h.top-min(h.h,next.h)+.21))*(h===a?1:-1);
    const toe=t=>[a.u+spread*(mix(start,end,t)-foot),foot,mix(h.v,next.v,t)];
    for (const t of [0,1]) {
      const A=seam(t), B=toe(t), D=at(t,foot);
      if (t===(h===a?1:0)) face(A,D,B,B,stone[1]);
      else face(A,B,D,D,stone[3]);
    }
    const n=1+floor(abs(a.v-b.v)/2);
    for(let i=0;i<n;i++) {
      const l=i/n,r=(i+1)/n;
      wall(seam(l),seam(r),toe(l),toe(r),stone[(i+4)%stone.length]);
    }
  }

  // Lay the footpaths on the original ground. Split each strip along the
  // same triangle edges, so nobody steps onto an invisible bridge.
  function clip(poly,take) {
    const result=[];
    for(let i=0;i<poly.length;i++) {
      const p=poly[i], q=poly[(i+1)%poly.length], a=take(...p), b=take(...q);
      if(a>=0)result.push(p);
      if(a*b<0)result.push(p.map((v,j)=>mix(v,q[j],a/(a-b))));
    }
    return result;
  }
  const pos=([u,v,h])=>[u,ground(u,v)+h,v];
  function ribbon(poly,color) {
    const ux=poly.map(p=>p[0]),vz=poly.map(p=>p[1]);
    for (let i=floor(min(...ux)/grid)*grid;i<max(...ux);i+=grid) {
      const p=clip(clip(poly,u=>u-i),u=>i+grid-u);
      for (let j=floor(min(...vz)/grid)*grid;j<max(...vz);j+=grid) {
        const q=clip(clip(p,(u,v)=>v-j),(u,v)=>j+grid-v);
        for(const sign of [-1,1]) {
          const r=clip(q,(u,v)=>sign*(u+v-i-j-grid));
          for(let m=2;m<r.length;m++) {
            // Skip any shoulder triangle entirely flush with the soil.
            if (!(r[0][2]+r[m-1][2]+r[m][2])) continue;
            const [a,b,c]=[r[0],r[m-1],r[m]].map(pos);
            if(abs((b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]))>1e-5)
              face(a,c,b,b,color);
          }
        }
      }
    }
  }
  const offset=[-1,-.8,.8,1];
  function trail(points,width,tail) {
    const angle=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);
    let prev,join;
    for(let i=0;i<points.length;i++) {
      const p=points[i];
      const a=i ? angle(points[i-1],p) : angle(p,points[1]);
      const b=i+1<points.length ? angle(p,points[i+1]) : a;
      const m=(a+b)/2, r=width/cos((a-b)/2);
      const crown=!i || i===points.length-1 ? 0 : .067;
      const row=tail && p===fork ? tail :
        offset.map(t=>[p[0]-sin(m)*r*t,p[1]+cos(m)*r*t,abs(t)===1?0:crown]);
      // Stop the narrow lane precisely at the shoulder of the main path.
      if (!tail && p===fork) {
        const [u,v,h]=row[0];
        join=offset.map(t=>[u+cos(b)*.65*(1-t),v+sin(b)*.65*(1-t),h]);
      }
      if (prev) for(let j=0;j<3;j++) {
        ribbon([prev[j],row[j],row[j+1],prev[j+1]],j===1?0xc4ae86:0x9e8c62);
      }
      prev=row;
    }
    return join;
  }
  trail(spur,.65,trail(path,1.12));
  const result=finish();
  result.mesh.position.set(x,base,z);
  result.axis=[1,0];
  return result;
}
