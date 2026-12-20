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
    if (uv.length) g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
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
      float wet = smoothstep(2.4,2.8,border)*mulbitWet;
      diffuseColor.rgb = mix(granite,granite*vec3(.34,.72,.82)+vec3(.05,.10,.12)
        +.07*pow(abs(wave)*.5,4.),wet)*(1.-seam*.34);
    `).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.19,wet);');
  };
  const floor=surface(T,scene,'yeouido-mulbit',mat);
  for (const poly of data.floors) floor.face(poly.map(([x,y,z])=>[x,y+.038,z]),0xffffff,poly.map(p=>p.slice(3)));
  return floor.build();
}

function spray(T,scene,time) {
  const material=new T.MeshBasicMaterial({color:0xc6f3ff,transparent:true,opacity:.74,depthWrite:false,side:T.DoubleSide});
  material.forceSinglePass=true;
  material.onBeforeCompile=s=>{
    s.uniforms.sprayTime=time;
    s.vertexShader='uniform float sprayTime;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ntransformed.y += uv.x * (.24*sin(sprayTime*2.3+uv.y)+.06*sin(sprayTime*7.+position.x));');
  };
  const jets=surface(T,scene,'yeouido-jets',material);
  data.jets.forEach(([x,y,z,a,b,c],i)=>{
    const arc=t=>4*t*(1-t);
    const point=(t,k)=>[x+(a-x)*t+k*.045,y+.05+(b-y)*t+arc(t)*(1.2+.35*Math.sin(i)),z+(c-z)*t+k*.055];
    for (let j=0;j<12;j++) {
      const u=j/12,v=(j+1)/12;
      jets.face([point(u,-1),point(u,1),point(v,1),point(v,-1)],0xffffff,
        [u,u,v,v].map(t=>[arc(t),i*.65]));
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
    const tint=[0xb04a40,0x40788a,0xc58a3b,0x587958][i%4];
    for (let j=0;j<10;j++) for (let k=0;k<8;k++) {
      const a=j*.2-1,b=k*.2-.8;
      g.face([p(a,b),p(a+.2,b),p(a+.2,b+.2),p(a,b+.2)],(j+k)%2?tint:0xf4e6cb);
    }
    // A wicker hamper, contrasting lid and two straps.
    function box(a,b,w,d,h,l,col) {
      const ring=t=>[p(a,b,t),p(a+w,b,t),p(a+w,b+d,t),p(a,b+d,t)];
      const base=ring(h), roof=ring(l);
      g.face(roof,col);
      base.forEach((v,n)=>g.face([v,base[(n+1)%4],roof[(n+1)%4],roof[n]],col));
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
  data.trees.forEach(([x,y,z,k],i)=>{
    const base=[x,y-.28,z],fork=[x+.16,y+1.55*k,z];
    limb(base,fork,.21*k,.15*k,0x584136);
    for(let j=0;j<5;j++) {
      const a=i*1.87+j*1.257, dx=Math.sin(a)*k,dz=Math.cos(a)*k;
      const elbow=[x+dx*.84,y+2.45*k,z+dz*.84];
      const tip=[x+dx*1.76,y+(3.3+.32*Math.sin(i+j))*k,z+dz*1.76];
      limb(fork,elbow,.11*k,.08*k,0x584136);
      limb(elbow,tip,.08*k,.023*k,0x60493a);
      limb(elbow,[x+dx*.62,y+4*k,z+dz*.62],.065*k,.02*k,0x60493a);
      oval(tip,1.55*k,1.26*k,1.51*k,[0x709342,0x577d39,0x89a54f][j%3],[1,.72+.06*j],8);
    }
    oval([x,y+4.27*k,z],2.1*k,1.46*k,2.1*k,0x81a34d,[1,1],8);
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
  return {
    update(dt,P) {
      const near=Math.hypot(P.x+4318,P.z-3957);
      floor.visible=near<620;
      plants.visible=near<460;
      mats.visible=Math.hypot(P.x+4000,P.z-4140)<230;
      signs.visible=Math.hypot(P.x+4160,P.z-4210)<425;
      trees.visible=Math.hypot(P.x+4180,P.z-4080)<455;
      jets.visible=people.visible=false;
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
      time.value=(time.value+dt)%3600;
    },
    dispose() {
      for (const mesh of [floor,jets,plants,mats,trees,people,signs]) {
        scene.remove(mesh);
        mesh.geometry.dispose();
        mesh.material.map?.dispose();
        mesh.material.dispose();
      }
    }
  };
}
