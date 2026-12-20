// Close-up facial detail in the original Head bone's space. All dimensions
// below are millimetres relative to the measured eye line of the fitted rig.
// Sliders act on landmarks and surfaces together. They cannot change the
// ground contact, eye-level camera, reach, age or identity of a character.
import { BufferGeometry,Float32BufferAttribute,Mesh,MeshStandardMaterial,
  Color,DoubleSide,Group } from 'three';
import { weave } from './locks.mjs';

export const features=Object.freeze([
  ['jaw','턱 너비','Jaw width'],['chin','턱 길이','Chin length'],['malar','광대','Cheekbones'],
  ['fullness','볼살','Cheek fullness'],['brow','눈썹 높이','Brow height'],['arch','눈썹 곡선','Brow arch'],
  ['gap','눈 사이','Eye spacing'],['eye','눈 크기','Eye size'],['tilt','눈꼬리','Eye tilt'],
  ['fold','눈꺼풀','Lid crease'],['iris','홍채','Iris'],['bridge','콧대','Nose bridge'],
  ['tip','코끝','Nose tip'],['alar','콧볼','Nose width'],['mouth','입 너비','Mouth width'],
  ['lip','입술 두께','Lip fullness'],['smile','입꼬리','Mouth corners'],['flush','생기','Blush'],
  ['tint','입술색','Lip colour'],['liner','눈매','Eyeliner'],['freckles','주근깨','Freckles']
]);
export function checkSculpt(values) {
  if (!values || typeof values!=='object' || Array.isArray(values)) throw Error('Expected face adjustments');
  for(const [key,v] of Object.entries(values))
    if (!features.some(f=>f[0]===key) || !Number.isFinite(v) || v< -1 || v>1) throw Error('Invalid face adjustment '+key);
  return values;
}

const {PI,cos,sin,pow,sqrt,abs,exp,max,min}=Math;
const sat=x=>max(0,min(1,x)), mix=(a,b,t)=>a+t*(b-a);
const smooth=x=>sat(x)**2*(3-2*sat(x));
const bell=x=>exp(-x*x),spot=(x,y,a,b,w,h)=>bell((x-a)/w)*bell((y-b)/h);
const rgb=(c,d,k)=>c.map((v,i)=>mix(v,d[i],sat(k)));
const lit=(c,k)=>c.map(v=>sat(v*k));
const hex=c=>new Color(c).toArray();
const keyFrames=[
  // y, half width, front, central axis, back
  [-118,1,-4,-4,-4],[-116,13,6,-8,-15],[-110,27,11,-18,-36],
  [-99,42,13,-29,-74],[-83,55,12,-41,-111],[-69,64,10,-52,-133],
  [-51,70,9,-62,-154],[-31,76,9,-71,-169],[-11,78,9,-77,-178],
  [8,78,9,-78,-184],[23,77,11,-79,-187],[37,76,12,-80,-187],
  [56,75,9,-82,-182],[75,69,2,-85,-170],[91,54,-13,-85,-151],
  [105,33,-38,-85,-128],[111,1,-80,-85,-91]
];
function section(y) {
  let i=0;
  while(i<keyFrames.length-2 && y>keyFrames[i+1][0]) i++;
  const p=keyFrames[max(i-1,0)],a=keyFrames[i],b=keyFrames[i+1],q=keyFrames[min(i+2,keyFrames.length-1)];
  const d=b[0]-a[0],t=sat((y-a[0])/d);
  return a.slice(1).map((v,j)=>{
    const k=j+1;
    return mix(v,b[k],smooth(t))+t*(1-t)*d*((1-t)*(b[k]-p[k])/(b[0]-p[0])-t*(q[k]-v)/(q[0]-a[0]));
  });
}

function surface(root,name,roughness,metalness=0) {
  const pos=[],colour=[],idx=[];
  function grid(cols,rows,point,flip=false,wrap=false) {
    const base=pos.length/3,n=cols+Number(!wrap);
    for (let j=0;j<=rows;j++) for(let i=0;i<n;i++) {
      const [x,y,z,c]=point(i/cols,j/rows);
      pos.push(x*.001,y*.001,z*.001);
      colour.push(...c);
    }
    for (let j=0;j<rows;j++) for(let i=0;i<cols;i++) {
      const a=base+j*n+i,b=base+j*n+((i+1)%n);
      if (flip) idx.push(a,a+n,b,b,a+n,b+n);
      else idx.push(a,b,a+n,b,b+n,a+n);
    }
  }
  function finish() {
    if (!pos.length) return;
    const geometry=new BufferGeometry();
    geometry.setAttribute('position',new Float32BufferAttribute(pos,3));
    geometry.setAttribute('color',new Float32BufferAttribute(colour,3));
    geometry.setIndex(idx);
    geometry.computeVertexNormals();
    const material=new MeshStandardMaterial({vertexColors:true,roughness,metalness,side:DoubleSide});
    material.name=name;
    const mesh=new Mesh(geometry,material);
    mesh.name=name;
    mesh.castShadow=true;
    mesh.receiveShadow=true;
    root.add(mesh);
  }
  return {grid,finish};
}

export function faceRig(bind,values={},level='full') {
  const p=bind.profile,adultMale=p.body==='m',male=Number(adultMale),ultra=level==='ultra';
  const sliders=checkSculpt(values);
  const s=key=>sliders[key]??0;
  const root=new Group();
  root.name='portrait';
  root.position.fromArray(bind.eye);
  // The original hairline and the frames of glasses stay in rig space.
  const skin=surface(root,'skin',.55),lip=surface(root,'lips',.34),eye=surface(root,'eyes',.2);
  const hair=surface(root,'brows',.52),wet=surface(root,'waterline',.12);
  const tone=bind.skin;
  const brows=rgb(hex('#241912'),bind.hair,.42);
  const flesh=rgb(lit(tone,.67),hex('#b34648'),.52);
  const dark=rgb(hex('#200e11'),tone,.06);
  const baseIris=p.irisColor?hex(p.irisColor):hex('#523328');
  const size=(p.eyeSize??0)/2, gap=(p.eyeGap??0)/2, tilt=(p.eyeTilt??0)/2;
  const shape=(p.fs??1),nose=(p.ns??1);
  const jaw=5*male+7*s('jaw')+[0,0,-4,5,2][shape];
  const chin=7*s('chin')+[0,0,3,-2,-5][shape];
  const full=4*s('fullness')+[0,0,-1,1,3][shape];
  const cx=33.7+1.3*male+2.6*gap+3.2*s('gap');
  const rx=18.7-1.3*male+1.2*size+2.2*s('eye');
  const ht=7.4-.9*male+size+1.6*s('eye')+((p.face??1)%3-1)*.38;
  const corner=2.1+1.45*tilt+2.3*s('tilt')+(p.face===8?1:p.face===9?-1:0);
  const irisR=7.35+.52*(p.irisSize??0)+.91*s('iris');
  const noseW=12.9+1.5*male+2.4*s('alar');
  const mouthY=-69-1.7*male;
  const mouthW=23+1.3*male+4.4*s('mouth');
  const lipSize=1+.28*s('lip');
  const smile=2+(p.mouth===1?1:0)+4.8*s('smile');
  const lineY=u=>mouthY+smile*u*u-.63*bell(u/.22)+.52*bell((abs(u)-.35)/.24);
  const browY=u=>23+4*s('brow')-.6*male+(5+3*s('arch'))*bell((u-.64)/.37)-5*pow(u,4);
  function dims(y) {
    const [w,front,mid,back]=section(y);
    return [w+jaw*bell((y+76)/32)+s('malar')*4*bell((y+24)/19)+1.9*male,
      front,mid,back];
  }
  function relief(x,y) {
    x=abs(x);
    const brow=spot(x,y,cx,18,26,12);
    const socket=spot(x,y,cx,2,19,11);
    const cheek=spot(x,y,41,-26,30,27);
    const bridge=bell(x/(8.9+male+3*s('bridge')))*bell((y+18)/34);
    const tip=spot(x,y,0,-40,10+1.2*male,10);
    const wing=spot(x,y,noseW,-44,5.7,6.4);
    const groove=spot(x,y,noseW*.69,-48,3.4,2.3);
    const ridge=spot(x,y,0,-47,4.5,6);
    const philtrum=spot(x,y,4,-57,2.1,7.2);
    const lipBed=spot(x,y,0,mouthY,23,13);
    return (4+male)*brow-5.4*socket+(4.2+full)*cheek
      +(12.4+nose*1.8+4*s('bridge'))*bridge+(11.2+nose*1.6+4*s('tip'))*tip
      +8*wing-4*groove+6*ridge+1.65*philtrum+4.6*lipBed
      -2.1*spot(x,y,0,mouthY-13,16,4.7)+2.2*spot(x,y,0,-98,15,9)
      -1.4*spot(x,y,mouthW,mouthY+smile,3.8,5.2);
  }
  function front(x,y,d=dims(y)) {
    const [w,f,m]=d;
    return m+(f-m)*pow(max(.0001,1-(x/w)**2),.36)+relief(x,y);
  }
  const yOf=y=>y-chin*smooth((-y-67)/51);
  function colour(x,y) {
    const X=abs(x);
    const shade=.19*spot(X,y,cx,4,25,13)+.05*spot(X,y,cx,-11,22,6)
      +.16*spot(X,y,noseW,-47,9,4.2)+.3*spot(X,y,6,-50,8,3)
      +.1*spot(X,y,mouthW,mouthY+smile,5,6)+.085*spot(X,y,0,mouthY-11,19,4)
      +.14*spot(X,y,52,19,21,31);
    const blush=spot(X,y,45,-23,23,15)*(.22-.07*male+s('flush')*.15+(p.cheek??0)*.02)
      +.12*spot(X,y,0,-42,14,8)+.18*spot(X,y,cx,6,25,9);
    let c=rgb(tone,hex('#ed7773'),blush);
    c=rgb(c,hex('#70352f'),shade);
    return lit(c,1+.009*sin(37*x+19*y)*sin(41*y));
  }
  // Dense cheek, nose, orbit and lip loops. Fewer samples on the skull.
  const height=ultra?160:104, sides=ultra?200:128;
  let lastY,d;
  skin.grid(sides,height,(u,v)=>{
    const y=mix(-118,111,v);
    if (y!==lastY) { d=dims(y); lastY=y; }
    const a=PI*(u*2-1),t=a*.60+.40*a*a*a/(PI**2),cs=cos(t),x=sin(t)*d[0];
    const z=cs>0?front(x,y,d):mix(d[2],d[3],-cs);
    return [x,yOf(y),z,cs>0?colour(x,y):lit(tone,.9)];
  },false,true);
  // The jaw meets a continuous neck under the original collar.
  skin.grid(64,26,(u,v)=>{
    const a=(2*u-1)*PI,r=34+4*male+10*pow(1-v,4)+1.6*bell((v-.51)/.21);
    const x=sin(a)*r,y=mix(-185,-61,v),z=-98+cos(a)*(r+3)+6*(1-v);
    return [x,y,z,lit(tone,.84-.16*bell((v-.69)/.24))];
  },false,true);
  for(const sign of [-1,1]) {
    // Ear helix and antihelix. Keep earrings on the source head bone.
    for(const inner of [false,true]) skin.grid(36,12,(u,v)=>{
      const a=2*PI*u,b=2*PI*v;
      const Y=cos(a),Z=sin(a),k=(inner?.52:1);
      const R=inner?3.6:5.7;
      const x=76+Y*3.7+(inner?0:2)+cos(b)*R;
      const y=-21+Y*(28*k+sin(b)*R);
      const z=-77+Z*(12*k+sin(b)*R)-Y*5;
      return [sign*x,y,z,rgb(tone,flesh,inner?.34:.15)];
    },sign<0,true);
    // Nostrils follow the alar wing even as the nose width changes.
    skin.grid(24,5,(u,v)=>{
      const a=PI*2*u, r=.01+.99*v;
      const X=noseW*.68+cos(a)*3.05*r, y=-48.2+sin(a)*1.62*r+cos(a)*.62*r;
      return [sign*X,y,front(X,y)+.68,rgb(dark,colour(X,y),.8*pow(r,2.5))];
    },sign>0,true);
  }
  // The eyelid, sclera and iris use a single parametric aperture. This
  // avoids the original eye crossing the cheek in oblique close-ups.
  for (const sign of [-1,1]) {
    function edges(t) {
      const w=pow(max(0,1-t*t),.68),base=corner*t+1.3*bell((t+.85)/.34);
      const hi=base+ht*w*(1.04-.22*t);
      const lo=base-ht*w*(.67+.17*t);
      return [lo,hi];
    }
    function cornea(t,y) {
      const x=cx+rx*t;
      const lift=(1-t*t)*max(0,1-(y/16)**2);
      return front(x,y)+.72+4.75*lift;
    }
    function iris(x,y) {
      const dx=x-cx+sign*.05+.55,dy=y-.68;
      const angle=Math.atan2(dy,dx),r=Math.hypot(dx,dy)/irisR;
      const grain=.24*sin(54*angle+r*4)+.17*cos(angle*73+r*7)+.14*sin(angle*111);
      const w=rgb(hex('#fff3eb'),hex('#d38883'),.47*pow(abs((x-cx)/rx),3));
      let c=lit(baseIris,max(.38,1.28-.80*dy/irisR+grain));
      c=rgb(c,hex('#8c4f23'),.40*bell((r-.6)/.15));
      c=rgb(c,hex('#1b110e'),smooth((r-.83)/.16));
      c=rgb(c,w,smooth((r-1.02)/.046));
      c=rgb(c,hex('#120e0d'),smooth((.54-r)/.08));
      c=lit(c,1-.41*smooth((y-2)/4));
      const sparkle=spot(dx,dy,-sign*2.33,2.9,1.14,1.1)+.74*spot(dx,dy,sign*2.1,-1.6,.48,.51);
      return rgb(c,[1,.976,.94],min(1,sparkle*1.35));
    }
    eye.grid(ultra?112:72,ultra?40:26,(u,v)=>{
      const t=(2*u-1)*.999,x=cx+rx*t,[lo,hi]=edges(t),y=mix(lo,hi,v);
      let c=iris(x,y);
      c=lit(c,1-.45*pow(v,5)-.14*pow(1-v,8));
      return [sign*x,y,cornea(t,y),c];
    },sign<0);
    for (const upper of [false,true]) {
      const direction=upper?1:-1;
      const k=s('fold'),line=(upper?1.18:.42)*(1+.6*s('liner'))*(1-.27*male);
      const row=(t,v)=>{
        const x=cx+rx*t,edge=edges(t)[+upper],outside=direction*(5.5+(upper?k*2:0))*v;
        const y=edge+outside;
        const z=front(x,y)+(cornea(t,edge)-front(x,edge))*(1-smooth(v))
          +1.25*bell((v-.28)/.36)*(1-t*t)+.13;
        return [x,y,z,edge];
      };
      skin.grid(56,10,(u,v)=>{
        const t=u*2-1,[x,y,z]=row(t,v);
        const ink=upper?bell((v-.64)/.115)*(.25+k*.16):.1*bell((v-.15)/.14);
        const c=rgb(colour(x,y),flesh,.26*(1-v)*(1-t*t));
        return [sign*x,y,z,rgb(c,brows,ink*bell(t/.87))];
      },sign*direction<0);
      hair.grid(64,3,(u,v)=>{
        const t=u*2-1,[x,y,z]=row(t,0);
        const w=(.18+.92*sqrt(1-t*t))*(1+.35*t)*line;
        const col=upper?lit(brows,.48):rgb(flesh,brows,.46);
        return [sign*x,y+direction*w*(v-.24),z+.46,col];
      },sign*direction<0);
      if (!upper) wet.grid(48,2,(u,v)=>{
        const [x,y,z]=row(u*2-1,0);
        return [sign*x,y+.33*v,z+.64,rgb(tone,hex('#fff7ee'),.52)];
      },sign<0);
      const n=upper?(ultra?53:29):(ultra?24:12);
      for (let i=0;i<n;i++) {
        const t=-.68+1.66*i/n;
        const [x,y,z]=row(t,0);
        const length=(upper?4.5:1.83)*(1-.31*male)*(.8+.16*cos(i*15)+.34*t);
        hair.grid(1,3,(u,v)=>[sign*(x+v*length*(.34+.35*t)+(u-.5)*(.39-.32*v)),
          y+direction*v*v*length*.67,z+.38+length*v*.89,lit(brows,.55+.68*v)],sign*direction<0);
      }
    }
    const n=ultra?90:53;
    // Each brow follows the brow ridge. A low-density underlayer supports
    // tapered individual strands so they read from a distance too.
    function brow(u,v) {
      const x=cx-22+u*45,thick=3.8+male+((p.brow??1)===2?.65:0);
      const y=browY(u)+(v-.5)*thick*(1.55-.67*u)*smooth((1-u)*5);
      return [x,y,front(x,y)+.64];
    }
    hair.grid(40,4,(u,v)=>{
      const [x,y,z]=brow(u,v);
      return [x*sign,y,z,rgb(colour(x,y),brows,(.88-.22*abs(2*v-1))*smooth(u*7))];
    },sign<0);
    for(let i=0;i<n;i++) {
      const t=i/n,h=.9+.1*cos(i*16);
      hair.grid(1,4,(u,v)=>{
        const k=min(1,t+v*(.041+t*.065)),[x,y,z]=brow(k,h*v);
        return [sign*(x+(u-.5)*(.8-.7*v)),y+sin(i*8)*.63,z+.52,lit(brows,.83+sin(i*28)*.25)];
      },sign<0);
    }
  }
  for (const upper of [true,false]) {
    const k=upper?1:-1;
    const base=rgb(lit(tone,.7),hex('#bd484c'),.74-.24*male+.24*s('tint'));
    lip.grid(76,13,(u,v)=>{
      const t=u*2-1,x=t*mouthW;
      const h=(upper?5.3+1.3*bell((abs(t)-.31)/.23)-1.4*bell(t/.18):6.6);
      const y=lineY(t)+k*lipSize*(.12+h*v)*pow(max(0,1-t*t),.71);
      const z=front(x,y)+.32+(1-t*t)*((1-v)*1.24+(upper?2.6:3.2)*sin(PI*v));
      let c=rgb(base,dark,upper?.15:.02);
      c=lit(c,1+.035*sin(113*t)+.14*bell((v-.4)/.24));
      c=rgb(c,dark,.55*pow(1-v,4));
      c=rgb(c,colour(x,y),.74*pow(v,6));
      return [x,yOf(y),z,c];
    },k<0);
  }
  lip.grid(72,2,(u,v)=>{
    const t=u*2-1,x=t*mouthW,y=lineY(t)+(v-.5)*(.48+.66*(1-t*t));
    return [x,yOf(y),front(x,y)+.63+1.44*(1-t*t),dark];
  });
  for(let i=0;i<Math.round(max(0,s('freckles'))*84);i++) {
    const x=sin(i*97.18+1)*58,y=-21+sin(i*23.4)*9;
    skin.grid(7,1,(u,v)=>{
      const a=u*2*PI,r=(.15+v)*(.52+.21*cos(i*44)),xx=x+r*cos(a),yy=y+r*sin(a);
      return [xx,yy,front(xx,yy)+.26,rgb(colour(xx,yy),brows,.29-.15*v)];
    },true,true);
  }
  for (const part of [skin,lip,eye,hair,wet]) part.finish();
  return root;
}

// Use the game rig only where the dressing room provided measured
// anchors. Unrecognised heads keep their original face and animation.
export function fitPortrait(model,values={},level='full') {
  const {profile:p,fittings:{pieces,eyes,face,head}}=model;
  if (!eyes || !head || !['m-suit-head','f-suit-head'].includes(p.head)) return;
  const selected=pieces.filter(piece=>piece.sl==='head' && piece.m.visible);
  const is=(piece,re)=>piece.src.some(m=>re.test(m.name));
  const skin=selected.find(t=>is(t,/skin/i));
  const hair=selected.find(t=>is(t,/hair/i));
  if (!skin || !hair) return;
  const bind={
    profile:p,eye:eyes.l.clone().lerp(eyes.r,.5).toArray(),
    skin:skin.m.material.color.toArray(),hair:hair.m.material.color.toArray()
  };
  const mesh=faceRig(bind,values,level);
  for(const t of selected) {
    if (is(t,/hair/i)) weave(t.m,level);
    else t.m.visible=false;
  }
  if (face) face.visible=false;
  head.add(mesh);
  model.obj.updateMatrixWorld(true);
  return {bind,mesh};
}
