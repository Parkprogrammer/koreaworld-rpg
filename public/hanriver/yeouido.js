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
  function face(points, hex, coords) {
    const base=positions.length/3, c=new T.Color(hex);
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
  return {face,build};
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

export function createYeouido(T,scene) {
  const time={value:0},water={value:0};
  const floor=plaza(T,scene,time,water), jets=spray(T,scene,time);
  const plants=gardens(T,scene), mats=picnics(T,scene);
  return {
    update(dt,P) {
      const near=Math.hypot(P.x+4318,P.z-3957);
      floor.visible=near<620;
      plants.visible=near<460;
      mats.visible=Math.hypot(P.x+4000,P.z-4140)<230;
      jets.visible=false;
      if (!floor.visible && !mats.visible) return;
      const game=globalThis.__game, hour=game?.hour ?? game?.clockH?.();
      const wet=/rain|snow/.test(game?.weather?.mode);
      const date=new Date(Date.now()+324e5);
      mats.visible &&= !wet && hour>=9 && hour<22 && date.getUTCMonth()>=2 && date.getUTCMonth()<11;
      water.value=mulbitOn(date,hour,wet)?1:0;
      jets.visible=near<300 && !!water.value;
      time.value=(time.value+dt)%3600;
    },
    dispose() {
      for (const mesh of [floor,jets,plants,mats]) {
        scene.remove(mesh);
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    }
  };
}
