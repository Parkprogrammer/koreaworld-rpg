// Songhak-ri. Centre of each street-facing wall (m) and the measured
// angle from east of its first edge. Lot order follows the four rows of homes.
// Leave gaps where a cross street runs close to a front step.
import { footprint, plotHeight, workshop } from './north-display-kit.js';

const {abs,cos,sin,PI,min,max,round,floor}=Math;
const lanes=[
  [
    [-62.55,-215.86,29.54],[-63.12,-196.97,29.69],[-63.8,-177.16,29.69],[-66.77,-132.73,29.69],
    [-66.95,-112.84,29.69],[-69.25,-68.01,29.69],[-70.38,-48.59,29.72],[-71.02,-29.94,29.72],
    [-71.44,-10.07,30.08],[-72.93,13.16,29.72],[-73.37,32.77,29.69],[-75.79,75.37,29.69],
    [-77.02,94.92,29.54],[-77.35,114.03,30.05],[-79.31,137.23,29.72],[-80.01,157.2,29.72],
    [-81.62,176.58,29.9],[-82.49,199.7,29.72],[-84.16,218.27,29.54],[-84.6,238.39,29.72],
    [-85.63,260.41,29.72],[-86.27,280.49,29.72],
  ],
  [
    [-37.3,-197.31,29.69],[-39.17,-177.18,29.69],[-40.3,-152.93,29.69],[-40.94,-132.85,29.69],
    [-41.79,-113.52,29.72],[-44.59,-68.97,29.72],[-44.94,-49.2,29.69],[-45.34,-30.12,30.05],
    [-46.42,-11.02,29.72],[-47.65,13.28,29.69],[-48.3,31.92,29.69],[-49.69,74.52,29.72],
    [-51.46,94.01,29.69],[-52.42,113.34,29.69],[-53.94,136.3,29.72],[-54.43,156.64,29.72],
    [-56.72,199.47,29.72],[-57.9,217.19,29.72],[-58.8,237.2,29.72],[-59.91,260.71,29.69],
    [-61.45,280.01,29.72],
  ],
  [
    [-8.8,-197.8,29.69],[-9.29,-178.38,29.54],[-12.01,-133.38,29.72],[-12.65,-114.31,29.72],
    [-14.67,-69.2,29.69],[-15.59,-49.82,29.72],[-16.64,-30.66,29.69],[-17.42,-11.22,29.72],
    [-18.87,12.27,29.69],[-19.33,31.45,30.08],[-21.2,74.6,29.72],[-21.69,93.73,29.69],
    [-23.16,112.56,29.72],[-24.73,136.04,29.72],[-25.33,156.82,29.69],[-27.94,198.16,29.54],
    [-29.25,216.75,29.69],[-29.95,236.72,29.69],[-30.25,260.63,29.72],[-31.83,279.67,29.69],
  ],
  [
    [18.05,-198.15,29.69],[17.32,-178.73,29.54],[13.84,-133.36,29.54],[12.86,-114.39,29.69],
    [10.57,-69.56,29.72],[10.24,-49.94,29.72],[9.03,-31.27,29.69],[8.51,-11.18,29.72],
    [7.65,12.54,29.72],[7.12,31.19,29.69],[3.98,72.73,29.9],[3.19,93.36,29.69],
    [2.29,112.58,29.69],[1.04,135.81,29.72],[-0.18,155.5,29.69],[-0.52,174.26,29.69],
    [-2.07,197.8,29.69],[-3.2,217.22,29.72],[-3.55,237.6,29.87],[-4.46,260.03,29.69],
  ],
];

const lattice=[5,5,502,55],apron=[5,68,502,55];
const pier=[5,132,42,118],crown=[55,132,42,24],cap=[106,132,395,19];
const white=0xffffff,ivory=0xf5f3eb,stone=0xc9c6bc;

// A cast, open grid of three courses. Light and shadow reverse across
// the inside edge of each punched opening. Grey render below the sill
// is scored at the joints and darker where it meets the soil.
function wallMap(T){
  const pixels=new Uint8Array(512*256*4).fill(255);
  function paint([x,y,w,h],pixel){
    for(let j=-3;j<h+3;j++)for(let i=-3;i<w+3;i++){
      const u=min(w-.5,max(.5,i+.5))/w,v=min(h-.5,max(.5,j+.5))/h;
      const dust=((i*79+j*67+19+abs(13*i*j)%173)%31)-15;
      const [r,g,b,a=255]=pixel(u,v,dust);
      const k=((255-y-j)*512+x+i)*4;
      pixels[k]=min(255,r);pixels[k+1]=min(255,g);pixels[k+2]=min(255,b);pixels[k+3]=a;
    }
  }
  const edge=t=>t-floor(t)-.5;
  paint(lattice,(u,v,d)=>{
    const x=edge(u*24),y=edge(v*3),m=max(abs(x)/.318,abs(y)/.286);
    const rim=m<1.27;
    const bevel=rim?(y>.2?27:x<-.27?-39:-84):m<1.38?(y>0?-14:18):0;
    const t=bevel+d*.53-25*max(0,1-v*16)-8*cos(12.3*u);
    return [231+t,182+t,152+t,m<1?0:255];
  });
  paint(apron,(u,v,d)=>{
    const x=edge(u*16),y=min(1,v*1.56),m=.5-abs(x);
    const t=184+d*.65+5*cos(u*73)+6*sin(u*182+v*.8)-28*y*y
      -(v<.044?33:0)+(m<.023?-43:m<.05&&x>0?21:0);
    return [t+2,t+1,t-5];
  });
  paint(pier,(u,v,d)=>{
    const m=min(u,1-u),t=248+d*.39-max(0,v-.73)*230
      -(m<.04?19:m<.09?3:m<.13?15:0)-(v<.025?38:v<.06?13:0);
    return [t+1,t+1,t-4];
  });
  paint(crown,(u,v,d)=>{
    const t=249+d*.4-(v>.79?47:v>.6?12:v<.094?9:0);
    return [t,t,t-7];
  });
  paint(cap,(u,v,d)=>{
    const t=246+d*.47+6*cos(u*77)-(v>.83?39:v>.73?13:v<.106?8:0);
    return [t+1,t,t-6];
  });
  const map=new T.DataTexture(pixels,512,256);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

// One beam spans between two posts. Local x goes from -.5 to .5.
// The four short returns below the cap and above the concrete footing
// give the thin pierced centre a visible reveal from either side.
function panelGeometry(T){
  const kit=workshop(T);
  for(const turn of [0,180]){
    kit.place(0,0,0,turn);
    const side=(lo,a,hi,b,col,art,shade)=>kit.face(
      [-.5,lo,a],[.5,lo,a],[.5,hi,b],[-.5,hi,b],col,art,shade);
    side(-.22,.118,.262,.118,white,apron,.75);
    side(.262,.118,.31,.026,ivory);
    side(.31,.026,.974,.026,white,lattice,1);
    side(.974,.026,.996,.117,stone);
    side(.996,.117,1.099,.117,white,cap,1);
  }
  kit.place(0,0,0,0);
  kit.face([-.5,1.099,.117],[.5,1.099,.117],[.5,1.099,-.117],[-.5,1.099,-.117],ivory);
  return kit.finish();
}

function postGeometry(T){
  const kit=workshop(T);
  for(const turn of [0,90,180,270]){
    kit.place(0,0,0,turn);
    kit.front(0,.456,.15,.3,1.36,white,pier,.94);
    // A flared coping extends 36 mm past the whitewashed pier.
    kit.face([-.15,1.136,.15],[.15,1.136,.15],[.186,1.244,.186],[-.186,1.244,.186],white,crown,.83);
  }
  const a=.186,y=1.244;
  kit.face([-a,y,a],[a,y,a],[a,y,-a],[-a,y,-a],ivory);
  return kit.finish();
}

// Express offsets in the first edge's own coordinates, keeping each
// gate opposite its door. The lane grid is slightly oblique to the walls.
export function courtyards(origin){
  const a=origin.angle*PI/180,c=cos(a),s=sin(a);
  const plots=[];
  for(const lane of lanes){
    for(const [u,v,angle] of lane){
      const x=origin.x+c*u-s*v,z=origin.z+s*u+c*v;
      const seed=(round(x*11)^round(z*23))>>>0;
      const t=angle*PI/180,m=cos(t),n=sin(t);
      plots.push({
        x,z,angle,seed,gate:1.32,half:8.1,depth:4.88+.19*(seed%4),
        at:(i,j)=>[x+m*i-n*j,z+n*i+m*j]
      });
    }
  }
  return plots;
}

export function createScenery({T,scene,terrain,collider,sites:[origin]}){
  const tx=floor(origin.x/1000),tz=floor(origin.z/1000);
  const bounds=[],posts=[],panels=[];
  let stopped=false,job,beams,piers;
  function* build(north,south){
    const ground=(x,z)=>(z<tz*1000?north:south)(x,z);
    const matrix=new T.Matrix4(),colour=new T.Color();
    for(const {at,angle,seed,gate,half,depth} of courtyards(origin)){
      function post(u,v,k){
        const [x,z]=at(u,v);
        posts.push([x,ground(x,z),z,angle,k]);
      }
      function span(u,v,i,j){
        const A=at(u,v),B=at(i,j);
        const a=ground(...A),b=ground(...B);
        const [x,z]=at((u+i)/2,(v+j)/2);
        const t=angle+(i===u?90:0);
        const length=i-u+j-v;
        panels.push([x,(a+b)/2,z,t,length,b-a,seed]);
        bounds.push(footprint({x,y:min(a,b),z,angle:t},length/2+.15,-.15,.15,1.244+abs(b-a)));
      }
      // The 2.34 m gap also leaves the gate open for bicycles.
      for(const d of [-1,1]){
        post(d*half,.162,1);
        post(d*half,depth,1);
        post(d*(half+gate)*.5,depth,.91);
        post(d*gate,depth,1.13);
        span(d*half,.162,d*half,depth);
        span(d<0?-half:gate,depth,d<0?-gate:half,depth);
      }
      yield;
    }

    const tones=[0xffffff,0xfff8ef,0xf5faf9,0xffede7];
    const mat=new T.MeshLambertMaterial({map:wallMap(T),vertexColors:true,alphaTest:.42});
    function prepare(geometry,items,name){
      const mesh=new T.InstancedMesh(geometry,mat,items.length);
      mesh.name=name;mesh.receiveShadow=true;
      mesh.position.set(origin.x,0,origin.z);
      for(let i=0;i<items.length;i++){
        const [x,y,z,angle,scale,rise,seed]=items[i];
        const a=angle*PI/180,c=cos(a),s=sin(a);
        const beam=items===panels;
        // Shear each panel by the actual rise between the feet. Leave
        // posts plumb and vary the height of the caps at the gateway.
        const w=beam?scale:1,h=beam?1:scale;
        matrix.set(c*w,0,-s,x-origin.x,rise||0,h,0,y,s*w,0,c,z-origin.z,0,0,0,1);
        mesh.setMatrixAt(i,matrix);
        const tint=beam?tones[(seed>>>4)%4]:scale<1?0xf4efe8:0xffffff;
        mesh.setColorAt(i,colour.set(tint));
      }
      mesh.computeBoundingSphere();
      mesh.updateMatrix();mesh.matrixAutoUpdate=false;
      scene.add(mesh);
      return mesh;
    }
    beams=prepare(panelGeometry(T),panels,'KP Songhak lattice walls');
    piers=prepare(postGeometry(T),posts,'KP Songhak gateposts');
    collider?.addExtra(bounds);
  }
  const ready=Promise.all([terrain(tx,tz-1),terrain(tx,tz)]).then(([a,b])=>{
    if(stopped)return;
    job=build(plotHeight(tx,tz-1,a),plotHeight(tx,tz,b));
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* source preview */ }
  });
  return {ready,dispose(){
    if(stopped)return;
    stopped=true;
    if(!beams){job?.return();return;}
    collider?.removeExtra(bounds);
    for(const mesh of [beams,piers]){
      globalThis.__koopRest?.discard?.(mesh.geometry);
      scene.remove(mesh);mesh.dispose();mesh.geometry.dispose();
    }
    beams.material.map.dispose();beams.material.dispose();
    beams=piers=job=null;
  }};
}
