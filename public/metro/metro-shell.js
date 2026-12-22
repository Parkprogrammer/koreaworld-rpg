import { railKit, toGeometry, curve } from '../props-ext/rail-kit.js';

// Outside of the coach: domed roof, roof units, underframe, bogies and the
// two cab ends. Kit space runs +z along the train and x across it. It is
// turned onto the coach axes at the end, so the coach interior stays as is.
// Proportions are estimates of a common Korean EMU and high-speed set.
const { sin, cos, min, max, abs, PI } = Math;
const HW=1.51, EAVE=2.42, TOP=2.84, AXLE=-.6;

export function exterior(T,parent,{express,band,keyline},{metal,glass,lamps}) {
  const paint=hex=>{const c=new T.Color(hex);return [c.r,c.g,c.b,.5,0,0];};
  const ivory=paint(0xe4eaec), roof=paint(0xa9b4ba), steel=paint(0x8394a0), dark=paint(0x2b3338),
    black=paint(0x14191e), iron=paint(0x4a555b), bright=paint(0xb9c3c8), livery=paint(band), key=paint(keyline), white=[1,1,1,.1,0,0];
  const k=railKit(), panes=railKit(), beams=railKit();
  // Eave to eave. sx=1 is the right-hand side seen from the front.
  const arch=(w=HW,h=TOP-EAVE,y=EAVE,n=22)=>Array.from({length:n+1},(_,i)=>{
    const a=PI*i/n,c=cos(a);
    return [w*Math.sign(c)*abs(c)**.72,y+h*sin(a)**.82];
  });
  const place=(ring,z)=>ring.map(([x,y])=>[x,y,z]);
  const louvres=(x,y,z,l,h,n)=>{for(let i=0;i<n;i++)k.box(x,y-h/2+(i+.5)*h/n,z,.03,h/n*.5,l,black,.006);};

  function car(a,b,capA=true,capB=true) {
    const mid=(a+b)/2, len=b-a, ring=arch();
    k.grid([place(ring,b),place(ring,a)],(i,j)=>j<2||j>19?ivory:roof);
    if(capB) k.fan([...place(ring,b),[-HW+.02,EAVE-.1,b],[HW-.02,EAVE-.1,b]],ivory);
    if(capA) k.fan([...place(ring,a),[-HW+.02,EAVE-.1,a],[HW-.02,EAVE-.1,a]].reverse(),ivory);
    k.sides(()=>{
      k.tube([[HW+.005,EAVE-.005,a+.02],[HW+.005,EAVE-.005,b-.02]],.022,steel,8);
      k.box(.93,2.785,mid,.05,.05,len-.5,bright,.012);
      k.box(HW-.03,-.13,mid,.05,.24,len-.06,steel,.015);
      k.box(HW-.005,-.02,mid,.03,.035,len-.06,bright,.008);
    });
    for(let z=a+.7;z<b-.4;z+=1.05) k.box(0,2.848,z,1.5,.02,.05,steel,.006);
    for(const e of [-1,1]) unit(mid+e*len*.24,min(2.7,len*.3));
  }
  function unit(z,l) {
    // Air-conditioning pack with side louvres and two shrouded fans.
    k.box(0,2.89,z,1.52,.2,l,roof,.05);
    k.sides(()=>louvres(.762,2.89,z,l-.3,.1,4));
    for(const e of [-1,1]) {
      const c=z+e*l*.25;
      k.lathe([0,2.985,c],[0,1,0],[[0,.4],[.035,.4],[.035,.36],[.008,.355],[.008,0]],i=>i<2?steel:black,28);
      for(let i=0;i<3;i++) {const q=i*PI/3;k.rod([-.36*cos(q),3.012,c-.36*sin(q)],[.36*cos(q),3.012,c+.36*sin(q)],.009,bright,6);}
      k.lathe([0,3,c],[0,1,0],[[0,.09],[.025,.08],[.03,0]],steel,14);
    }
  }
  function bogie(c) {
    k.at({z:c},()=>{
      k.sides(()=>{
        k.plate([[-1.32,-.6,-.47],[-1,-.63,-.42],[-.62,-.7,-.47],[-.34,-.8,-.56],[.34,-.8,-.56],
          [.62,-.7,-.47],[1,-.63,-.42],[1.32,-.6,-.47]],.95,1.09,iron);
        // Secondary air spring, damper and the brake cylinder.
        k.lathe([1.0,-.57,0],[0,1,0],[[0,.2],[.04,.24],[.09,.25],[.13,.2],[.17,.25],[.22,.24],[.27,.19]],black,22);
        k.rod([1.13,-.73,-.5],[1.13,-.3,-.72],.035,steel,10);
        k.rod([1.13,-.73,-.5],[1.13,-.55,-.59],.05,dark,10);
        for(const e of [-1,1]) {
          k.box(1.03,AXLE,e,.2,.26,.3,dark,.05);
          k.lathe([1.12,AXLE,e],[1,0,0],[[0,.125],[.035,.12],[.05,.07],[.05,0]],bright,18);
          for(const d of [-.24,.24]) for(let i=0;i<4;i++)
            k.lathe([1.02,-.66+i*.045,e+d],[0,1,0],[[0,.045],[.01,.065],[.03,.065],[.04,.045]],i%2?iron:steel,12);
          // Tyre, flange towards the track centre, web and hub.
          k.lathe([.64,AXLE,e],[1,0,0],[[0,.14],[.02,.3],[.02,.385],[.045,.4],[.06,.372],[.18,.366],
            [.19,.33],[.13,.3],[.11,.16],[.18,.13],[.2,0]],i=>i>1&&i<6?bright:i===6?steel:dark,32,28);
        }
      });
      for(const e of [-1,1]) {
        k.rod([-.7,AXLE,e],[.7,AXLE,e],.075,iron,14);
        k.box(.18,-.56,e*.56,.7,.36,.42,dark,.08);
      }
      k.box(0,-.52,0,2.0,.2,.5,iron,.05);
    });
  }
  function chest(z,l,kind) {
    // Underfloor equipment, bolted lids and cooling grilles on both sides.
    k.box(0,-.45,z,2.42,.5,l,iron,.05);
    k.sides(()=>{
      const n=max(2,Math.round(l/.62)), w=l/n;
      for(let i=0;i<n;i++) {
        const c=z-l/2+(i+.5)*w;
        k.box(1.215,-.45,c,.03,.4,w-.07,steel,.012);
        if((i+kind)%2) louvres(1.232,-.45,c,w-.17,.3,6);
        else for(const y of [-.33,-.57]) k.box(1.24,y,c+w*.3,.03,.05,.07,bright,.01);
      }
      k.rod([1.12,-.24,z-l/2-.5],[1.12,-.24,z+l/2+.5],.028,dark,8);
    });
  }
  function cabSide() {
    // Side skin around the crew window. The coach stripe slopes into the
    // front band, or opens into the colour of the streamlined nose.
    const zs=[16.595,16.76,17.47,17.54], y0=express?1.02:.8;
    const rear=express?[-.3,-.1,.5,.59,.59,.68,.9,y0,2.05,EAVE]:[-.3,.02,.5,.68,.704,.738,.76,y0,2.05,EAVE];
    const front=express?[-.32,-.086,-.08,.265,.41,.87,.9,y0,2.05,EAVE]:[-.3,.02,.38,.54,.58,.62,.7,y0,2.05,EAVE];
    const paints=express?[iron,ivory,livery,key,livery,ivory,ivory,ivory,ivory]
      :[steel,ivory,livery,ivory,key,ivory,ivory,ivory,ivory];
    k.sides(()=>{
      k.grid(zs.map(z=>rear.map((y,j)=>[HW+.002,y+(front[j]-y)*(z-zs[0])/(zs[3]-zs[0]),z])).reverse(),
        (i,j)=>i===1&&j===7?null:paints[j]);
      k.tube([[16.78,y0+.02],[17.45,y0+.02],[17.45,2.03],[16.78,2.03],[16.78,y0+.02]].map(([z,y])=>[HW+.002,y,z]),.024,black,8);
    });
  }
  car(-6.92,6.92);
  chest(0,2.6,0);
  k.ends(sz=>{
    // The first axle pair of each outer coach is shared by both ends.
    car(7.47,express?17.5:17.12,true,false);
    bogie(3); bogie(12);
    chest(8.74,2.4,sz>0?1:0); chest(14.75,2.3,0);
    k.sides(()=>k.lathe([.74,-.48,5.15],[0,0,1],[[0,0],[.02,.1],[.07,.16],[1.25,.16],[1.3,.1],[1.32,0]],steel,18));
    cabSide();
    if(express) nose(sz); else cab();
    if(!express) coupler(17.75);
  });

  function coupler(z) {
    k.box(0,-.33,z+.08,.34,.32,.34,dark,.05);
    k.lathe([0,-.33,z+.24],[0,0,1],[[0,.17],[.12,.17],[.15,.14],[.15,.07],[.07,.05],[.07,0]],i=>i<3?steel:black,18);
    k.sides(()=>k.tube([[.42,-.2,z-.02],[.46,-.42,z+.1],[.34,-.55,z+.12],[.2,-.47,z+.1]],.025,black,8));
  }
  function cab() {
    // Rounded brow over the headcode, turned corners and a deep apron.
    const rows=[];
    for(let i=0;i<=8;i++) {
      const a=i/8*PI/2,q=cos(a);
      rows.push(place(arch(HW-.13*(1-q),(TOP-EAVE)*q+.004),17.12+.64*sin(a)));
    }
    k.grid(rows.reverse(),(i,j)=>j<2||j>19?ivory:roof);
    k.sides(()=>{
      const pts=Array.from({length:7},(_,i)=>{const a=i/6*PI/2;return [HW-.2+.2*cos(a),17.54+.2*sin(a)];});
      const ys=[-.3,.02,.38,.54,.58,.62,.78,2.1,EAVE], paintOf=[steel,ivory,livery,ivory,key,ivory,black,ivory];
      k.grid(pts.map(([x,z])=>ys.map(y=>[x,y,z])).reverse(),(i,j)=>paintOf[j],{crease:40});
      k.box(1.39,1.06,17.69,.02,.5,.02,steel,.006);
      // Grab rail, step and outside mirror.
      k.tube([[1.42,.75,17.66],[1.5,.8,17.72],[1.5,1.55,17.72],[1.42,1.6,17.66]],.016,bright,8);
      k.box(1.2,-.42,17.6,.4,.05,.3,steel,.015);
      k.tube([[1.5,1.9,17.4],[1.62,1.95,17.5],[1.66,1.93,17.52]],.018,dark,8);
      k.box(1.68,1.76,17.53,.09,.36,.2,black,.04);
    });
    const apron=[];
    for(let i=0;i<=12;i++) {
      const u=1-i/6;
      apron.push([[-1.36*u,-.78,17.72+.16*(1-u*u)],[-1.4*u,-.3,17.66+.14*(1-u*u)]]);
    }
    k.grid(apron,iron,{crease:60});
    k.box(0,-.17,17.79,2.62,.09,.16,steel,.03);
    k.box(0,-.05,17.77,2.62,.05,.12,black,.015);
  }
  function nose(sz) {
    // One continuous shell from the coach section to the coupler cover. The
    // belt line below the glass is a grid line, so its edge stays clean.
    const top=curve([[17.5,2.84],[17.9,2.76],[18.35,2.36],[18.85,1.72],[19.3,1.2],[19.75,.86],[20.15,.56],[20.42,.18]]),
      wide=curve([[17.5,HW],[18.2,1.48],[18.9,1.37],[19.5,1.13],[20,.78],[20.3,.45],[20.42,.24]]),
      low=curve([[17.5,-.32],[18.3,-.56],[19.4,-.6],[20.1,-.42],[20.42,-.06]]),
      power=curve([[17.5,.3],[18.4,.55],[19.4,.72],[20.42,.8]]);
    // The root keeps the upright coach section, then turns into an ellipse.
    const square=z=>{const t=max(0,min(1,(18.4-z)/.7));return t*t*(3-2*t);};
    const nl=5, nu=16;
    const point=(z,j)=>{
      const w=wide(z), b=low(z), yb=b+(min(.36,top(z)-.06)-b)*.86, h=top(z)-yb;
      if(j<=nl) {const v=j/nl,a=v*PI/2;return [w*(1-(1-square(z))*.2*(1-sin(a)**.7)),b+(yb-b)*v,z];}
      const line=min(1.0,yb+h*.62), al=Math.asin(min(1,((line-yb)/h)**(1/.86)));
      const q=j-nl, a=q<=5?al*q/5:al+(PI/2-al)*(q-5)/(nu-5);
      const s=q<=5?0:(q-5)/(nu-5);
      const zz=z+.32*s*max(0,min(1,(z-17.5)/.35))*max(0,min(1,(19.15-z)/1.2));
      const h2=top(zz)-yb;
      const y=yb+h2*sin(a)**.86, free=wide(zz)*max(0,cos(a))**power(zz);
      const u=max(0,(y*TOP/top(zz)-EAVE)/(TOP-EAVE)), c=Math.sqrt(max(0,1-u**(2/.82)));
      return [free+(HW*c**.72-free)*square(zz),y,zz];
    };
    const zs=[17.5,17.62,17.74,17.85,18,18.15,18.3,18.45,18.6,18.75,18.9,19.02,19.15,19.3,19.45,19.6,19.75,19.9,20.02,20.14,20.24,20.32,20.38,20.42];
    const n=nl+nu, g0=zs.indexOf(17.85), g1=zs.indexOf(19.02);
    const open=(i,j)=>i>=g0&&i<g1&&j>=nl+5;
    k.sides(side=>{
      const rows=zs.map(z=>Array.from({length:n+1},(_,j)=>point(z,j)));
      // Rows run towards the tip. From outside on the right the tip is left.
      k.grid(rows.slice().reverse(),(r,j)=>{
        const i=zs.length-2-r;
        if(open(i,j)) return null;
        if(j<2) return iron;
        if(j<nl) return livery;
        if(j===nl) return key;
        if(i>=g0-1&&i<g1+1&&j>=nl+4) return black;
        return i<g0-1&&j>nl+3?ivory:livery;
      },{crease:30});
      const tip=rows.at(-1);
      for(let j=0;j<n;j++) k.tri(tip[j],tip[j+1],[0,.06,20.43],livery);
      // Black pillar between the windscreen and the cab side light.
      for(const j of [nl+7]) k.tube(zs.slice(g0,g1+1).map(z=>point(z,j)),.045,black,10);
      k.tube(zs.slice(g0,g1+1).map(z=>point(z,nl+5)),.022,black,8);
      // Lamp pods set flush below the belt.
      const lens=(K,z0,z1,j0,j1,m,off)=>{
        const out=Array.from({length:9},(_,i)=>{
          const z=z1+(z0-z1)*i/8,sh=1-(.35*abs(i-4)/4)**2;
          return Array.from({length:5},(_,q)=>{
            const c=(j0+j1)/2,j=c+(q/4-.5)*(j1-j0)*sh, a=point(z,Math.floor(j)), b=point(z,Math.floor(j)+1), t=j-Math.floor(j);
            const p=a.map((v,e)=>v+(b[e]-v)*t);
            return [p[0]*(1+off*.75),p[1]+off*.4,p[2]+off*.6];
          });
        });
        K.grid(out,m,{crease:60});
      };
      lens(k,19.02,19.72,nl+1.2,nl+3.7,black,.012);
      const glow=paint(sz>0?0xfff8df:0xc31122);
      beams.at({sz},()=>beams.at({sx:side},()=>{
        lens(beams,19.1,19.34,nl+1.6,nl+3.3,glow,.022);
        lens(beams,19.4,19.62,nl+1.6,nl+3.3,glow,.022);
      }));
      panes.at({sz},()=>panes.at({sx:side},()=>{
        panes.grid(rows.slice(g0,g1+1).map(r=>r.slice(nl+5)).reverse(),white,{crease:60});
      }));
    });
    // Coupler cover split, a lower lip and one long wiper per half.
    const seam=[]; for(let j=0;j<=n;j++) seam.push(point(20.14,j));
    k.sides(()=>k.tube(seam.map(p=>[p[0]+.002,p[1],p[2]]),.009,black,6));
    k.sides(()=>{
      const p=point(18.95,n-1),q=point(18.35,n-3);
      k.tube([[.12,p[1]+.02,p[2]+.02],[q[0]+.02,q[1]+.03,q[2]+.03]],.014,black,6);
    });
  }
  function add(kit,material,name) {
    const data=kit.data();
    if(!data.index.length) return;
    const geometry=toGeometry(T,data);
    geometry.deleteAttribute('aE'); geometry.deleteAttribute('aF');
    // Finish code zero: plain paint, without the station floor grain.
    geometry.setAttribute('uv',new T.BufferAttribute(new Float32Array(data.position.length/3*2),2));
    geometry.rotateY(PI/2);
    geometry.translate(0,0,1.7);
    const mesh=new T.Mesh(geometry,material);
    mesh.name=name;
    parent.add(mesh);
  }
  add(k,metal,express?'express-nose':'metro-train-shell');
  add(panes,glass,'express-windscreen');
  add(beams,lamps,'express-lamps');
}
