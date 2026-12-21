import data from './yeouido-data.js';

// Seoul Hangang HQ, https://hangang.seoul.go.kr/www/contents/861.do?mid=854
// Calendar follows the Han bridge clock. Weather closures approximate rain/snow only.
export function mulbitOn(date, hour, wet) {
  const month = date.getUTCMonth()+1, day = date.getUTCDay(), h = Math.floor(hour);
  if (wet || month<4 || month>10 || day===1 || (day===5 && h<18) || hour-h>=.5) return false;
  return month===7 || month===8 ? h>=12 && h<=21 : h===12 || (h>=17 && h<=20);
}

function surface(T, scene, name, material) {
  const positions=[], colors=[], uv=[], indices=[];
  const color=new T.Color();
  // Shared vertices give smooth silhouettes and normals on limbs and crowns.
  function rings(rows,hex,tag) {
    const n=rows[0].length;
    color.setHex(hex);
    for(let j=0;j<rows.length;j++) {
      const row=rows[j],base=positions.length/3;
      for(let i=0;i<n;i++) {
        const [x,y,z]=row[i];
        positions.push(x,y,z);
        colors.push(color.r,color.g,color.b);
        uv.push(tag[0],tag[1]);
        if(!j) continue;
        const a=base+i,b=base+(i+1)%n;
        if(j!==1 || rows[0][0].some((v,k)=>v!==rows[0][1][k])) indices.push(a-n,b,b-n);
        if(j!==rows.length-1 || row[0].some((v,k)=>v!==row[1][k])) indices.push(a-n,a,b);
      }
    }
  }
  function face(points, hex, coords) {
    const base=positions.length/3, c=color.setHex(hex);
    points.forEach((p,i)=>{
      positions.push(...p);
      colors.push(c.r,c.g,c.b);
      if (coords) uv.push(...coords[i]);
      if (i>=2) indices.push(base,base+i,base+i-1);
    });
  }
  function build(count) {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    if (uv.length===positions.length/3*2) g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(indices);
    g.computeVertexNormals();
    const mesh=count===undefined?new T.Mesh(g,material):new T.InstancedMesh(g,material,count);
    mesh.name=name;
    mesh.visible=false;
    scene.add(mesh);
    return mesh;
  }
  return {face,rings,build};
}

function plaza(T,scene,time,water) {
  const mat=new T.MeshStandardMaterial({side:T.DoubleSide, roughness:.86});
  // Derivative filtering keeps the granite joints quiet at grazing angles.
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{mulbitTime:time,mulbitWet:water});
    s.vertexShader='varying vec2 padUV;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\npadUV = uv;');
    s.fragmentShader='varying vec2 padUV; uniform float mulbitTime, mulbitWet;\n'+s.fragmentShader.replace('#include <color_fragment>', `
      vec2 edge = min(padUV, vec2(100.,40.)-padUV);
      float border = min(edge.x,edge.y);
      vec2 p = padUV * vec2(1.,1.4);
      vec2 cell = floor(p);
      float fleck = fract(sin(dot(cell,vec2(12.9898,78.233))) * 4375.545);
      vec2 grid = abs(fract(p-.5)-.5)/max(fwidth(p),vec2(.0001));
      float seam = (1.-smoothstep(.0,1.,min(grid.x,grid.y))) *
                   (1.-smoothstep(.18,.65,max(fwidth(p.x),fwidth(p.y))));
      vec3 granite = mix(vec3(.29,.30,.31),vec3(.53,.50,.44),fleck*.55);
      if (border<2.3) granite = vec3(.59,.55,.48);
      if (abs(border-2.25)<.13 || border<.35) granite = vec3(.11,.14,.16);
      float wave = sin(p.x*2.+mulbitTime*1.7+sin(p.y*3.)) + sin(p.y*3.7-mulbitTime*2.);
      wave+=.45*sin(dot(p,vec2(12.7,8.8))+mulbitTime*3.6+wave)+.26*sin(p.y*22.+p.x*3.-mulbitTime*3.);
      float wet = smoothstep(2.4,2.8,border)*mulbitWet;
      float ripples=sin(p.x*4.3+mulbitTime*1.1+wave*1.8)*sin(p.y*6.1+wave+mulbitTime*.7);
      float gaze=pow(1.-abs(dot(normalize(vViewPosition),normalize(vNormal))),2.);
      vec3 skyReflection=mix(vec3(.18,.27,.30),vec3(.79,.81,.82),.46+.12*wave+.13*fract(sin(dot(floor(p*14.),vec2(13.17,74.51)))*4375.54));
      granite*=1.-.07*mod(cell.y,3.);
      diffuseColor.rgb = mix(granite,mix(granite*vec3(.26,.43,.48)+vec3(.018,.064,.089),skyReflection,.09+.55*gaze)+.021*ripples
        +.07*pow(abs(wave)*.5,4.),wet)*(1.-seam*mix(.32,.046,wet));
    `).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.19,wet);');
  };
  const floor=surface(T,scene,'yeouido-mulbit',mat);
  for (const poly of data.floors) floor.face(poly.map(([x,y,z])=>[x,y+.038,z]),0xffffff,poly.map(p=>p.slice(3)));
  return floor.build();
}

// Photo references: Seoul Media Hub 2008853 (disc sails and wagons),
// 2008873 (granite terraces), Korea.net article 120948 (wedge stones).
// Shapes, colours and dimensions are estimates. No photo textures.
function furniture(T,scene) {
  const g=surface(T,scene,'yeouido-cloud-shades',new T.MeshStandardMaterial({
    side:T.DoubleSide,vertexColors:true,roughness:.76
  }));
  const white=0xeeeae0,steel=0x879498;
  function rod(a,b,r,col,n=6) {
    const axis=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize();
    const u=axis.clone().cross(Math.abs(axis.y)>.95?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize();
    const v=axis.clone().cross(u);
    const ring=p=>Array.from({length:n},(_,i)=>{
      const t=i*2*Math.PI/n;
      return p.map((q,j)=>q+r*(Math.cos(t)*u.getComponent(j)+Math.sin(t)*v.getComponent(j)));
    });
    g.rings([ring(a),ring(b)],col,[0,0]);
  }
  for(const [x,y,z,a,b] of data.shades) {
    const top=[x,y+3.95,z],hub=[a,y+3.17,b];
    rod([x,y-.24,z],top,.069,white,10);
    rod([x,y+3.12,z],hub,.054,white);
    rod([x,y-.06,z],[x,y+.25,z],.106,steel);
    const rim=(i,r,h)=>[a+r*Math.cos(i*Math.PI/20),y+h,b+r*Math.sin(i*Math.PI/20)];
    for(let i=0;i<40;i++) {
      const p=rim(i,1.94,3.10),q=rim(i+1,1.94,3.10);
      g.face([hub,p,q],i%2?0xfff7df:0xfbf3da);
      g.face([p,q,rim(i+1,1.94,3.04),rim(i,1.94,3.04)],white);
      g.face([rim(i,1.87,3.09),rim(i+1,1.87,3.09),rim(i+1,1.90,3.09),rim(i,1.90,3.09)],steel);
      if(i%10===0) rod(top,p,.012,steel,4);
    }
  }
  return g.build();
}

function masonry(T,scene) {
  const g=surface(T,scene,'yeouido-terraces',new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.8}));
  for(const [col,...p] of data.stones) {
    const wedge=col===0xb4a998;
    const high=p.map(([x,y,z],j)=>[x,y+(wedge?(j===0||j===3?.23:.065):.16),z]);
    // Slabs taper towards the water, with a visible narrow joint at the nose.
    const low=p.map(([x,y,z])=>[x,y-.22,z]);
    for(let j=0;j<4;j++) {
      const k=(j+1)%4;
      g.face([low[j],low[k],high[k],high[j]],0x928778);
    }
    const lerp=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);
    const n=wedge?3:8;
    for(let i=0;i<n;i++) {
      const a=i/n,b=(i+1)/n;
      const strip=(l,r,color)=>g.face([lerp(high[0],high[1],l),lerp(high[0],high[1],r),
        lerp(high[3],high[2],r),lerp(high[3],high[2],l)],color);
      strip(a,b-.002,i%3?col:col-0x060605);
      strip(b-.002,b,0x827f74);
    }
  }
  return g.build();
}

function spray(T,scene,time) {
  const material=new T.MeshBasicMaterial({color:0xecfcff,transparent:true,opacity:.75,depthWrite:false,side:T.DoubleSide});
  material.forceSinglePass=true;
  material.onBeforeCompile=s=>{
    s.uniforms.sprayTime=time;
    s.vertexShader='uniform float sprayTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed.y+=uv.x*(.16*sin(sprayTime*2.2+uv.y)+.045*sin(sprayTime*9.+uv.y));
      transformed.x+=.04*uv.x*sin(uv.y*21.+sprayTime*4.);
    `);
  };
  const jets=surface(T,scene,'yeouido-jets',material);
  data.jets.forEach(([x,y,z,height],i)=>{
    for(let j=0;j<7;j++) {
      const a=j*2.4+i,dx=Math.cos(a),dz=Math.sin(a),h=height*(1-.056*j),r=.07+j*.086;
      const point=(t,k)=>[x+dx*t*r-k*dz,y+.05+4*h*t*(1-t),z+dz*t*r+k*dx];
      for(let s=0;s<9;s++) {
        const u=s/9,v=(s+1)/9,w=s>5?.007:.018;
        jets.face([point(u,-w),point(u,w),point(v,w),point(v,-w)],0xffffff,
          [u,u,v,v].map(t=>[4*h*t*(1-t),i*.57+j]));
      }
    }
  });
  return jets.build();
}


function gardens(T,scene) {
  const g=surface(T,scene,'yeouido-planting',new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  let seed=4723;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  for (const [x,y,z] of data.beds) {
    const h=.45+rand()*.65;
    for (let j=0;j<24;j++) {
      const angle=rand()*6.283, dx=Math.sin(angle), dz=Math.cos(angle), r=rand()*.82;
      const a=x+dx*r, b=z+dz*r, top=y+h*(1.35-r*.65);
      const tip=[a+dx*.29,top,b+dz*.29];
      g.face([[a-dz*.12,y-.32,b+dx*.12],[a+dz*.12,y-.32,b-dx*.12],tip],
        [0x50632c,0x829342,0x97a654,0x667e39][j%4]);
      if (j%4===0) g.face([tip,[tip[0]+.06,top+.20,tip[2]],[tip[0]+.15,top+.31,tip[2]+.06],[tip[0]+.12,top+.15,tip[2]+.06]],0xdbc590);
    }
  }
  return g.build();
}

function picnics(T,scene) {
  const g=surface(T,scene,'yeouido-picnic',new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  data.mats.forEach(([x,y,z,dx,dz],i)=>{
    const angle=.46+.46*Math.sin(i*13), c=Math.cos(angle), s=Math.sin(angle);
    const p=(u,v,h=0)=>{
      const a=c*u-s*v,b=s*u+c*v;
      return [x+a,y+.034+a*dx+b*dz+h,z+b];
    };
    const tint=[0x9e473c,0x40788a,0xc58a3b,0x587958,0x577295,0x846576][i%6];
    for (let j=0;j<10;j++) for (let k=0;k<8;k++) {
      const a=j*.2-1,b=k*.2-.8;
      g.face([p(a,b),p(a+.2,b),p(a+.2,b+.2),p(a,b+.2)],(i%3===0?(j+k)%2:i%3===1?k!==1&&k!==6:j%4!==0)?tint:0xf4e6cb);
    }
    // A wicker hamper, contrasting lid and two straps.
    function box(a,b,w,d,h,l,col) {
      const ring=t=>[p(a,b,t),p(a+w,b,t),p(a+w,b+d,t),p(a,b+d,t)];
      const base=ring(h), roof=ring(l);
      g.face(roof,col);
      base.forEach((v,n)=>g.face([v,base[(n+1)%4],roof[(n+1)%4],roof[n]],col));
    }
    // Paper cups with lids, a takeaway carton and folding canvas wagons.
    box(-.18,.14,.28,.20,0,.065,0xe1b887);
    box(-.19,.13,.30,.22,.065,.079,0xf8eacc);
    for(const a of [-.29,.19]) {
      box(a,.18,.07,.07,0,.134,0xd9e5ec);
      box(a-.005,.175,.08,.08,.134,.15,0x373331);
      box(a+.034,.21,.008,.008,.15,.217,0xe4c495);
    }
    if(i%4===0) {
      const {oval,limb}=shapes(g);
      for(const a of [-.76,-.14]) for(const b of [.88,1.33]) {
        oval(p(a,b,.105),.106,.106,.065,0x23282d);
        oval(p(a,b,.105),.054,.054,.073,0xb5bcbc);
      }
      box(-.91,.86,.92,.50,.18,.48,i%8?0x363f45:0xb34234);
      box(-.93,.84,.96,.54,.48,.51,0x272c31);
      box(-.79,.96,.36,.32,.51,.60,0xe9cfaa);
      for(const b of [.838,1.385]) for(const t of [0,1]) limb(p(-.89,b,.18+t*.32),p(-.02,b,.5-t*.32),.016,.016,0x171d20);
      limb(p(-.88,1.1,.23),p(-1.26,1.1,.94),.018,.018,0x25292a);
      oval(p(-1.26,1.1,.94),.08,.03,.035,0x25292a);
      return;
    }
    box(.42,.32,.43,.28,0,.25,0xa96c3c);
    box(.40,.30,.47,.32,.25,.29,0xe2b775);
    for (const u of [.49,.75]) box(u,.29,.035,.34,0,.295,0x69442f);
  });
  return g.build();
}

// Batched ellipsoids and tapered limbs. The extra coordinate identifies
// foliage or a visitor's upper body for the seasonal and idle shaders.
function shapes(g) {
  function ring(x,y,z,rx,rz,n) {
    return Array.from({length:n},(_,i)=>{
      const a=i*2*Math.PI/n;
      return [x+rx*Math.cos(a),y,z+rz*Math.sin(a)];
    });
  }
  const still=[0,0];
  function limb(a,b,r,s,col,tag=still) {
    g.rings([ring(...a,r,r,6),ring(...b,s,s,6)],col,tag);
  }
  function oval([x,y,z],w,h,d,col,tag=still,n=6) {
    const rows=[];
    for(let i=0;i<=4;i++) {
      const a=i*Math.PI/4,k=Math.sin(a);
      const row=ring(x,y-h*Math.cos(a),z,w*k,d*k,n);
      rows.push(row);
    }
    g.rings(rows,col,tag);
  }
  return {limb,oval};
}

// Local geometry helpers. Cross sections follow the actual bone or branch.
const TAU=Math.PI*2;
function twigRandom(seed) {
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
function tube(g,a,b,ra,rb,col,tag=[0,0],n=7) {
  const [x,y,z]=b.map((v,i)=>v-a[i]), len=Math.hypot(x,y,z);
  if(len<1e-6) return;
  const h=Math.hypot(x,z),u=h>1e-6?[z/h,0,-x/h]:[1,0,0];
  const v=[-y*u[2]/len,(x*u[2]-z*u[0])/len,y*u[0]/len];
  const loop=(p,r)=>Array.from({length:n},(_,j)=>{
    const t=j*TAU/n;
    return p.map((q,i)=>q+r*(Math.cos(t)*u[i]+Math.sin(t)*v[i]));
  });
  g.rings([loop(a,ra),loop(b,rb)],col,tag);
}

// Generate one cutout of a terminal branch. Mips filter the tiny gaps in the distance.
function leafSpray(T) {
  const N=256, pixels=new Uint8Array(N*N*4),rand=twigRandom(1183);
  function stroke(x,y,a,b,r,tone,leaf) {
    const dx=a-x,dy=b-y,L=Math.hypot(dx,dy)||1;
    const x0=Math.max(0,Math.floor(Math.min(x,a)-r)),x1=Math.min(N-1,Math.ceil(Math.max(x,a)+r));
    const y0=Math.max(0,Math.floor(Math.min(y,b)-r)),y1=Math.min(N-1,Math.ceil(Math.max(y,b)+r));
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
      const t=((i-x)*dx+(j-y)*dy)/(L*L),d=((i-x)*dy-(j-y)*dx)/L;
      if(t<0||t>1||Math.abs(d)>r*(leaf?Math.sin(Math.PI*t)**.78:1))continue;
      const m=4*(j*N+i),c=leaf?tone*(d<0?.83:1)*(Math.abs(d)<.45?1.19:1):tone;
      pixels[m]=Math.min(255,c); pixels[m+1]=Math.min(255,c*(leaf?1.03:.68));
      pixels[m+2]=Math.min(255,c*.86);pixels[m+3]=255;
    }
  }
  function branch(x,y,dir,len,depth) {
    const endX=x+Math.sin(dir)*len,endY=y+Math.cos(dir)*len;
    stroke(x,y,endX,endY,depth*.54+.6,95,false);
    for(let i=0;i<8;i++) {
      const t=.19+i*.102,angle=dir+(i%2?1:-1)*(.55+rand()*.7);
      const px=x+(endX-x)*t,py=y+(endY-y)*t;
      if(depth>0) branch(px,py,angle,len*(.31+rand()*.14),depth-1);
      else {
        const r=8+rand()*11;
        stroke(px,py,px+r*Math.sin(angle),py+r*Math.cos(angle),2.1+rand()*2.2,147+rand()*103,true);
      }
    }
  }
  branch(128,3,0,193,2);
  const tex=new T.DataTexture(pixels,N,N);
  tex.magFilter=T.LinearFilter;
  tex.minFilter=T.LinearMipmapLinearFilter;
  tex.generateMipmaps=true;
  tex.needsUpdate=true;
  return tex;
}

function grove(T,scene,season,time) {
  const woodMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  woodMat.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 barkPoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbarkPoint=position;');
    s.fragmentShader='varying vec3 barkPoint;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 grain=barkPoint.xz*135.+sin(barkPoint.y*4.+barkPoint.xz*3.);
      float fade=1.-smoothstep(8.,34.,length(vViewPosition));
      diffuseColor.rgb*=1.+fade*(.24*sin(grain.x)*cos(grain.y)+.11*sin(grain.y*2.32));
    `);
  };
  const bark=surface(T,scene,'yeouido-trunks',woodMat);
  const mat=new T.MeshLambertMaterial({map:leafSpray(T),vertexColors:true,side:T.DoubleSide,alphaTest:.38});
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{parkSeason:season,parkTime:time});
    s.vertexShader='uniform float parkSeason,parkTime;\n'+s.vertexShader.replace('#include <color_vertex>',`
      #include <color_vertex>
      float lightness=vColor.g;
      if(parkSeason==1.) vColor.rgb=vec3(1.,.69,.76)*(.74+lightness);
      if(parkSeason==3.) vColor.rgb=vec3(.92,.25,.035)*(.48+lightness);
    `).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed.x+=uv.y*.055*sin(parkTime*1.6+position.x*.7+position.z*.37);
      transformed.y+=uv.y*.023*sin(parkTime*2.1+position.z);
    `);
  };
  const leaves=surface(T,scene,'yeouido-cherries',mat);
  const rand=twigRandom(7954);
  const palette=[0x90b14e,0x64923e,0xa7be59,0x76a741,0xbec964,0x70a43e];
  [...data.trees,...data.bank].forEach(([x,y,z,k],i)=>{
    const height=k*(.93+rand()*.46),spread=k*(.82+rand()*.48);
    const wood=[0x594939,0x655142,0x504138,0x6c5947][i%4];
    const point=(r,h,a)=>[x+spread*r*Math.sin(a),y+height*h,z+spread*r*Math.cos(a)];
    const lean=rand()*TAU;
    const root=point(0,-.31,lean),ankle=point(.05,.36,lean),fork=point(.16,1.63+rand()*.56,lean);
    // Fluted root flare, a slight bend and secondary forks at different heights.
    for(let b=0;b<5;b++){
      const a=b*1.257+lean;
      tube(bark,point(.42,-.055,a),ankle,.093*k,.063*k,wood,[0,0],5);
    }
    tube(bark,root,ankle,.26*k,.17*k,wood,[0,0],10);
    tube(bark,ankle,fork,.17*k,.129*k,wood,[0,0],10);
    const leader=point(.36,3.22,lean+.3);
    tube(bark,fork,leader,.135*k,.061*k,wood,[0,0],9);
    for(let j=0;j<7;j++) {
      const a=lean+j*2.4+rand()*.44, r=j===6?.36:.97+rand()*.87;
      const origin=fork.map((q,c)=>q+(leader[c]-q)*j*.144);
      const bend=point(r*.51,2.1+j*.21+rand()*.48,a+.26);
      const end=point(r,j===6?4.64:2.85+j*.196+rand()*.56,a);
      tube(bark,origin,bend,(.107-j*.006)*k,.058*k,wood);
      tube(bark,bend,end,.072*k,.036*k,wood);
      for(let m=0;m<5;m++){
        const dir=a+(m-2)*.72, ext=spread*(.58+rand()*.64);
        const tip=[end[0]+ext*Math.sin(dir),end[1]+height*(rand()*1.26-.20),end[2]+ext*Math.cos(dir)];
        tube(bark,end,tip,.038*k,.006*k,wood,[0,0],4);
        for(let b=0;b<7;b++){
          const angle=dir+(b-3)*1.22+rand()*.57;
          const t=.21+.78*rand(), pitch=(rand()-.46)*2.72;
          const len=k*(1.02+.72*rand()),width=len*(.56+.24*rand());
          const branch=end.map((v,index)=>v+(tip[index]-v)*t);
          const side=[Math.cos(angle)*width,.3*width*(rand()-.5),-Math.sin(angle)*width];
          const axis=[Math.cos(pitch)*Math.sin(angle)*len,Math.sin(pitch)*len,Math.cos(pitch)*Math.cos(angle)*len];
          const p=(u,v)=>branch.map((q,index)=>q+u*side[index]+v*axis[index]);
          const col=palette[(i+Math.floor(rand()*3)+(pitch>.55?2:0))%palette.length];
          leaves.face([p(-1,0),p(1,0),p(1,1),p(-1,1)],col,[[0,0],[1,0],[1,1],[0,1]]);
        }
      }
    }
  });
  const crown=leaves.build(),trunk=bark.build();
  // Mottled vertical bark ridges and darker root collars.
  const {position,color}=trunk.geometry.attributes;
  for(let v=0;v<position.count;v++) {
    const x=position.getX(v),y=position.getY(v),z=position.getZ(v);
    const tone=1+.23*Math.sin(91*x+5*y)+.17*Math.sin(74*z-2*y);
    for(let j=0;j<3;j++)color.array[3*v+j]*=tone;
  }
  return {crown,trunk};
}


// One smooth, posed mesh per outfit, shared by all its instances.
// Local +Z faces the person across the mat. Heights are in metres.
function figure(g,style,seated) {
  const skin=[0xd89d77,0xf2c29d,0xe8ad89,0xc48c69,0xe4b192,0xeab994][style];
  const shirt=[0x285568,0xe3d3b9,0x924f45,0x3e6654,0xd8ac52,0x9eafc8][style];
  const jeans=[0x253345,0x495c71,0x36414c,0x968573,0x25354b,0x405572][style];
  const hair=[0x2d221e,0x402a22,0x201e1c,0x221c1a,0x30251e,0x362a26][style];
  const long=style%2===1, scale=long?.89:1;
  const hips=seated?.155:.885, lean=seated?[.075,.028,.12,-.028,.065,.03][style]:style===3?.125:.025;
  const shoulder=hips+.495, head=hips+.693;
  const phase=style*1.42, tag=[1,phase],still=[0,phase];
  const forward=h=>lean*Math.max(0,Math.min(1,(h-hips)/.5));
  const p=(x,h,z=0)=>[x,h,forward(h)+z];
  const {oval}=shapes(g);
  const capsule=(a,b,r,s,col,t=tag,n=8)=>tube(g,a,b,r,s,col,t,n);
  function profile(rows,col,t=tag,n=14,fold=0) {
    const rings=rows.map(([x,h,z,w,d],i)=>Array.from({length:n},(_,j)=>{
      const a=TAU*j/n, r=1+fold*Math.sin(a*5+i*.34);
      return [x+w*r*Math.cos(a),h,z+d*r*Math.sin(a)];
    }));
    g.rings(rings,col,t);
  }
  const body=(rows,col,fold=0)=>profile(rows.map(([h,w,d,z=0])=>
    [0,h+hips,forward(h+hips)+z,w*scale,d]),col,tag,18,fold);
  // Loose fabric at the waist, shoulder slope, neckline and stitched hems.
  body([[-.055,.04,.04],[-.043,.191,.126],[.002,.193,.127],[.028,.183,.119],
    [.055,.19,.126],[.11,.175,.117],[.19,.159,.103],[.31,.18,.115,.008],
    [.395,.197,.12,.005],[.46,.197,.105],[.498,.177,.089],
    [.526,.116,.076],[.536,.078,.066],[.507,.041,.045]],shirt,.032);
  body([[-.042,.194,.129],[-.024,.194,.129]],style===1?0xc4ac94:shirt,.022);
  if(style===0||style===5) for(const h of [.283,.31,.337])
    body([[h,.187,.124,.008],[h+.011,.19,.125,.008]],0xe8e4db);
  capsule(p(0,shoulder),p(0,head-.045),.063,.052,skin);
  body([[.522,.091,.075],[.544,.083,.068],[.544,.061,.052]],style===2?0xe8d6bd:shirt);
  const yaw=[-.10,.16,-.21,.18,.055,-.13][style];
  const face=(x,h,z)=>[Math.cos(yaw)*x+Math.sin(yaw)*z,head+h,lean+.024+Math.cos(yaw)*z-Math.sin(yaw)*x];
  const headRows=(rows,col)=>g.rings(rows.map(([h,w,d,z])=>Array.from({length:18},(_,i)=>{
    const a=TAU*i/18;
    return face(w*Math.cos(a),h,z+d*Math.sin(a));
  })),col,tag);
  headRows([[-.124,0,0,.052],[-.118,.036,.046,.041],[-.098,.061,.072,.023],
    [-.056,.078,.091,.008],[-.022,.088,.095,.006],[.016,.088,.093,.002],
    [.045,.088,.1,0],[.087,.079,.084,-.006],[.116,.047,.059,-.013],[.13,0,0,0]],skin);
  // Nasal bridge, eyelids, brows and ears sit on the head, including when turned.
  headRows([[-.054,0,0,.094],[-.044,.014,.013,.103],[-.033,.011,.015,.105],
    [.013,.006,.006,.093],[.022,0,0,.092]],skin);
  capsule(face(-.019,-.076,.095),face(0,-.079,.097),.002,.003,0x945646);
  capsule(face(0,-.079,.097),face(.019,-.076,.095),.003,.002,0x945646);
  for(const s of [-1,1]) {
    oval(face(s*.087,-.023,-.008),.013,.026,.016,skin,tag);
    oval(face(s*.034,-.007,.092),.0135,.0042,.0038,0x372725,tag);
    capsule(face(s*.018,.014,.096),face(s*.043,.019,.084),.0033,.004,hair);
    capsule(face(s*.043,.019,.084),face(s*.056,.014,.074),.004,.001,hair);
  }
  // Swept fringe and a layered cap with a lower hairline behind each ear.
  const hairRows=[];
  for(let j=0;j<=7;j++) hairRows.push(Array.from({length:24},(_,i)=>{
    const a=TAU*i/24,front=Math.sin(a), fringe=.015*Math.sin(a*6+phase)+.006*Math.sin(a*11);
    const base=front>.60?.05+fringe:front>.08?-.007+fringe:long?-.118:-.061;
    const t=j/7,h=base+((style>=4?.135:.155)-base)*t;
    const r=Math.sqrt(Math.max(0,1-(Math.max(0,h-.024)/.131)**2));
    const radius=style>=4?.097:.104;
    return face(radius*r*Math.cos(a)-t*.006,h,.119*r*front-.012);
  }));
  g.rings(hairRows,hair,tag);
  // Anchor a continuous crown beneath the layered strands.
  oval(face(0,.059,-.015),.098,.085,.111,hair,tag,14);
  if(style<4)for(let j=0;j<10;j++){
    const u=(j-4.5)*.016,v=.106*Math.sqrt(1-(u/.106)**2);
    const end=face(u,.029+.019*Math.sin(j*.45+phase),v-.004);
    const mid=face(u*.85-.017,.101,v*.8);
    capsule(face(-.012,.137,-.013),mid,.015,.017,hair,tag,6);
    capsule(mid,end,.017,.002,j%3?hair:0x392b27,tag,6);
  }
  if(long) {
    oval(face(0,-.105,-.078),.099,.166,.061,hair,tag,10);
    if(style===1) {
      oval(face(0,.094,-.111),.061,.059,.06,hair,tag,8);
      capsule(face(0,.071,-.124),face(.044,-.224,-.17),.042,.022,hair);
    } else for(const s of [-1,1])
      capsule(face(.076*s,-.023,-.053),face(.094*s,-.25,.018),.032,.019,hair);
  }
  if(style===4 || style===5) {
    headRows([[.022,.111,.134,-.008],[.075,.11,.131,-.01],[.123,.093,.119,-.01],[.157,.058,.071,-.01],[.169,0,0,-.01]],style===4?0x314264:0xe3ceab);
    oval(face(0,.031,.083),style===4?.093:.164,.01,style===4?.102:.159,style===4?0x314264:0xe3ceab,tag,12);
  }
  for(const s of [-1,1]) {
    const hip=[s*.085,hips,.006];
    const bent=seated && style%3===1 && s===1;
    const knee=seated?[s*(bent?.13:.273),bent?.45:.165,.29]:[s*.113,.49,s*.068+.025];
    const ankle=seated?[s*(bent?.135:-.048),.091,.41+s*.052]:[s*.154,.087,s*.116];
    const mid=(a,b,t)=>a.map((v,j)=>v+(b[j]-v)*t);
    const shorts=!seated && style!==1;
    capsule(hip,knee,.098,.077,jeans,still,10);
    oval(knee,.079,.079,.079,jeans,still,10);
    if(!seated && style!==1) {
      const hem=[knee[0],knee[1]-.035,knee[2]];
      capsule(mid(hip,knee,.8),hem,.086,.083,jeans,still,12);
      capsule(hem,[hem[0],hem[1]-.012,hem[2]],.084,.060,jeans,still,12);
    }
    const calf=mid(knee,ankle,.34);
    capsule(knee,calf,shorts?.059:.077,shorts?.062:.068,shorts?skin:jeans,still);
    capsule(calf,ankle,shorts?.062:.068,shorts?.037:.053,shorts?skin:jeans,still);
    capsule(mid(knee,ankle,.86),ankle,.051,.051,0xe1e0d8,still);
    const [u,,v]=ankle;
    profile([[u,.018,v+.04,.058,.119],[u,.039,v+.04,.063,.122],[u,.08,v+.026,.059,.105],
      [u,.113,v-.01,.055,.066],[u,.118,v-.01,0,0]],style===3?0x393935:0xece6d9,still,10);
    profile([[u,.012,v+.04,.056,.116],[u,.018,v+.04,.064,.125],[u,.037,v+.04,.064,.125]],0xb5b3ad,still,10);
    for(let j=0;j<3;j++) capsule([u-.03,.099-j*.008,v+.034+j*.019],[u+.03,.099-j*.008,v+.034+j*.019],.004,.004,0xf8f8f2,still,4);
    const joint=p(s*.177*scale,shoulder-.045);
    const elbow=p(s*.23*scale,hips+.218,seated?.105:.008);
    const raised=(style===0||style===3)&&s===1;
    const wrist=raised?p(s*.14,hips+.39,.265):seated?p(bent?s*.215:s*.174,hips+(bent?.35:.11),bent?.194:.273)
      :p(s*.208,hips-.025,.102+style*.022);
    const cuff=mid(joint,elbow,long?.57:.81);
    oval(joint,.077,.078,.083,shirt,tag,8);
    capsule(joint,cuff,.078,.069,shirt,tag,10);
    capsule(mid(joint,cuff,.90),cuff,.072,.071,shirt,tag,10);
    capsule(cuff,mid(joint,elbow,long?.60:.84),.068,.047,shirt,tag,10);
    capsule(cuff,elbow,.052,.045,skin);
    oval(elbow,.046,.046,.046,skin,tag);
    capsule(elbow,wrist,.048,.028,skin);
    const hand=mid(elbow,wrist,1.17);
    capsule(wrist,hand,.029,.032,skin);
    oval(hand,.033,.038,.039,skin,tag,8);
    for(let finger=0;finger<4;finger++){
      const offset=(finger-1.5)*.014;
      const joint=[hand[0]-.012*s,hand[1]+offset,hand[2]+.023];
      const tip=[hand[0]-(raised?.055:.028)*s,hand[1]+offset-(raised?0:.019),hand[2]+.055-Math.abs(offset)*.32];
      capsule(joint,tip,.009,.006,skin,tag,5);
    }
    oval([hand[0]-s*.026,hand[1]+.01,hand[2]+.014],.015,.025,.016,skin,tag);
    if(raised) {
      const [a,b,c]=hand;
      profile([[a-.034,b-.063,c,.031,.031],[a-.034,b+.056,c,.043,.043]],0xe6cfad,tag,10);
      oval([a-.034,b+.058,c],.046,.009,.046,0x372d26,tag,10);
    }
  }
}

function parkPeople(T,scene,time,seated) {
  const batches=Array.from({length:6},()=>[]);
  if(seated) data.mats.forEach(([x,y,z,dx,dz],i)=>{
    const a=.46+.46*Math.sin(i*13),c=Math.cos(a),s=Math.sin(a);
    for(const side of i%4===0?[-1]:[-1,1]) {
      const X=side*.65*c+.17*s,Z=side*.65*s-.17*c;
      batches[(i*5+(side===1?3:0))%6].push([x+X,y+.035+dx*X+dz*Z,z+Z,-side*Math.PI/2-a,.96+.045*Math.sin(i)]);
    }
  });
  else data.waders.forEach((p,i)=>batches[(i*5)%6].push(p));
  const name=seated?'yeouido-picnickers':'yeouido-water-visitors';
  return batches.map((rows,i)=>{
    const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.84});
    mat.onBeforeCompile=s=>{
      s.uniforms.parkTime=time;
      s.vertexShader='uniform float parkTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float phase=parkTime*1.38+uv.y+instanceMatrix[3].x;
        transformed.z+=uv.x*.009*sin(phase);
        transformed.y+=uv.x*.004*cos(phase*1.3);
      `);
    };
    const g=surface(T,scene,i?name+'-'+i:name,mat);
    figure(g,i,seated);
    const mesh=g.build(rows.length);
    // Local contact shading under the chin, inside the sleeves and at the hem.
    const {position,color}=mesh.geometry.attributes;
    const hip=seated?.155:.885;
    for(let v=0;v<position.count;v++) {
      const x=Math.abs(position.getX(v)), y=position.getY(v), h=y-hip;
      const shade=(.73+.27*Math.min(1,y/.18))*
        (1-.26*Math.exp(-((h-.552)**2/.0012+x*x/.008)))*
        (1-.18*Math.exp(-((h+.051)**2/.0016+x*x/.036)))*
        (1-.20*Math.exp(-((x-.148)**2/.0014+(h-.31)**2/.014)));
      for(let j=0;j<3;j++)color.array[3*v+j]*=shade;
    }
    rows.forEach(([x,y,z,a,k],j)=>{
      const m=new T.Matrix4().makeRotationY(a);
      m.scale(new T.Vector3(k,k,k)).setPosition(x,y,z);
      mesh.setMatrixAt(j,m);
    });
    mesh.computeBoundingSphere();
    // Keep the original full bounds and compact just the visible matrices.
    // No matrix allocations or uploads while the player stays in place.
    const original=mesh.instanceMatrix.array.slice();
    let lastX=Infinity,lastZ=Infinity;
    mesh.userData.showNear=(x,z)=>{
      if((lastX-x)**2+(lastZ-z)**2>16) {
        lastX=x; lastZ=z;
        let count=0;
        for(let j=0;j<rows.length;j++) {
          if((rows[j][0]-x)**2+(rows[j][2]-z)**2>125**2) continue;
          mesh.instanceMatrix.array.set(original.subarray(16*j,16*j+16),16*count++);
        }
        mesh.count=count;
        mesh.instanceMatrix.needsUpdate=true;
      }
      mesh.visible=mesh.count>0;
    };
    return mesh;
  });
}


function markers(T,scene) {
  // Single atlas for physical Korean signs. The simulation also runs without a DOM.
  const canvas=globalThis.document?.createElement?.('canvas');
  const ctx=canvas?.getContext?.('2d');
  if(ctx) {
    canvas.width=512;canvas.height=640;
    ctx.textAlign='center';
    for(let i=0;i<=3;i++) {
      ctx.fillStyle=i?'#134e65':'#17644d';
      ctx.fillRect(0,160*i,512,160);
      ctx.fillStyle='#ffda87';
      ctx.font='bold 28px sans-serif';
      ctx.fillText('여의도 한강공원',256,160*i+43);
      ctx.fillStyle='white';
      ctx.font='bold 64px sans-serif';
      ctx.fillText(i?'배달존 '+i:'매점  한강라면',256,160*i+122);
    }
  }
  const map=ctx?new T.CanvasTexture(canvas):null;
  if(map) map.colorSpace=T.SRGBColorSpace;
  const g=surface(T,scene,'yeouido-signs',new T.MeshLambertMaterial({map,side:T.DoubleSide,vertexColors:true}));
  for(const [id,x,y,z,a] of data.signs) {
    const p=(u,h,d)=>[x+Math.cos(a)*u+Math.sin(a)*d,y+h,z-Math.sin(a)*u+Math.cos(a)*d];
    const lo=1-(id+1)*.25+.002,hi=1-id*.25-.002;
    for(const sign of [-1,1]) {
      g.face([p(-.92*sign,1.56,.045*sign),p(.92*sign,1.56,.045*sign),
        p(.92*sign,2.14,.045*sign),p(-.92*sign,2.14,.045*sign)],0xffffff,[[0,lo],[1,lo],[1,hi],[0,hi]]);
      const pole=sign*.61;
      for(let j=0;j<6;j++) {
        const r=(i,h)=>p(pole+.045*Math.sin(i*Math.PI/3),h,.045*Math.cos(i*Math.PI/3));
        g.face([r(j,-.35),r(j+1,-.35),r(j+1,1.56),r(j,1.56)],0xa0b1b6,Array(4).fill([.01,.99]));
      }
    }
  }
  return g.build();
}


export function createYeouido(T,scene) {
  const time={value:0},water={value:0};
  const floor=plaza(T,scene,time,water), jets=spray(T,scene,time);
  const plants=gardens(T,scene), mats=picnics(T,scene);
  const season={value:2},{crown:trees,trunk}=grove(T,scene,season,time);
  const people=parkPeople(T,scene,time,true),signs=markers(T,scene);
  const sails=furniture(T,scene),steps=masonry(T,scene),crowd=parkPeople(T,scene,time,false);
  return {
    update(dt,P) {
      const near=Math.hypot(P.x+4318,P.z-3957);
      floor.visible=near<620;
      steps.visible=near<385;
      sails.visible=Math.hypot(P.x+4000,P.z-4140)<385;
      plants.visible=near<460;
      mats.visible=Math.hypot(P.x+4000,P.z-4140)<230;
      signs.visible=Math.hypot(P.x+4160,P.z-4210)<425;
      trees.visible=trunk.visible=Math.hypot(P.x+4180,P.z-4080)<455;
      jets.visible=false;
      for(const m of people)m.visible=false;
      for(const m of crowd)m.visible=false;
      if (!floor.visible && !mats.visible && !trees.visible) return;
      const game=globalThis.__game, hour=game?.hour ?? game?.clockH?.();
      const wet=/rain|snow/.test(game?.weather?.mode);
      const date=new Date(Date.now()+324e5);
      mats.visible &&= !wet && hour>=9 && hour<22 && date.getUTCMonth()>=2 && date.getUTCMonth()<11;
      if(mats.visible && Math.hypot(P.x+4000,P.z-4140)<178) for(const mesh of people)mesh.userData.showNear(P.x,P.z);
      const m=date.getUTCMonth()+1, d=date.getUTCDate();
      season.value=m<=2 || m===12 ? 0 : (m===3 && d>=26 || m===4 && d<=14) ? 1 : m>=10 ? 3 : 2;
      trees.visible &&= season.value!==0;
      water.value=mulbitOn(date,hour,wet)?1:0;
      jets.visible=near<300 && !!water.value;
      if(near<205 && water.value) for(const mesh of crowd)mesh.userData.showNear(P.x,P.z);
      time.value=(time.value+dt)%3600;
    },
    dispose() {
      for (const mesh of [floor,jets,plants,mats,trees,trunk,...people,signs,sails,steps,...crowd]) {
        scene.remove(mesh);
        mesh.dispose?.();
        mesh.geometry.dispose();
        mesh.material.map?.dispose();
        mesh.material.dispose();
      }
    }
  };
}
