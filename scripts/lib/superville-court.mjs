// The round lawn lies on a slope between the residential entrances.
// Split each paving strip on the actual terrain triangles. A horizontal
// disk would be buried at one end and float at the other.
import {readFileSync} from 'node:fs';
import {decodeTerrainTile,quadFlip} from '../../src/chunk-format.js';

function clip(poly,a,b){
  const side=([x,z])=>(b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0]);
  const result=[];
  let p=poly.at(-1),u=side(p);
  for(const q of poly){
    const v=side(q);
    if((u<0)!==(v<0)){
      const t=u/(u-v);
      result.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])]);
    }
    if(v>=0)result.push(q);
    p=q;u=v;
  }
  return result;
}

function surfaces(k){
  const {x,z,ry,ground}=k.site,c=Math.cos(ry),s=Math.sin(ry),base=ground(x,z);
  const {heights,cover,x0,z0,cell,n}=decodeTerrainTile(readFileSync('public/chunks/height_3_9.bin'));
  const world=([u,v])=>[x+c*u+s*v,z+c*v-s*u];
  const level=(u,v)=>ground(...world([u,v]))-base;
  const ix=([a])=>Math.floor((a-x0)/cell),iz=([,b])=>Math.floor((b-z0)/cell);
  function pave(plan,lift,tint){
    const points=plan.map(world);
    const columns=points.map(ix),rows=points.map(iz);
    const corner=([a,b])=>[c*(a-x)-s*(b-z),ground(a,b)-base+lift,s*(a-x)+c*(b-z)];
    function patch(a,b,d){
      let poly=points;
      for(const [u,v] of [[a,b],[b,d],[d,a]]){
        if(poly.length<3)return;
        poly=clip(poly,u,v);
      }
      for(let m=1;m+1<poly.length;m++){
        const p=poly[0],q=poly[m],r=poly[m+1];
        const area=(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
        if(Math.abs(area)<.0006)continue;
        // Discard sub-centimetre tips that would quantise to one vertex.
        if([[p,q],[q,r],[r,p]].some(([a,b])=>Math.hypot(a[0]-b[0],a[1]-b[1])<.009))continue;
        k.face((area>0?[p,r,q]:[p,q,r]).map(corner),tint);
      }
    }
    for(let i=Math.min(...columns);i<=Math.max(...columns);i++){
      for(let j=Math.min(...rows);j<=Math.max(...rows);j++){
        const l=x0+i*cell,t=z0+j*cell;
        const a=[l,t],b=[l+cell,t],d=[l,t+cell],e=[l+cell,t+cell];
        if(quadFlip(heights,cover,j*n+i,n)){
          patch(a,b,e);patch(a,e,d);
        }else{
          patch(a,b,d);patch(e,d,b);
        }
      }
    }
  }
  return {pave,level};
}

// Tree stems have collision. The foliage is high enough to walk below.
function tree(k,x,z,y,i){
  const h=5.3+(i*7%6)*.43;
  const r=2.29+(i%3)*.41;
  k.box([x-.19,x+.19,z-.19,z+.19],y-.27,y+3.61,0x705743);
  const shadow=i%5===1?0x584932:0x39482e;
  const leaf=[0x5c7139,0x9d6f3c,0x516c42,0x677843,0x596839][i%5];
  const lit=i%5===1?0xbc8752:i%2?0x869558:0x72854f;
  const rings=[[.37,2.54],[.93,3.93],[.87,h-.49],[.41,h+.63]].map(([a,b],j)=>
    k.circle(x+j*.081,z-j*.14,r*a,7).map(([u,v],m)=>[
      u,y+b+.19*Math.sin(m*7+j+i),v,
    ]));
  for(let j=0;j<3;j++)for(let m=0;m<7;m++){
    const l=(m+1)%7,lo=rings[j],hi=rings[j+1];
    const color=j===0?shadow:j===2?lit:leaf;
    k.face([lo[m],hi[m],hi[l]],color);
    k.face([hi[l],lo[l],lo[m]],(j+m+i)%4===0?leaf:color);
  }
  for(let m=0;m<7;m++){
    const a=(m+1)%7;
    k.face([rings[3][m],[x,y+h+1.17,z],rings[3][a]],lit);
    k.face([rings[0][a],[x,y+2.21,z],rings[0][m]],shadow);
  }
}

export function courtyard(k){
  const {pave,level}=surfaces(k);
  const x=-20.4,z=48.7;
  const line=0xaca38b,stone=0xc9bfa6;
  function band(x,z,r,t,y,color){
    const a=k.circle(x,z,r,40),b=k.circle(x,z,t,40);
    for(let i=0;i<40;i++){
      const j=(i+1)%40;
      pave([a[i],a[j],b[j],b[i]],y,color);
    }
  }
  pave(k.circle(x,z,15.1,40),.041,0x98a063);
  band(x,z,15.1,15.45,.049,line);
  band(x,z,15.45,18.1,.05,stone);
  band(x,z,18.1,18.4,.049,line);
  pave(k.circle(-26.3,36.7,4.94,28),.068,0xb9ac93);
  band(-26.3,36.7,3.72,4.04,.086,line);
  pave(k.circle(-26.3,36.7,3.28,24),.086,0xa2a46d);
  const planting=[[-46,45],[-42,54],[-37,65],[-31,69],[-20,70],[-12,68],
    [1,59],[2,53],[.41,42],[-10,28],[-35,32],[-2,63]];
  for(const [i,[u,v]] of planting.entries())tree(k,u,v,level(u,v),i);
  for(const [u,v] of [[-27,68],[-17,68],[-17,29],[-41.2,49]]){
    const y=level(u,v);
    for(const d of [-1.14,1.14])k.box([u+d-.13,u+d+.13,v-.31,v+.31],level(u+d,v)-.2,y+.38,0x544d43);
    k.box([u-1.5,u+1.5,v-.34,v+.34],y+.37,y+.55,0x986947,0xb78965);
    k.detail(()=>{
      for(const d of [-.12,.12])k.roof(k.rect(u-1.5,u+1.5,v+d-.016,v+d+.016),y+.566,0x5f5044);
    });
  }
}
