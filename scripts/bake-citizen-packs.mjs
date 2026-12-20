// Run after build_korean_citizens.py. The Blender pack locates a satchel
// on each of three rigs. Keep those bind frames and refit only the rigid
// pieces. The player uses the same pattern in the wardrobe's existing file.
// node scripts/bake-citizen-packs.mjs [--near | --far] [--write]
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { BufferGeometry, Float32BufferAttribute, Color } from 'three';
import { parseGlbBuffer, buildGlbBuffer, sha256Hex } from './lib/glb-watermark.mjs';

// Thousandths of width, height and depth, looking out of the back (-Z).
// A shared fabric palette maps the shell, pocket, webbing, zip pull,
// reflective patch, piping, zipper tape and central panel to each outfit.
function cut(near,school=false) {
  const p=[], i=[], c=[];
  const vertex=(x,y,z,slot)=>{ p.push(x,y,z);return c.push(slot)-1; };
  const join=(a,b,n)=>{
    for(let k=0;k<n;k++){
      const j=(k+1)%n;
      i.push(a+k,a+j,b+k, a+j,b+j,b+k);
    }
  };
  function shell(left,rings,slot,closed){
    const shape=[...left,...left.map(([x,y])=>[-x,y]).reverse()];
    const n=shape.length;
    const first=c.length;
    for(const [sx,sy,dy,z,tone=slot] of rings){
      const start=c.length;
      for(const [x,y] of shape){
        // The shirt slopes into the small of the back.
        const rest=near && z===0?Math.round(.168*(1000-y)):0;
        vertex(Math.round(sx*x),dy+Math.round(sy*y),z+rest,tone);
      }
      if(start>first)join(start-n,start,n);
    }
    const last=c.length-n;
    // Normal interpolation over a corner fan skews a whole shoulder.
    if(closed){
      const pad=vertex(0,382,near?314:0,0), face=vertex(0,515,-1000,7);
      for(let k=0;k<n;k++){
        const j=(k+1)%n;
        i.push(pad,first+j,first+k, face,last+k,last+j);
      }
    } else for(let k=1;k<n-1;k++)i.push(last,last+k,last+k+1);
  }
  const bag=near?[[-351,0],[-465,34],[-500,128],[-481,668],[-405,865],[-186,991]]
                :[[-373,0],[-500,90],[-471,733],[-232,982]];
  shell(bag,near?[[.936,.95,20,0],[1,1,0,-724,7],[.86,.91,46,-1000,5]]
                :[[.97,.99,0,0],[.9,.965,23,-1000,5]],0,true);
  const pocket=near?[[-315,71],[-403,139],[-374,430],[-291,491]]
                   :[[-333,81],[-380,400],[-290,489]];
  shell(pocket,[[1,1,0,-931,2],[.916,.84,44,-1230]],1,false);
  const band=(l,r,b,t,d,s)=>{
    const k=c.length;
    vertex(l,b,d,s);vertex(l,t,d,s);vertex(r,t,d,s);vertex(r,b,d,s);
    i.push(k,k+1,k+2,k,k+2,k+3);
  };
  band(-295,295,380,403,-1243,6);
  if(near || !school)band(-253,-210,304,401,-1268,3);
  if(near)band(-100,100,615,702,-1016,4);
  if(school)band(-320,320,598,700,-1016,4);
  // A triangular section is thick enough to show the opening and the
  // back of the webbing with the game's single-sided material.
  const handle=near?[[-165,933],[-137,1082],[0,1108],[137,1082],[165,933]]
                   :[[-165,926],[-119,1099],[119,1099],[165,926]];
  for(let k=0;k<handle.length;k++){
    const [x,y]=handle[k], [a,b]=handle[Math.max(0,k-1)], [u,v]=handle[Math.min(handle.length-1,k+1)];
    const len=Math.hypot(u-a,v-b), dx=Math.round(25*(b-v)/len), dy=Math.round(25*(u-a)/len);
    const h=vertex(x-dx,y-dy,-540,2);
    vertex(x+dx,y+dy,-540,5);
    vertex(x,y,-362,2);
    if(k)join(h-3,h,3);
  }
  return {p,i,c};
}

// Cross-sections of the three original tops, in the bind frame of the
// old packs. Shoulder height and collar clearance differ for each one.
// After the palette and back offset, pairs are the height and depth of
// each ribbon cross-section from the shoulder to its front attachment.
const fits={
  'kr-youth-m':    [0x242830,0x414b60,0x2c3444,.235,[1.377,1.03],[1.343,1.775],[1.01,2.082],[.695,1.966],[.475,1.82],[.543,1.222]],
  'kr-child-boy':  [0xf4c422,0xe2ad12,0x2b384c,.215,[1.398,.95],[1.367,1.537],[1.02,1.826],[.66,1.713],[.462,1.61],[.531,1.105]],
  'kr-child-girl': [0xf4c422,0xe67c8e,0x363e52,.650,[1.31,1.24],[1.253,1.696],[.95,2.107],[.812,2.155],[.484,1.565],[.464,1.208]],
};

function crowd(row,raw,tag){
  assert.equal(sha256Hex(raw),row.sha256);
  const {json,bin}=parseGlbBuffer(raw),mesh=json.meshes[0];
  assert.equal(json.meshes.length,1);
  assert.equal(mesh.primitives.length,1);
  assert.equal(json.accessors.length,5);
  assert.equal(json.bufferViews.length,5);
  const {attributes:a,indices}=mesh.primitives[0];
  const get=(key,T,n)=>{
    const A=json.accessors[key], V=json.bufferViews[A.bufferView];
    assert.ok(!A.byteOffset && !V.byteStride && !A.sparse && V.byteLength===n*A.count*T.BYTES_PER_ELEMENT);
    return new T(bin.buffer,bin.byteOffset+V.byteOffset,n*A.count);
  };
  const P=get(a.POSITION,Float32Array,3), C=get(a.COLOR_0,Uint16Array,4),
        N=get(a.NORMAL,Float32Array,3), U=get(a.TEXCOORD_0,Float32Array,2),
        I=get(indices,Uint16Array,1);
  const [body,accent,trim,offset,crown,collar,crest,waist,base,side]=fits[row.id], school=body===0xf4c422;
  const palette=[body,accent,trim,0xdcbb80,0xf4f7fa,school?0xffd946:0x59657a,
    school?trim:0x8d9bad,school?body:accent];
  const keep=[], shell=[], slots=[];
  for(let j=0;j<P.length/3;j++) {
    if(U[j*2]===tag){
      assert.equal(U[j*2+1],1);
      const tone=new Color(C[j*4]/65535,C[j*4+1]/65535,C[j*4+2]/65535).getHex();
      assert.ok([...palette,0x383f4d,0x1c1f26].includes(tone),row.id+' unknown Chest prop');
      if(tone===body)shell.push(j);
    } else {
      slots[j]=keep.length;
      keep.push(j);
    }
  }
  const idx=[];
  for(let k=0;k<I.length;k+=3){
    const face=[slots[I[k]],slots[I[k+1]],slots[I[k+2]]];
    if(face.every(v=>v===undefined))continue;
    assert.ok(face.every(Number.isInteger),'mixed skin triangle');
    idx.push(...face);
  }
  // Store the original tapered box dimensions once. Rebaking the detailed
  // shell must not shrink the pack or repeat the shirt offset.
  const extras=mesh.extras??={};
  if(!extras.packFrame){
    assert.equal(shell.length,8);
    const bounds=[0,1,2].map(d=>shell.map(j=>P[j*3+d]));
    extras.packFrame=bounds.flatMap(b=>[Math.min(...b),Math.max(...b)]);
  }
  const [x0,x1,y0,y1,z0,z1]=extras.packFrame, w=x1-x0, h=y1-y0, d=z1-z0;
  assert.ok(w>.15&&w<.28&&h>.19&&h<.37&&d>.07&&d<.13);
  const {p,i,c}=cut(false,school);
  for(let j=0;j<c.length;j++){
    p[j*3]=(x0+x1)/2+w*p[j*3]/1000;
    p[j*3+1]=y0+h*(p[j*3+1]/1000+.05);
    p[j*3+2]=z1+d*(p[j*3+2]/1000+offset);
  }
  // Back anchors start inside the rounded crown, then pass over the
  // actual shoulder and taper into the shirt. No detached boxes.
  for(const s of [-1,1]){
    const first=c.length;
    // Fold over the shoulder, then turn the flat face round the waist.
    // The final two values are the half-width along each local axis.
    for(const [x,y,z,dx=.059,dy=0] of [[.285,.87,offset-.24],[.37,1.23,offset+.20],
        [.38,...crown,.059,-.021],[.359,...collar,.059,-.011],[.332,...crest],
        [.339,...waist],[.399,...base,.056,.022],[side[0],.352,side[1],0,.032],
        [.349,.234,offset-.12,0,.028]]){
      const k=c.length;
      for(const edge of [-1,1]){
        p.push((x0+x1)/2+w*(x*s+edge*dx),y0+h*(y+edge*dy*s),z1+d*z);
        c.push(2);
      }
      if(k>first)i.push(k-2,k,k+1,k-2,k+1,k-1);
    }
  }
  const g=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(p,3)).setIndex(i);
  g.computeVertexNormals();
  const rgb=palette.map(v=>
    [...new Color(v).toArray().map(ch=>Math.round(ch*65535)),65535]);
  const parts=[];
  let size=0;
  function add(key,T,values,n) {
    const A=json.accessors[key], V=json.bufferViews[A.bufferView], buf=Buffer.from(new T(values).buffer);
    A.count=values.length/n;V.byteOffset=size;V.byteLength=buf.length;size+=buf.length;
    parts.push(buf);
  }
  function attr(key,source,n,extra){
    const data=keep.flatMap(j=>Array.from(source.subarray(n*j,n*j+n))).concat(Array.from(extra));
    if(key===a.POSITION){
      const range=[0,1,2].map(axis=>data.filter((_,j)=>j%3===axis));
      json.accessors[key].min=range.map(b=>Math.fround(Math.min(...b)));
      json.accessors[key].max=range.map(b=>Math.fround(Math.max(...b)));
    }
    add(key,source.constructor,data,n);
  }
  attr(a.COLOR_0,C,4,c.flatMap(slot=>rgb[slot]));
  attr(a.POSITION,P,3,p);attr(a.NORMAL,N,3,g.attributes.normal.array);
  attr(a.TEXCOORD_0,U,2,c.flatMap(()=>[tag,1]));
  idx.push(...i.map(j=>keep.length+j));add(indices,Uint16Array,idx,1);
  json.buffers[0].byteLength=size;
  const out=buildGlbBuffer(json,Buffer.concat(parts));
  assert.ok(out.length<=45*1024 && idx.length/3<=3200 && idx.length/3>=1200);
  row.tris=idx.length/3;row.bytes=out.length;row.sha256=sha256Hex(out);
  console.log(row.id,c.length,'vertices',i.length/3,'pack triangles',row.tris,'total',row.bytes,'bytes');
  return out;
}

const dir=new URL('../public/models/citizens/',import.meta.url);
const meta=new URL('../public/data/avatar-meta.json',import.meta.url);
const jobs=new Map(),read=file=>JSON.parse(fs.readFileSync(file));
assert.ok(!(process.argv.includes('--near') && process.argv.includes('--far')),'Choose one variant, or neither for both');
if(!process.argv.includes('--far')){
  const data=read(meta);
  data.pack=cut(true);
  jobs.set(meta,Buffer.from(JSON.stringify(data)));
}
if(!process.argv.includes('--near')){
  const file=new URL('manifest.json',dir), pack=read(file);
  const chest=pack.boneAnimation.boneNames.indexOf('Chest');
  assert.ok(chest>0);
  for(const id of Object.keys(fits)){
    const row=pack.archetypes.find(a=>a.id===id);
    const src=new URL(id+'.glb',dir);
    jobs.set(src,crowd(row,fs.readFileSync(src),chest*257));
  }
  jobs.set(file,Buffer.from(JSON.stringify(pack,null,2)+'\n'));
}
for(const [file,next] of jobs)if(!fs.readFileSync(file).equals(next)){
  assert.ok(process.argv.includes('--write'),file.pathname+' needs --write');
  fs.writeFileSync(file,next);
}
