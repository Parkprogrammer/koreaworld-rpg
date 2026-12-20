// Euljiro 1-ga. Work in chunk coordinates until export, with zero yaw.
// The original two outlines still drive doors, shop fronts and ground collision.
// Photo and map references, inferred heights: contributions/assets/sogong-lotte.json.
import { readFileSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { Color, Vector3, ShapeUtils, Vector2 } from 'three';
import { decodeChunk } from '../src/chunk-decode.js';

import { heightAt } from './bake-props.mjs';
import { makeWindows } from './lib/sogong-windows.mjs';
const id='sogong-lotte', origin=[267,128];
const chunk=decodeChunk(readFileSync('public/chunks/c_0_0.bin'));
const outline=(n,x)=>{
  const b=chunk.buildings.find(b=>b.pts.length===2*n && Math.abs(b.pts[0]-x)<.02);
  if (!b) throw Error('Check the Sogong-dong footprints');
  return Array.from({length:n},(_,i)=>[b.pts[i*2],b.pts[i*2+1]].map(v=>Math.round(v*10)/10));
};
const north=outline(67,364.8), south=outline(6,357.1);
const {png,panel: tile} = await makeWindows();
const stone='#c3b7a9', sandstone='#d8c9b8', fin='#c3cbce', silver='#adb6bc', bronze='#87674b';
const dark='#22313f', ink='#1e272f', glass=1;
const batches=['cladding','glass','lights'].map(name=>({name,pos:[],normal:[],color:[],indices:[]}));
const sun=[], night=[];
function quad(a,b,c,d,paint,batch=0){
  // Keep the cladding and plain glass untextured. On exposed windows the
  // second UV selects light inside the room, not the colour of the glass.
  const tex=Array.isArray(paint);
  const {pos,normal,color,indices}=batches[tex?2:batch], k=pos.length/3;
  const o=new Vector3(...a), n=new Vector3(...b).sub(o).cross(new Vector3(...c).sub(o)).normalize();
  if (!n.lengthSq()) throw Error('degenerate face');
  const rgb=tex?null:new Color(paint).toArray();
  for (const p of d?[a,b,c,d]:[a,b,c]) {
    pos.push(p[0]-origin[0],p[1],p[2]-origin[1]);
    normal.push(...n.toArray());
    if (rgb) color.push(...rgb);
  }
  if (tex) for (const [u,v,s] of paint) {
    sun.push(u,v);
    night.push(s,v);
  }
  indices.push(k,k+1,k+2);
  if (d) indices.push(k,k+2,k+3);
}
// Each frame runs from left to right as viewed from outside. Positive depth points out.
function frame([x,z], [u,v]) {
  const w = Math.hypot(u-x,v-z), tx = (u-x)/w, tz = (v-z)/w;
  const pt = (a,y,d=0) => [x + tx*a + tz*d, y, z + tz*a - tx*d];
  function panel(l,r,b,t,d,hex,batch,top=d) {
    quad(pt(l,b,d),pt(l,t,top),pt(r,t,top),pt(r,b,d),hex,batch);
  }
  // Three exposed sides on a continuous vertical rib. Recessed cheeks
  // keep some shadow at the windows even when real-time shadows are off.
  function rib(l,r,b,t,i,o,hex,side='#576678') {
    panel(l,r,b,t,o,hex);
    quad(pt(l,b,i),pt(l,t,i),pt(l,t,o),pt(l,b,o),side);
    quad(pt(r,b,o),pt(r,t,o),pt(r,t,i),pt(r,b,i),side);
  }
  function box(l,r,b,t,i,o,hex) {
    rib(l,r,b,t,i,o,hex,hex);
    panel(r,l,b,t,i,hex);
    quad(pt(l,t,i),pt(r,t,i),pt(r,t,o),pt(l,t,o),hex);
    quad(pt(l,b,o),pt(r,b,o),pt(r,b,i),pt(l,b,i),hex);
  }
  return {w,pt,panel,box,rib,nx:tz,nz:-tx};
}

function roof(ring,h,tint) {
  const pt=i=>[ring[i][0],h,ring[i][1]];
  for(const [a,b,c] of ShapeUtils.triangulateShape(ring.map(p=>new Vector2(...p)),[]))
    quad(pt(a),pt(c),pt(b),null,tint);
}

// The street elevations are registered to the original two slabs. The
// galleries above the rooms step back under a continuous overhanging crown.
const world=frame([0,0],[1,0]);
function hotel(lo,hi,z,Z,top,lift,liftRight,highest,main){
  const upper=top-18, stories=main?27:26, bays=main?19:14;
  const pitch=(upper-20)/stories;
  world.box(lo,hi,17,upper,-Z,-z,dark);
  world.box(lo+.88,hi-.88,upper,top-3.6,-Z+.94,-z-.94,ink);
  world.box(lo,hi,top-3.6,top,-Z,-z,fin);
  for(const [side,f] of [frame([lo,z],[hi,z]),frame([hi,Z],[lo,Z])].entries()){
    const {w,panel,box,rib}=f, span=(w-5)/bays;
    for(const u of [0,w-2.5]){
      rib(u,u+2.5,18,upper,-.45,.44,silver);
      panel(u+.25,u+2.25,20,upper-.37,.45,tile('endcap'));
    }
    for(let j=0;j<bays;j++){
      const x=2.5+j*span;
      for(let floor=0;floor<stories;floor+=7){
        const count=Math.min(7,stories-floor);
        const seed=(j*5+floor*3+side*4+(main?7:2)+Math.floor(j/6))%12;
        panel(x,x+span,20+floor*pitch,20+(floor+count)*pitch,.07,
          tile('rooms'+seed,0,1,0,count/7));
      }
    }
    for(let j=0;j<=bays;j++){
      const x=2.5+j*span, r=main ? .31 : .39;
      rib(x-r,x+r,18.5,upper,-.16,.63,main?fin:silver);
      panel(x-r,x-r+.09,20,upper,.65,'#8191a4');
      panel(x-r+.09,x+r,20,upper,.65,tile(main?'cool':'silver'));
    }
    // A narrow warm reflection at the podium, behind the extended ribs.
    panel(2.5,w-2.5,19.47,19.67,.14,tile('warm'));
    const count=main?10:7, unit=(w-5)/count;
    for(let j=0;j<count;j++){
      const x=2.5+j*unit;
      panel(x,x+unit,upper,top-3.72,-.77,tile('lounge'+((j+side)%3)));
      panel(x+unit/2-.06,x+unit/2+.06,upper,top-3.72,-.72,ink);
    }
    for(let j=0;j<=count;j++){
      const x=2.5+j*unit;
      rib(x-.42,x+.42,upper,top-3.4,-.92,.49,main?silver:fin);
    }
    for(const x of [0,w-2.5]) rib(x,x+2.5,upper,top-3.4,-.96,.49,silver);
    for(const y of [upper,top-4]) box(0,w,y-.33,y+.27,-.95,.66,silver);
    panel(0,w,top-3.78,top,.48,'#677889');
    for(let j=1;j<20;j++) panel(w*j/20-.04,w*j/20+.04,top-3.78,top,.51,'#445569');
    panel(0,w,top-.38,top-.18,.57,tile('silver'));
    for(const x of [1,w-1]) panel(x-.14,x+.14,top-.64,top-.31,.71,tile('beacon'));
  }
  for(const {panel,w,rib,box} of [frame([hi,z],[hi,Z]),frame([lo,Z],[lo,z])]){
    rib(0,w,18,upper,-.15,.30,silver);
    // Long metal returns and a deep dark cap visible along Eulji-ro.
    for(let i=0;i<3;i++) panel(w*i/3,w*(i+1)/3,20,upper,.34,tile('endcap'));
    for(let i=1;i<6;i++) panel(w*i/6-.065,w*i/6+.065,19,upper,.38,'#798893');
    for(let i=0;i<stories;i++) panel(0,w,20+i*pitch,20.08+i*pitch,.37,'#8c969d');
    panel(.9,w-.9,upper,top-4,-.75,dark,glass);
    for(let i=0;i<4;i++)panel(.9,w-.9,upper+i*3.5,upper+i*3.5+.18,-.72,'#48505c');
    for(const x of [0,w-.9]) rib(x,x+.9,upper,top-3.4,-.94,.51,fin);
    for(const y of [upper,top-4]) box(0,w,y-.33,y+.27,-.95,.66,silver);
    panel(0,w,top-.38,top-.18,.54,tile('silver'));
  }
  world.box(lift,liftRight,top,highest,-(z+18),-(z+4),silver);
  for(const f of [frame([lift,z+4],[liftRight,z+4]),frame([liftRight,z+18],[lift,z+18])]){
    f.panel(1.3,f.w-1.3,top+.7,highest-.7,.05,ink);
    for(let i=1;i<=7;i++) f.panel(1.3,f.w-1.3,top+.55+i*.5,top+.7+i*.5,.13,silver);
    f.box(0,f.w,highest-.31,highest,-.2,.25,fin);
  }
}
hotel(190,261,125,146,132.3,208,232,138,true);
hotel(261,328,109,131,130,281,299,135,false);

// Follow the survey outline through the curved Namdaemun-ro corner. A mitred
// band shares its vertices with both neighbouring faces around each turn.
function cladding(path,open,draw){
  const frames=path.slice(0,open?-1:path.length).map((p,i)=>frame(p,path[(i+1)%path.length]));
  function point(i,y,d){
    const n=frames.length;
    const a=frames[(i+n-1)%n], b=frames[i%n];
    const k=d/Math.max(.36,1+a.nx*b.nx+a.nz*b.nz);
    const [x,z]=path[i%path.length];
    return [x+(a.nx+b.nx)*k,y,z+(a.nz+b.nz)*k];
  }
  frames.forEach((f,i)=>{
    const band=(b,t,d,tint,batch)=>quad(point(i,b,d),point(i,t,d),point(i+1,t,d),point(i+1,b,d),tint,batch);
    draw({...f,band},i);
  });
}

// The separate southern retail wing retains its chunk roof. Close the top
// of the northern retail wing over the lower hotel podium only.
const retail=[[305.7,115.5],...north.slice(35),...north.slice(0,4)];
roof(retail,56.5,'#858483');
function retailFront({w,panel,rib,box,band},i,southWing=false) {
  const curve=!southWing && i>=2 && i<=32;
  // The common service passage is just 1.37 m wide. Raised pilasters
  // on both sides used to intersect above it. Leave a continuous slim
  // lining behind the secondary signs that project 12 cm from the wall.
  if (southWing ? i>=2&&i<=4 : i>=33&&i<=35) {
    band(4.8,56.5,.055,'#8d8982');
    for(const y of [9.16,17.6,26,34.4,42.8,51.2]){
      band(y,y+.26,.082,sandstone);
      if(w>7) for(let u=1;u<w-2;u+=7) panel(u,u+1.7,y+.72,y+2.97,.083,dark,glass);
    }
    return;
  }
  const rear=southWing && i===1;
  // The 4.8 m skirt stays above the door and sign anchors of the original
  // shops. Upper washes, joints and reveals share each mitre on the curve.
  // Raise just the outward south edge over the highest first-floor
  // lettering. Its two adjoining edges still meet the original skirt.
  const base=southWing&&i===0?5.10:4.80, reveal=rear?8.8:6;
  if(rear) band(4.8,8.44,.055,stone);
  band(rear?8.44:base,56.5,.24,stone);
  band(rear?8.46:base+.03,reveal-.31,.36,bronze);
  band(reveal-.31,reveal-.16,.38,tile('cove'));
  band(reveal,12.5,.32,'#47505a',glass);
  band(12.5,13.7,.45,sandstone);
  band(48.3,52.1,.43,'#536068',glass);
  band(52.1,54.9,.38,sandstone);
  band(54.9,55.2,.47,tile('cove'));
  band(55.2,56.5,.40,bronze);
  if(curve) {
    const slot=(i-2)%5;
    if (slot===4){
      band(13.7,48.3,.36,tile('slots'+(i%2)));
      for(const x of [.05,w-.15]) rib(x,x+.105,13.68,48.3,.19,.84,bronze);
    } else {
      band(13.7,48.3,.34,tile('wash'+(i>15?0:1),slot/4,(slot+1)/4));
      panel(.02,.075,13.7,48.3,.42,'#937c66');
    }
    for(const y of [21,28.3,35.6,42.9]) band(y,y+.11,.46,'#988779');
    band(6.18,12.23,.45,tile('foyer'+(i%4),.25,.75));
    band(48.45,51.9,.46,tile('clerestory'+(i%2),0,.5));
    panel(.01,.128,6.03,12.49,.55,dark);
    panel(.01,.128,48.44,51.94,.54,bronze);
    return;
  }
  if(w<5)return;
  const count=Math.max(1,Math.round(w/14)),unit=w/count;
  for(let j=0;j<count;j++){
    const x=unit*j, u=x+unit/2;
    panel(x,x+unit,13.7,48.29,.32,tile('wash'+((j+i)%2)));
    panel(x+.12,x+unit-.12,48.59,51.83,.5,tile('clerestory'+(j%2)));
    for(let k=0;k<2;k++){
      const l=x+unit*k/2;
      panel(l+.18,l+unit/2-.18,reveal+.19,12.23,.43,tile('foyer'+((k+2*j+i)%4)));
      rib(l,l+.19,reveal+.05,12.41,.21,.76,bronze);
      rib(l+unit/4-.06,l+unit/4+.06,48.54,51.91,.31,.68,bronze);
    }
    if(i===1 && count===3 && j===1){
      // Preserve the tall uninterrupted centre of the north front without
      // treating a temporary advertisement as permanent architecture.
      for(const x0 of [u-5.8,u+5.5]) rib(x0,x0+.29,16.1,45.53,.25,.81,bronze);
      for(const y of [16,45.32]) box(u-5.8,u+5.8,y,y+.25,.21,.81,bronze);
      panel(u-5.47,u+5.47,16.3,45.3,.57,tile('wash1'));
    } else {
      const r=Math.min(unit*.2,1.58);
      rib(u-r,u+r,14.4,47.6,.21,.64,sandstone);
      panel(u-r*.83,u+r*.83,16.9,45.4,.68,tile('slots'+((j+i)%2)));
      for(const a of [u-r,u+r]) rib(a-.11,a+.11,15,47,.55,.89,bronze);
      box(u-r-.3,u+r+.3,45.4,46.4,.44,1.1,sandstone);
      box(u-r-.3,u+r+.3,15.8,16.9,.44,1.1,bronze);
      panel(u-r-.2,u+r+.2,16.75,16.9,1.11,tile('lamp'));
    }
    panel(x-.06,x+.06,13.71,48.24,.49,'#938574');
  }
  for(const y of [21,28.3,35.6,42.9]) band(y,y+.11,.42,'#998678');
}
cladding(retail,false,retailFront);
cladding(south,false,(f,i)=>retailFront(f,i,true));


// Street view looking east from the hotel shows the projecting canopy's
// folded rim and dark underside. Keep it inside the existing overhang. The
// radius, lamp spacing and height profile are estimates.
function marquee(pt,l,r){
  const steps=[0,.04,.15,.32,.55,.96,1.52,2.4];
  const points=[...steps,...steps.map(x=>r-l-x).reverse()];
  const edge=(x,d,h)=>{
    const fromCorner=Math.min(x,r-l-x);
    const turn=Math.max(0,1-fromCorner/.55);
    const depth=d-Math.max(0,d-.95)*(1-Math.sqrt(1-turn*turn));
    const rise=.18*Math.max(0,1-fromCorner/2.4)**2;
    return pt(l+x,h+rise,depth);
  };
  for(let i=1;i<points.length;i++){
    const x=points[i-1],y=points[i];
    const sheet=(a,b,c,d,paint)=>quad(edge(x,a,b),edge(x,c,d),edge(y,c,d),edge(y,a,b),paint);
    sheet(.19,5.21,1.25,5.21,'#3f3530');
    sheet(1.25,5.21,1.37,5.24,tile('warm'));
    sheet(1.37,5.24,1.46,5.29,bronze);
    sheet(1.46,5.29,1.46,5.36,tile('cove'));
    sheet(1.46,5.36,1.46,5.54,'#7e644a');
    sheet(1.46,5.54,1.42,5.58,'#ac8b67');
    sheet(1.42,5.58,.19,5.58,'#524940');
  }
  for(const [x,a,b] of [[0,.19,.95],[r-l,.95,.19]])
    quad(edge(x,a,5.21),edge(x,a,5.58),edge(x,b,5.58),edge(x,b,5.21),bronze);
  for(let x=l+2.5;x<r-2.51;x+=2.15) {
    const under=(l,r,d1,d2,y,paint)=>quad(pt(l,y,d2),pt(r,y,d2),pt(r,y,d1),pt(l,y,d1),paint);
    under(x-.18,x+.18,.79,1.14,5.184,'#281b14');
    under(x-.09,x+.09,.86,1.06,5.155,tile('lamp'));
  }
}


// West wing and lower hotel galleries. Beneath the bright upper strip the
// deep bronze soffit and mullions shade the arcade facing Eulji-ro.
cladding(north,false,({band,panel,w,rib,box,pt},i)=>{
  if(i<3||i>34)return;
  const back=i>=3&&i<=5;
  if(back) band(4.8,7.12,.055,bronze);
  band(back?7.12:4.8,19,.18,'#866a58');
  band(back?7.15:5,10.5,.24,'#634e43');
  band(10.5,16.8,.24,'#705b4c');
  band(17.8,18.17,.34,tile('cove'));
  band(18.17,19,.28,stone);
  if(w<4)return;
  const n=Math.ceil(w/6.9),u=w/n;
  for(let k=0;k<n;k++){
    const x=k*u;
    const inlet=i===20&&k>=1&&k<n-1;
    panel(x+.11,x+u-.11,back?7.25:5.23,10.10,.34,tile('foyer'+(inlet?2:(k+i)%4)));
    panel(x+.11,x+u-.11,10.72,17.55,.34,tile(i===18?'bronze'+(k%2):'clerestory'+(k%2)));
    for(const at of [x,x+u/2]) rib(at,at+.115,back?7.21:5.12,10.14,.22,.55,dark);
    rib(x,x+.115,10.68,17.69,.22,.57,bronze);
  }
  box(0,w,10.14,10.56,.18,.81,bronze);
  if(i===18 || i===20) {
    const l=1.2,r=w-1.2;
    if(i===18) marquee(pt,l,r);
    else{
      box(l,r,5.18,5.56,.19,1.46,'#71523d');
      panel(l+.06,r-.06,5.19,5.32,1.48,tile('cove'));
    }
    panel(l,r,10.28,10.4,.82,tile('warm'));
    if(i===20){
      for(let j=1;j<n;j++) rib(j*u-.22,j*u+.22,5.56,17.75,.22,.99,fin);
    }
  }
});


// The standard first-floor shop mesh skips the broad forecourt and most
// short facets of the curved east front. Finish only those unoccupied
// faces. Only the window dressing is raised off the wall (at most 9 cm).
// Positions are edge numbers in the original chunk outline. Keep the
// tenant sign near x=337, the return by the corner, and shop 49 open.
const datum=JSON.parse(readFileSync('public/data/world-static.json')).landmarkDemY[id];
function arcade(i,start,end,entrance=false){
  const {w,panel,pt}=frame(north[i],north[i+1]);
  const l=start+.05,r=(end??w)-.05;
  if (!(r>l && r<w)) throw Error('check the hotel frontage '+i);
  const n=Math.max(1,Math.round((r-l)/3.45)), dx=(r-l)/n;
  function sill(u){
    const [x,,z]=pt(u,0,.09);
    // Edge 33 crosses the crest of the entrance ramp between two jambs.
    return heightAt(x,z)-datum+(i===33?1.29:1.14);
  }
  for(let j=0;j<n;j++){
    const left=l+j*dx,right=left+dx;
    const door=entrance && j===Math.floor(n/2);
    const variant=door ? 2 : i>=35 ? ((i+j)%3===0?3:1) : (i+j)%4;
    const low=sill(left),high=sill(right);
    const shelf=(a,b,d,paint)=>quad(pt(left,low+a,d),pt(left,low+b,d),
      pt(right,high+b,d),pt(right,high+a,d),paint);
    shelf(0,.105,.071,bronze);
    quad(pt(left,low+.1,.041),pt(left,4.47,.041),pt(right,4.47,.041),
      pt(right,high+.1,.041),tile('foyer'+variant));
    panel(left,left+.112,low+.04,4.66,.082,door?silver:ink);
    if(door){
      const centre=(left+right)*.5;
      for(const x of [centre-.63,centre,centre+.63])
        panel(x-.038,x+.038,Math.max(low,high)+.09,4.46,.078,silver);
      panel(left+.11,right,4.24,4.35,.075,tile('lamp'));
    }
  }
  panel(r-.095,r,sill(r)+.04,4.66,.081,ink);
  panel(l,r,4.45,4.81,.068,bronze);
  panel(l,r,4.5,4.59,.083,tile('cove'));
}
for(const i of [20,22,24,33]) arcade(i,0,null,i===20);
arcade(35,0,5.9);
arcade(35,11.4,null,true);
for(let i=36;i<=65;i++) if(i!==49) arcade(i,0);

const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene();
doc.createExtension(KHRMeshQuantization).setRequired(true);
const attr = (a,type='VEC3') => doc.createAccessor().setBuffer(buffer).setType(type).setArray(a);
const scale=160;
const texture=doc.createTexture('Sogong glazing').setMimeType('image/png').setImage(png);
const texCoord=a=>attr(Uint16Array.from(a,v=>Math.round(v*65535)),'VEC2').setNormalized(true);
for (const [i,{name,pos,normal,color,indices}] of batches.entries()) {
  const mat = doc.createMaterial(name).setRoughnessFactor([.64,.29,.4][i]).setMetallicFactor([.08,.3,.16][i]);
  if (pos.some(v => !(Math.abs(v*scale)<32767)) || pos.length/3>65535) throw Error('quantization overflow');
  const primitive = doc.createPrimitive().setMaterial(mat)
    .setIndices(attr(new Uint16Array(indices),'SCALAR'))
    .setAttribute('POSITION',attr(Int16Array.from(pos,v => Math.round(v*scale))))
    .setAttribute('NORMAL',attr(Int8Array.from(normal,v => Math.round(v*127))).setNormalized(true));
  if (i===2) {
    if (sun.length!==pos.length*2/3 || night.length!==sun.length) throw Error('missing UVs');
    mat.setBaseColorTexture(texture).setEmissiveTexture(texture).setEmissiveFactor([1,1,1])
      .setExtras({receiveShadow:true});
    mat.getEmissiveTextureInfo().setTexCoord(1);
    primitive.setAttribute('TEXCOORD_0',texCoord(sun)).setAttribute('TEXCOORD_1',texCoord(night));
  } else {
    primitive.setAttribute('COLOR_0',attr(Uint8Array.from(color,v=>Math.round(v*255))).setNormalized(true));
  }
  scene.addChild(doc.createNode(id+'-'+name).setScale([1/scale,1/scale,1/scale])
    .setMesh(doc.createMesh().addPrimitive(primitive)));
}
await new NodeIO().registerExtensions([KHRMeshQuantization]).write('public/models/heroes/'+id+'.glb',doc);
console.log(id,batches.map(b=>b.indices.length/3).join(' + '),'triangles, one dual UV atlas',png.length,'bytes');
