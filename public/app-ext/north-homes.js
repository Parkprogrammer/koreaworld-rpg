// Rough facade colours from street photographs. The RGB swatches use the same
// building class numbers and sRGB space as the worker. No KR tables are modified.
const walls = {
  0: [[.92,.86,.79],[.81,.82,.78],[.90,.88,.83],[.84,.77,.68],[.68,.80,.78]],
  1: [[.96,.92,.84],[.68,.84,.79],[.94,.79,.70],[.83,.88,.91],[.93,.89,.78],[.76,.84,.89],[.91,.87,.83]],
  2: [[.90,.87,.81],[.78,.74,.67],[.90,.86,.83],[.72,.77,.74],[.91,.89,.82],[.81,.74,.70]],
  3: [[.71,.78,.83],[.82,.86,.83],[.78,.84,.83],[.94,.85,.76]],
  4: [[.86,.78,.70],[.89,.88,.85],[.85,.81,.74]],
  5: [[.89,.86,.80],[.74,.73,.68]],
  6: [[.66,.70,.75],[.84,.81,.76]],
  7: [[.83,.80,.74],[.72,.79,.80]],
};

export default Object.assign(draw,walls);

const { min, max, abs, hypot, floor, round, fround, cos, sin, PI } = Math;
const tint = (c, f) => c.map(v => v * f);
const linear = rgb => rgb.map(v => v ** 2.2);
const trim = linear([.91,.90,.84]), lime = linear([.87,.84,.76]), coal = linear([.24,.25,.25]);
const timber = linear([.36,.24,.17]), brick = linear([.61,.40,.29]), slate = linear([.41,.46,.47]);
const finishes = [[.30,.53,.52],[.21,.40,.45],[.42,.50,.44],[.32,.46,.55],[.57,.33,.23]].map(linear);
const bands = [[.79,.53,.38],[.31,.55,.65],[.77,.66,.40],[.46,.66,.62],[.56,.61,.69]].map(linear);
const sheet = linear([.81,.83,.80]), frame = linear([.69,.71,.68]);

// Clip a planar roof face to the mapped outline. Work relative to the
// building centre so a remote footprint keeps its sub-metre cut points.
function clip(poly, a, b, c) {
  const out = [];
  let p = poly[poly.length - 1], h = a*p[0] + b*p[1] + c;
  for (const q of poly) {
    const k = a*q[0] + b*q[1] + c;
    if ((h < 0) !== (k < 0)) {
      const t = h / (h - k);
      out.push([p[0] + (q[0]-p[0])*t, p[1] + (q[1]-p[1])*t]);
    }
    if (k >= 0) out.push(q);
    p = q; h = k;
  }
  return out;
}

// Each plane [a,b,c] drops rise*(a*u+b*v+c) metres below the ridge.
// Clipping their lower envelope also gives the wall tops on angled ends.
// The round span is an inscribed semicircle with a fixed number of ribs.
function slopes(shape, half, run, inset) {
  if (!shape) return [[0,0,0]];
  const planes = [];
  if (shape === 3) {
    const step = PI/12;
    for (let i=-6; i<6; i++) {
      const a=i*step, b=a+step;
      const m=(cos(a)-cos(b))/(sin(b)-sin(a));
      planes.push([0,m/run,1-cos(a)-m*sin(a)]);
    }
  } else {
    planes.push([0,-1/run,0], [0,1/run,0]);
    if (inset) planes.push([-1/inset,0,1-half/inset], [1/inset,0,1-half/inset]);
  }
  return planes;
}

function draw({pts, h, k, flags}, wall, detail, coll, base, top, height, box, quad, earcut,
              ax, az, u0, v0, u1, v1, palette) {
  // Glass landmarks retain the common curtain-wall path. Bits 6 and 7 are
  // local to KP slots, the four colour bits below them are shared with KR.
  const shape = flags >>> 6, idx = flags >>> 2 & 15;
  if (flags & 2 || !shape && k !== 2 && k !== 1 && k !== 0 && k !== 6) return false;
  const cx = ((u0+u1)*ax - (v0+v1)*az)*.5, cz = ((u0+u1)*az + (v0+v1)*ax)*.5;
  let half=(u1-u0)*.5, run=(v1-v0)*.5;
  if (min(half,run) < .45) return false;
  if (run > half) {
    [ax,az] = [-az,ax];
    [half,run] = [run,half];
  }
  // The preferred entrance faces south when its frontage is unknown.
  if (ax < 0) { ax=-ax; az=-az; }
  const poly = [];
  let x0=Infinity, z0=Infinity, x1=-Infinity, z1=-Infinity, area=0, high=-Infinity;
  for (let i=0; i<pts.length; i+=2) {
    const x=pts[i], z=pts[i+1], dx=x-cx, dz=z-cz;
    x0=min(x0,x); x1=max(x1,x); z0=min(z0,z); z1=max(z1,z);
    high=max(high,height(x,z));
    const j=(i+2)%pts.length;
    area+=dx*(pts[j+1]-cz) - dz*(pts[j]-cx);
    poly.push([dx*ax+dz*az,dz*ax-dx*az]);
  }
  if (abs(area)<.3) return false;
  const n=poly.length, orient=area>0 ? 1 : -1;
  const rect=n===4 && poly.every(([u,v]) => half-abs(u)<.12 && run-abs(v)<.12);
  const home=k===2 || (k===0 && h<8.6), tiled=shape===2 && (idx===8 || idx===15);
  const barrel=shape===3, industrial=k===6;
  const seed=(Math.imul(round(cx*10),73856093) ^ Math.imul(round(cz*10),19349663))>>>0;
  const f=(seed%997)/997, g=((seed>>>9)%991)/991;
  const paint=finishes[seed%finishes.length], band=bands[(seed>>>8)%bands.length];
  const choices=walls[k] || walls[0];
  const wc=barrel ? tint(sheet,.86) : tiled ? tint(trim,.93+.08*f) :
    tint(linear(choices[floor(choices.length*f)]),.92+.12*g);
  const rc=barrel ? sheet : tint(linear(palette[idx] || palette[5]),.91+.17*g);
  const ridgeColor=tint(rc,.78), dark=tint(wc,.50), rim=tiled ? timber : tint(rc,.71);
  const feet=height(cx,cz), minWall=barrel ? .9 : 2.48;
  const rise=shape ? min(max(.12,top-high-minWall), barrel ? min(3.8,run*.8) :
    industrial ? min(2.45,run*.24) : min(tiled ? 2.65 : 2.1,run*(tiled ? .52 : .36+.12*g))) : 0;
  const eave=top-rise, inset=shape===2 ? min(half*.82,run*(tiled ? .85 : .69)) : 0;
  const span=half-inset, rows=max(1,round((eave-feet)/(home ? 3.18 : industrial ? 4.6 : 3.03)));
  const floorH=max(2.48,(eave-feet)/rows);
  const phase=(1+2*(floor(cx*13.7+cz*17.3)&31))*512+16;
  // Test triangle area in the Float32 coordinates used by the renderer.
  // Two intersections a fraction of a millimetre apart can be the same
  // vertex after packing, especially far from the projection origin.
  const at=(u,y,v)=>[fround(cx+u*ax-v*az),fround(y),fround(cz+u*az+v*ax)];
  const planes=slopes(shape,half,run,inset);
  const roofY=(u,v)=>top-rise*max(...planes.map(([a,b,c])=>a*u+b*v+c));
  const ridge=shape ? [cx-span*ax,cz-span*az,cx+span*ax,cz+span*az,rise,run,inset,barrel] : undefined;
  const onRoof=tiled ? -10000 : undefined;

  // Give rectangular houses a projecting fascia, including the open underside.
  // For L-shaped rows and courtyards preserve each re-entrant corner exactly.
  const lip=rect && shape && !barrel ? min(tiled ? .52 : industrial ? .22 : .32,run*.16) : 0;
  const U=half+(inset ? inset/run*lip : lip), V=run+lip;
  const roofPolys=[];
  if (rect) roofPolys.push([[-U,-V],[U,-V],[U,V],[-U,V]]);
  else if (poly.every(([u,v],i)=>{
    const [a,b]=poly[(i+1)%n], [x,z]=poly[(i+2)%n];
    return ((a-u)*(z-b) - (b-v)*(x-a))*orient>=0;
  })) roofPolys.push(poly);
  else {
    const tris=earcut(pts);
    if (!tris.length) return false;
    for (let i=0; i<tris.length; i+=3) roofPolys.push([poly[tris[i]],poly[tris[i+1]],poly[tris[i+2]]]);
  }
  for (const plane of planes) {
    const [a,b,c]=plane, norm=hypot(a*rise,b*rise,1);
    const nx=(ax*a-az*b)*rise/norm, nz=(az*a+ax*b)*rise/norm;
    for (const piece of roofPolys) {
      let polygon=piece;
      for (const other of planes) {
        if (other!==plane) polygon=clip(polygon,a-other[0],b-other[1],c-other[2]);
        if (polygon.length<3) break;
      }
      if (polygon.length<3) continue;
      const start=wall.p.length/3;
      let last;
      for (const [u,v] of polygon) {
        const point=at(u,top-rise*(a*u+b*v+c),v);
        if (last && point[0]===last[0] && point[2]===last[2] && point[1]===last[1]) continue;
        wall.v(...point,nx,1/norm,nz,rc,onRoof);
        last=point;
      }
      for (let j=start+2; j<wall.p.length/3; j++) wall.t(start,j-1,j);
    }
  }

  let windows=0;
  const doorSide=poly.map(([u,v],i)=>{
    const [p,q]=poly[(i+1)%n];
    return (u-p)*orient>2 && abs(v-q)<abs(p-u)*.5 ? v+q+abs(p-u)*.16 : -Infinity;
  });
  const entrance=doorSide.indexOf(max(...doorSide));
  for (let i=0; i<n; i++) {
    const [u,v]=poly[i], [p,q]=poly[(i+1)%n], du=p-u, dv=q-v;
    const j=(i+1)%n, x=pts[2*i], z=pts[2*i+1], dx=pts[2*j]-x, dz=pts[2*j+1]-z;
    const len=hypot(dx,dz);
    if (len<.06) continue;
    const tx=dx/len, tz=dz/len, nx=orient*tz, nz=-orient*tx;
    const front=abs(du)>abs(dv), south=nz>.22;
    const side=(s,y,d=0)=>[fround(x+s*tx+d*nx),fround(y),fround(z+s*tz+d*nz)];
    const face=(B,a,b,y,Y,d,color)=>quad(B,[side(a,y,d),side(b,y,d),side(b,Y,d),side(a,Y,d)],nx,0,nz,color);
    const beam=(s,y,d,w,b,t,c)=>box(detail,...side(s,y,d),w,b,t,c,tx,tz,undefined,true);
    const shadow=.87+.13*abs(nx), plain=barrel || len<1.6 || (home && !front && len<4.4) ||
      (k===1 && !front && len<run*2.2 && half>1.55*run);
    const bays=max(1,round(len/(industrial ? 4.25 : home ? 2.92+.65*g : 3.07)));
    const tone=tint(wc,plain && k===1 ? .79 : shadow);
    if (plain) face(wall,0,len,base,eave,0,tone);
    else {
      const vertex=(end,y)=>{
        const pos=side(end*len,y);
        return wall.v(...pos,nx,0,nz,tone,y-height(pos[0],pos[2]),end*bays,phase+(y-feet)/floorH);
      };
      wall.q(vertex(0,base),vertex(1,base),vertex(1,eave),vertex(0,eave));
      windows+=bays*rows;
    }
    if (shape && (!rect || max(roofY(u,v),roofY(p,q))>eave+.004 || (!front && !inset))) {
      // Break the gable end at the same roof seams as the top.
      for (const [a,b,c] of planes) {
        let lo=0, hi=1;
        for (const [m,l,t] of planes) {
          const d=(a-m)*du+(b-l)*dv, y=(a-m)*u+(b-l)*v+c-t;
          if (d>1e-8) lo=max(lo,-y/d);
          else if (d< -1e-8) hi=min(hi,-y/d);
          else if (y< -1e-7) { hi=-1; break; }
        }
        if (hi-lo<1e-6) continue;
        const L=lo*len, R=hi*len;
        const Y=t=>top-rise*(a*(u+t*du)+b*(v+t*dv)+c);
        if (max(Y(lo),Y(hi))-eave>.004) quad(wall,[side(L,eave),side(R,eave),
          side(R,Y(hi)),side(L,Y(lo))],nx,0,nz,barrel ? sheet : tone);
      }
    }
    if (!detail || barrel || len<1.1) continue;
    const skirt=min(eave-.24,max(base+.08,feet+(home ? .4 : .64)));
    face(detail,0,len,base,skirt,.035,industrial ? slate : dark);
    if (len>3 && home) {
      face(detail,0,len,eave-.16,eave,.036,tiled ? timber : paint);
      if (tiled) for (const s of [.08,len-.08]) face(detail,s-.07,s+.07,skirt,eave,.055,timber);
    }
    // An inset, painted plywood door with a high transom and a shallow step.
    if (i===entrance && len>3.2) {
      const slot=len/bays, s=(floor((bays-1)*(.34+g*.32))+.5)*slot;
      const [px,,pz]=side(s,0), y=height(px,pz)+.13, w=min(slot*.43,industrial ? 1.8 : .67);
      const H=min(industrial ? 3.5 : 2.19,eave-y-.16);
      if (H>1.7) {
        face(detail,s-w,s+w,y-.09,y+H,.07,coal);
        face(detail,s-w+.09,s+w-.09,y+.015,y+H-.12,.10,paint);
        face(detail,s-w+.15,s+w-.15,y+.58*H,y+.91*H,.13,tint(slate,.63));
        face(detail,s-.032,s+.032,y+.58*H,y+.91*H,.16,lime);
        beam(s,y-.25,.21,w*2+.32,.25,.54,slate);
        if (!lip) beam(s,y+H+.02,.35,2*w+.42,.14,.86,trim);
      }
    }
    if (k===1 && rows>=4 && front && len>9) {
      // Pastel stair cores and recessed loggia bands. Keep the blank gable
      // ends of slab blocks clear of balconies and shop signs.
      const stride=max(1,round(bays/6)), pitch=len/stride;
      for (let j=0; j<stride; j++) {
        const s=(j+.5)*pitch, w=min(1.25,pitch*.16);
        face(detail,s-w,s+w,skirt,eave,.058,band);
        for (let r=1; r<rows; r++) {
          const y=feet+(r+.27)*floorH;
          face(detail,s-.48,s+.48,y,y+floorH*.39,.096,slate);
        }
      }
      if (south || ax<.24 && nx>.3) {
        for (let r=1; r<rows; r++) {
          const y=feet+r*floorH;
          beam(len*.5,y-.13,.35,len-.18,.17,.84,trim);
          face(detail,.11,len-.11,y+.04,y+.70,.77,tint(wc,.91));
          face(detail,.11,len-.11,y+.7,y+.78,.78,trim);
        }
      }
      beam(len*.5,eave-.22,.07,len,.29,.4,trim);
    }
  }

  if (lip) {
    const y=eave-rise*lip/run;
    for (const s of [-1,1]) {
      const a=at(-U,y,s*V), b=at(U,y,s*V);
      quad(wall,[a,b,at(U,y-.115,s*V),at(-U,y-.115,s*V)],-az*s,0,ax*s,rim);
      if (detail) quad(detail,[at(-U,y-.115,s*V),at(U,y-.115,s*V),
        at(half,eave-.115,s*run),at(-half,eave-.115,s*run)],0,-1,0,tiled ? timber : dark);
      if (inset) {
        quad(wall,[at(U*s,y,-V),at(U*s,y,V),at(U*s,y-.115,V),at(U*s,y-.115,-V)],ax*s,0,az*s,rim);
        if (detail) quad(detail,[at(U*s,y-.115,-V),at(U*s,y-.115,V),
          at(half*s,eave-.115,run),at(half*s,eave-.115,-run)],0,-1,0,dark);
      } else {
        for (const v of [-1,1]) {
          quad(wall,[at(U*s,y,v*V),at(U*s,top,0),at(U*s,top-.12,0),at(U*s,y-.12,v*V)],ax*s,0,az*s,rim);
          if (detail) quad(detail,[at(U*s,y-.12,v*V),at(U*s,top-.12,0),
            at(half*s,top-.12,0),at(half*s,eave-.12,v*run)],0,-1,0,dark);
        }
      }
    }
  }
  if (detail) {
    const block=(u,y,v,w,b,d,c)=>box(detail,...at(u,y,v),w,b,d,c,ax,az,undefined,true);
    if (shape && !barrel && rect) {
      const lift=tiled ? .18 : .09;
      block(0,top-.055,0,2*(inset ? span : U),lift,.20,ridgeColor);
      if (tiled) {
        for (const side of [-1,1]) {
          block(side*span,top-.02,0,.28,.25,.25,ridgeColor);
          for (const s of [-1,1]) {
            const A=at(side*span,top+.075,0), B=at(side*U,eave-rise*lip/run+.055,s*V);
            for (const d of [-.105,.105]) {
              const offset=([x,y,z])=>[x+ax*d,y-.09,z+az*d];
              quad(detail,[A,B,offset(B),offset(A)],ax*d*5,.78,az*d*5,ridgeColor);
            }
          }
        }
      }
      if (home && rows<=2 && half>3 && g<.66) {
        const u=span*.62, v=-run*.53, y=roofY(u,v);
        block(u,y-.37,v,.36,top-y+.81,.40,f<.42 ? brick : slate);
        block(u,top+.4,v,.48,.13,.5,coal);
      }
    }
    if (barrel && rect) {
      const spacing=max(1,round(half/2.8));
      for (let j=1; j<spacing; j++) {
        const u=half*(2*j/spacing-1);
        for (let i=-6; i<6; i++) {
          const A=PI*i/12, B=A+PI/12;
          const pt=(d,t)=>at(u+d,eave+(rise+.03)*cos(t),(run+.03)*sin(t));
          const a=(A+B)*.5;
          quad(detail,[pt(-.055,A),pt(.055,A),pt(.055,B),pt(-.055,B)],-az*sin(a),cos(a),ax*sin(a),frame);
        }
      }
    }
    coll.push({pts,x0,z0,x1,z1,top,k,ridge,gw:false,win:windows,proceduralFacade:shape===2 ? 4 : shape===1 ? 2 : 0});
  }
  return true;
}
