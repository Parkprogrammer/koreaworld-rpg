import { lineBore } from './metro-finish.js';
import { shift } from './metro-rail.js';

// Sweep a cross-section along the very same centreline the player uses.
// One indexed mesh per visible section, no draw call per sleeper or light.
function sweep(T,curve,walk,stripe) {
  const twin=!walk && !curve.single;
  let far=false;
  const joined=p=>twin && p.gap<=6.1;
  const vertices=[],sections=[],daylight=[],colors=[],indices=[],color=new T.Color();
  function quad(a,b,c,d,hex) {
    const i=vertices.length/3;
    color.setHex(hex);
    for (const p of [a,b,c,d]) {
      vertices.push(p.x,p.y,p.z);
      sections.push(p.d,p.u,p.h);
      daylight.push(p.day?1:0);
      colors.push(color.r,color.g,color.b);
    }
    indices.push(i,i+1,i+2,i+2,i+3,i);
  }
  function point(p,u,y) {
    // Use the surveyed normal rather than the car heading on curves.
    // The inner edges of the two beds then meet exactly at the median.
    const v=walk?shift(p,u,0):shift(p,0,u);
    if(twin && p.gap) {
      const f=far?1-u/p.gap:u/p.gap;
      v.x=p.x+(p.farX-p.x)*f;
      v.z=p.z+(p.farZ-p.z)*f;
    }
    v.y+=y;
    v.day=p.kind; v.d=p.d; v.u=u; v.h=y;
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
        strip(s*(w-.015),1.44,s*(w-.015),1.65,stripe || curve.accent || 0x35647b);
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
    const open=a.kind || b.kind;
    const inner=p=>twin?Math.min(3.05,p.gap/2):3;
    quad(point(a,-3,-1.25),point(a,inner(a),-1.25),point(b,inner(b),-1.25),
      point(b,-3,-1.25),open?0x776d62:0x252b32);
    if(joined(a) || joined(b)) {
      const h=open?-3.03:3.8;
      quad(point(a,0,h),point(a,inner(a),h),point(b,inner(b),h),point(b,0,h),
        open?0x505b64:0x212b38);
    }
    if(open && !curve.thirdRail) {
      strip(-.022,3.57,.022,3.59,0x333c42);
      strip(-.018,4.13,.018,4.15,0x373c42);
    }
    for (const s of [-1,1]) {
      strip(s*.67,-.97,s*.77,-.97,0xb8c3cc);
      strip(s*.69,-1.14,s*.69,-.97,0x5c6067);
      strip(s*.75,-1.14,s*.75,-.97,0x535658);
      if (s===1 && (joined(a) || joined(b))) continue;
      if (open) {
        if (curve.thirdRail) {
          strip(s*1.32,-.95,s*1.54,-.95,0xd0c89c);
          strip(s*1.32,-1.19,s*1.32,-.95,0x57595b);
        }
        if(open===2) {
          // Wide slab, cantilever, tapered web and bottom flange.
          strip(s*3.09,-1.24,s*3.09,-1.66,0xabb0ae);
          strip(s*3.09,-1.66,s*1.96,-1.83,0x73787d);
          strip(s*1.96,-1.83,s*1.57,-3.03,0x848d8d);
          strip(s*1.57,-3.03,0,-3.03,0x505b64);
          strip(s*2.94,-1.25,s*2.94,-.26,0x949da0);
          strip(s*2.84,-.26,s*3.08,-.26,0xd2d7d5);
        } else {
          strip(s*2.52,-1.24,s*4.45,-4.6,0x786f5e);
        }
        for(const h of [-.18,.19,.56]) strip(s*2.9,h,s*2.9,h+.056,0xb7c1c3);
        continue;
      }
      strip(s*2.95,-1.25,s*2.95,2.18,0x35414e);
      strip(s*2.95,2.18,s*2.22,3.26,0x2c3745);
      strip(s*2.22,3.26,0,3.8,0x212b38);
      for (const h of [.2,.32,1.35,1.49]) strip(s*2.79,h,s*2.79,h+.055,0x121c24);
      strip(s*2.77,.76,s*2.77,.85,0x8d703a);
    }
  }
  // A box aligned to a section of track, optionally flaring at the top.
  function support(p,width,depth,bottom,top,cap=width) {
    const a=shift(p,-depth/2,0),b=shift(p,depth/2,0);
    a.d=b.d=p.d; a.kind=b.kind=p.kind;
    const ring=(w,h)=>[point(a,-w,h),point(b,-w,h),point(b,w,h),point(a,w,h)];
    const lo=ring(width,bottom),hi=ring(cap,top);
    for(let i=0;i<4;i++) {
      const j=(i+1)%4;
      quad(lo[i],lo[j],hi[j],hi[i],i%2?0x828780:0xb1b1aa);
    }
    quad(...hi,0xc6c7bf);
    quad(...lo,0x6d6f6a);
  }
  const start=walk?0:15.4, end=walk?curve.length:curve.length-15.4;
  const sample=d=>({...curve.at(d),d});
  function tube(a,b) {
    section(a,b);
    if(twin) {
      far=true;
      section(a,b);
      far=false;
    }
  }
  let p=sample(start);
  for (const next of curve.points) {
    if (next.d<=start || next.d>=end) continue;
    if(!walk && !!p.kind!==!!next.kind) {
      // Cast concrete liner at the daylight end of the cut.
      const lip=p.kind?p:next;
      const centre=twin?shift(lip,0,lip.gap/2):lip;
      centre.d=lip.d; centre.kind=lip.kind;
      const width=3.34+(twin?lip.gap/2:0);
      support(centre,width+.41,1.36,3.81,4.65);
      for(const s of [-1,1]) support({...shift(centre,0,s*width),kind:1,d:lip.d},.38,1.36,-1.5,3.81);
    }
    tube(p,next);
    p=next;
  }
  tube(p,curve.points.at(-1).step?curve.points.at(-1):sample(end));
  function fittings() {
    for (let d=start+.4;!stripe && d<end;d+=walk?2.2:1.35) {
      const u=walk?1.72:1.18, h=walk ? .008:-1.11;
      const len=walk ? .012:.13;
      const a=sample(d-len), b=sample(d+len);
      quad(point(a,-u,h),point(a,u,h),point(b,u,h),point(b,-u,h),walk?0x748291:0x555656);
    }
    for (let d=start+1;d<end;d+=walk?2.2:5.4) {
      if (!walk && curve.outdoor(d)) {
        const high=curve.structureAt(d)===2;
        const truss=curve.truss && high;
        const mast=Math.round((d-start-1)/5.4)%5===0;
        if (mast && high && (!far || !joined(sample(d)))) {
          const axis=sample(d);
          const p=joined(axis)?{...shift(axis,0,axis.gap/2),kind:2,d}:far?{...axis,x:axis.farX,z:axis.farZ,gap:0}:axis;
          const base=curve.ground(p.x,p.z)-p.y-2;
          support(p,.92,1.78,base,-4.6);
          support(p,.92,2.06,-4.61,-3.65,joined(axis)?4.5:2.46);
          support(p,joined(axis)?4.5:2.46,2.08,-3.65,-3.25);
          support(p,1.16,1.45,-3.25,-3.03);
        }
        for(const s of [-1,1]) {
          const a=sample(d-.074),b=sample(d+.074);
          if(s===1 && joined(a)) continue;
          const metal=truss?0x40766c:0x727e85;
          const pos=(p,h)=>point(p,s*2.88,h);
          const wire=mast && !curve.thirdRail;
          const top=wire?4.58:.66;
          quad(pos(a,-1.25),pos(b,-1.25),pos(b,top),pos(a,top),metal);
          if(wire) {
            quad(pos(a,4.38),pos(a,4.53),point(a,joined(a)?a.gap/2:0,4.53),point(a,joined(a)?a.gap/2:0,4.38),metal);
            quad(pos(a,3.28),pos(a,3.42),point(a,s*1.1,4.48),point(a,s*1.1,4.35),metal);
            quad(point(a,-.034,3.58),point(a,.034,3.58),point(a,.034,4.48),point(a,-.034,4.48),0x505458);
          }
          if(truss) {
            const c=sample(Math.min(end,d+5.4));
            const odd=Math.round((d-start-1)/5.4)%2;
            const l=odd?c:a,r=odd?a:c;
            quad(pos(l,-.24),pos(l,.18),pos(r,5.66),pos(r,5.24),metal);
            quad(pos(a,5.34),pos(a,5.72),pos(c,5.72),pos(c,5.34),metal);
            quad(pos(a,5.34),pos(a,5.65),point(a,joined(a)?a.gap/2:0,5.65),point(a,joined(a)?a.gap/2:0,5.34),metal);
          }
        }
        continue;
      }
      for (const s of [-1,1]) {
        if(s===1 && joined(sample(d))) continue;
        const width=stripe?1.12:walk?1.725:2.74;
        const a=sample(d-.045), b=sample(d+.045);
        quad(point(a,s*width,0),point(b,s*width,0),point(b,s*width,2.9),point(a,s*width,2.9),walk?0xacb7be:0x59697b);
        if (!walk) {
          const a=sample(d-.56), b=sample(d+.56);
          quad(point(a,s*2.65,1.9),point(b,s*2.65,1.9),point(b,s*2.65,2.09),point(a,s*2.65,2.09),0xe0f4ff);
        }
      }
    }
  }
  fittings();
  if(twin) { far=true; fittings(); }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setAttribute('section',new T.Float32BufferAttribute(sections,3));
  geometry.setAttribute('daylight',new T.Float32BufferAttribute(daylight,1));
  geometry.setIndex(indices);
  return geometry;
}

export function createTunnels(T,scene,finishes) {
  const material=walk=>lineBore(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),finishes,walk);
  const bore=material(false), hall=material(true);
  const meshes=new Map();
  function update(passage,before,after) {
    for (const [curve,m] of meshes) if (curve!==passage && curve!==before && curve!==after) {
      m.geometry.dispose();
      scene.remove(m);
      meshes.delete(curve);
    }
    for (const curve of [passage,before,after]) {
      if (!curve || meshes.has(curve)) continue;
      const m=new T.Mesh(sweep(T,curve,curve===passage),curve===passage?hall:bore);
      m.name=curve===passage?'metro-concourse':'metro-track';
      scene.add(m);
      meshes.set(curve,m);
    }
  }
  function visible(access,rail) {
    for (const m of meshes.values()) m.visible=m.name==='metro-track'?rail:access;
  }
  return {update,visible,dispose(){update();hall.dispose();bore.dispose();}};
}

export function transferMesh(T,curve,color,finishes) {
  const mesh=new T.Mesh(sweep(T,curve,true,color && Number.parseInt(color.slice(1),16)),
    lineBore(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),finishes,true));
  mesh.name='metro-transfer';
  return mesh;
}
