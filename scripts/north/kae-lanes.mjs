// Kaesong, from the old town to the two principal courts of Ryongtongsa.
// Plans follow mapped roof outlines. Heights, hidden elevations and details
// inside household walls are interpretations informed by regional photographs.
import { PI, TAU, DEG, cos, sin, TEX, tint, mix } from './model-kit.mjs';

const both=[-1,1], stone=0xada597, granite=0xc7c0b0, earth=0xbca681;
const white=0xe9e1d1, wood=0x563729, dark=0x352820, red=0x843c2c;
const jade=0x286055, pine=0x254b39, grey=0x4f5052, dove=0x726c64;
const art={
  masonry:[4,4,98,53], shale:[104,4,176,53], leaves:[182,4,252,53],
  light:[4,59,41,119], gate:[46,59,94,119], left:[45,59,69,119], right:[71,59,95,119],
  shrine:[99,59,149,119],
  glass:[154,59,196,119], fret:[201,59,252,119],
  pans:[4,124,124,143], glazed:[129,124,252,143],
  lotus:[4,148,124,177], rafters:[129,148,252,177],
  clay:[4,182,77,252], tablet:[82,182,160,203], mineral:[82,208,160,252],
  paper:[165,182,217,252], screen:[222,182,252,252]
};
const uv=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
function patch(m,a,b,c,d,key,col=0xffffff){
  const [x,y,u,v]=art[key];
  m.face(a,b,c,d,col,TEX.clock,[uv(x,v),uv(u,v),uv(u,y),uv(x,y)]);
}
function panel(m,x,z,w,y,h,key,col){
  const a=x-w/2,b=x+w/2;
  patch(m,[a,y,z],[b,y,z],[b,y+h,z],[a,y+h,z],key,col);
}
function span(m,x,z,a,b,fn){
  m.frame((x+a)/2,(z+b)/2,Math.atan2(b-z,a-x),()=>fn(Math.hypot(a-x,b-z)));
}
function sides(m,w,d,fn){
  for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>fn(i%2?d:w,(i%2?w:d)/2,i));
}
function flat(m,x,z,w,d,y,col){
  const a=x-w/2,b=x+w/2,p=z-d/2,q=z+d/2;
  m.face([a,y,q],[b,y,q],[b,y,p],[a,y,p],col);
}
function paving(m,x,z,w,d,y,col=granite,bay=.78){
  if(!m.near)return;
  const a=x-w/2,b=x+w/2,p=z-d/2,q=z+d/2;
  m.wall([a,y,q],[b,y,q],[a,y,p],[b,y,p],col,TEX.paving,w/bay,d/(bay*.8));
}
function deck(m,x,z,w,d,y,low,col=granite){
  m.box(x,z,w,d,low,y,tint(stone,.86),m.near?TEX.stone:0,1.15,.46,col);
  m.tread(x,z,w,d,y);
}
function stairs(m,x,z,w,n,run,low,high){
  if(!m.near){
    const a=x-w/2,b=x+w/2,t=z+run*n;
    m.face([a,low,t],[b,low,t],[b,high,z],[a,high,z],granite);
    for(const u of [a,b])m.tri([u,low,t],[u,low,z],[u,high,z],stone);
    return;
  }
  for(let i=0;i<n;i++){
    const y=high-(high-low)*i/n;
    deck(m,x,z+run*(i+.5),w,run,y,low-.18,i%2?0xbeb7a9:granite);
    if(m.near)panel(m,x,z+run*(i+1)+.018,w,y-.11,.09,'mineral');
  }
}
function shaft(m,x,z,w,d,b,t,col){
  // Ends are already covered by adjoining blocks.
  m.ring(x,z,w/Math.SQRT2,d/Math.SQRT2,b,w/Math.SQRT2,d/Math.SQRT2,t,col,4,null,PI/4);
}
function mass(m,x,z,w,d,b,t,col,tex){
  m.box(x,z,w,d,b,t,col,m.near&&tex?tex:0,1.15,.45);
  m.rect(x,z,w,d,t);
}
function strip(m,x,z,w,y,h,key,size,col){
  const n=Math.max(1,Math.round(w/size));
  for(let j=0;j<n;j++)panel(m,x+w*((j+.5)/n-.5),z,w/n,y,h,key,col);
}
const down=([x,y,z],h)=>[x,y-h,z];

// Traditional ridged roofs have a kicked-up eave. On a hip-and-gable roof,
// only the lower slope narrows, leaving a decorated triangular panel above.
function roof(m,w,d,y,h,type='hip',finish='tile',tone=1){
  const a=w/2,b=d/2,temple=finish==='temple',ceramic=finish==='clay',palace=ceramic&&w>5;
  const gable=type==='gable',half=type==='half',shale=finish==='shale';
  const f=half?.46:1,inset=gable?0:Math.min(a*.49,b*(half?(palace?.29:.47):.71));
  const lift=shale?.045:Math.min(h*.23,temple||palace?.96:.41);
  const pitch=t=>h*(.54*t+.46*t*t);
  const point=(s,u,t)=>[u*(a-inset*Math.min(t/f,1)),y+pitch(t)+lift*u**4*(1-t*.44),s*b*(1-t)];
  const col=tint(ceramic?0x743334:temple?0x414c4e:shale?dove:grey,tone);
  const crest=palace?0xeee3ce:tint(col,1.18),battens=temple?.31:palace?.37:w<4?.124:.2;
  const n=m.near?2*Math.max(2,Math.ceil(w/5.5)):2;
  const rows=m.near?[0,f===1?.48:f,1]:half?[0,f,1]:[0,1];
  function tile(p,q,r,t){
    if(m.near&&(ceramic||shale))patch(m,p,q,r,t,finish,tint(0xffffff,tone));
    else m.face(p,q,r,t,col,m.near?TEX.tile:0);
  }
  function verge(p,q,r,t){
    const lo=down(p,battens),hi=down(q,battens);
    patch(m,lo,hi,q,p,ceramic?'glazed':'pans');
    patch(m,lo,hi,t,r,'rafters',temple?0xbddad0:0xd4cdbe);
  }
  for(const s of both){
    for(let i=0;i<n;i++){
      const u=2*i/n-1,v=2*(i+1)/n-1;
      for(let j=1;j<rows.length;j++){
        const t=rows[j-1],r=rows[j];
        tile(point(s,u,t),point(s,v,t),point(s,v,r),point(s,u,r));
      }
      if(m.near){
        const p=point(s,u,0),q=point(s,v,0);
        verge(p,q,[a*u,y-battens,s*b*.53],[a*v,y-battens,s*b*.53]);
        if(temple)patch(m,down(p,battens*1.53),down(q,battens*1.53),down(q,battens),down(p,battens),'lotus');
      }
    }
    const tip=point(1,s,1);
    if(gable){
      const base=[s*a,y-battens,0],end=shale?white:wood;
      for(const dir of both){
        const p=point(dir,s,0),mid=point(dir,s,.48);
        if(m.near){
          m.tri(p,mid,base,end);
          m.tri(mid,tip,base,end);
          m.tri(p,down(p,battens),base,wood);
          m.beam(p,mid,.113,tint(col,1.25));
          m.beam(mid,tip,.113,tint(col,1.25));
        }else m.tri(p,tip,base,end);
      }
    }else{
      for(const dir of both){
        const p=point(dir,s,0),q=point(dir,s,f),r=[s*a,y,0],t=[q[0],q[1],0];
        if(half)tile(p,r,t,q);
        else if(m.near){
          const k=point(dir,s,.48);
          m.tri(p,r,k,col,TEX.tile);
          m.tri(r,tip,k,col,TEX.tile);
          m.beam(p,k,battens*.64,crest,5);
          m.beam(k,tip,battens*.64,crest,5);
        }else m.tri(p,r,tip,col);
        if(m.near){
          verge(p,r,[s*a*.6,y-battens,dir*b],[s*a*.6,y-battens,0]);
          if(half)m.beam(p,q,battens*.64,crest,5);
        }
      }
      if(half){
        const p=point(1,s,f),q=point(-1,s,f);
        if(m.near){
          const [x,v,u,l]=art[palace?'fret':'lotus'];
          m.tri(p,q,tip,0xffffff,TEX.clock,[uv(x,l),uv(u,l),uv((x+u)/2,v)]);
          m.beam(p,q,battens*.9,palace?white:red);
          for(const e of [p,q]){
            m.beam(e,tip,battens*1.27,crest);
            m.beam(down(e,.42),down(tip,.42),battens*.78,palace?red:jade);
          }
        }else m.tri(p,q,tip,palace?white:jade);
      }
    }
    if(m.near){
      const mid=point(1,s*.83,1);
      m.beam(point(1,0,1),mid,battens*.86,crest,5);
      m.beam(mid,tip,battens*.91,crest,5);
      if(!shale){
        const end=[tip[0]+s*battens,tip[1]+battens*1.2,0];
        m.beam(tip,end,battens*.88,crest,5);
        if(temple||palace)m.disc(end[0],0,.18,end[1]-.13,end[1]+.08,col,6);
      }
    }
  }
  flat(m,0,0,w*.69,d*.68,y-battens*.7,temple?pine:dark);
}

// Foliage is baked into the site. Crown contours and colour vary by position.
function crown(m,x,z,y,w,h,col,pattern=false){
  const full=m.near&&h>1.081;
  const n=full?7:5,a=x+z*.67;
  const p=(i,k)=>{
    const t=a+TAU*(i%n)/n;
    const r=w*[.54,1,.61][k]*(1+.12*sin(5*t+y));
    return [x+cos(t)*r,y+h*([.08,.4,.8][k]+.062*sin(4*t)),z+sin(t)*r*.88];
  };
  for(let i=0;i<n;i++){
    const a=p(i,1),b=p(i+1,1),u=[x,y+h,z],low=[x,y,z];
    if(full){
      const c=p(i+1,2),d=p(i,2);
      if(pattern)patch(m,a,b,c,d,'leaves',0xcbd1b5);
      else m.face(a,b,c,d,tint(col,.94+.11*sin(i+x)));
      m.tri(c,d,u,tint(col,1.17));
      m.face(p(i,0),p(i+1,0),b,a,tint(col,.8));
      m.tri(p(i,0),p(i+1,0),low,tint(col,.68));
    }else{
      if(m.near&&pattern){
        const [x,y,r,t]=art.leaves;
        m.tri(b,a,u,0xf7e9c9,TEX.clock,[uv(x,t),uv(r,t),uv((x+r)/2,y)]);
      }else m.tri(b,a,u,col);
      m.tri(a,b,low,tint(col,.76));
    }
  }
}
function tree(m,x,z,y,h,spire=false){
  const r=Math.min(h*.021,.26),w=h*(spire?.118:.26);
  m.disc(x,z,r,y-.46,y+h*.63,0x65533f,6);
  m.rect(x,z,2*r,2*r,y+h*.55);
  if(m.near){
    m.disc(x,z,r+.026,y-.14,y+.87,0xddd4c1,6);
    if(!spire)for(const s of both){
      const end=[x+s*w*.53,y+h*.62,z+s*w*.23];
      m.beam([x,y+h*.31,z],end,r,wood);
      crown(m,end[0],end[2],y+h*.41,w*.75,h*.42,s>0?0x54713d:0x405f3b);
    }
  }
  crown(m,x,z,y+h*(spire?.2:.49),w,h*(spire?.81:.51),spire?0x315640:0x527339);
}
function shrub(m,x,z,y,w,h){
  crown(m,x,z,y-.08,w/2,h+.08,0x47613a,true);
  if(h>.52)m.rect(x,z,w*.79,w*.57,y+h);
}


// Single-storey dwelling. The supplied length is along the eave and the
// front faces local south. Shorter runs represent the returns of L and U plans.
function house(m,x,z,w,d,y,angle,kind=0){
  const h=kind===2?2.7:kind===1?3.36:3.05;
  const body=w-.85,depth=d-.97,top=y+h,hip=kind===1||kind===3;
  const roofType=hip?'hip':'gable',shale=kind===2||kind===4,row=shale&&w>15;
  const colour=tint(white,.97+.049*sin(3*x+z));
  m.frame(x,z,angle*DEG,()=>{
    mass(m,0,0,body,depth,y-.55,top,colour);
    if(m.near){
      m.box(0,0,body+.12,depth+.12,y-.14,y+.44,0x898278,TEX.stone,.72,.3);
      m.box(0,0,body+.17,depth+.17,top-.45,top-.23,wood);
      sides(m,body,depth,(len,b,i)=>{
        if(i===2&&kind%2===0&&!row)strip(m,0,b+.045,len,y+.46,.64,'masonry',2.06);
        if(i%2){
          if(len>4.1)panel(m,0,b+.045,.87,y+1.35,1.15,'light');
          return;
        }
        const n=Math.max(2,Math.round(len/(row?4.11:1.99))),bay=len/n;
        for(let j=0;j<n;j++){
          const u=-len/2+bay*(j+.5),full=!i&&(row?j%5===1:j===Math.floor(n/2)||kind===1);
          const w=full?Math.min(1.54,bay*.89):Math.min(.94,bay*.72);
          if(i===2&&j%2===0)continue;
          panel(m,u,b+.04,w,y+(full?.46:1.25),full?Math.min(1.98,h-.97):1.12,full?(row?'gate':'paper'):'light',
            j%3?0xfff8ee:0xcecdc5);
          if(full||!i)m.box(u,b+.09,w+.14,.18,y+(full?.36:1.13),y+(full?.46:1.25),wood);
        }
        if(!i&&!row)for(let j=0;j<=n;j++){
          const u=bay*j-len/2;
          m.box(u,b,.128,.18,y+.29,top-.24,wood);
        }
      });
      if(kind===1&&depth>2.2){
        const w=Math.min(body-.5,5.31);
        deck(m,0,depth/2+.425,w,.85,y+.32,y-.14,0x906441);
        deck(m,0,depth/2+1.05,1.68,.4,y+.16,y-.09);
        for(const s of both)m.box(s*(w/2-.1),depth/2+.52,.13,.14,y+.3,top-.28,wood);
      }
      if(w>5.65)for(const position of row&&w>20?[-.32,0,.295]:[.295]){
        const px=w*position,rise=Math.min(2.1,d*.32);
        m.disc(px,-.49,.098,top+.19,top+rise+.69,0x5b514a,7);
        m.disc(px,-.49,.148,top+rise+.58,top+rise+.72,0x403b38,7);
      }
    }
    roof(m,w,d,top,shale?d*.208:Math.min(2.38,d*.323),roofType,
      shale?'shale':'tile',.96+.16*cos(w+x));
  });
}
function boundary(m,x,z,u,v,y,h=1.68,brick=false){
  span(m,x,z,u,v,w=>{
    mass(m,0,0,w,.25,y-1.36,y+h,white);
    if(!m.near)return;
    m.box(0,0,w,.31,y-.58,y+.24,dove,TEX.stone,.63,.28);
    m.box(0,0,w,.4,y+h-.03,y+h+.085,wood);
    for(const s of both){
      if(brick)strip(m,0,.154*s,w,y+.24,Math.min(.95,h-.36),'masonry',2.12);
      const n=Math.ceil(w/2.4);
      for(let i=0;i<n;i++){
        const a=(i/n-.5)*w,b=a+w/n;
        m.face([a,y+h+.08,s*.255],[b,y+h+.08,s*.255],[b,y+h+.2,0],[a,y+h+.2,0],grey,TEX.tile);
      }
    }
  });
}
function gateway(m,x,z,y,dir,closed=false){
  m.frame(x,z,dir<0?PI:0,()=>{
    for(const s of both){
      mass(m,s*1.14,0,.22,.31,y-.25,y+2.48,wood);
      m.box(s*1.14,0,.3,.42,y-.2,y+.22,stone);
      const theta=closed?0:s*(s===1&&cos(x)<.1?.99:1.39);
      m.frame(s*1.044,0,theta,()=>{
        mass(m,-s*.52,0,1.04,.105,y+.025,y+2.23,red);
        if(m.near){
          for(const sign of both)panel(m,-s*.52,sign*.074,1.03,y+.044,2.16,s<0?'left':'right');
          m.disc(-s*.87,.088,.05,y+.93,y+1.08,0xba9660,6);
        }
      });
    }
    m.box(0,0,2.73,.34,y+2.23,y+2.58,wood);
    m.rect(0,0,2.56,.31,y+3.04,y+2.23);
    roof(m,3.05,1.73,y+2.67,.57,'gable',cos(x)>.58?'clay':'tile');
  });
}
function jar(m,x,z,y,h){
  const c=cos(x*5)>0?0x5b3526:0x3c2c27,n=h>.66?7:5;
  const profile=h>.66?[[.27,0],[.389,.27],[.408,.49],[.269,.774],[.354,.88],[.327,.951],[.08,1]]:
    [[.27,0],[.408,.43],[.269,.774],[.354,.88],[.08,1]];
  for(let j=0;j<profile.length-1;j++){
    const [r,b]=profile[j],[q,t]=profile[j+1];
    const col=tint(c,[.77,.96,1.15,.81,1.24,1.03][j]);
    m.ring(x,z,r*h,r*h,y+b*h,q*h,q*h,y+t*h,col,n,t===1?col:null);
  }
  if(h>.78)m.disc(x,z,.085*h,y+.986*h,y+1.064*h,c,5);
}
function crocks(m,x,z,y,angle=0){
  if(!m.near)return;
  m.frame(x,z,angle*DEG,()=>{
    m.box(0,0,2.81,1.62,y-.05,y+.188,stone,TEX.stone,.57,.3,granite);
    m.rect(0,0,2.76,1.56,y+1.02);
    for(const [x,z,h] of [[-.92,-.34,.84],[-.12,-.3,1],[.78,-.26,1.04],
        [-.91,.4,.48],[-.24,.44,.69],[.49,.47,.52],[1.07,.43,.35]])
      jar(m,x,z,y+.19,h);
  });
}
function garden(m,x,z,y,w,d){
  m.box(x,z,w,d,y-.08,y+.21,0x957557,TEX.stone,1,.3,0x725438);
  if(!m.near)return;
  m.tread(x,z,w,d,y+.21);
  const rows=Math.floor(d/.62),cols=Math.floor(w/.58);
  for(let j=0;j<rows;j++){
    const v=z+d*((j+.5)/rows-.5);
    m.box(x,v,w-.11,.42,y+.17,y+.278,0x876142);
    for(let i=0;i<cols;i++){
      const u=x+w*((i+.5)/cols-.5);
      for(const a of both){
        const s=(i+j)%2?-a:a;
        m.tri([u,y+.27,v],[u+a*.25,y+.49+.07*sin(i+j),v+s*.13],
          [u+a*.16,y+.37,v-s*.19],a>0?0x5c843d:0x839444);
      }
    }
  }
}
function trellis(m,x,z,y){
  if(!m.near)return;
  for(const s of both){
    for(const t of both)mass(m,x+s*1.98,z+t*1.44,.105,.105,y,y+2.55,wood);
    m.box(x+s*1.98,z,.11,3.21,y+2.43,y+2.55,wood);
  }
  for(let j=-3;j<=3;j++){
    m.box(x,z+j*.5,4.45,.095,y+2.47,y+2.58,wood);
    for(const t of both)crown(m,x+t*(1+.25*cos(j)),z+j*.5,y+2.47,1.17,.48,0x537235,true);
  }
  for(const s of both)m.beam([x+1.99*s,y+.25,z-1.46],[x+1.34*s,y+2.59,z-.6],.09,0x554534);
}
function laundry(m,x,z,y){
  if(!m.near)return;
  for(const s of both)mass(m,x+s*2.45,z,.074,.074,y,y+2.24,wood);
  m.rect(x,z+.08,4.24,.12,y+2.07,y+.91);
  m.beam([x-2.45,y+2.07,z],[x+2.45,y+2.07,z],.041,wood);
  for(let i=0;i<5;i++){
    const a=x-2.2+i*.9,b=a+.73,h=y+.93+.24*sin(i);
    const col=[0xdad3bf,0x9ab1ab,0xa36f5d,0xe1dcb6,0x849097][i];
    m.face([a,h,z+.07],[b,h,z+.19],[b,y+2.08,z],[a,y+2.08,z],col);
    m.beam([a,h+.091,z+.068],[b,h+.091,z+.18],.045,tint(col,.74));
  }
}
function serviceLine(m,points){
  if(!m.near)return;
  for(const [i,[x,z,y]] of points.entries()){
    const t=y+6.8;
    if(i===2){
      for(const dir of both)m.beam([x+dir*.224,y,z],[x+dir*.096,t,z],.073,0x493d37);
      for(let j=0;j<11;j++){
        const a=j%2?1:-1;
        m.beam([x+a*(.224-j*.012),y+j*.59,z],[x-a*(.212-j*.012),y+(j+1)*.59,z],.066,0x463933);
      }
    }else m.disc(x,z,.104,y-.3,t,0x686056,6);
    m.rect(x,z,.26,.26,t);
    m.box(x,z,.158,1.24,t-.34,t-.22,dark);
    for(const f of [-.48,0,.48]){
      m.disc(x,z+f,.069,t-.23,t-.04,0xb8c0ae,6);
      if(!i)continue;
      const [u,v,w]=points[i-1],a=[x,t-.04,z+f],b=[u,w+6.76,v+f];
      let p=a;
      for(let j=1;j<=4;j++){
        const q=down(mix(a,b,j/4),.72*sin(PI*j/4));
        m.beam(p,q,.046,0x493f35);
        p=q;
      }
    }
  }
}


// West to east street section. The stone gutter is below the alley surface.
// Each entrance on the low side has a short bridge rather than a filled drain.
const profile=[[-69,-4.78],[-60,-4.66],[-54,-4.52],[-47,-4.28],[-42,-4.09],
  [-36,-3.8],[-30,-3.33],[-24,-2.75],[-17,-1.98],[-12,-1.29],[-5,-.31],
  [3,.89],[11,2.22],[18,3.32],[25,4.5],[27,4.84]];
function level(x){
  for(let i=1;i<profile.length;i++){
    const [a,y]=profile[i-1],[b,t]=profile[i];
    if(x<=b)return y+(x-a)*(t-y)/(b-a);
  }
  return 4.84;
}
const laneY=x=>Math.round(level(x)*50)/50;
function lane(m){
  if(!m.near){
    for(let i=1;i<profile.length;i++){
      const [u,v]=profile[i-1],[x,y]=profile[i];
      m.face([u,v,1.1],[x,y,1.1],[x,y,4.9],[u,v,4.9],earth);
    }
    return;
  }
  const lip=laneY(-66.5);
  m.face([-67.11,lip-.11,1.085],[-67,lip,1.085],[-67,lip,4.96],[-69.12,lip-.11,4.96],earth);
  for(let x=-66.5;x<26;x++){
    const y=laneY(x),v=tint(earth,1+.029*sin(x*.33));
    const drain=Math.max(-4.84,y-.2);
    const next=x<25?laneY(x+1):4.6;
    const ledge=(z,d,y,t,col)=>{
      flat(m,x,z,1,d,y,col);
      m.tread(x,z,1,d,y);
      if(t>y+.005)m.face([x+.5,y,z-d/2],[x+.5,y,z+d/2],[x+.5,t,z+d/2],[x+.5,t,z-d/2],stone);
    };
    ledge(2.56,2.95,y,next,v);
    ledge(4.71,.5,y,next,stone);
    ledge(4.245,.43,drain,Math.max(-4.84,next-.2),0x3c4842);
    for(const z of [4.035,4.46])m.face([x-.5,drain,z],[x+.5,drain,z],[x+.5,y,z],[x-.5,y,z],dove);
    if(m.near){
      for(const z of [3.95,4.525])m.box(x,z,.992,.14,y-.13,y+.042,0x9b9282);
      if(cos(x)>.3)flat(m,x+.12,4.23,.38,.05,drain+.023,0x78877e);
      const grit=1.65+.064*sin(x);
      flat(m,x+.083,grit,.6+.2*sin(x*5),.28,y+.022,0xae9876);
      flat(m,x-.247,3.58,.32,.126,y+.023,0xb19d7a);
      if(cos(2*x)>.46)flat(m,x-.13,3.06,.15,.087,y+.023,0xa7916c);
      if(x>5||sin(x*2)>.73)flat(m,x,2.56,.054,2.69,y+.022,0x9e8b70);
      if(x>8)m.box(x+.475,2.54,.05,2.68,y-.052,y+.022,0xafa18b);
    }
  }
}
function creeper(m,x,z,y){
  if(!m.near)return;
  const s=z>3?-1:1;
  for(let j=-3;j<=3;j++){
    const u=x+j*.58,h=.27+.22*cos(j*2+x);
    crown(m,u,z,y+1.58,.61,.39+h,0x67853b,true);
    if(j%2)continue;
    m.beam([u,y+1.87,z+s*.27],[u-.13,y+1.38-h,z+s*.22],.044,0x586142);
    for(let i=0;i<3;i++){
      const a=u-.05*i,v=y+1.67-i*.18,c=i%2?1:-1;
      m.tri([a,v,z+s*.27],[a+.22*c,v+.062,z+s*.3],[a+.16*c,v-.2,z+s*.26],0x607432);
    }
  }
}
function laneBridge(m,x,y){
  deck(m,x,4.43,1.52,1.25,y+.074,y-.025,0xbaaf98);
  if(m.near)for(const a of [-.49,0,.49]){
    m.box(x+a,4.425,.463,1.21,y+.074,y+.106,tint(0x9b8162,1+a*.085));
  }
}
function lot(m,a,b,gate,back,closed=false,skipFront=false,sideStart=null,extension=null,offset=null){
  const north=back<0,dir=north?1:-1,z=north?1.23:4.87;
  const y=laneY(gate)+.12;
  // A shared wall turns behind the street wing in two of the paired blocks.
  const [turn,left,right,h=y]=offset||[back,a,b];
  deck(m,(a+b)/2,(z+turn)/2,b-a,Math.abs(z-turn),y,y-3.4,0xb29e7e);
  if(offset)deck(m,(left+right)/2,(turn+back)/2,right-left,Math.abs(turn-back),y,y-3.4,0xb29e7e);
  if(!skipFront){
    boundary(m,a,z,gate-1.15,z,y,1.7,cos(gate)>.17);
    boundary(m,gate+1.15,z,b,z,y,1.65,cos(gate)>.17);
    gateway(m,gate,z,y,dir,closed);
  }
  if(sideStart!=null)boundary(m,left,sideStart,left,back,y,1.59);
  if(extension){
    const [u,v]=extension;
    deck(m,(u+b)/2,(back+v)/2,b-u,Math.abs(v-back),y,y-3.4,0xb29e7e);
    boundary(m,b,z,b,v,y,1.67);
    boundary(m,left,back,u,back,y,1.61);
    boundary(m,u,back,u,v,y,1.61);
    boundary(m,u,v,b,v,y,1.61);
  }else{
    if(b!==right){
      boundary(m,b,z,b,turn,h,1.67);
      boundary(m,b,turn,right,turn,h,1.65);
      boundary(m,right,turn,right,back,h,1.67);
    }else boundary(m,b,z,b,back,y,1.67);
    boundary(m,left,back,right,back,y,1.61);
  }
  if(!north)laneBridge(m,gate,y-.12);
  if(m.near&&!closed&&!skipFront){
    for(let i=0;i<3;i++)flat(m,gate,z-dir*(.46+i*.64),1.16,.53,y+.023,0xb6ad97);
  }
  return y;
}
function hillPath(m){
  const bend=[33.26,-4.7,6.61];
  const land=(x,z,y)=>deck(m,x,z,3.46,3.46,y,y-2.4,0xb8aa90);
  land(26.49,2.95,4.59);
  land(...bend);
  const climb=([x,z,y],[a,b,h],n,first,last)=>{
    const angle=Math.atan2(a-x,z-b),length=Math.hypot(a-x,b-z)-first-last;
    m.frame(a-last*sin(angle),b+last*cos(angle),angle,()=>{
      stairs(m,0,0,2.8,n,length/n,y,h);
      for(const s of both){
        const count=Math.ceil(length/3.5);
        for(let i=0;i<=count;i++){
          const v=length*i/count,t=h+(y-h)*i/count;
          mass(m,s*1.38,v,.17,.21,t-1.76,t+.69,dove);
        }
        const p=[s*1.38,h+.66,0],q=[s*1.38,y+.66,length];
        m.beam(p,q,.127,0x7a6b5c);
        m.rect(s*1.38,length/2,.16,length,h+.73);
      }
    });
  };
  climb([26.49,2.95,4.59],bend,13,1.22,1.22);
  climb(bend,[70.77,-2.72,15.33],54,1.55,0);
  for(const t of [[30.4,5.5,4.1,5],[40.6,-10.8,7.02,6.24],[49,.74,9.7,5.1],
      [56,-8,11.52,7.84],[66,-.28,14,6.68]])tree(m,...t);
  for(let j=0;j<9;j++){
    const x=36.3+3.65*j,y=5.91+j*1.05;
    shrub(m,x,1.08*sin(j)-.3,y,2.9,1.63);
  }
}
export function janamgol(m){
  lane(m);
  // The T junction cuts across two of the terraces.
  const first=laneY(-57.5)+.12;
  for(let j=0;j<20;j++){
    const edge=-65.42+9.2*j/19;
    deck(m,(edge-48.58)/2,1.23-.988*(j+.5),-48.58-edge,.988,first,first-1.7,0xb3a07e);
  }
  boundary(m,-65.42,1.23,-58.65,1.23,first,1.62,true);
  boundary(m,-56.35,1.23,-48.58,1.23,first,1.62,true);
  boundary(m,-48.58,1.23,-48.58,-18.53,first);
  boundary(m,-56.22,-18.53,-48.58,-18.53,first);
  boundary(m,-65.42,1.23,-56.22,-18.53,first,1.72,true);
  gateway(m,-57.5,1.23,first,1);
  house(m,-55.87,-7.04,10.78,4.11,first,15.6);
  house(m,-52.88,-13.85,8.86,4.81,first,15.7,2);
  crocks(m,-51.37,-1.69,first,13);
  garden(m,-62.04,-1.81,first,3.15,2.36);
  const second=lot(m,-48.58,-32.28,-40.5,-19.04,false,false,-18.53,[-45.75,-22.44]);
  house(m,-40.12,-8.76,10.53,4.47,second,14.25,1);
  house(m,-38.2,-19.19,9.91,3.46,second,16.3,2);
  house(m,-35.72,-15.73,8.26,3.3,second,106.3);
  tree(m,-45.71,-3.46,second,7.59);
  crocks(m,-34.71,-2.77,second);
  laundry(m,-44.55,-12.88,second);
  const third=lot(m,-32.28,-21.74,-29.5,-12.45);
  house(m,-26.21,-6.44,9.62,5.24,third,14.5,3);
  house(m,-24.98,-2.83,5.82,3.38,third,104.5);
  crocks(m,-24.29,-10.56,third);
  shrub(m,-31.18,-1.43,third,1.43,1.55);
  const fourth=lot(m,-21.74,-9.47,-15.5,-22.49,false,false,-12.45);
  house(m,-16.39,-5.78,9.35,7.94,fourth,14.9,3);
  house(m,-15.9,-17.96,9.35,4.21,fourth,13.4,2);
  laundry(m,-14.31,-12.48,fourth);
  const fifth=lot(m,-9.47,4.73,-2.5,-20.79,false,false,null,null,[-14.19,-9.47,1.49,laneY(12.5)+.12]);
  house(m,-3.69,-17.19,7.87,5.29,fifth,-8.4,1);
  house(m,.88,-10.96,7.99,3.05,fifth,-6,2);
  tree(m,-7.4,-4.27,fifth,8.7);
  trellis(m,-1.49,-3.3,fifth);
  crocks(m,2.87,-6.46,fifth,90);
  garden(m,-6.56,-9.77,fifth,3.9,3.2);
  const sixth=lot(m,4.73,16.19,12.5,-20.79,false,false,null,[3.28,-22.88],[-14.19,1.49,16.19]);
  house(m,7.19,-4.67,9.68,3.48,sixth,75,4);
  house(m,12.23,-6.38,5.67,5.48,sixth,-5.6,1);
  house(m,6.65,-18.66,7.12,5.86,sixth,-17.6,2);
  garden(m,10.53,-12.08,sixth,6.29,3.39);
  const seventh=lot(m,16.19,24.74,20.5,-13.27);
  house(m,19.48,-7.2,8.62,5.12,seventh,82.1,3);
  crocks(m,22.84,-1.59,seventh,91);
  // Opposite bank. The central courtyard has a passage through its street wing.
  const eighth=lot(m,-67.68,-59.14,-64.5,14.24,true,false,4.87,[-65.08,19.33]);
  house(m,-64.2,10.13,7.55,3.96,eighth,-18,3);
  house(m,-61.67,14.12,8.87,4,eighth,71);
  const ninth=lot(m,-59.14,-47.26,-57.5,24.66,false,false,19.33,null,[18.06,-59.14,-41.87]);
  house(m,-53.49,8.92,10.82,5.2,ninth,-11.68);
  house(m,-47.15,21.12,10.12,5.46,ninth,182.74,3);
  garden(m,-54.33,15.67,ninth,4.67,3.17);
  const court=lot(m,-47.26,-28.16,-40.5,26.01,false,true,24.66,null,[18.06,-41.87,-28.16]);
  house(m,-44.03,6.98,6.2,4.15,court,177.2);
  house(m,-35.09,6.66,9.44,4.17,court,177.2);
  house(m,-45.07,11.49,10.66,3.44,court,86.6,3);
  house(m,-31.65,10.66,11.91,4.76,court,86.6,3);
  house(m,-35.12,23.14,12.34,5.57,court,176.5,1);
  house(m,-38.93,22.14,5.44,4.77,court,176.5,2);
  gateway(m,-40.5,4.87,court,-1);
  crocks(m,-41.46,15.02,court,90);
  tree(m,-36.61,15.48,court,7.58);
  const gardenY=lot(m,-28.16,-19.98,-22.5,19.18);
  trellis(m,-23.4,8.31,gardenY);
  garden(m,-23.73,14.35,gardenY,6.41,5.77);
  crocks(m,-26.62,7.5,gardenY,90);
  const eleventh=lot(m,-19.98,-6.39,-10.5,18.16);
  house(m,-15.91,10.37,9.08,5.52,eleventh,-84.9,3);
  house(m,-9.36,14.19,6.83,5.39,eleventh,175.4,2);
  crocks(m,-7.74,8.28,eleventh,90);
  const last=lot(m,-6.39,7.31,1.5,18.95,false,false,18.16);
  house(m,2.18,14.95,6.91,5.22,last,175,1);
  tree(m,-3.91,9.22,last,8.66);
  laundry(m,.03,9.39,last);
  crocks(m,5.47,8.12,last,90);
  garden(m,-3.99,14.67,last,3.38,4.41);
  const fields=lot(m,7.31,15.9,12.5,17.72);
  for(const x of [9.64,14.2])garden(m,x,11.72,fields,2.67,8.82);
  const top=lot(m,15.9,24.74,20.5,16.77,true);
  tree(m,20.91,11.41,top,7.68);
  garden(m,18.01,10.37,top,1.85,5.66);
  garden(m,23.24,10.46,top,1.69,6.26);
  for(const [x,z,y] of [[-62,.96,first],[-45.92,1.21,second],[-7,1.24,fifth],[-25.89,4.9,gardenY],
      [-3,4.91,last],[8.05,1.23,sixth],[17.86,4.91,top]])creeper(m,x,z,y);
  serviceLine(m,[-63.2,-47.88,-31.76,-13.15,4.1,18.1].map(x=>[x,3.87,laneY(x)]));
  hillPath(m);
}

// The palace has long masonry wings, a bowed end bay, a tall corner lantern
// with three lights and layered red roofs with white gable edges.
const limestone=0xd8cbbb, chalk=0xeee8da, glass=0x52635f;
function elevation(m,x,z,yaw,w,n,height,piers=false){
  m.frame(x,z,yaw,()=>{
    const bay=w/n,bottom=height>8.6?1.75:1.32,floor=(height-.73)/2;
    for(let i=0;i<n;i++){
      const u=-w/2+bay*(i+.5),s=Math.min(1.68,bay*.59);
      for(let j=0;j<2;j++){
        const b=bottom+j*floor,h=floor*.57;
        if(m.near){
          panel(m,u,.05,s,b,h,'glass');
          const a=u-s/2-.08,c=u+s/2+.08;
          m.face([a,b-.124,.2],[c,b-.124,.2],[c,b,.2],[a,b,.2],chalk);
          m.face([a,b,.2],[c,b,.2],[c,b,0],[a,b,0],granite);
          m.face([a,b+h,.069],[c,b+h,.069],[c,b+h+.124,.069],[a,b+h+.124,.069],granite);
        }else m.face([u-s/2,b,.05],[u+s/2,b,.05],[u+s/2,b+h,.05],[u-s/2,b+h,.05],glass);
      }
      if(m.near&&piers&&i)m.box(u-bay/2,.145,.41,.4,.95,height-.41,limestone);
    }
    if(m.near){
      m.box(0,.032,w,.25,.02,.89,stone,TEX.stone,1.34,.43,granite);
      m.box(0,.1,w,.41,.89,1.04,granite);
      m.box(0,.087,w,.39,height-.59,height-.32,chalk);
      m.box(0,.133,w,.48,height-.33,height-.18,dove);
    }
  });
}
function entryway(m,x,z,yaw,w,b,portico){
  m.frame(x,z,yaw,()=>{
    const d=portico?7.21:1.56;
    deck(m,0,d/2,w,d,.92,-.86,granite);
    stairs(m,0,d,w-.5,portico?10:6,.36,b,.92);
    paving(m,0,d/2,w-.2,d-.08,.947);
    for(const i of [-1,0,1]){
      const x=i*3.74;
      m.box(x,.068,3,.22,.92,5.11,0x443e35);
      for(const s of both){
        if(m.near){
          panel(m,x+s*.69,.213,1.32,1.22,2.53,'glass',0xf7d8a9);
          panel(m,x+s*.69,.212,1.32,3.85,1.03,'screen');
          m.box(x+s*.18,.281,.083,.091,1.99,2.73,0xbea377);
        }
      }
    }
    if(!portico){
      m.box(0,1.19,w+.45,2.88,5.08,5.46,limestone,TEX.stone);
      m.box(0,1.19,w+.68,2.98,5.46,5.55,dove);
    }
    const n=portico?3:1;
    for(let i=0;i<=n;i++){
      const a=(w-2.55)*(i/n-.5),v=d-.94,h=portico?9.4:5.1;
      mass(m,a,v,1.32,1.3,.92,1.36,stone);
      m.box(a,v,1.16,1.14,1.36,1.58,granite);
      m.box(a,v,.87,.88,1.58,h-.63,limestone);
      m.rect(a,v,.87,.88,h);
      m.box(a,v,1.24,1.24,h-.66,h-.31,chalk);
      m.box(a,v,1.54,1.52,h-.31,h,dove);
      if(m.near)for(const s of both){
        m.box(a+.32*s,v+.462,.092,.092,1.59,h-.64,granite);
        m.box(a+.66*s,v,.16,.85,h-.88,h-.61,0x997653);
      }
    }
  });
}
function westWing(m){
  mass(m,-22.37,-11.61,45.78,18.21,-.51,8.39,limestone,TEX.stone);
  elevation(m,-22.37,-20.715,PI,45.78,14,8.37,true);
  elevation(m,-45.26,-11.61,PI/2,18.21,5,8.37);
  for(const s of both)elevation(m,-22.37+s*15.39,-2.505,0,14.98,5,8.37);
  const x=-22.54,z=-1.85,r=7.83,n=14;
  const arc=(i,y,radius=r)=>[x+radius*cos(i*PI/n),y,z+radius*sin(i*PI/n)];
  m.disc(x,z,r,-.54,8.35,limestone,2*n);
  m.rect(x,-2.25,15.44,.88,8.35);
  m.block(Array.from({length:n+1},(_,i)=>{const [a,,b]=arc(i,0);return [a,b];}),8.35);
  for(let j=0;j<n;j++){
    if(m.near){
      for(const y of [1.39,5.03]){
        const p=(i,h)=>arc(j+i,h,r+.064);
        patch(m,p(.14,y),p(.86,y),p(.86,y+2.32),p(.14,y+2.32),'glass');
      }
      m.beam(arc(j,.3),arc(j,8.26),.22,chalk);
    }
    m.tri(arc(j,8.44,r+.53),arc(j+1,8.44,r+.53),[x,11.67,z],0x874234,m.near?TEX.tile:0);
    m.beam(arc(j,8.35,r+.55),arc(j+1,8.35,r+.55),.21,chalk);
  }
  m.frame(-22.37,-11.61,0,()=>roof(m,48.26,20.67,8.54,4.74,'half','clay',.93));
}
function easternLane(m){
  // The barred whitewashed row and the U plan opposite are parallel to
  // different parcel boundaries. The road itself stays on the terrain.
  house(m,65.01,-3.51,50.96,7.17,-1.49,76.68,2);
  house(m,62.18,-23.46,10.62,5.37,-1.37,-13.3,4);
  house(m,70.28,26.04,17.17,6.84,-1.54,-14,4);
  house(m,80.85,-.68,27.83,5.27,-1.87,72.25,2);
  house(m,87.66,-7.43,19.41,5.26,-1.95,-107.71,3);
  house(m,81.51,-13.15,13.73,4.55,-1.86,-17.64);
  house(m,92.89,6.39,12.04,7.21,-1.96,-14.9,3);
  house(m,94.21,21.08,9.04,8.26,-1.88,-100.59,4);
  boundary(m,61.2,20.89,50.26,-25.94,-1.38,1.18,true);
  boundary(m,61.2,20.89,56.83,28.38,-1.51,1.28,true);
  boundary(m,56.83,28.38,67.57,34.44,-1.45,1.29,true);
  boundary(m,67.57,34.44,71.91,33.3,-1.45,1.32,true);
  boundary(m,74.18,32.77,80.82,30.89,-1.54,1.26,true);
  m.frame(73.06,33.04,-14*DEG,()=>gateway(m,0,0,-1.54,1,true));
  boundary(m,80.82,30.89,76.21,12.11,-1.69,1.38);
  boundary(m,86.69,30.51,98.76,24.47,-1.99,1.41,true);
  boundary(m,86.69,30.51,84.16,19.98,-1.99,1.41);
  boundary(m,83.61,17.78,79.99,4.57,-1.82,1.48,true);
  m.frame(83.89,18.91,76*DEG,()=>gateway(m,0,0,-1.94,1));
  m.frame(67.7,31.26,-14*DEG,()=>laundry(m,0,0,-1.66));
  crocks(m,86.93,13.36,-2.05,72);
  garden(m,86.94,23.03,-2.11,1.94,5.68);
  deck(m,81.52,23.57,2.83,18.94,-2.01,-2.52,0xbca480);
  deck(m,84.86,18.94,3.87,2.16,-2.012,-2.48,0xb59d7e);
  tree(m,78.72,17.86,-1.96,6.13);
  tree(m,81.28,28.22,-2.02,5.61);
  tree(m,98.63,12.49,-2.08,7);
  serviceLine(m,[[99.13,25.16,-2.1],[86.21,30.45,-2.02],[77.83,36.48,-1.95],[66.8,35.89,-1.66]]);
}
export function pukan(m){
  westWing(m);
  mass(m,17.43,4.94,33.86,51.5,-.62,9.37,limestone,TEX.stone);
  elevation(m,5.13,30.69,0,9.26,3,9.37);
  elevation(m,29.73,30.69,0,9.26,3,9.37);
  elevation(m,34.36,-5.46,-PI/2,30.7,9,9.37);
  elevation(m,.5,14.09,PI/2,33.2,10,9.37,true);
  entryway(m,17.43,30.69,0,15.34,0,false);
  m.frame(17.43,4.94,PI/2,()=>roof(m,54.78,37.37,9.58,6.35,'half','clay'));
  mass(m,16.17,-25.49,26.87,9.38,-.35,9.34,limestone,TEX.stone);
  elevation(m,16.17,-30.18,PI,26.87,8,9.34,true);
  elevation(m,29.605,-25.49,-PI/2,9.38,3,9.34);
  elevation(m,2.735,-25.49,PI/2,9.38,3,9.34);
  m.frame(16.17,-21.61,PI/2,()=>roof(m,20.46,30.23,9.52,6.07,'half','clay',.93));
  deck(m,16.33,-32.44,34.77,2.61,.082,-.33,0xb8ae9f);
  paving(m,16.33,-32.44,34.71,2.54,.107,granite,1.28);
  for(let i=0;i<9;i++)shrub(m,3.6+i*2.93,-34.95,0,2.81,1.14+.14*cos(i));
  // The recessed eastern portico and the tall corner lantern are visible
  // across the low houses from the foot of Mount Janam.
  mass(m,36.13,19.67,3.53,19.71,-.61,9.34,limestone,TEX.stone);
  elevation(m,37.895,19.67,-PI/2,19.71,5,9.32);
  entryway(m,37.895,19.67,-PI/2,19.71,-.57,true);
  m.box(41.46,19.67,7.66,19.78,9.13,9.57,limestone);
  m.frame(36.45,19.67,0,()=>roof(m,19.92,22.8,9.63,5.29,'half','clay'));
  m.box(16.86,5.03,19.14,42.6,10.34,14.05,limestone,TEX.stone,1.79,.65);
  m.frame(16.86,5.03,PI/2,()=>roof(m,45.56,21.53,14.19,4.36,'half','clay',.97));
  m.box(24.22,-11.87,19.81,17.82,9.63,17.14,limestone,TEX.stone,1.9,.92);
  for(const i of [-1,0,1])m.frame(34.125,-11.87+i*3.43,-PI/2,()=>{
    panel(m,0,.055,1.84,11.58,4.68,'screen');
    if(m.near)for(const s of both){
      m.box(s*.978,.088,.126,.19,11.48,16.4,chalk);
      m.box(0,.074,2.09,.23,13.92+s*2.39,14.04+s*2.39,chalk);
    }
  });
  m.frame(24.22,-11.87,0,()=>roof(m,22.73,20.72,17.31,4.85,'half','clay'));
  m.box(15.7,-17.06,1.46,1.36,11.54,20.53,0x814333,TEX.stone,.55,.26);
  m.box(15.7,-17.06,1.61,1.55,20.53,20.76,dove);
  // Each flagstone run climbs at a slightly different rate. Leave clearance
  // for the 10 cm quantisation of the ground along the downhill edge.
  for(const [z,d,...levels] of [[-17,16,-.64,-.79,-.943],[-.5,17,-.602,-.744,-.891],
      [11.5,7,-.568,-.695,-.831],[18.5,7,-.496,-.638,-.791],
      [24.5,5,-.47,-.58,-.755],[29,4,-.426,-.546,-.725]]){
    for(let i=0;i<3;i++){
      const x=49.48+1.53*i,y=levels[i];
      deck(m,x,z,1.53,d,y,-1.64,0xb9afa0);
      paving(m,x,z,1.51,d-.04,y+.025,0xbdb3a4,1.57);
    }
  }
  easternLane(m);
  for(const t of [[43.57,3.76,-.25,18.43,true],[48.83,4.84,-.67,9.55],
      [47.6,32.47,-.48,11.54],[54.52,29.98,-1.06,9],[37.94,-28.57,-.11,8.47],
      [36.05,-32.73,-.11,6],[-5.63,31.94,.01,12.56,true],[-33.15,4.66,0,8.76],
      [-18.13,12.47,0,7.75],[-.96,-32.77,0,10.9,true],[-39.62,-28.74,0,8.54]])
    tree(m,...t);
  for(let i=0;i<5;i++){
    shrub(m,38.82,-16.7+i*3.27,-.04,3.32,1.67);
    shrub(m,55.89,7.34-i*3.53,-1.412,3.29,1.62);
  }
  for(const s of both){
    for(let i=0;i<3;i++)shrub(m,17.45+s*(10.7+2.16*i),33.2,0,2.2,1.15);
    {
      const x=47.15,z=19.67+s*10.25;
      m.disc(x,z,.16,-.84,2.98,dove,7);
      m.disc(x,z,.35,2.86,3.04,0x605446,7);
      m.disc(x,z,.27,3.04,3.74,chalk,7);
      m.rect(x,z,.27,.27,3.74);
    }
  }
}

// Ryongtongsa. Each pagoda is built course by course. The west base has
// corner piers only. The east has additional pilasters. The centre slab
// overhangs its single plinth and has three small recesses on each foot.
function dressedBlock(m,width,y,h,tone=1){
  const r=width/2;
  if(!m.near){
    m.box(0,0,width,width,y,y+h,tint(stone,tone));
    return;
  }
  sides(m,width,width,()=>{
    panel(m,0,r,width,y,h,'mineral',tint(0xfff6e9,tone));
  });
  flat(m,0,0,width,width,y+h,tint(stone,tone));
}
function pagodaEave(m,w,y,h,tiers){
  const t=y+h*.47,base=w*.52;
  if(m.near)for(let j=0;j<tiers;j++){
    const q=base+w*.32*(j+1)/tiers;
    m.box(0,0,q,q,y+(t-y)*j/tiers,y+(t-y)*(j+1)/tiers,j%2?0x776b5c:0x8e8070);
  }
  else m.box(0,0,w*.79,w*.79,y,t,0x7b7066);
  const r=w/2,b=w*.233,rim=t+h*.215,crest=y+h;
  for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
    for(const s of both){
      const u=[0,rim,r],v=[s*r,rim+.044,r];
      if(m.near)patch(m,[0,t,r],[s*r,t,r],v,u,'mineral');
      else m.face([0,t,r],[s*r,t,r],v,u,stone);
      m.face(u,v,[s*b,crest,b],[0,crest,b],tint(stone,s>0?1.03:1.08));
      m.face([0,t,r],[s*r,t,r],[s*b,t,b],[0,t,b],0x726757);
    }
    if(m.near&&w>1.55)for(const s of both){
      m.face([s*(r-.085),t+.043,r+.015],[s*(r-.035),t+.043,r+.015],
        [s*(r-.035),t+.094,r+.015],[s*(r-.085),t+.094,r+.015],0x4f473f);
    }
  });
  flat(m,0,0,2*b,2*b,crest,stone);
}
function pagoda(m,x,z,y,side){
  const five=side===0,east=side===1;
  const height=five?6.62:east?4.42:4.13,foot=five?2.28:east?1.79:1.68;
  const slab=five?3.24:foot+.31,core=foot*.85;
  m.frame(x,z,0,()=>{
    if(!m.near){
      const count=five?5:3,base=height*.24,rise=(height-base)/count;
      m.box(0,0,foot,foot,y,y+base,stone);
      m.box(0,0,slab,slab,y+base-.22,y+base,granite);
      for(let i=0;i<count;i++){
        const w=(five?2.28:1.68)*(.94-.114*i),b=y+base+i*rise;
        m.box(0,0,w*.54,w*.54,b,b+rise-.22,stone);
        m.box(0,0,w,w,b+rise-.22,b+rise,granite);
      }
      return;
    }
    m.rect(0,0,slab,slab,y+height);
    const bottom=five?.27:.18,body=five?.78:.62,slabH=five?.18:.145;
    dressedBlock(m,foot,y,bottom,.85);
    dressedBlock(m,core,y+bottom,body,.91);
    if(m.near)sides(m,core,core,()=>{
      const b=y+bottom;
      for(const s of both)m.box(s*(core/2-.076),core/2,.145,.087,b,b+body,0xa79a86);
      if(east){
        m.box(0,core/2,.107,.092,b,b+body,0x9d8e7e);
        for(const u of [b,b+body-.086])m.box(0,core/2,.224,.133,u,u+.086,stone);
      }
      if(five)for(const i of [-1,0,1]){
        const u=i*.63,r=foot/2+.02;
        m.face([u-.096,y+.056,r],[u+.096,y+.056,r],
          [u+.053,y+.166,r],[u-.053,y+.166,r],0x4e453b);
      }
    });
    let at=y+bottom+body;
    if(five){
      for(const w of [2.02,2.23,2.68]){
        dressedBlock(m,w,at,.072,.82);
        at+=.072;
      }
    }
    dressedBlock(m,slab,at,slabH);
    flat(m,0,0,slab,slab,at,0x726653);
    at+=slabH;
    for(const w of five?[1.47]:east?[1.06]:[1.16,.95]){
      dressedBlock(m,w,at,.077,.92);
      at+=.077;
    }
    const floors=five?[1.04,.456,.36,.302,.24]:east?[.78,.38,.3]:[.705,.34,.281];
    const trays=five?[2.23,1.856,1.53,1.26,1.05]:east?[1.76,1.47,1.22]:[1.65,1.39,1.13];
    const cap=five?.27:.391;
    const layer=(y+height-at-cap-floors.reduce((a,b)=>a+b))/trays.length;
    for(const [i,w] of trays.entries()){
      const h=floors[i],width=w*(i?.439:.5);
      dressedBlock(m,width,at,h,.96);
      if(m.near)for(const s of both)for(const t of both)
        m.box(s*(width/2-.026),t*(width/2-.026),.087,.087,at,at+h,0xa29381);
      at+=h;
      pagodaEave(m,w,at,layer,side<0||i<2?4:3);
      at+=layer;
    }
    dressedBlock(m,.48,at,cap*.44,.87);
    dressedBlock(m,.35,at+cap*.44,cap*.56,.96);
  });
}
const lacquer=0x943d31, indigo=0x214b46;
function pillar(m,x,z,b,t,r){
  if(m.near){
    m.box(x,z,r*2.77,r*2.77,b,b+.24,granite);
    m.ring(x,z,r,r,b+.24,r,r,t,tint(lacquer,.95+.076*sin(x-z)),8,null);
    m.ring(x,z,r*1.19,r*1.19,t-.38,r*1.19,r*1.19,t-.26,jade,6,null);
  }else m.box(x,z,2*r,2*r,b,t,red);
  m.rect(x,z,2*r,2*r,t);
}
function bracket(m,x,z,y,k){
  m.box(x,z,.7*k,.75*k,y-.19*k,y+.134*k,indigo);
  m.box(x,z+.2*k,1.1*k,.445*k,y+.132*k,y+.38*k,jade);
  for(const s of both)m.beam([x+.22*k*s,y+.18*k,z],[x+.54*k*s,y+.6*k,z+.68*k],.205*k,red);
  patch(m,[x-.33*k,y+.25*k,z+.418*k],[x+.33*k,y+.25*k,z+.418*k],
    [x+.33*k,y+.64*k,z+.96*k],[x-.33*k,y+.64*k,z+.96*k],'lotus');
}
function gatehall(m,x,z,w,d,y,tall=false){
  const top=y+(tall?5.98:5.02),bay=(w-2.5)/3,rz=d/2-(d<7?1.97:1.24);
  m.frame(x,z,0,()=>{
    for(const s of both){
      const u=s*bay;
      mass(m,u,0,bay,.33,y,top-.57,red);
      if(m.near){
        for(const a of both)panel(m,u,.19*a,bay-.15,y+.075,top-y-1.03,'gate');
        for(let j=0;j<4;j++)for(const a of both)
          m.beam([u+a*bay*.41,y+.7+j*.79,.24],[u+a*bay*.41,y+.84+j*.79,.24],.142,0xc89e58);
      }
      const a=(bay/2-.18)*s;
      mass(m,a,-.91,.18,1.96,y,top-.69,red);
      m.frame(a,-.91,PI/2,()=>{
        for(const q of both)panel(m,0,.12*q,1.89,y+.05,top-y-1.08,'right');
      });
      for(const t of both){
        for(const i of [1,3]){
          const p=i*bay/2*s;
          pillar(m,p,t*rz,y,top-.6,.265);
          if(m.near)m.frame(p,t*rz,t>0?0:PI,()=>bracket(m,0,0,top-1.11,1.15));
        }
      }
      m.box(0,s*rz,w-1.59,.44,top-.82,top-.29,indigo);
      if(m.near)strip(m,0,s*(rz+.237),w-1.61,top-.789,.396,'lotus',2.18);
      m.box(s*bay*1.5,0,.42,d-1.71,top-.88,top-.38,jade);
    }
    m.box(0,0,w-2,.43,top-1,top-.36,jade);
    if(tall){
      m.box(0,rz+.45,3.34,.24,top-1.47,top-.38,wood);
      panel(m,0,rz+.583,3.12,top-1.39,.93,'tablet');
    }
    roof(m,w,d,top,tall?4.5:3.53,'half','temple');
  });
}

function cloister(m,x,z,w,angle,y){
  const eave=y+3.8,posts=Math.max(1,Math.round(w/3.64));
  m.frame(x,z,angle,()=>{
    mass(m,0,-1.74,w,.28,y-.12,eave-.31,white);
    if(!m.near){
      m.box(0,0,w,3.7,eave-.91,eave-.3,indigo);
      for(let i=0;i<=posts;i++){
        const x=(i/posts-.5)*(w-.31);
        m.face([x-.14,y,1.59],[x+.14,y,1.59],[x+.14,eave-.91,1.59],[x-.14,eave-.91,1.59],red);
      }
      roof(m,w+.32,5.3,eave,1.6,'gable','temple');
      return;
    }
    m.box(0,-1.74,w,.346,y-.22,y+.34,granite);
    m.box(0,-1.74,w,.345,y+.33,y+.49,lacquer);
    m.box(0,-1.74,w,.37,eave-.91,eave-.35,jade);
    m.box(0,1.59,w,.38,eave-.93,eave-.34,indigo);
    if(m.near){
      strip(m,0,1.804,w,eave-.88,.41,'lotus',2.61);
      strip(m,0,-1.949,w,eave-.9,.42,'lotus',2.66);
      paving(m,0,0,w,3.4,y+.026,0xbdb6a7,1.4);
    }
    for(let i=0;i<=posts;i++){
      const u=(i/posts-.5)*(w-.31);
      shaft(m,u,1.59,.27,.27,y,eave-.6,lacquer);
      m.rect(u,1.59,.27,.27,eave-.6);
      for(const s of both){
        const z=-1.74+s*.187;
        m.face([u-.12,y+.12,z],[u+.12,y+.12,z],[u+.12,eave-.65,z],[u-.12,eave-.65,z],red);
      }
      m.box(u,1.59,.44,.44,y,y+.26,stone);
      m.box(u,1.59,.56,.64,eave-1.12,eave-.77,jade);
      m.box(u,0,.225,4.18,eave-.82,eave-.53,0x5b382a);
    }
    roof(m,w+.32,5.3,eave,1.6,'gable','temple');
  });
}
function prayerHall(m,x,z,w,d,y,bays,rise,eave){
  const width=w-4.08,depth=d-5.44,bay=width/bays;
  const floor=y+rise,top=floor+eave,ledge=d/2-.78;
  m.frame(x,z,0,()=>{
    deck(m,0,0,w-1.32,2*ledge,floor,y-.12,granite);
    stairs(m,0,ledge,bay*1.59,Math.round(rise/.167),.36,y,floor);
    if(m.near){
      paving(m,0,ledge-.91,w-1.61,1.78,floor+.025,granite,1.09);
      for(const s of both){
        const a=s*bay*.84;
        mass(m,a,ledge+.14,.34,.39,y,floor+.56,stone);
        m.disc(a,ledge+.14,.22,floor+.54,floor+.73,granite,6);
      }
    }
    mass(m,0,0,width,depth,floor,top-.29,white);
    if(!m.near){
      m.box(0,0,width+.43,depth+.43,top-1.48,top-.29,jade);
      m.box(0,depth/2,width,.14,floor,top-1.48,indigo);
      for(let j=0;j<=bays;j++){
        const x=bay*(j-bays/2),z=ledge-.49;
        m.face([x-.19,floor,z],[x+.19,floor,z],[x+.19,top-.75,z],[x-.19,top-.75,z],lacquer);
      }
      roof(m,w,d,top,Math.min(d*.333,5.77),'half','temple');
      return;
    }
    for(const s of both)m.frame(0,0,s<0?PI:0,()=>{
      const z=depth/2;
      m.box(0,z,width+.21,.3,top-1.48,top-.31,jade);
      m.box(0,z,width+.24,.32,floor+.08,floor+.34,red);
      if(m.near)strip(m,0,z+.166,width,top-1.31,.58,'lotus',2.9);
      for(let i=0;i<bays;i++){
        const u=(i+.5-bays/2)*bay;
        if(s<0&&i%2===0)continue;
        const n=s>0?2:1;
        const v=bay-.227;
        for(let j=0;j<n;j++)panel(m,u+v*((j+.5)/n-.5),z+.112,v/n,floor+.31,
          eave-1.68,'shrine',s>0?0xfff8e9:0xccddd2);
        if(m.near)m.box(u,z+.084,v+.14,.23,top-1.8,top-1.51,red);
      }
      for(let j=0;j<=bays;j++){
        const u=bay*(j-bays/2);
        m.box(u,z,.27,.33,floor,top-.56,lacquer);
        if(s>0){
          pillar(m,u,ledge-.49,floor,top-1.04,.228);
          if(m.near)bracket(m,u,ledge-.53,top-1.21,1.21);
        }else if(m.near)m.box(u,z+.28,.5,.93,top-1.16,top-.89,indigo);
      }
      m.box(0,ledge-.51,width+.76,.43,top-.72,top-.39,jade);
      if(m.near)strip(m,0,ledge-.279,width+.85,top-.735,.39,'lotus',2.57);
    });
    for(const s of both)m.frame(0,0,s*PI/2,()=>{
      const b=width/2,n=3;
      for(let j=0;j<=n;j++){
        const u=depth*(j/n-.5);
        m.box(u,b,.23,.32,floor+.14,top-.6,red);
        if(m.near)bracket(m,u,b+.18,top-1.18,1.1);
      }
      m.box(0,b,depth+.11,.27,top-1.31,top-.31,jade);
      if(m.near){
        strip(m,0,b+.148,depth,top-1.24,.61,'lotus',2.6);
        m.box(0,b,depth,.38,floor+.26,floor+.42,lacquer);
        panel(m,0,b+.049,depth/3-.32,floor+.5,eave-1.91,'shrine');
      }
    });
    roof(m,w,d,top,Math.min(d*.333,5.77),'half','temple');
  });
}
function balustrade(m,x,z,u,v,y){
  span(m,x,z,u,v,w=>{
    m.rect(0,0,w,.18,y+.99);
    m.box(0,0,w,.19,y+.85,y+.978,red);
    m.box(0,0,w,.148,y+.18,y+.286,jade);
    if(!m.near)return;
    const n=Math.round(w/.45),start=x===u?0:1,end=x===u||w<5?n:n-1;
    for(let j=start;j<=end;j++){
      const a=w*(j/n-.5);
      if(j%4&&j!==end)shaft(m,a,0,.095,.11,y,y+.88,lacquer);
      else m.box(a,0,.127,.127,y,y+1.057,lacquer);
    }
  });
}
function balcony(m,x){
  const floor=2.72;
  m.frame(x,1.95,0,()=>{
    for(const a of both)for(const z of [-5.33,0,5.33])mass(m,a*2.87,z,.72,.77,-.51,floor,granite);
    deck(m,0,0,7.95,12.85,floor,floor-.42,0x804533);
    for(const s of both){
      m.box(0,6.43*s,8.09,.21,floor-.35,floor,red);
      balustrade(m,3.92*s,-6.36,3.92*s,6.36,floor);
      balustrade(m,3.92*s,-6.36,1.59*s,-6.36,floor);
    }
    balustrade(m,-3.91,6.36,3.91,6.36,floor);
    m.frame(0,-6.425,PI,()=>stairs(m,0,0,3.18,14,.37,.34,floor));
    for(const s of both){
      for(const z of [-5.55,-1.85,1.85,5.55])pillar(m,s*3.21,z,floor,6.5,.191);
      m.box(s*3.21,0,.51,11.81,6.12,6.67,jade);
      m.box(0,s*5.55,7.12,.51,6.09,6.66,indigo);
      if(m.near){
        strip(m,0,s*5.82,7.29,6.13,.38,'lotus',2.26);
        for(const a of both)bracket(m,a*3.21,s*5.55,5.84,1);
      }
    }
    m.frame(0,0,PI/2,()=>roof(m,13.69,8.87,7.03,3.61,'half','temple'));
  });
}
function stoneLamp(m,x,z,y){
  if(!m.near)return;
  m.rect(x,z,.89,.89,y+2.42);
  m.disc(x,z,.58,y,y+.18,stone,8);
  m.ring(x,z,.44,.44,y+.18,.274,.274,y+.47,granite,8);
  m.disc(x,z,.227,y+.47,y+1.24,stone,8);
  m.disc(x,z,.44,y+1.22,y+1.36,granite,8);
  m.disc(x,z,.281,y+1.36,y+1.96,0x4e4639,8);
  if(m.near)for(let i=0;i<6;i++)m.box(x+.29*cos(i*PI/3),z+.29*sin(i*PI/3),.103,.112,y+1.36,y+1.96,stone);
  m.disc(x,z,.52,y+1.96,y+2.06,stone,8);
  m.ring(x,z,.55,.55,y+2.06,.121,.121,y+2.32,granite,8);
  m.disc(x,z,.108,y+2.31,y+2.47,stone,6);
}

function lowerCourt(m){
  // The public road clips the south-west end of the open forecourt.
  stairs(m,4.65,55.89,45.7,4,1.01,-3.48,-2.8);
  deck(m,-15.03,65.03,5.26,1.88,-3.76,-4.81,0xbeb096);
  for(const [a,p,q,y] of [[-18.2,59.93,62.48,-3.48],[-18.2,62.48,64.09,-3.62],
    [-12.4,64.09,69.55,-3.76],[-7.31,69.55,74.27,-3.76],
    [-2.43,74.27,78.65,-3.76],[2.22,78.65,82.31,-3.76]]){
    deck(m,(a+28.83)/2,(p+q)/2,28.83-a,q-p,y,-4.81,0xbeb096);
  }
  // Small white structure along the east edge of the lower square.
  m.frame(26.01,75.23,4.2*DEG,()=>{
    mass(m,0,0,3.17,4.93,-3.81,-1.36,0xf4f0e4);
    m.box(0,0,3.37,5.09,-1.36,-1.23,granite);
    if(m.near){
      sides(m,3.17,4.93,(w,z)=>{
        for(const s of both){
          const x=s*w*.24,u=w*.207;
          m.face([x-u,-2.73,z+.04],[x+u,-2.73,z+.04],[x+u,-1.61,z+.04],[x-u,-1.61,z+.04],0x688780);
        }
        m.box(0,z,w,.19,-2.85,-2.73,chalk);
      });
    }
  });
  for(const [x,z] of [[-8.24,65.86],[24.83,62.92],[27.04,69.21]])shrub(m,x,z,-3.76,3.06,1.46);
  tree(m,22.08,63.11,-3.62,7.37);
}
function templeGround(m){
  lowerCourt(m);
  // Two broad entrance flights lead to a common square. The gate thresholds
  // open on the lower temple courts. Two side stairways reach the rear yard.
  const base=0xc1b297,gravel=0xc9c0ac;
  deck(m,2.4,53.22,52.8,5.34,-2.8,-3.43,base);
  stairs(m,0,48.3,56.2,5,.45,-2.8,-1.94);
  deck(m,2.9,42.92,69.9,10.76,-1.94,-3.5,base);
  stairs(m,.43,33.4,78.8,9,.46,-1.94,-.42);
  deck(m,.5,9.58,85.4,16.84,-.42,-2.87,gravel);
  deck(m,1.02,25.7,84.36,15.4,-.42,-2.87,gravel);
  deck(m,-17,26.75,16.8,12.3,-.26,-.54,granite);
  deck(m,4.27,-25.28,90.92,52.88,.34,-1.67,gravel);
  for(const [x,w,z] of [[-16.12,15.62,4.41],[29.63,14.16,3.31]]){
    deck(m,x,(z+1.16)/2,w,z-1.16,.34,-.56,granite);
    stairs(m,x,z,w-.72,5,.414,-.42,.34);
  }
  stairs(m,-15.55,-55.71,50.96,10,.399,.34,2.04);
  deck(m,-15.55,-66.29,51.28,21.16,2.04,-.31,gravel);
  for(const x of [-32.28,1.63])stairs(m,x,-76.87,5.67,10,.39,2.04,3.74);
  deck(m,-15.18,-89.63,50.74,25.52,3.74,.43,gravel);
  if(!m.near)return;
  for(const [x,z,w,d,y] of [[-16.89,13.38,4.51,13.94,-.42],[-16.95,26.75,5,12.15,-.26],
      [-16.91,28.13,5.33,10.39,-.42],[29.56,19.44,4.91,27.88,-.42],[6.13,17.83,41.68,3.59,-.42],
      [-16.1,-4.66,4.65,17.96,.34],[29.59,-3.72,4.26,13.85,.34],
      [-16.19,-26.86,4.67,7.43,.34],[-31.39,-36.26,3.94,29.98,.34],[-.43,-36.33,3.63,30.17,.34],
      [-16,-18.86,34.73,4.22,.34],[9.68,-12.66,19.53,3.2,.34],
      [-32.26,-64.21,4.61,16.89,2.04],[1.59,-64.21,4.48,16.89,2.04]])
    paving(m,x,z,w,d,y+.023,0xd3c9b6,1.12);
  for(const x of [-36.17,-26.5,-21.13,-10.85,-4.79,4.27]){
    for(const [z,y] of [[-55.83,2.04],[-51.61,.34]]){
      mass(m,x,z,.369,.369,y,y+.91,stone);
      m.disc(x,z,.252,y+.915,y+1.06,granite,7);
    }
    m.beam([x,2.85,-55.83],[x,1.15,-51.61],.135,granite);
    m.rect(x,-53.72,.16,4.22,2.85);
  }
}
export function ryongtong(m){
  templeGround(m);
  gatehall(m,-17,26.75,16.78,12.4,-.26,true);
  gatehall(m,-16.12,-.27,15.71,9.56,.34);
  gatehall(m,29.63,-.83,14.12,8.32,.34);
  balcony(m,-38.64);
  balcony(m,6.61);
  // South and east galleries, including an open transverse passage between courts.
  for(const [x,z,w,a] of [[-29.39,-1.19,10.98,PI],[-3,-1.35,10.77,PI],
    [16.89,-1.41,11.41,PI],[42.88,-1,12.51,PI],[46.96,-25.83,48.36,PI/2],
    [14.06,-32.18,34.36,-PI/2],[14.06,-6.48,5.17,-PI/2],
    [7,-33.31,36.81,PI/2],[-38.53,-30.64,42.14,-PI/2],
    [30.82,-50.03,37.69,0]])cloister(m,x,z,w,a,.34);
  m.frame(10.61,-12.05,0,()=>{
    for(const s of both){
      for(const t of both)pillar(m,s*4.65,t*2.12,.34,4.36,.175);
      m.box(0,s*2.12,10.13,.37,3.95,4.38,jade);
    }
    roof(m,11.54,6.89,4.63,2.24,'hip','temple');
  });
  m.frame(30.81,-50,0,()=>roof(m,11.41,6.77,5.08,2.73,'half','temple'));
  prayerHall(m,-16.13,-39.29,21.47,15.1,.34,5,.86,5.66);
  prayerHall(m,29.51,-18.83,15.59,15.09,.34,3,.68,5.09);
  prayerHall(m,29.72,-36.43,21.01,15.72,.34,5,.84,6.45);
  for(const x of [-38.13,7.42]){
    const angle=x<0?-PI/2:PI/2;
    cloister(m,x,-66.28,21.12,angle,2.04);
    cloister(m,x,-88.73,23.69,angle,3.74);
  }
  for(const x of [-28.92,-2.66])cloister(m,x,-79.56,19.14,0,3.74);
  cloister(m,-15.23,-99.69,50.42,0,3.74);
  gatehall(m,-15.73,-79.69,9.69,6.84,3.74);
  prayerHall(m,-15.56,-67.69,27.83,15.94,2.04,7,1.19,7.24);
  for(const j of [-1,0,1])pagoda(m,-16.18+j*10.43,-18.84,.34,j);
  for(const t of [[-24.27,-26.87,.34],[-7.91,-26.87,.34],[5.98,13.3,-.42]])stoneLamp(m,...t);
  for(const [x,z,w,y] of [[-31,15,4.78,-.42],[-2.4,27.1,5.39,-.42],[20.61,15.22,4.42,-.42],
      [35.83,9.41,3.41,-.42],[12.22,32.49,3.86,-.42],[-26.55,46.98,3.81,-1.94],
      [-7.81,47.13,4.3,-1.94],[16.13,46.87,4.56,-1.94],[30.33,43.27,3.67,-1.94]])
    shrub(m,x,z,y,w,w*.496);
  for(const t of [[-37.22,22.07,-.42,8.12],[37.98,16.56,-.42,9.87],[39.82,27.67,-.42,7.13],
      [-29.13,40.81,-1.94,7.54],[32.24,41.17,-1.94,8.86],[-31.78,-88.76,3.74,8.12],
      [1.67,-90.46,3.74,7.62]])tree(m,...t);
}
