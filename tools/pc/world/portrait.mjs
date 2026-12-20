// Close-up facial detail in the original Head bone's space. All dimensions
// below are millimetres relative to the measured eye line of the fitted rig.
// Sliders act on landmarks and surfaces together. They cannot change the
// ground contact, eye-level camera, reach, age or identity of a character.
import { BufferGeometry,Float32BufferAttribute,Mesh,MeshStandardMaterial,
  Color,DoubleSide,Group } from 'three';
import { neckline } from './collar.mjs';
import { weave,comb } from './locks.mjs';
import { motionTargets } from './expression.mjs';

export const features=Object.freeze([
  ['jaw','턱 너비','Jaw width'],['chin','턱 길이','Chin length'],['malar','광대','Cheekbones'],
  ['fullness','볼살','Cheek fullness'],['jawAngle','턱선 각도','Jaw angle'],['chinDepth','턱끝 돌출','Chin profile'],
  ['brow','눈썹 높이','Brow height'],['arch','눈썹 곡선','Brow arch'],['browWeight','눈썹 두께','Brow thickness'],
  ['gap','눈 사이','Eye spacing'],['eye','눈 크기','Eye size'],['tilt','눈꼬리','Eye tilt'],
  ['fold','눈꺼풀','Lid crease'],['underEye','눈 밑 볼륨','Lower lid'],['iris','홍채 크기','Iris size'],
  ['irisShade','홍채 색조','Iris tone'],
  ['bridge','콧대','Nose bridge'],['tip','코끝','Nose tip'],['alar','콧볼','Nose width'],
  ['noseLength','코 길이','Nose length'],['noseAngle','코끝 각도','Tip angle'],
  ['mouth','입 너비','Mouth width'],['lip','입술 두께','Lip fullness'],['smile','입꼬리','Mouth corners'],
  ['lipRatio','윗입술과 아랫입술','Lip balance'],['cupid','입술 산','Cupid’s bow'],
  ['flush','생기','Blush'],['tint','입술색','Lip colour'],['liner','눈매','Eyeliner'],
  ['freckles','주근깨','Freckles'],['warmth','피부 색조','Undertone'],['contour','음영','Contour']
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

function surface(root,animation,name,roughness,metalness=0) {
  const pos=[],colour=[],idx=[],arcs=new Map();
  function grid(cols,rows,point,flip=false,wrap=false,samples) {
    const base=pos.length/3,n=cols+Number(!wrap);
    for (let j=0;j<=rows;j++) for(let i=0;i<n;i++) {
      const [x,y,z,c]=point(i/cols,j/rows);
      pos.push(x*.001,y*.001,z*.001);
      colour.push(...c);
    }
    if (animation && samples) for (const [key,value] of Object.entries(samples)) {
      const xyz=[];
      for (let j=0;j<=rows;j++) for(let i=0;i<n;i++) {
        const [x,y,z]=point(i/cols,j/rows,value);
        xyz.push(x*.001,y*.001,z*.001);
      }
      if (!arcs.has(key)) arcs.set(key,[]);
      arcs.get(key).push({start:base*3,xyz});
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
    if (animation) motionTargets(geometry,name,arcs,animation.centre,animation.mouth);
    if (name==='skin') neckline(geometry);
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

export function faceRig(bind,values={},level='full',live=false) {
  const p=bind.profile,adultMale=p.body==='m',male=Number(adultMale),ultra=level==='ultra';
  const sliders=checkSculpt(values);
  const s=key=>sliders[key]??0;
  const root=new Group();
  root.name='portrait';
  root.position.fromArray(bind.eye);
  // The original hairline and the frames of glasses stay in rig space.
  const motion=live && level!=='draft' ? {} : null;
  const skin=surface(root,motion,'skin',.55),lip=surface(root,motion,'lips',.34),eye=surface(root,motion,'eyes',.2);
  const hair=surface(root,motion,'brows',.72),wet=surface(root,motion,'waterline',.24);
  const fringe=surface(root,null,'hairline',.56);
  const jewel=surface(root,null,'earrings',.23,.75);
  const tone=bind.skin;
  const undertone=rgb(tone,hex(s('warmth')<0?'#d499a4':'#e9a256'),abs(s('warmth'))*.29);
  const brows=rgb(hex('#241912'),bind.hair,.42);
  const flesh=rgb(lit(tone,.67),hex('#b34648'),.52);
  const dark=rgb(hex('#200e11'),tone,.06);
  const baseIris=rgb(p.irisColor?hex(p.irisColor):hex('#523328'),
    hex(s('irisShade')<0?'#354555':'#9a7340'),abs(s('irisShade'))*.94);
  const size=(p.eyeSize??0)/2, gap=(p.eyeGap??0)/2, tilt=(p.eyeTilt??0)/2;
  const shape=(p.fs??1),nose=(p.ns??1);
  const jaw=6*male-1+9*s('jaw')+[0,0,-4,5,2][shape];
  const chin=9*s('chin')+[0,0,3,-2,-5][shape]-4.8+3.1*male;
  const full=5*s('fullness')+[0,0,-1,1,3][shape];
  const cx=32+1.2*male+2.5*gap+3.0*s('gap');
  const rx=17.1-.8*male+1.25*size+2.15*s('eye');
  const ht=6.48-.8*male+.8*size+1.38*s('eye')+((p.face??1)%3-1)*.38;
  const corner=1.5+1.45*tilt+2.3*s('tilt')+(p.face===8?1:p.face===9?-1:0);
  const irisR=6.86+.43*(p.irisSize??0)+.91*s('iris');
  const length=4.2*s('noseLength'),turn=2.6*s('noseAngle');
  const noseW=12.9+1.5*male+2.4*s('alar');
  const mouthY=-69.5-1.7*male-.25*length;
  const mouthW=23.25+1.3*male+4.4*s('mouth');
  if (motion) Object.assign(motion,{centre:cx,mouth:mouthW});
  const lids={LidHalf:.5,Blink:1};
  const lipSize=1.22+.32*s('lip');
  const smile=.95+[0,.75,1.76,-.5,-1.2,1.1,.35,2,-1.9,-1][p.mouth??1]+4.4*s('smile');
  const lineY=u=>mouthY+smile*u*u-(.57+.33*s('cupid'))*bell(u/.22)+.55*bell((abs(u)-.35)/.24)
    +.31*u-.58*bell((abs(u)-.79)/.17);
  const browY=u=>19.7+4*s('brow')-1.3*male+(4.1+3*s('arch')+
    [0,0,-1.2,2.2,1.3,-.8][p.brow??1])*bell((u-.63)/.38)-4.4*pow(u,4);
  function dims(y) {
    const [w,front,mid,back]=section(y);
    const angle=s('jawAngle')*(3.7*bell((y+65)/22)-3.1*bell((y+96)/15));
    return [w+jaw*bell((y+76)/32)+s('malar')*4*bell((y+24)/19)+1.9*male+angle,
      front,mid,back];
  }
  function relief(x,y) {
    x=abs(x);
    const brow=spot(x,y,cx,16,29,12);
    const socket=spot(x,y,cx,2,20,14);
    const cheek=spot(x,y,41,-26,30,27);
    const yn=y+length;
    const bridge=bell(x/(11.6+male+2.75*s('bridge')+3.6*bell(y/12)))*bell((y+18+.53*length)/(31+.47*length));
    const tip=spot(x,yn,0,-39+turn,10.7+1.2*male,10.4);
    const wing=spot(x,yn,noseW-.45,-44,6.5,7.1);
    const groove=spot(x,yn,noseW*.69,-48+.4*turn,4.2,2.8);
    const ridge=spot(x,yn,0,-47+.67*turn,5.3,6.9);
    const philtrum=spot(x,y,4.1,-58-.63*length,3.2,7.2-.24*length);
    const lipBed=spot(x,y,0,mouthY,23,13);
    // Round the lower orbital rim into the cheek, preserving the shallow
    // valley from the inner canthus to the side of the nose.
    const orbit=spot(x,y,cx,-10,16,6);
    const hollow=spot(x,y,cx-9,-11-.47*(x-cx+9),13,3.6);
    return (3.8+male)*brow-4.38*socket+(5.56+full)*cheek
      +(1.01+.39*s('underEye'))*orbit-.84*hollow
      +(9.3+nose*1.74+4*s('bridge'))*bridge+(11.6+nose*1.6+4*s('tip'))*tip
      +6.52*wing-1.69*groove+5.8*ridge+1.16*philtrum+5.18*lipBed
      -2.03*spot(x,y,0,mouthY-13,15,5.4)+(2.8+4.45*s('chinDepth'))*spot(x,y,0,-99,22,15)
      -1.34*spot(x,yn,noseW+5.4-(yn+44)*.45,-52,4.6,16)
      -1.93*spot(x,y,mouthW,mouthY+smile,4.2,4.2);
  }
  function front(x,y,d=dims(y)) {
    const [w,f,m]=d;
    return m+(f-m)*pow(max(.0001,1-(x/w)**2),.36)+relief(x,y);
  }
  const yOf=y=>y-chin*smooth((-y-67)/51);
  function colour(x,y) {
    const X=abs(x),yn=y+length;
    const shade=.34*spot(X,y,cx,6,22,11)+.097*spot(X,y,cx-4,-9,19,7.1)
      +.16*spot(X,yn,noseW,-47,9,4.2)+.26*spot(X,yn,6,-50,8,3.4)
      +.1*spot(X,y,mouthW,mouthY+smile,5,6)+.085*spot(X,y,0,mouthY-11,19,4)
      +.16*spot(X,y,52,19,21,31)+.17*spot(X,y,58,-59,21,38)+.26*smooth((y-45)/40);
    const blush=spot(X,y,43,-22,26,17)*(.35-.14*male+s('flush')*.31+(p.cheek??0)*.02)
      +.23*spot(X,yn,0,-42,14,8)+.23*spot(X,y,cx,6,24,9)
      +.08*spot(X,y,19,-25,15,13)+.11*spot(X,y,13,mouthY,22,10);
    const temples=.08*spot(X,y,52,-24,22,61)+.08*spot(X,y,19,-5,15,10);
    let c=rgb(rgb(rgb(tone,undertone,smooth((y+120)/42)),hex('#a46d62'),temples),hex('#dc6c78'),blush);
    c=rgb(c,hex('#70352f'),shade);
    if (p.bd===1 || p.bd===4) {
      const beard=spot(X,y,3,-96,50,21)+spot(X,y,13,-60,13,5)
        +spot(X,y,56,-67,15,30)+spot(X,y,69,-32,8,27);
      c=rgb(c,brows,beard*(p.bd===1?.31:.65)*(.86+.14*sin(x*71+13*y)));
    }
    const contour=.22*spot(X,y,11,-23,6,18)+.15*spot(X,y,59,-55,16,22)
      +.17*spot(X,yn,noseW+4,-43,3.4,6)+.1*spot(X,y,15,6,8,11);
    const high=.18*spot(X,y,0,-24,4,16)+.27*spot(X,yn,0,-39+turn,5,3.4)
      +.11*spot(X,y,38,-17,18,5)+.088*spot(X,y,18,22,12,24)+.09*spot(X,y,0,-95,18,8);
    c=rgb(rgb(c,hex('#854843'),contour*(1+.92*s('contour'))),hex('#ffeadc'),high*(1+.77*s('contour')));
    return lit(c,1+.012*sin(37*x+19*y)*sin(41*y)+.007*sin(9*x+27*y)
      +.012*sin(x*.37+y*.12)*sin(.71*y+.49*x));
  }
  // Dense cheek, nose, orbit and lip loops. Fewer samples on the skull.
  const height=ultra?160:level==='draft'?60:112, sides=ultra?200:level==='draft'?72:144;
  let lastY,d;
  skin.grid(sides,height,(u,v)=>{
    const y=mix(-118,111,v);
    if (y!==lastY) { d=dims(y); lastY=y; }
    const a=PI*(u*2-1),t=a*.47+.53*a*a*a/(PI**2),cs=cos(t),x=sin(t)*d[0];
    const z=cs>0?front(x,y,d):mix(d[2],d[3],-cs);
    return [x,yOf(y),z,cs>0?colour(x,y):lit(tone,.9)];
  },false,true);
  // The jaw meets a continuous neck under the original collar.
  skin.grid(80,32,(u,v)=>{
    const a=(2*u-1)*PI,y=mix(-185,-61,v);
    const tendon=bell((abs(a)-(.3+.94*v))/.16)*bell((v-.36)/.32);
    const r=34+4*male+1.65*tendon+2.2*bell((v-.7)/.25);
    const flare=12*pow(1-v,3);
    const x=sin(a)*(r+flare),z=-98+cos(a)*(r+3+flare*.21)+6*(1-v);
    return [x,y,z,lit(tone,1-.37*bell((v-.72)/.27)-.055*tendon)];
  },false,true);
  for(const sign of [-1,1]) {
    // The ear, its lobe and pin share head coordinates. The hoop hangs
    // from the pin even on a profile whose original head was wider.
    skin.grid(40,20,(u,v)=>{
      const a=2*PI*u,b=PI*(v-.5);
      return [sign*(74+4*sin(b)+9*cos(a)*cos(b)),-24+28*sin(b),-78+14*sin(a)*cos(b),
        rgb(tone,flesh,.2+.2*bell((v-.54)/.24))];
    },sign>0,true);
    if (bind.ear) {
      const [kind,col]=bind.ear,c=hex(col);
      const hoop=kind==='hoops',r=hoop?2.4:3.7;
      jewel.grid(26,14,(u,v)=>{
        const a=2*PI*u,b=PI*(v-.5);
        return [sign*(78+r*cos(b)*cos(a)),-42+r*sin(b),-65+r*cos(b)*sin(a),lit(c,.88+.12*sin(b))];
      },sign>0,true);
      if (hoop) jewel.grid(60,10,(u,v)=>{
        const a=2*PI*u,b=2*PI*v,R=11.4+1.25*cos(b);
        return [sign*(78+.32*sin(a)*R+1.25*sin(b)),-53+cos(a)*R,-65+sin(a)*R,lit(c,.91+.09*cos(a))];
      },sign>0,true);
    }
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
    skin.grid(32,8,(u,v)=>{
      const a=PI*2*u, r=.01+.99*v;
      const X=noseW*.68+cos(a)*3.44*r, y=-48.2-length+.4*turn+
        sin(a)*(1.84+.13*turn+.29*cos(a))*r+cos(a)*.62*r;
      const rim=rgb(flesh,colour(X,y),.17+.74*smooth((r-.73)/.27));
      return [sign*X,y,front(X,y)+.49+.22*r,rgb(dark,rim,.08+.92*smooth((r-.22)/.78))];
    },sign>0,true);
  }
  // The eyelid, sclera and iris use a single parametric aperture. This
  // avoids the original eye crossing the cheek in oblique close-ups.
  for (const sign of [-1,1]) {
    function edges(t) {
      const w=pow(max(0,1-t*t),.83),base=corner*t+.66*bell((t+.79)/.17)-.22*bell((t+.56)/.18);
      const hi=base+ht*w*(1.05-.19*t);
      const lo=base-ht*w*(.74+.18*t);
      return [lo,hi];
    }
    function cornea(t,y) {
      const x=cx+rx*t;
      const lift=(1-t*t)*max(0,1-(y/16)**2);
      return front(x,y)+.21+.25*smooth((1-abs(t))/.19)+2.36*lift;
    }
    function iris(x,y) {
      const dx=x-cx+.9,dy=y-.66;
      const angle=Math.atan2(dy,dx),r=Math.hypot(dx,dy)/irisR;
      const grain=.24*sin(54*angle+r*4)+.17*cos(angle*73+r*7)+.14*sin(angle*111);
      const t=(x-cx)/rx;
      const w=rgb(hex('#e4e0de'),hex('#bc7576'),.83*pow(abs(t),3));
      let c=lit(baseIris,max(.28,1.18-.83*dy/irisR+grain));
      c=rgb(c,hex('#a86030'),.31*bell((r-.56-.031*sin(16*angle))/.12));
      c=rgb(c,hex('#1b1313'),smooth((r-.78)/.19));
      c=rgb(c,w,smooth((r-.97)/.10));
      c=rgb(c,hex('#100e0f'),smooth((.52-r)/.076));
      c=rgb(c,hex('#af5e59'),.85*smooth((-t-.77)/.2));
      c=lit(c,1-.43*smooth((y-1.1)/4));
      const sparkle=spot(dx,dy,-sign*2.18,2.63,1.13,1.12)+.52*spot(dx,dy,sign*2.6,-1.58,.61,.57);
      c=rgb(c,hex('#d6e6fa'),.085*spot(dx,dy,-sign*2.64,2.85,3.6,1.47));
      return rgb(c,[1,.976,.94],min(1,sparkle*1.64));
    }
    eye.grid(ultra?112:72,ultra?40:26,(u,v,look=0)=>{
      const t=(2*u-1)*.999,x=cx+rx*t,[lo,hi]=edges(t),y=mix(lo,hi,v);
      let c=iris(x,y);
      c=lit(c,1-.45*pow(v,5)-.14*pow(1-v,8));
      // Slide the pupil along the corneal surface, fixed at the canthi.
      const tx=t+sign*look*2.72/rx*smooth((1-abs(t))/.52);
      const [a,b]=edges(tx),gy=mix(a,b,v);
      return [sign*(cx+rx*tx),gy,cornea(tx,gy),c];
    },sign<0,false,{Look:1});
    for (const upper of [false,true]) {
      const direction=upper?1:-1;
      const k=s('fold'),line=(upper?1.15:.31)*(1+.6*s('liner'))*(1-.32*male);
      const row=(t,v,blink=0)=>{
        const x=cx+rx*t,taper=1-t*t,[a,b]=edges(t),edge=upper?b:a;
        const travel=blink*(mix(a,b,.172)-edge);
        const outer=direction*(upper?12.4+k*2:13.2)*(.4+.6*sqrt(taper));
        const xx=x+5*t*v*v;
        const y=edge+outer*v+travel*(1-v);
        // Each lid covers the globe until the orbital rim. Keep the wet
        // margin slightly proud of the cornea at intermediate samples.
        const factor=1-smooth(max(0,direction*(y-edge)/abs(outer)));
        // Broad transition into the cheek. Match the derivative of the
        // cheek at the rim so a raking key light cannot draw a sharp arc.
        const rim=1-smooth((v-.41)/.53);
        const z=front(xx,y)+((cornea(t,y)-front(x,y))*factor
          +(upper?.89:.39+.56*s('underEye'))*bell((v-.19)/.26)*taper
          +.16+blink*.35*factor)*rim-.033*smooth((v-.75)/.25);
        return [xx,y,z,edge];
      };
      skin.grid(82,20,(u,v,blink)=>{
        const t=u*2-1,[x,y,z]=row(t,v,blink);
        const ink=upper?bell((v-.32-.031*t)/.094)*(.37+k*.21):
          (.117+.056*s('underEye'))*bell((v-.34)/.13)+.062*bell((v-.03)/.11);
        const soft=upper?.23*bell((v-.26)/.33):.16*bell((v-.09)/.31);
        let c=rgb(colour(x,y),flesh,(.36*(1-v)**3+soft)*(1-t*t));
        if (!upper) c=rgb(c,hex('#ffe2bf'),.19*bell((v-.18)/.082)*bell(t/.63));
        return [sign*x,y,z,rgb(c,brows,ink*bell(t/.87))];
      },sign*direction<0,false,lids);
      hair.grid(72,3,(u,v,blink)=>{
        const t=u*2-1,[x,y,z]=row(t,0,blink);
        const w=(.18+1.09*sqrt(1-t*t))*(1+.4*t)*line*(upper?1:.55);
        const col=upper?lit(brows,.42):rgb(flesh,brows,.33);
        return [sign*x,y+direction*w*(v-.24),z+.46,col];
      },sign*direction<0,false,lids);
      if (!upper) wet.grid(72,2,(u,v,blink)=>{
        const [x,y,z]=row(u*2-1,0,blink);
        return [sign*x,y+.28*v,z+.75,rgb(flesh,hex('#fff7ee'),.38)];
      },sign<0,false,lids);
      const n=upper?(ultra?60:44):(ultra?19:9);
      for (let i=0;i<n;i++) {
        const t=-.68+1.66*i/n;
        const length=(upper?4.5:1.83)*(1-.31*male)*(.8+.16*cos(i*15)+.34*t);
        hair.grid(1,3,(u,v,blink=0)=>{
          const [x,y,z]=row(t,0,blink);
          return [sign*(x+v*length*(.34+.35*t)+(u-.5)*(.39-.32*v)),
            y+direction*v*length*(.67*v-(upper?.97:.18)*blink),
            z+.38+length*v*(.89+.09*blink),lit(brows,.55+.68*v)];
        },sign*direction<0,false,lids);
      }
    }
    const n=ultra?110:84;
    // Each brow follows the brow ridge. A low-density underlayer supports
    // tapered individual strands so they read from a distance too.
    function brow(u,v) {
      const x=cx-22+u*45,thick=3.32+1.15*male+1.48*s('browWeight')+((p.brow??1)===2?.65:0);
      const y=browY(u)+(v-.5)*thick*(1.55-.67*u)*smooth((1-u)*5)*(.73+.27*smooth(u*5));
      return [x,y,front(x,y)+.64];
    }
    hair.grid(40,4,(u,v)=>{
      const [x,y,z]=brow(u,v);
      return [x*sign,y,z,rgb(colour(x,y),brows,(.90-.32*abs(2*v-1)**2)*smooth((u+.015)*5.7))];
    },sign<0);
    for(let i=0;i<n;i++) {
      const t=i/n,h=.85+.14*cos(i*16);
      hair.grid(1,4,(u,v)=>{
        const k=min(1,t+v*(.018+t*.11+.017*cos(i*9.51))),[x,y,z]=brow(k,h*v);
        const w=(.33-.29*v)*smooth((t+.025)*7);
        const strand=lit(brows,.84+sin(i*28)*.24);
        const c=rgb(colour(x,y),strand,(.86+.10*sin(i*19))*smooth((t+.09)*5));
        return [sign*(x+(u-.5)*w),y+sin(i*8)*.29,z+.39,c];
      },sign<0);
    }
  }
  for (const upper of [true,false]) {
    const k=upper?1:-1;
    const base=rgb(lit(tone,.63),hex('#ce344b'),.72-.26*male+.26*s('tint'));
    lip.grid(84,18,(u,v)=>{
      const t=u*2-1,x=t*mouthW;
      const bow=(.85+.72*s('cupid'))*(bell((abs(t)-.31)/.23)-bell(t/.2));
      const h=(upper?4.98+bow:6.51)*(1+.25*k*s('lipRatio'));
      const taper=pow(max(.0001,1-t*t),.74);
      const y=lineY(t)+k*lipSize*(.1+h*v)*taper;
      const z=front(x,y)+.067+.15*(1-smooth(v))+(1-t*t)*
        ((1-smooth(v))*1.43+(upper?1.12:1.65)*pow(sin(PI*v),2.06));
      let c=rgb(base,dark,upper?.21:.09);
      c=lit(c,1+.048*sin(113*t+.6*v)+.03*cos(89*t)+.14*bell((v-.4)/.24));
      c=rgb(c,dark,.47*pow(1-v,4)+.18*pow(abs(t),5));
      const rim=1-(1-smooth((v-.39)/.58))*(1-.72*smooth((abs(t)-.7)/.32));
      c=rgb(c,colour(x,y),rim);
      if (!upper) c=rgb(c,hex('#ffbcaf'),.32*spot(abs(t),v,.22,.43,.32,.15));
      return [x,yOf(y),z,c];
    },k<0);
  }
  lip.grid(72,2,(u,v)=>{
    const t=u*2-1,x=t*mouthW,fade=smooth((abs(t)-.7)/.3);
    const y=lineY(t)+(v-.5)*(.28+.37*(1-t*t))*(1-.82*fade);
    const c=rgb(dark,flesh,.27+.12*abs(2*v-1));
    return [x,yOf(y),front(x,y)+.54+1.36*(1-t*t)-.42*fade,rgb(c,colour(x,y),fade)];
  });
  for(let i=0;i<Math.round(max(0,s('freckles'))*84);i++) {
    const x=sin(i*97.18+1)*58,y=-21+sin(i*23.4)*9;
    skin.grid(7,1,(u,v)=>{
      const a=u*2*PI,r=(.15+v)*(.52+.21*cos(i*44)),xx=x+r*cos(a),yy=y+r*sin(a);
      return [xx,yy,front(xx,yy)+.26,rgb(colour(xx,yy),brows,.29-.15*v)];
    },true,true);
  }
  if (p.bd>=2) for(const sign of [-1,1]) {
    const hairs=p.bd>=3?720:260;
    for(let i=0;i<hairs;i++) {
      const chin=i>=260;
      const a=sin(i*4.157)*.5+.5,b=sin(i*73.85)*.5+.5;
      const x=chin?25*a:1.6+21*a;
      const y=chin?-93+6*b-6*a*a:-57.2-5.7*a*a-4.8*b;
      hair.grid(1,3,(u,v)=>{
        const X=x+v*(chin?1:3.2)*a+(u-.5)*(.67-.52*v);
        const Y=y-v*(chin?11:3.3)*(.7+.3*b);
        return [sign*X,yOf(Y),front(X,Y)+.35+.4*b+v*1.05,lit(brows,.77+.4*b)];
      },sign>0);
    }
  }
  // Fine temple hair grows on the fitted head and follows its contour.
  // The broad locks retain the original mesh, flow, dye and head bone.
  if (bind.temples) for (const sign of [-1,1]) {
    const n=level==='draft'?24:ultra?148:86;
    for(let i=0;i<n;i++) {
      const t=i/n,a=sin(13.7*i),b=sin(82*i+.36*sign),tip=sin(47.18*i);
      const x0=43+28*t+3*b,y0=78-34*t+6*a;
      fringe.grid(1,15,(u,v)=>{
        const s=1-pow(1-v,2);
        const x=mix(x0,67+6.5*t+3.8*b,s)+2.5*sin(PI*v)+(.5-u)*(.52-.47*v);
        const y=mix(y0,22-44*t+8*tip,v);
        const z=front(x,y)+.65+sin(PI*v)*(2.25+1.6*a)-5*(1-smooth(v*4));
        const c=rgb(lit(bind.hair,.94+.29*b+.23*v),tone,.31*pow(v,2));
        return [sign*x,y,z,c];
      },sign<0);
    }
  }
  for (const part of [skin,lip,eye,hair,wet,jewel,fringe]) part.finish();
  return root;
}

// Use the game rig only where the dressing room provided measured
// anchors. Unrecognised heads keep their original face and animation.
export function fitPortrait(model,values={},level='full',live=false) {
  const {profile:p,fittings:{pieces,eyes,face,head}}=model;
  if (!eyes || !head || !['m-suit-head','f-suit-head'].includes(p.head)) return;
  const selected=pieces.filter(piece=>piece.sl==='head' && piece.m.visible);
  const is=(piece,re)=>piece.src.some(m=>re.test(m.name));
  const skin=selected.find(t=>is(t,/skin/i));
  const locks=selected.filter(t=>is(t,/hair/i));
  const hair=locks.find(t=>t.m.material.map?.image?.data)??locks[0];
  if (!skin || !hair) return;
  const bind={
    profile:p,eye:eyes.l.clone().lerp(eyes.r,.5).toArray(),
    skin:skin.m.material.color.toArray(),hair:hair.m.material.color.toArray(),
    ear:model.fittings.refitAccessories?.(),temples:!!hair.m.material.map?.image?.data
  };
  const mesh=faceRig(bind,values,level,live);
  for(const t of selected) {
    // The source suit includes flat brow cards in its hair colour. They
    // would pierce the new temples underneath the fitted eyebrows.
    if (t!==hair && is(t,/hair/i) && !t.m.material.map && t.m.geometry.attributes.position.count<=80) {
      t.m.visible=false;
    }
    else if (is(t,/hair/i)) {
      comb(t.m);
      weave(t.m,level);
    }
    else t.m.visible=false;
  }
  if (face) face.visible=false;
  head.add(mesh);
  model.obj.updateMatrixWorld(true);
  return {bind,mesh};
}
