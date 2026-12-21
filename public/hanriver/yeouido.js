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
        if(j!==1 || rows.length===2) indices.push(a-n,b,b-n);
        if(j!==rows.length-1 || rows.length===2) indices.push(a-n,a,b);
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
  function build() {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    if (uv.length===positions.length/3*2) g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(indices);
    g.computeVertexNormals();
    const mesh=new T.Mesh(g,material);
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

function grove(T,scene,season) {
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  mat.onBeforeCompile=s=>{
    s.uniforms.parkSeason=season;
    s.vertexShader='uniform float parkSeason;\n'+s.vertexShader.replace('#include <color_vertex>',`
      #include <color_vertex>
      if(uv.x>.5) {
        if(parkSeason==1.) vColor.rgb=vec3(.99,.63,.71)*uv.y;
        if(parkSeason==3.) vColor.rgb=vec3(.85,.25,.055)*uv.y;
      }
    `).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      if(uv.x>.5 && parkSeason==0.) transformed=vec3(0.);
    `);
  };
  const g=surface(T,scene,'yeouido-cherries',mat),{limb,oval}=shapes(g);
  [...data.trees,...data.bank].forEach(([x,y,z,k],i)=>{
    const base=[x,y-.28,z],fork=[x+.16,y+1.55*k,z];
    limb(base,fork,.21*k,.15*k,0x584136);
    for(let j=0;j<5;j++) {
      const a=i*1.87+j*1.257, dx=Math.sin(a)*k,dz=Math.cos(a)*k;
      const elbow=[x+dx*.84,y+2.45*k,z+dz*.84];
      const tip=[x+dx*1.76,y+(3.3+.32*Math.sin(i+j))*k,z+dz*1.76];
      limb(fork,elbow,.11*k,.08*k,0x584136);
      limb(elbow,tip,.08*k,.023*k,0x60493a);
      limb(elbow,[x+dx*.62,y+4*k,z+dz*.62],.065*k,.02*k,0x60493a);
      oval(tip,1.39*k,1.1*k,1.41*k,[0x709342,0x577d39,0x89a54f][j%3],[1,.72+.06*j],8);
    }
    oval([x,y+4.27*k,z],1.95*k,1.32*k,1.95*k,0x789645,[1,1],8);
    // Broken edges catch the side light without adding a texture atlas.
    for(let j=0;j<95;j++){
      const a=j*2.39996+i,dx=Math.cos(a),dz=Math.sin(a),t=j/95;
      const r=(2.46+Math.sin(j*53+i)*.36)*Math.sqrt(1-t*t);
      const h=2.83+t*2.7+.37*Math.cos(j*27+i);
      const f=(u,v,w)=>[x+k*(dx*(r+u)-dz*v),y+k*(h+w),z+k*(dz*(r+u)+dx*v)];
      const top=f(.29,0,.42),left=f(.1,-.50,-.03),right=f(.1,.50,-.03),end=f(.61,0,-.20);
      const col=[0x708e43,0x567536,0x88a549,0x648342,0x93a448][j%5];
      const tag=Array(3).fill([1,.78+t*.27]);
      g.face([top,left,end],col,tag);
      g.face([top,end,right],col,tag);
      g.face([left,f(0,0,-.5),end],0x45652f,tag);
    }
  });
  return g.build();
}

// Seated background figures stay with the mats. They are scenery, with no
// citizen ID, collision, dialogue or changes to simulation state.
function guests(T,scene,time) {
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  mat.onBeforeCompile=s=>{
    s.uniforms.parkTime=time;
    s.vertexShader='uniform float parkTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed.x += uv.x*.016*sin(parkTime*1.4+uv.y);
      transformed.y += uv.x*.009*cos(parkTime*2.2+uv.y);
    `);
  };
  const g=surface(T,scene,'yeouido-picnickers',mat),{limb,oval}=shapes(g);
  const clothes=[0x426490,0xeac690,0x9d5048,0x416e63,0xe4dcd0,0x886d98];
  data.mats.forEach(([x,y,z,dx,dz],i)=>{
    const a=.46+.46*Math.sin(i*13), c=Math.cos(a),s=Math.sin(a);
    for (const side of i%4===0?[-1]:[-1,1]) {
      const p=(f,h,l=0)=>{
        const u=side*(.65-f),v=l-.17,X=u*c-v*s,Z=u*s+v*c;
        return [x+X,y+.04+dx*X+dz*Z+h,z+Z];
      };
      const tag=[1,i*2+side], shirt=clothes[(i*5+side+1)%6],skin=i%3?0xe6b18b:0xc38b67;
      const hair=i%2?0x29201f:0x49332b,jeans=i%3?0x38465e:0x524b42;
      oval(p(0,.17),.16,.14,.18,jeans);
      limb(p(0,.2),p(.065,.62),.145,.175,shirt,tag);
      oval(p(.065,.59),.179,.108,.175,shirt,tag);
      limb(p(.06,.6),p(.08,.76),.066,.063,skin,tag);
      oval(p(.085,.815),.114,.148,.116,skin,tag,8);
      oval(p(.054,.894),.129,.1,.129,hair,tag,8);
      oval(p(-.005,.811),.073,.125,.105,hair,tag);
      for (const t of [-1,1]) {
        const knee=p(.32,.23,.24*t), ankle=p(.47,.075,-.06*t);
        limb(p(0,.16,.085*t),knee,.10,.08,jeans);
        oval(knee,.082,.087,.085,jeans);
        limb(knee,ankle,.08,.049,jeans);
        oval(ankle,.102,.05,.061,0xf0ebe4);
        const elbow=p(.16,.37,.206*t),hand=p(.33,.32,.13*t);
        limb(p(.055,.61,.12*t),elbow,.08,.057,shirt,tag);
        limb(elbow,hand,.056,.038,skin,tag);
        oval(hand,.045,.055,.044,skin,tag);
        oval(p(.19,.825,.044*t),.012,.013,.012,0x322625,tag);
      }
    }
  });
  return g.build();
}

function visitors(T,scene,time) {
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  mat.onBeforeCompile=s=>{
    s.uniforms.parkTime=time;
    s.vertexShader='uniform float parkTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed.x+=uv.x*.027*sin(parkTime*1.7+uv.y);
      transformed.z+=uv.x*.018*cos(parkTime*1.1+uv.y);
    `);
  };
  const g=surface(T,scene,'yeouido-water-visitors',mat),{limb,oval}=shapes(g);
  data.waders.forEach(([x,y,z,a,k],i)=>{
    const p=(f,h,l=0)=>[x+k*(f*Math.sin(a)+l*Math.cos(a)),y+.048+k*h,z+k*(f*Math.cos(a)-l*Math.sin(a))];
    const shirt=[0xe7ded1,0x254c65,0x46877b,0xe39b36,0xb64232,0xe8d9bb,0x323842,0xe5857a][i%8];
    const pants=[0x273748,0x425669,0xb89872][i%3],skin=i%2?0xe0a67e:0xc79269,tag=[1,i*2.43];
    const lean=i%5===0?.24:.035;
    for(const t of [-1,1]) {
      const foot=p(t*.095,.045,t*.146),knee=p(.06,.46,t*.119);
      limb(foot,knee,.045,.075,skin);
      limb(knee,p(0,.94,t*.095),.094,.116,pants);
      oval(foot,.083,.054,.109,0x474447);
      const elbow=p(lean+.065,.99,t*.23),hand=p(lean+.10+(i%3)*.095,.79+.09*(i%4),t*.18);
      limb(p(lean,1.32,t*.145),elbow,.088,.066,shirt,tag);
      limb(elbow,hand,.058,.035,skin,tag);
      oval(hand,.052,.07,.05,skin,tag);
    }
    limb(p(0,.84),p(lean,1.31),.187,.204,shirt,tag);
    oval(p(lean,1.3),.206,.112,.19,shirt,tag);
    limb(p(lean,1.37),p(lean,1.49),.07,.06,skin,tag);
    oval(p(lean,1.55),.128,.157,.127,skin,tag);
    oval(p(lean-.03,1.625),.147,.116,.139,0x352b27,tag);
    if(i%3===0) oval(p(lean+.035,1.627),.194,.037,.207,0xe9cd96,tag);
  });
  return g.build();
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
  const season={value:2},trees=grove(T,scene,season),people=guests(T,scene,time),signs=markers(T,scene);
  const sails=furniture(T,scene),steps=masonry(T,scene),crowd=visitors(T,scene,time);
  return {
    update(dt,P) {
      const near=Math.hypot(P.x+4318,P.z-3957);
      floor.visible=near<620;
      steps.visible=near<385;
      sails.visible=Math.hypot(P.x+4000,P.z-4140)<385;
      plants.visible=near<460;
      mats.visible=Math.hypot(P.x+4000,P.z-4140)<230;
      signs.visible=Math.hypot(P.x+4160,P.z-4210)<425;
      trees.visible=Math.hypot(P.x+4180,P.z-4080)<455;
      jets.visible=people.visible=crowd.visible=false;
      if (!floor.visible && !mats.visible && !trees.visible) return;
      const game=globalThis.__game, hour=game?.hour ?? game?.clockH?.();
      const wet=/rain|snow/.test(game?.weather?.mode);
      const date=new Date(Date.now()+324e5);
      mats.visible &&= !wet && hour>=9 && hour<22 && date.getUTCMonth()>=2 && date.getUTCMonth()<11;
      people.visible=mats.visible && Math.hypot(P.x+4000,P.z-4140)<178;
      const m=date.getUTCMonth()+1, d=date.getUTCDate();
      season.value=m<=2 || m===12 ? 0 : (m===3 && d>=26 || m===4 && d<=14) ? 1 : m>=10 ? 3 : 2;
      water.value=mulbitOn(date,hour,wet)?1:0;
      jets.visible=near<300 && !!water.value;
      crowd.visible=near<205 && !!water.value;
      time.value=(time.value+dt)%3600;
    },
    dispose() {
      for (const mesh of [floor,jets,plants,mats,trees,people,signs,sails,steps,crowd]) {
        scene.remove(mesh);
        mesh.geometry.dispose();
        mesh.material.map?.dispose();
        mesh.material.dispose();
      }
    }
  };
}
