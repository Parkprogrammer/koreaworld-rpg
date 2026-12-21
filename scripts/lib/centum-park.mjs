import {ShapeUtils,Vector2} from 'three';
import {PNG} from 'pngjs';
import {createHeritageBuilder,addPolyFrustum,addBox,addQuad,addStrut,mulberry32,BUCKET} from './heritage-park-kit.mjs';
import {writeOffice} from './songdo-office.mjs';

function edges(b,shape,visit){
  const path=ShapeUtils.isClockWise(shape.map(v=>new Vector2(...v)))?[...shape].reverse():shape;
  for(let i=0;i<path.length;i++){
    const [a,c]=path[i],[e,f]=path[(i+1)%path.length],len=Math.hypot(e-a,f-c);
    const p=(s,h,dist=0)=>[a+s*(e-a)+dist*(f-c)/len,h,c+s*(f-c)-dist*(e-a)/len];
    const band=(l,r,y,h,dist,color,m=0)=>addQuad(b,p(l,y,dist),p(l,h,dist),p(r,h,dist),p(r,y,dist),color,m);
    visit(i,len,p,band);
  }
}
function roof(b,shape,h){
  for(const tri of ShapeUtils.triangulateShape(shape.map(v=>new Vector2(...v)),[])){
    b.pushTri(0,...tri.reverse().map(i=>[shape[i][0],h,shape[i][1]]),shadow);
  }
}

const shadow=0x212e40,stone=0xd9d8d1,glass=0x324862,silver=0x94a5ac;
export async function buildCentumPark({id,name,title,x,z,dem,top,plan,floors,entry},phase){
  const first=phase==='one',paired=plan.length===14;
  const tall=top>=157,rows=floors?floors-2:tall?48:38,deck=8;
  const peak=top-9;
  const b=createHeritageBuilder({emissive:[1,1,1],waterOpts:{rough:.29,metal:.24}});
  const beam=(a,c,r=.16,color=silver)=>addStrut(b,a,c,r,color);
  const box=(...args)=>addBox(b,...args);
  const uv=[],day=new PNG({width:512,height:512}),night=new PNG({width:512,height:512});
  const random=mulberry32(x);
  // The upper atlas margin holds beacons, lobby glazing and indirect light.
  for(let i=0;i<512*70;i++)night.data.set(i%512<256?[255,18,5,255]:[243,173,88,255],i*4);
  for(let v=54;v<69;v++)for(let u=0;u<512;u++){
    const i=(v*512+u)*4;
    day.data.set([170,169,160,255],i);
    night.data.set(u<256?[253,192,84,255]:[115,104,87,255],i);
  }
  function trim(band,l,r,y,h,d,gold=false){
    band(l,r,y,h,d,0xffffff,BUCKET.WATER);
    for(let j=0;j<4;j++)uv.push(gold?.25:.75,61/512);
  }
  for(let j=0;j<rows;j++)for(let k=0;k<128;k+=4){
    const active=random()<(.15),warm=random()<(.68);
    const light=warm?[244,203,144]:[178,218,241];
    for(let col=k;col<k+4;col++){
      const lit=active&&random()<(.58),tint=random()*19+j*.45;
      for(let u=0;u<4;u++)for(let v=0;v<9;v++){
        const i=((511-j*9-v)*512+col*4+u)*4;
        const frame=!u||v<2;
        day.data.set(frame?[207,209,207,255]:[99+tint,124+tint,144+tint,255],i);
        night.data.set(lit&&!frame?[...light.map(a=>a*(v>6?.97:.48)),255]:[3,7,11,255],i);
      }
    }
  }
  let column=0;
  const rise=(peak-deck)/rows;
  edges(b,plan,(i,len,p,band)=>{
    const bays=Math.max(2,Math.round(len/(paired?2.35:2)));
    band(0,1,-7,deck,0,shadow);
    for(let k=0;k<bays;k++){
      const l=k/bays,r=(k+1)/bays,lit=random()<(first?.24:.48);
      band(l,r,.4,6.9,.06,lit?(first?0x8c8274:0xbba78a):glass,lit?BUCKET.GLOW:0);
      band(l,r,3.45,3.62,.11,shadow);
      beam(p(l,0,.16),p(l,7,.16),.13);
    }
    band(0,1,7,deck,.15,stone);
    const entrance=i===(entry??(tall?3:5))||paired&&i===10;
    if(entrance){
      const a=.5-Math.min(.45,8/len),c=1-a;
      const at=t=>a+(c-a)*t;
      band(a,c,0,6.9,.32,shadow);
      for(let k=0;k<6;k++){
        const l=at(k/6),r=at((k+1)/6);
        if(k===2||k===3){
          band(l,r,.16,3.45,.47,glass);
          band(l+.018,r-.018,.32,3.27,.49,0x897d68,BUCKET.GLOW);
          const t=k===2?r-.024:l+.024;
          beam(p(t,1,.59),p(t,1.74,.59),.045,shadow);
        }
        band(l,r,.22,5.2,.38,0xa09373,BUCKET.GLOW);
        beam(p(l,0,.52),p(l,5.6,.52),.1);
        band(l,r,3.45,3.66,.55,shadow);
      }
      addQuad(b,p(a,5.6),p(c,5.6),p(c,5.6,3.8),p(a,5.6,3.8),silver);
      addQuad(b,p(a,5.45),p(a,5.45,3.8),p(c,5.45,3.8),p(c,5.45),shadow);
      band(a,c,5.42,5.83,3.8,silver);
      band(a,c,5.46,5.59,3.83,0xedc189,BUCKET.GLOW);
      for(let j=0;j<=6;j++){
        const s=at(j/6);
        beam(p(s,5.68),p(s,5.68,3.8),.12);
        if(j%2===0)beam(p(s,7.83,.19),p(s,5.7,3.55),.06);
      }
    }
    const l=column/128,r=(column+bays)/128,t=1-(rows*9-.5)/512;
    band(0,1,deck,peak,0,0xffffff,BUCKET.WATER);
    uv.push(l,1-.5/512,l,t,r,t,r,1-.5/512);
    column+=bays;

    beam(p(0,deck,.12),p(0,peak,.12),.32,stone);
    for(let j=0;j<=bays;j+=2){
      const a=j/bays;
      band(Math.max(0,a-.45/len),Math.min(1,a+.45/len),deck,peak,.09,stone);
    }
    for(let j=0;j<rows;j++){
      const y=deck+j*rise;
      band(0,1,y,y+1.03,.13,stone);
      band(0,1,y+1.33,y+1.44,.15,silver);
      if(j===rows-4||j===Math.floor(rows*.46)){
        band(0,1,y-.48,y+1.12,.19,stone);
        band(.32,.68,y-1.26,y+.2,.22,stone);
      }
    }
    if(first){
      // Recess long wings between full-height end piers.
      if(len>20){
        for(const s of [.08,.92]){
          const w=.57/len;
          band(s-w,s+w,deck,peak,.46,stone);
          for(const t of [s-w,s+w]){
            const d=t<s?.46:0;
            addQuad(b,p(t,deck,d),p(t,peak,d),p(t,peak,.46-d),p(t,deck,.46-d),silver);
          }
        }
      }
      const y=deck+Math.round(rows*.2)*rise;
      band(0,1,y-.93,y+.87,.24,stone);
      band(0,1,y-.93,y-.72,.27,silver);
      band(0,1,peak+3,peak+3.62,0,stone);
      band(0,1,peak+3.49,peak+3.62,.03,silver);
      addQuad(b,p(1,peak+3,-.17),p(1,peak+3.62,-.17),p(0,peak+3.62,-.17),p(0,peak+3,-.17),silver);
      addQuad(b,p(0,peak+3.62),p(0,peak+3.62,-.17),p(1,peak+3.62,-.17),p(1,peak+3.62),stone);
    }
    band(0,1,peak,peak+3,0,stone);
    band(0,1,peak+2.74,peak+3,.16,silver);
  });
  if(column>128)throw Error('Window atlas overflow');
  roof(b,plan,peak+3);
  if(first){
    const [a,c]=paired?[0,-3]:tall?[-3,16]:[10,15];
    const y=peak+3;
    box(a-2,a+2,y,y+1.4,c-2,c+2,silver);
    for(let i=-3;i<=3;i++){
      box(a-1.7,a+1.7,y+1.4,y+1.52,c+i*.48-.15,c+i*.48+.15,shadow);
    }
  }
  const r=tall?10:8;
  const centers=paired?[[-22,-4],[16,-4]]:[[0,0]];
  for(const [cx,cz] of centers){
    const disc=(y0,y1,r0,r1,hex)=>addPolyFrustum(b,{cx,cz,y0,y1,r0,r1,sides:32,hex,capBot:y0===top-1||y0===top-.39});
    disc(peak+3,peak+3.4,r,r,silver);
    disc(peak+3.4,top-.8,3.6,3.6,glass);
    for(let j=0;j<16;j++){
      const angle=j*Math.PI/8,a=cx+(r-1.25)*Math.cos(angle),c=cz+(r-1.25)*Math.sin(angle);
      beam([a,peak+3.4,c],[a,top-.8,c],.38,stone);
      if(j%4===0)box(a-.21,a+.21,top-.43,top,c-.24,c+.24,0xef3322,BUCKET.GLOW);
    }
    disc(top-1,first?top-.84:top-.62,r+.4,r+1,stone);
    const ring=Array.from({length:32},(_,j)=>[cx+(r+1)*Math.cos(j*Math.PI/16),cz+(r+1)*Math.sin(j*Math.PI/16)]);
    edges(b,ring,(i,len,p,band)=>trim(band,0,1,first?top-.84:top-.62,top-.39,0,true));
    disc(top-.39,top-.29,r+1,r+.8,silver);
    disc(top-.29,top-.18,r-1.65,r-1.65,shadow);
    disc(top-.18,top,r-2.6,r-2.9,silver);
    const inner=ring.map(([a,c])=>[cx+(a-cx)*3.65/(r+1),cz+(c-cz)*3.65/(r+1)]);
    edges(b,inner,(i,len,p,band)=>{
      if(i%2===0)trim(band,0,1,peak+3.58,top-1.1,0);
      band(0,1,top-1.83,top-1.56,.09,silver);
    });
  }
  const [rx,rz]=paired?[38,18]:first?(tall?[17,23]:[18,25]):[r+7,r+7];
  const far=[['f',0,-7,0,rx,rz,rx,rz,peak+10,8,paired?0:first?(tall?.16:-.54):.34,0xaeb6bc],
    ...centers.map(([a,c])=>['f',a,peak+3,c,r,r,r,r,6,12,0,stone])];
  await writeOffice({id,name,title,x,z,top,deck,gu:'부산 해운대구',dem,treeRadius:r+6,plan,
    coll:[{pts:plan,h:peak+3}],far,walls:[2,...centers.map(()=>10)],radius:first?(paired?54:tall?31:37):tall?26:21,b,uv,day,night,glassShadow:true,
    notes:`Original geometry by scripts/gen-centum-park-${phase}.mjs. Outline and height from OpenStreetMap contributors (ODbL). Upper screens, entrances, facade and lighting estimated. References in audit/regional-landmarks/centum-park-${phase}.md.`});
}
