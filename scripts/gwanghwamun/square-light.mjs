// Bake the two paving images here. The 512 px repeat is 4.8 m on the
// plaza (600 x 1200 mm modules), 4.8 m on the ramp. No source photographs.
import sharp from 'sharp';
import { madangLights, panelBounce } from './haechi-madang.mjs';

function granite() {
  const width=512, height=512, out=Buffer.alloc(width*height*3);
  let seed=1392;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const tiles=Array.from({length:32},()=>[(rand()-.5)*15,(rand()-.5)*4]);
  for (let y=0, i=0; y<height; y++) for (let x=0; x<width; x++) {
    const col=x>>6, local=(y+(col%2)*64)%512;
    const [tone,tint]=tiles[col*4+(local>>7)];
    const u=x%64, v=local%128;
    // Mineral veins, individual flecks and a soft chamfer. Keep the joints
    // one texel wide, including the ones on the wrapping edges.
    const fleck=rand();
    const chips=fleck<.028?-25-rand()*36:fleck>.958?16+rand()*27:0;
    const layer=3*Math.sin((x*7+y*2)*Math.PI/256)+1.8*Math.sin((x*18-y*11)*Math.PI/256);
    const edge=u===1||v===1 ? 8 : u===63||v===127 ? -14 : 0;
    const slab=198+tone+layer+chips+edge+14*(rand()-rand());
    const c=!u||!v ? 106+rand()*17 : slab;
    for(const n of [c+3+tint,c+1,c-6-tint]) out[i++]=Math.min(255,Math.round(n));
  }
  return sharp(out,{raw:{width,height,channels:3}}).jpeg({quality:72,mozjpeg:true}).toBuffer();
}

// Project visible fixtures and the media wall onto the plaza. Group faces
// by rounded plan bounds. Penumbra and intensity are artistic estimates.
function pools(doc,[X,Y,Z]) {
  const out=[];
  for (const node of doc.getRoot().listNodes()) {
    const p=node.getMesh()?.listPrimitives()[0];
    if (!p) continue;
    const glow=p.getMaterial().getName()==='Square_Glow_Emissive';
    if (!glow && p.getMaterial().getName()!=='Square_Stone') continue;
    const m=node.getWorldMatrix(), pos=p.getAttribute('POSITION'), color=p.getAttribute('COLOR_0');
    const ids=p.getIndices().getArray(), used=new Set();
    for(let i=0; i<ids.length; i+=3) {
      const [r,g,b]=color.getElement(ids[i],[]).map(v=>Math.round(v*255));
      if (!glow && !(r===3 && g===5 && b===9)) continue;
      const [[x0,z0],[x1,z1],[x2,z2]]=ids.subarray(i,i+3).reduce((pts,k)=>{
        const [x,,z]=pos.getElement(k,[]);
        pts.push([X+m[12]+x*m[0],Z+m[14]+z*m[10]]);
        return pts;
      },[]);
      const box=[Math.min(x0,x1,x2),Math.max(x0,x1,x2),Math.min(z0,z1,z2),Math.max(z0,z1,z2)];
      const [l,h,a,c]=box;
      if (glow && (h-l<.01 || c-a<.25)) continue;
      if (!glow && c-a<25) continue;
      if (glow && a>-609 && c< -604 && l> -104 && h< -89) continue;
      const key=box.map(Math.round).join();
      if(used.has(key)) continue;
      used.add(key);
      const [intensity,range]=!glow ? [.25,6.6] : g===222 ? [1,9.3] : g===177 ? [.62,2.65] : [.8,5.3];
      out.push({l,h,a,c,intensity,range});
    }
  }
  return out;
}

export async function squareLight(doc,anchor) {
  const width=64,height=512, map=Buffer.alloc(width*height*3);
  const lamps=[...pools(doc,anchor),...madangLights()];
  for(let j=0,i=0; j<height; j++) for(let k=0; k<width; k++) {
    const x=(k+.5)*1.25-148, z=(j+.5)*1.25-1064;
    let amount=0;
    for(const {l,h,a,c,intensity,range} of lamps) {
      const dx=Math.max(l-x,x-h,0), dz=Math.max(a-z,z-c,0);
      amount+=intensity/(1+(dx*dx+dz*dz)/(range*range))**2;
    }
    for(const c of panelBounce(x,z,amount))map[i++]=Math.round(255*Math.min(1,c)**(1/2.2));
  }
  const image=await sharp(map,{raw:{width,height,channels:3}}).jpeg({quality:90,chromaSubsampling:'4:4:4'}).toBuffer();
  const tex=doc.createTexture('Paving bounce').setMimeType('image/jpeg').setImage(image);
  const mat=doc.getRoot().listMaterials().find(m=>m.getName()==='Square_Pave');
  mat.setEmissiveTexture(tex).setEmissiveFactor([.108,.088,.066]).setExtras({...mat.getExtras(),receiveShadow:true});
  mat.getEmissiveTextureInfo().setTexCoord(1).setWrapS(33071).setWrapT(33071);
  mat.getBaseColorTexture().setImage(await granite());
  console.log('light',lamps.length, image.length, mat.getBaseColorTexture().getImage().length);
}

export async function waterTexture(doc) {
  const width=32, height=128, raw=Buffer.alloc(width*height);
  // A narrow continuous contact shadow and faint ripples against the banks.
  // Image height repeats every four metres. The jets sample one light pixel.
  for (let y=0,i=0;y<height;y++) for(let x=0;x<width;x++) {
    const a=(x+.5)*Math.PI*2/width, b=(y+.5)*Math.PI*2/height;
    const p=Math.sin(3*a+12*b+.7*Math.cos(5*b));
    const q=Math.cos(17*b+1.1*Math.sin(a+3*b));
    const border=Math.min(x+.5,width-x-.5);
    const shade=(1-.53*Math.exp(-border/2.7));
    const color=(234+5*p+6*q+5*Math.sin(3*b+6*a))*shade;
    raw[i++]=Math.round(x>14&&x<18&&(y<2||y>height-3)?255:color);
  }
  const image=await sharp(raw,{raw:{width,height,channels:1}}).toColourspace('b-w').jpeg({quality:86}).toBuffer();
  return doc.createTexture('Water shadow').setMimeType('image/jpeg').setImage(image);
}
