import { lineBore } from './metro-finish.js';
import { shift } from './metro-rail.js';

// Sweep a cross-section along the very same centreline the player uses.
// One indexed mesh per visible section, no draw call per sleeper or light.
function sweep(T,curve,walk,stripe) {
  const vertices=[],sections=[],colors=[],indices=[],color=new T.Color();
  function quad(a,b,c,d,hex) {
    const i=vertices.length/3;
    color.setHex(hex);
    for (const p of [a,b,c,d]) {
      vertices.push(p.x,p.y,p.z);
      sections.push(p.d,p.u,p.h);
      colors.push(color.r,color.g,color.b);
    }
    indices.push(i,i+1,i+2,i+2,i+3,i);
  }
  function point(p,u,y) {
    const v=walk?shift(p,u,0):shift(p,0,u);
    v.y+=y;
    v.d=p.d; v.u=u; v.h=y;
    return v;
  }
  function section(a,b) {
    function strip(x,y,u,v,hex) {
      quad(point(a,x,y),point(a,u,v),point(b,u,v),point(b,x,y),hex);
    }
    if (walk) {
      const w=stripe ? 1.15 : 1.74;
      const step=b.step;
      if (step) {
        const c={...b,y:a.y};
        quad(point(a,-w,0),point(a,w,0),point(c,w,0),point(c,-w,0),0x9aa7ae);
        quad(point(c,-w,0),point(c,w,0),point(b,w,0),point(b,-w,0),0x526473);
        const nose=shift(c,0,-.045);
        nose.d=c.d-.045;
        quad(point(c,-w,.009),point(c,w,.009),point(nose,w,.009),point(nose,-w,.009),0xf2c253);
      } else {
        strip(-w-.01,0,w+.01,0,0x929fa8);
        strip(-.18,.017,.18,.017,0xe4ac28);
      }
      strip(-w-.01,3.26,w+.01,3.26,0x566776);
      for (const s of [-1,1]) {
        strip(s*w,-.21,s*w,3.29,0xc5d1d8);
        strip(s*(w-.015),1.44,s*(w-.015),1.65,stripe || 0x35647b);
        strip(s*(w-.03),.02,s*(w-.03),.14,0x4e5c65);
        // Fixed handrails along the pedestrian passage and stair nosings.
        if (stripe || step) {
          strip(s*(w-.14),.89,s*(w-.14),.95,0x566676);
          strip(s*(w-.14),.95,s*(w-.04),.95,0xe4e9f1);
        }
        strip(s*w*.66,3.24,s*w*.55,3.24,0xf8ffff);
      }
      return;
    }
    strip(-3,-1.25,3,-1.25,0x252b32);
    for (const s of [-1,1]) {
      strip(s*.67,-.97,s*.77,-.97,0xb8c3cc);
      strip(s*.69,-1.14,s*.69,-.97,0x5c6067);
      strip(s*.75,-1.14,s*.75,-.97,0x535658);
      if (curve.outdoor(a.d)) {
        strip(s*2.94,-1.25,s*2.94,.19,0x93999c);
        strip(s*2.84,.17,s*3.01,.19,0xcdd6d7);
        strip(s*2.97,.61,s*2.97,.67,0xb5bfc2);
        strip(s*.025,3.5,0,3.54,0x333c42);
        continue;
      }
      strip(s*2.95,-1.25,s*2.95,2.18,0x35414e);
      strip(s*2.95,2.18,s*2.22,3.26,0x2c3745);
      strip(s*2.22,3.26,0,3.8,0x212b38);
      for (const h of [.2,.32,1.35,1.49]) strip(s*2.79,h,s*2.79,h+.055,0x121c24);
      strip(s*2.77,.76,s*2.77,.85,0x8d703a);
    }
  }
  const start=walk?0:15.4, end=walk?curve.length:curve.length-15.4;
  const sample=d=>({...curve.at(d),d});
  let p=sample(start);
  for (const next of curve.points) {
    if (next.d<=start || next.d>=end) continue;
    section(p,next);
    p=next;
  }
  section(p,curve.points.at(-1).step?curve.points.at(-1):sample(end));
  for (let d=start+.4;!stripe && d<end;d+=walk?2.2:1.35) {
    const u=walk?1.72:1.18, h=walk ? .008:-1.11;
    const len=walk ? .012:.13;
    const a=sample(d-len), b=sample(d+len);
    quad(point(a,-u,h),point(a,u,h),point(b,u,h),point(b,-u,h),walk?0x748291:0x555656);
  }
  for (let d=start+1;d<end;d+=walk?2.2:5.4) {
    if (!walk && curve.outdoor(d)) {
      const mast=Math.round((d-start-1)/5.4)%5===0;
      for(const s of [-1,1]) {
        const a=sample(d-.074),b=sample(d+.074);
        const metal=curve.bridge?0x549990:0xbac5cb;
        const pos=(p,h)=>point(p,s*2.88,h);
        quad(pos(a,.1),pos(b,.1),pos(b,mast?4.42:.69),pos(a,mast?4.42:.69),metal);
        if(mast) quad(pos(a,4.34),pos(a,4.5),point(a,0,4.5),point(a,0,4.34),metal);
        if(curve.bridge) {
          const c=sample(Math.min(end,d+5.4));
          quad(pos(a,.2),pos(a,.51),pos(c,3.92),pos(c,3.61),metal);
          quad(pos(a,3.9),pos(a,4.18),pos(c,4.18),pos(c,3.9),metal);
        }
      }
      continue;
    }
    for (const s of [-1,1]) {
      const width=stripe?1.12:walk?1.725:2.74;
      const a=sample(d-.045), b=sample(d+.045);
      quad(point(a,s*width,0),point(b,s*width,0),point(b,s*width,2.9),point(a,s*width,2.9),walk?0xacb7be:0x59697b);
      if (!walk) {
        const a=sample(d-.56), b=sample(d+.56);
        quad(point(a,s*2.65,1.9),point(b,s*2.65,1.9),point(b,s*2.65,2.09),point(a,s*2.65,2.09),0xe0f4ff);
      }
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setAttribute('section',new T.Float32BufferAttribute(sections,3));
  geometry.setIndex(indices);
  return geometry;
}

export function createTunnels(T,scene,finishes) {
  const material=walk=>lineBore(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),finishes,walk);
  const bore=material(false), hall=material(true);
  const sky=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const meshes=new Map();
  function update(passage,before,after) {
    for (const [curve,m] of meshes) if (curve!==passage && curve!==before && curve!==after) {
      m.geometry.dispose();
      scene.remove(m);
      meshes.delete(curve);
    }
    for (const curve of [passage,before,after]) {
      if (!curve || meshes.has(curve)) continue;
      const m=new T.Mesh(sweep(T,curve,curve===passage),curve===passage?hall:curve.exposed?sky:bore);
      m.name=curve===passage?'metro-concourse':'metro-track';
      scene.add(m);
      meshes.set(curve,m);
    }
  }
  function visible(access,rail) {
    for (const m of meshes.values()) m.visible=m.name==='metro-track'?rail:access;
  }
  return {update,visible,dispose(){update();hall.dispose();bore.dispose();sky.dispose();}};
}

export function transferMesh(T,curve,color,finishes) {
  const mesh=new T.Mesh(sweep(T,curve,true,Number.parseInt(color.slice(1),16)),
    lineBore(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),finishes,true));
  mesh.name='metro-transfer';
  return mesh;
}
