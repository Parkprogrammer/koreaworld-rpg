// One original 256px sheet. Daylight reflections and the light behind
// each pane share a frame, so a dark room keeps its glass during the day.
import sharp from 'sharp';

const W=256, H=256;
const mul=(rgb,s)=>rgb.map(v=>Math.min(255,Math.max(0,Math.round(v*s))));
const dark=[3,5,9], lintel=[34,37,42], warm=[255,177,68], silk=[254,206,134];
const gold=[255,147,22], stone=[208,190,170], glass=[47,62,77];

export async function hotelWindows(){
  const pixels=Buffer.alloc(W*H*3);
  const rects={};
  function rect(name,left,top,w,h,paint){
    if(name in rects || left+w>W/2 || top+h>H) throw Error('Aloft atlas '+name);
    const a=w-4,b=h-4;
    rects[name]=[left+2,top+2,a,b];
    for(let i=-2;i<a+2;i++)for(let j=-2;j<b+2;j++){
      const x=Math.max(0,Math.min(i,a-1)),y=Math.max(0,Math.min(j,b-1));
      const [day,night]=paint(x,y,(x+.5)/a,(y+.5)/b);
      const off=3*((top+j+2)*W+left+i+2);
      pixels.set(day,off); pixels.set(night,off+3*W/2);
    }
  }
  // Tall transoms, split casements, a pair of curtains, warm side lamps.
  for(let i=0;i<16;i++) rect('pane'+i,i%4*32,Math.floor(i/4)*32,32,32,(x,y,u,v)=>{
    const post=i%2===0 ? 6 : 21;
    const lit=i<5, dim=i===5 || i===6;
    const curtain=x<i%4+1 || x>25-i%3;
    if(x===0 || x===27 || y===27 || y===0 || x===post || (x>post && post>10 && y===7))
      return [lintel,dark];
    const skyLine=v<.35+.09*(i%4)+.1*u;
    const reflection=mul(glass,(.84+.09*(i%5))*(skyLine?1.19:.82));
    const day=curtain ? mul([114,122,127],.65+.09*(x%3)) : reflection;
    if(!lit && !dim) return [day,skyLine?[9,13,20]:[3,6,11]];
    const lamp=i%3===0 ? silk : warm;
    if(curtain)return [day,mul(lamp,dim?.14:.29+.1*(x%3))];
    const right=post<10;
    const primary=(x>post)===right;
    const lampX=right?19:8;
    const shade=primary && Math.abs(x-lampX)<3 && y>14 && y<19;
    const wall=primary ? .67+.11*Math.cos(v*3+u*4) : .24;
    const gain=shade?1:y===2?wall+.19:y>21?wall*.45:wall;
    return [day,mul(lamp,dim ? gain*.36 : gain)];
  });
  // The lower street rooms have a deeper ceiling and narrower frames.
  for(let i=0;i<4;i++) rect('hall'+i,32*i,128,32,48,(x,y,u,v)=>{
    if(x===0 || x===27 || x===13 || y===8 || y===39)return [lintel,dark];
    const c=Math.abs(u-.5);
    const lamp=i%2===0?silk:warm;
    const reflection=mul([85,103,119],1.15-.38*v);
    const ceiling=7.5-6*c;
    if(y<ceiling) return [reflection,y===2 && x%6<2 ? silk : mul(lamp,.68)];
    if(y<ceiling+1) return [lintel,silk];
    const shutter=i===2 && y>11 && y<35 && y%5===0;
    const reveal=i===0 && (x<5 || x>22);
    const gain=shutter ? .77 : reveal ? .16 : i===3 ? .19 : .91-.45*v-.36*c;
    return [reflection,mul(lamp,gain)];
  });
  // Light grazing the stone cornice and the top-floor reveals. The falloff
  // is baked here, including the dark joint behind each amber ledge.
  for(let i=0;i<4;i++) rect('graze'+i,32*i,176,32,56,(x,y,u,v)=>{
    const grout=y===1 || x===0;
    const c=Math.abs(u-.5);
    const t=i===1?1-v:v;
    const cone=Math.exp(-c*c*(3+t*15));
    const spill=i===3 ? .15+.8*cone*t**2 : (.031+.94*t**2.1)*(.92+.08*cone);
    return [mul(stone,grout ? .73 : .96+.04*u),mul(i===2?silk:gold,spill*(grout ? .81 : 1))];
  });
  const trims=[
    ['rim',[210,182,131],[255,155,28]],
    ['lip',[197,166,102],[244,123,18]],
    ['cove',[221,201,163],[255,193,115]],
    ['bronze',[144,119,91],[112,66,39]],
    ['window',[73,91,113],[52,65,84]],
    ['joint',[90,85,83],[36,31,28]],
    ['under',[97,83,67],[137,79,36]],
    ['soffit',[188,178,158],[252,223,149]],
  ];
  trims.forEach(([name,sun,light],i)=>rect(name,16*i,232,16,24,()=>[sun,light]));
  const image=await sharp(pixels,{raw:{width:W,height:H,channels:3}})
    .png({palette:true,colours:128,dither:0,compressionLevel:9}).toBuffer();
  const coords=(name,l=0,r=1,b=1,t=0)=>{
    const [x,y,w,h]=rects[name];
    return [[l,b],[l,t],[r,t],[r,b]].map(([u,v])=>[(x+u*w)/W,(y+v*h)/H]);
  };
  return {image,coords};
}
