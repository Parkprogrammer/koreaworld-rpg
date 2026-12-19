// Kaesong and Ryokpho. Local +Z follows the processional axis downhill.
// Heights start at the upper lawn. Reconstructed exteriors, not surveyed
// elevations. Each recipe includes the walk from the outer court to the altar.
import { PI, TAU, sin, cos, DEG, TEX, tint } from './model-kit.mjs';

const sides=[-1,1];
const granite=0xc1b49e, marble=0xe4ddca, ashlar=0xcebeaa, grass=0x778342;
const wood=0x834138, umber=0x593633, cream=0xe4cd9c, oxide=0x975942;
const half=PI/2;
const row=(n,f)=>Array.from({length:n},(_,i)=>f(i));

// Horizontal sections [height, half width, half depth, depth shift, colour].
// The small changes of centre give the stone figures a profile from both sides.
function carve(m,x,z,y,c,n,sections,angle=PI/n) {
  const at=([v,w,d=w,offset=0],i)=>[x+w*cos(angle+i*TAU/n),y+v,z+offset+d*sin(angle+i*TAU/n)];
  for(let j=1;j<sections.length;j++){
    const a=sections[j-1],b=sections[j],stone=b[4]??c;
    for(let i=0;i<n;i++){
      const p=at(a,i),q=at(a,i+1);
      if(!b[1])m.tri(q,p,at(b,i),stone);
      else if(!a[1])m.tri(p,at(b,i),at(b,i+1),stone);
      else m.face(q,p,at(b,i),at(b,i+1),stone);
    }
  }
}

function inset(m,x,z,y,w,h,c) {
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],c);
}

function diamond(m,x,z,y,w,h,c) {
  m.face([x-w/2,y,z],[x,y-h/2,z],[x+w/2,y,z],[x,y+h/2,z],c);
}

// The sloped paths have a continuous visible surface and short walkable
// segments. A step and its two adjacent landings meet on exactly the same line.
function court(m,x,w,a,b,y,t=y,colour=grass,paved=false,depth=8) {
  const l=x-w/2,r=x+w/2,low=Math.min(y,t)-depth;
  const n=[l,y,a],e=[r,y,a],s=[r,t,b],u=[l,t,b];
  if(Array.isArray(paved)){
    const [x0,x1]=paved;
    m.face(u,[x0,t,b],[x0,y,a],n,0x788847);
    m.face([x1,t,b],s,e,[x1,y,a],0x7c8549);
    m.wall([x0,t,b],[x1,t,b],[x0,y,a],[x1,y,a],colour,m.near?TEX.paving:0,(x1-x0)/1.25,(b-a)/.91);
  }else if(paved && m.near)m.wall(u,s,n,e,colour,TEX.paving,w/1.25,(b-a)/.91);
  else m.face(u,s,e,n,colour);
  const edge=[u,s,e,n];
  for(let i=0;i<4;i++){
    const p=edge[i],q=edge[(i+1)%4];
    const down=([x,h,z],v)=>[x,h-v,z];
    if(m.near){
      const length=i%2?b-a:w;
      m.wall(down(p,3.86),down(q,3.86),p,q,tint(granite,.78),TEX.stone,length/1.94,7);
      m.face([p[0],low,p[2]],[q[0],low,q[2]],down(q,3.86),down(p,3.86),0x79715a);
    }else m.face([p[0],low,p[2]],[q[0],low,q[2]],q,p,tint(colour,.72));
  }
  if(m.near){
    const count=Math.ceil(Math.abs(y-t)/.17);
    if(!count)m.tread(x,(a+b)/2,w,b-a,y);
    else for(let i=0;i<=count;i++){
      const l=Math.max(0,i-.5),r=Math.min(count,i+.5),d=(b-a)/count;
      m.tread(x,a+(l+r)*d/2,w,(r-l)*d,y+(t-y)*i/count);
    }
  }
}

function flight(m,x,w,a,b,top,num,c=ashlar,jointed=false) {
  const run=(b-a)/num,rise=.18;
  if(!m.near){
    const l=x-w/2,r=x+w/2,t=top-num*rise;
    m.face([l,t,b],[r,t,b],[r,top,a],[l,top,a],c);
  }
  if(m.near)for(let i=0;i<num;i++){
    const z=a+i*run,h=top-i*rise;
    const l=x-w/2,r=x+w/2;
    if(jointed)stoneStep(m,l,r,z,run,h,c,i);
    else{
      m.wall([l,h,z+run],[r,h,z+run],[l,h,z],[r,h,z],tint(c,1.05),TEX.paving,w/1.16);
      m.wall([l,h-rise,z+run],[r,h-rise,z+run],[l,h,z+run],[r,h,z+run],
        tint(c,i%3===0?.78:.86),TEX.stone,w/1.65);
    }
    if(jointed){
      // At a sprint a frame may cover 50 cm. A single 18 cm tread plus
      // the collision radius can push a diagonal approach sideways. Take
      // two height samples across each stone, within 45 mm of its face.
      m.tread(x,z+run*.25,w,run*.5,i?h+.045:h);
      m.tread(x,z+run*.75,w,run*.5,h-.045);
    }else m.tread(x,z+run/2,w,run,h);
  }
  for(const s of sides){
    const u=x+s*(w/2+.13),t=top-num*.18;
    const rail=m.near?[[a-.13,top+.09],[a+.09,top+.2],[b-.14,t+.23],[b+.14,t+.11]]
      :[[a,top+.15],[b,t+.15]];
    const edge=(i,e,base=false)=>[u+e*.149,base?t-.12:rail[i][1],rail[i][0]];
    for(let i=1;i<rail.length;i++){
      m.face(edge(i,-1),edge(i,1),edge(i-1,1),edge(i-1,-1),tint(c,1.08));
      for(const e of sides)m.face(edge(i-1,e,true),edge(i,e,true),edge(i,e),edge(i-1,e),tint(c,.84));
    }
    if(m.near)for(const i of [0,rail.length-1])m.face(edge(i,-1,true),edge(i,1,true),edge(i,1),edge(i,-1),c);
  }
}

function terrace(m,x,w,a,b,y,steps,c,openings) {
  court(m,x,w,a,b,y,y,grass);
  const edges=[x-w/2,...openings.flatMap(([u,d])=>[u-d/2,u+d/2]),x+w/2],h=y-.18*steps;
  for(let i=1;i<edges.length;i+=2){
    const span=edges[i]-edges[i-1],u=edges[i]-span/2;
    m.box(u,b+.09,span,.36,h-.26,y-.12,tint(c,.89),TEX.stone,2.25,.64);
    m.box(u,b+.12,span+.07,.48,y-.12,y+.025,c,TEX.paving,2.25,.34);
  }
  for(const [u,d,run] of openings)flight(m,u,d,b,b+run,y,steps,c);
}

function bank(m,x,w,gap,a,b,y,h) {
  const span=(w-gap)/2;
  for(const s of sides)court(m,x+s*(gap+span)/2,span,a,b,y,h,0x78864b);
}

function path(m,x,width,a,b,y,h) {
  court(m,x,6.4,a,b,y,h,marble,true);
  bank(m,x,width,6.4,a,b,y,h);
  if(m.near)for(const s of sides){
    const u=x+s*3.19;
    m.beam([u,y+.02,a],[u,h+.02,b],.14,granite);
  }
}
// The illustrated slab has a small robed figure among curls of cloud. The
// individual attributes and their order follow the conventional compass
// cycle, with the rat on the uphill side. They are interpreted at this scale.
function zodiac(m,y,z,sign,c) {
  const shade=tint(c,.775),lit=tint(c,1.034),cut=tint(c,.66);
  const mask=(x,h,w,d)=>boss(m,x,y+h,z+.041,w,d,.059,c,6);
  const [ear,tip,high]=[
    [.08,.116,.331],[.101,.201,.338],[.06,.122,.36],[.041,.081,.419],
    [.091,.143,.394],[.054,.064,.317],[.054,.083,.374],[.089,.145,.226],
    [.087,.137,.258],[.019,.041,.381],[.078,.142,.178],[.074,.116,.365]
  ][sign];
  const lean=.024*sin(sign*1.84);
  for(const s of sides){
    const p=(x,h,d)=>[s*x,y+h,z+d];
    m.face(p(0,.164,.063),p(.154,.076,.037),p(.181,-.312,.034),p(0,-.281,.091),s>0?c:lit);
    m.tri(p(.08,-.086,.066),p(.129,-.263,.059),p(.048,-.281,.093),shade);
    m.face(p(.101,.109,.078),p(.205,-.04,.052),p(.062,-.073,.127),p(0,.021,.121),s>0?lit:c);
    m.tri(p(.133,.128,.066),p(.177,.016,.087),p(.193,.091,.041),shade);
    m.tri(p(ear-.035,.273,.056),p(tip,high,.054),p(ear+.036,.243,.059),c);
    m.tri(p(.008,.032,.144),p(.13,.105,.08),p(.092,.017,.11),shade);
    m.tri(p(.006,.239,.117),p(.083,.237,.079),p(.042,.202,.114),cut);
  }
  mask(0,.224,sign===5?.078:.107,.105);
  mask(lean,.185,.058,.043);
  boss(m,0,y+.007,z+.102,.062,.045,.045,lit);
  if(sign===0||sign===7||sign===8)for(const s of sides)mask(s*tip,high-.023,.046,.055);
  if(sign===9)mask(0,.348,.057,.047);
  if(sign===4||sign===1)for(const s of sides)m.tri([s*tip,y+high,z+.059],
    [s*(tip-.043),y+high+.037,z+.062],[s*(tip-.045),y+high-.041,z+.063],shade);
}

function cloudSlab(m,z,w,cap,c,sign,rebuilt) {
  const mid=cap-.961,shade=tint(c,.746),lit=tint(c,1.046);
  for(const s of sides){
    inset(m,0,z+.024,mid+s*.441,w-.134,.037,shade);
    inset(m,s*(w*.5-.072),z+.028,mid-.405,.048,.863,shade);
    // Two incised curls flanking the central figure. The lower one receives
    // the tail of the upper one, in the gaps between the rail and coping.
    const scroll=(cx,h,bend)=>{
      const p=(i,f)=>{
        const t=i/11,a=bend*(t*2.289*PI+PI*.4),r=1.122-.761*t+f;
        return [s*w*(cx+.103*r*cos(a)),mid+h+.138*r*sin(a),z+.043+.083*f];
      };
      for(let j=0;j<11;j++)m.face(p(j,-.128),p(j,.128),p(j+1,.128),p(j+1,-.128),shade);
      const [x,v]=p(11,0);
      boss(m,x,v,z+.041,.057,.046,.042,lit,5);
    };
    scroll(.224,.185,1);
    scroll(.284,-.2,-1);
    m.face([s*w*.239,mid+.331,z+.047],[s*w*.336,mid+.211,z+.052],
      [s*w*.446,mid+.366,z+.048],[s*w*.325,mid+.282,z+.092],lit);
    m.tri([s*w*.29,mid+.192,z+.047],[s*w*.421,mid+.231,z+.044],[s*w*.325,mid+.093,z+.091],c);
    m.tri([s*w*.329,mid-.277,z+.047],[s*w*.453,mid-.179,z+.044],[s*w*.369,mid-.184,z+.093],lit);
  }
  zodiac(m,mid,z,sign,c);
  // Petals on the underside of the capstone, above the carved panel.
  const petals=rebuilt?13:9;
  for(let i=0;i<petals;i++){
    const x=w*((i+.5)/petals-.5);
    const u=w*.451/petals;
    const p=(a,h,t)=>[x+a*u,cap-h,z+t];
    m.face(p(-1,.229,.153),p(-.677,.301,.175),p(0,.331,.182),p(0,.237,.217),lit);
    m.face(p(0,.237,.217),p(0,.331,.182),p(.677,.301,.175),p(1,.229,.153),c);
    m.tri(p(-.884,.233,.17),p(.884,.233,.17),p(0,.262,.215),shade);
  }
}

// Section through the older rail, nomination fig. 67. The 372 mm upper post
// rests on twin 520 mm lotus collars. The intervening baluster carries an
// octagonal rail. Horizontal spacing is compressed to the mapped footprint.
function railing(m,rim,r,cap,i,a,c,rebuilt) {
  const dark=tint(c,.769),shade=tint(c,.87),lit=tint(c,1.046);
  const e=a+half-PI/12,d=(r-.32)*cos(PI/12),z=(rim-r+.32)*cos(PI/12);
  const at=t=>[(r-.32)*cos(t),1.46,(r-.32)*sin(t)];
  m.beam(at(e),at(e+PI/6),.264,c,8);
  m.frame((r-.32)*cos(e),(r-.32)*sin(e),e-half,()=>{
    m.box(0,0,.372,.372,.509,1.653,c);
    carve(m,0,0,0,c,4,[
      [1.636,.264],[1.669,.368],[1.837,.343],[1.903,.232,undefined,0,shade],
      [1.958,.226,undefined,0,dark],[2.045,.368],[2.114,.368],[2.124,.265],
      [2.674,.265],[2.715,.22],[2.715,0]
    ]);
    for(const s of sides){
      m.face([s*.006,1.883,.183],[s*.14,1.823,.291],[s*.224,1.694,.284],[s*.116,1.738,.31],c);
      m.tri([s*.009,1.852,.224],[s*.176,1.672,.281],[s*.031,1.751,.312],shade);
      m.tri([s*.022,1.97,.184],[s*.175,2.058,.28],[s*.056,2.09,.274],shade);
    }
    m.box(0,rim-r+.476,.346,.778,cap-.206,cap+.116,lit);
  });
  m.frame(d*cos(a+half),d*sin(a+half),a,()=>{
    carve(m,0,0,0,c,4,[
      [.808,.239],[.91,.225],[1.015,.146,undefined,0,shade],[1.197,.151],
      [1.304,.236],[1.422,.219],[1.517,.172],[1.519,0]
    ]);
    boss(m,0,1.111,.107,.077,.067,.041,dark);
    boss(m,0,1.46,.134,.119,.119,.054,lit,8);
    diamond(m,0,.216,1.462,.112,.112,shade);
    cloudSlab(m,z,2*rim*sin(PI/12),cap,c,(i+4)%12,rebuilt);
  });
}

// A twelve-sided retaining drum sits inside a separate ring of rail posts.
// The offsets are measured from the two mapped circles or the single larger one.
function mound(m,x,r,high,royal=false) {
  const c=royal?marble:granite,rim=r-(royal?1.44:1.13);
  const cap=royal?2.46:(m.near?2.56:2.04);
  m.frame(x,0,0,()=>{
    const perimeter=row(12,i=>{
      const a=PI/12+i*PI/6;
      return [r*cos(a),r*sin(a)];
    });
    m.block(perimeter,high);
    if(m.near)carve(m,0,0,0,c,12,[
      [0,r],[.197,r,undefined,0,tint(c,.73)],[.197,r-.203],[.509,r-.203,undefined,0,tint(c,.814)],
      [.509,r-.335],[.815,r-.335,undefined,0,tint(c,.899)],[.815,rim+.174],[1.02,rim+.174],
      [1.087,rim+.118],[1.119,rim],[cap-.428,rim,undefined,0,tint(c,.911)],
      [cap-.383,rim+.079,undefined,0,tint(c,.71)],[cap-.336,rim+.164],[cap-.211,rim+.164],
      [cap-.189,rim+.185],[cap,rim+.185],[cap,rim-.26]
    ]);
    else m.ring(0,0,r,r,0,rim,rim,cap,c,12,c,PI/12);
    // A spring lawn in slightly different colours on each of the two tombs.
    const sod=royal?0x7f9342:x?0x899246:0x889744;
    const rings=m.near?9:4,n=m.near?24:12;
    const sections=row(rings+1,i=>{
      const t=i/rings;
      return [cap-.08+(high-cap+.08)*(1-(1-t)**1.83),(rim+.15)*cos(PI/12)*(1-t),undefined,0,
        tint(sod,.88+.16*t)];
    });
    carve(m,0,0,0,sod,n,sections,PI/12);
    for(let i=0;i<12;i++){
      if(!m.near){
        const [px,pz]=perimeter[i];
        const k=(r-.32)/r,u=px*k,v=pz*k;
        if(i%2===0)m.box(u,v,.52,.52,.1,cap+.51,c);
        continue;
      }
      railing(m,rim,r,cap,i,(i+1)*PI/6-half,c,royal);
    }
  });
}

// The old rams have a supporting web of stone between the legs and horns
// swept down the cheeks. Short plinths follow the splayed stance.
function ram(m,y,c) {
  const shade=tint(c,.858),cut=tint(c,.685),lit=tint(c,1.048);
  m.box(0,-.054,.253,.937,y+.089,y+.594,shade);
  carve(m,0,-.083,y,c,8,[
    [.344,.172,.447],[.467,.286,.588],[.748,.302,.647],[.924,.234,.597],
    [.969,.155,.461],[.969,0]
  ]);
  carve(m,0,.338,y,c,8,[[.536,.237,.219],[.818,.254,.257],[1.173,.195,.178,.131],[1.23,0,0,.18]]);
  carve(m,0,.532,y,c,10,[
    [.953,.085,.114,.127],[1.018,.168,.214,.038],[1.149,.196,.25,.033],
    [1.288,.183,.177,-.028],[1.349,.109,.128,-.058],[1.364,0,0,-.049]
  ]);
  for(const s of sides){
    const p=(x,h,z)=>[s*x,y+h,z];
    for(const f of sides)carve(m,s*.155,f<0?-.563:.407,y,c,6,[
      [.094,.111,.138],[.31,.101,.125,-f*.03],[.629,.141,.164,-f*.047],[.762,.098,.121,-f*.067]
    ]);
    const horn=[[.126,1.257,.638],[.184,1.331,.495],[.22,1.28,.364],[.236,1.147,.353],[.23,1.013,.419],[.196,1.027,.502]];
    // Sweep a continuous ridge from the crown down behind the cheek.
    const loop=horn.map(([x,h,z],i)=>{
      const a=horn[Math.max(0,i-1)],b=horn[Math.min(horn.length-1,i+1)];
      const angle=Math.atan2(b[2]-a[2],b[1]-a[1]),r=.077-i*.006;
      return row(5,j=>{
        const t=TAU*j/5,d=r*sin(t);
        return p(x+r*cos(t),h+d*sin(angle),z-d*cos(angle));
      });
    });
    for(let j=0;j<5;j++){
      const k=(j+1)%5;
      for(let i=1;i<loop.length;i++){
        const a=loop[i-1],b=loop[i];
        m.face(a[j],a[k],b[k],b[j],i===1?lit:c);
      }
      const end=loop[loop.length-1];
      m.tri(end[j],end[k],p(.175,1.045,.528),c);
    }
    m.tri(p(.196,1.257,.511),p(.227,1.111,.414),p(.187,1.176,.546),shade);
    m.tri(p(.093,1.179,.744),p(.17,1.211,.663),p(.155,1.156,.71),cut);
    m.tri(p(.044,1.09,.79),p(.086,1.118,.792),p(.072,1.076,.78),shade);
    m.tri(p(0,1.045,.79),p(.118,1.064,.746),p(.068,1.019,.786),cut);
  }
}

// A seated tiger's weight rests on two rounded haunches. The head projects
// beyond the straight forelegs. Keep the compact, weathered ears of the
// older carvings instead of extending them above the crown.
function seatedTiger(m,y,c,rebuilt) {
  const shade=tint(c,.826),cut=tint(c,.673),lit=tint(c,1.058);
  carve(m,0,-.152,y,c,8,[
    [.096,.273,.47],[.403,.313,.497],[.691,.28,.43,.088],[.979,.288,.342,.301],
    [1.194,.242,.24,.391],[1.248,0,0,.403]
  ]);
  for(const s of sides){
    const p=(x,h,z)=>[s*x,y+h,z];
    carve(m,s*.205,-.286,y,c,6,[
      [.095,.124,.244],[.209,.161,.281],[.434,.154,.259],[.557,.112,.189],[.638,0]
    ]);
    carve(m,s*.148,.381,y,c,6,[
      [.094,.134,.191],[.186,.139,.215],[.264,.112,.122,-.046],
      [.628,.108,.133,-.109],[.83,.141,.204,-.157]
    ]);
    for(const u of [.116,.181])m.tri(p(u-.021,.112,.57),p(u+.024,.119,.555),p(u,.196,.556),shade);
    m.tri(p(.334,.256,-.402),p(.324,.224,-.334),p(.298,.51,-.237),shade);
    m.tri(p(.252,.683,.31),p(.238,.417,.332),p(.221,.526,.369),shade);
  }
  const z=rebuilt?.293:.31;
  carve(m,0,z,y,c,10,[
    [.799,.146,.213,.073],[.932,.242,.277,.037],[1.111,.297,.298],
    [1.264,.256,.231,-.022],[1.342,.148,.183,-.038],[1.355,0,0,-.034]
  ]);
  carve(m,0,z+.212,y,c,10,[
    [.824,.126,.127,-.04],[.868,.226,.151],[.932,.244,.163],[1.102,.228,.164],[1.176,.138,.12,-.068],[1.213,0,0,-.098]
  ]);
  for(const s of sides){
    const p=(x,h,d)=>[s*x,y+h,z+d];
    carve(m,s*.176,z-.103,y,c,5,[
      [1.161,.088,.087],[1.273,.096,.101],[rebuilt?1.379:1.327,.063,.057],[rebuilt?1.399:1.341,0]
    ]);
    m.tri(p(.115,1.266,-.034),p(.239,1.247,-.062),p(.193,1.313,-.033),shade);
    m.face(p(.027,1.183,.263),p(.137,1.227,.242),p(.232,1.184,.17),p(.137,1.193,.292),lit);
    m.face(p(.097,1.148,.28),p(.157,1.181,.274),p(.223,1.15,.193),p(.173,1.134,.262),cut);
    m.tri(p(.104,1.141,.282),p(.195,1.101,.231),p(.219,1.151,.198),lit);
    m.face(p(0,.934,.404),p(.146,.933,.367),p(.216,.992,.291),p(0,.989,.403),cut);
    for(const u of [.032,.092,.152])m.face(p(u-.021,.989,.423-.338*u),p(u-.023,.963,.415-.345*u),
      p(u+.02,.954,.413-.326*u),p(u+.02,.989,.42-.367*u),c);
    if(rebuilt)for(let j=0;j<3;j++){
      m.tri(p(.268,1.136-j*.093,.068),p(.245,1.179-j*.086,.09),p(.237,1.17-j*.063,-.107),shade);
    }
  }
  boss(m,0,y+1.077,z+.342,.112,.064,.075,shade);
}

function stoneGuardian(m,y,c,w,d,tiger,rebuilt) {
  m.box(0,0,w,d,y,y+.077,tint(c,.81));
  m.box(0,0,w-.036,d-.044,y+.039,y+.111,c);
  if(tiger)seatedTiger(m,y,c,rebuilt);
  else ram(m,y,c);
}

// Stone sheep, seated tigers and the white horses stand with their muzzle
// pointing along the local +Z axis. A separate neck connects the raised head.
function beast(m,x,z,y,a,kind,c,style) {
  const tiger=kind==='tiger',w=tiger?.63:.58,d=tiger?1.26:1.48;
  m.frame(x,z,a,()=>{
    m.rect(0,.04,w,d+.08,y+1.36);
    if(m.near)stoneGuardian(m,y,c,w,d,tiger,style==='taejo');
  });
}

// A shallow carved boss facing out of the stone. Keep its outer ring embedded
// in the parent plane so that oblique views reveal solid edges.
function boss(m,x,y,z,w,h,depth,c,n=6) {
  const edge=i=>[x+w*cos(i*TAU/n),y+h*sin(i*TAU/n),z];
  for(let i=0;i<n;i++)m.tri(edge(i),edge(i+1),[x,y,z+depth],c);
}

// Kaesong's faces have a single continuous profile from chin to brow. The
// higher tablet bearers wear a stepped cloth cap. The guards have iron neck
// plates and either a small knob or a crest bent towards the nape.
function head(m,y,c,armed,rebuilt,lower) {
  const cut=tint(c,.695),shade=tint(c,.8),lit=tint(c,1.07);
  carve(m,0,0,y,c,8,[
    [2.5,.21,.22,.04],[2.62,.235,.268,.092],[2.76,.313,.322,.07],
    [2.95,.337,.34,.045],[3.11,.337,.353,.012],[3.21,.25,.23]
  ]);
  for(const s of sides){
    const p=(x,h,z)=>[s*x,y+h,z];
    // The brows rise from the bridge. Small triangular sockets sit below.
    m.face(p(.014,2.98,.372),p(.115,3.029,.38),p(.235,2.967,.288),p(.104,2.997,.405),lit);
    m.tri(p(.035,2.956,.384),p(.12,2.98,.397),p(.218,2.914,.308),shade);
    m.face(p(.037,2.883,.391),p(.113,2.932,.406),p(.206,2.881,.338),p(.119,2.893,.416),cut);
    m.tri(p(.048,2.869,.383),p(.128,2.859,.391),p(.202,2.883,.339),lit);
    m.face(p(0,3.01,.38),p(.048,2.993,.354),p(.088,2.788,.366),p(0,2.807,.479),s<0?lit:c);
    m.tri(p(0,2.807,.479),p(.088,2.788,.366),p(0,2.756,.352),shade);
    m.tri(p(0,2.717,.412),p(.09,2.691,.352),p(.061,2.726,.379),cut);
    if(!armed){
      carve(m,s*.298,.024,y,c,5,[[2.692,0],[2.752,.064,.102],[2.969,.073,.094],[3.019,0]]);
      m.tri(p(.307,2.943,.104),p(.365,2.914,.067),p(.324,2.796,.096),shade);
    }
  }
  boss(m,0,y+2.674,.344,.093,.033,.045,lit);
  if(!armed){
    // The two halves of the cap join along a vertical step.
    carve(m,0,.014,y,c,12,[[3.023,.372,.37],[3.081,.398,.401,0,shade],[3.348,.424,.413],[3.35,0]]);
    carve(m,0,-.144,y,c,12,[[3.28,.382,.241],[3.725,.376,.247],[3.755,0]]);
    if(rebuilt)inset(m,0,.397,y+3.101,.244,.037,shade);
    return;
  }
  for(const s of sides){
    const side=s*.34;
    m.box(side,-.056,.106,.344,y+2.663,y+3.087,shade);
    for(let i=0;i<3;i++)m.box(side,-.04,.141,.466,y+2.704+i*.119,y+2.779+i*.119,c);
    m.beam([s*.277,y+3.08,.2],[s*.315,y+2.684,.132],.071,lit);
  }
  m.box(0,-.29,.61,.17,y+2.525,y+3.064,c);
  carve(m,0,0,y,c,12,[[3.036,.401,.422],[3.115,.406,.435,0,shade],[3.242,.368,.388],[3.341,.286,.302],
    [3.394,.175,.185],[3.416,0]]);
  if(!rebuilt){
    carve(m,0,0,y,c,6,[[3.361,.068],[3.438,.079],[3.455,0]]);
    for(const s of sides)m.face([s*.298,y+3.128,.251],[0,y+3.17,.426],
      [0,y+3.209,.411],[s*.306,y+3.147,.233],shade);
    return;
  }
  carve(m,0,0,y,c,6,[[3.345,.083,.105],[3.469,.129,.152,-.031],[3.548,.124,.143,-.107],[3.59,0,0,-.16]]);
  for(const s of sides){
    m.beam([s*.16,y+3.114,.38],[s*.086,y+3.366,.192],.046,lit);
    m.tri([s*.156,y+2.64,.353],[0,y+2.75,.38],[s*.091,y+2.736,.418],shade);
  }
  const tip=lower?2.259:2.354;
  carve(m,0,.385,y,c,6,[[tip,0,0,.096],[2.514,lower?.184:.117,.118,.04],[2.672,.146,.092,-.024]]);
  for(const x of [-.071,.03,.091])m.tri([x-.022,y+2.61,.481],[x*.32,y+tip+.049,.501],[x+.022,y+2.61,.481],shade);
}

// Joined sleeves hanging either side of a court tablet. The cut lines on the
// front continue into the heavier fold under each hand.
function magistrate(m,y,c,rebuilt) {
  const cut=tint(c,.66),shade=tint(c,.84),lit=tint(c,1.05);
  carve(m,0,0,y,c,8,[[.246,.625,.505],[.42,.593,.488],[1.41,.467,.44],
    [1.594,.48,.438],[2.248,.55,.467],[2.479,.527,.425],[2.63,.313,.292],[2.68,.205,.204]]);
  carve(m,0,0,y,shade,8,[[1.358,.473,.417],[1.38,.511,.481],[1.479,.503,.49],[1.51,.467,.422]]);
  for(const s of sides){
    const p=(x,h,z)=>[s*x,y+h,z];
    carve(m,s*.294,.324,y,c,6,[[.215,.174,.192],[.319,.18,.222],[.405,.142,.155],[.43,0]]);
    m.tri(p(.348,.275,.52),p(.226,.271,.535),p(.284,.31,.569),shade);
    carve(m,s*.406,.103,y,c,6,[
      [.61,0,0,.201],[.731,.124,.2,.17],[1.233,.151,.298,.095],
      [1.845,.212,.317,.151],[2.123,.223,.294,.102],[2.416,.158,.224,-.031],[2.535,0]
    ]);
    m.beam(p(.393,1.874,.302),p(.133,2.069,.461),.32,c,7);
    m.beam(p(.224,1.994,.398),p(.153,2.057,.449),.351,lit,7);
    m.face(p(.216,2.063,.597),p(.344,1.963,.552),p(.417,.696,.446),p(.292,.839,.504),shade);
    m.face(p(.286,1.979,.615),p(.352,1.927,.568),p(.422,.688,.435),p(.321,.839,.52),lit);
    for(let i=0;i<3;i++){
      const x=.351+.068*i;
      m.tri(p(x,1.978-.054*i,.598-.041*i),p(x-.039,1.954-.053*i,.613-.041*i),
        p(x-.056,1.02-.103*i,.46-.023*i),shade);
    }
    m.tri(p(.266,2.546,.264),p(.163,2.427,.428),p(.488,2.387,.196),shade);
    m.beam(p(.305,2.483,.335),p(.018,2.299,.422),.068,shade);
    m.tri(p(.081,1.63,.422),p(.193,.289,.5),p(.264,.326,.48),shade);
    m.tri(p(.096,1.546,.425),p(.11,.287,.506),p(.18,.31,.498),lit);
  }
  const w=rebuilt?.181:.215;
  m.face([-w/2,y+1.671,.584],[w/2,y+1.671,.584],[w/2,y+2.552,.456],[-w/2,y+2.552,.456],lit);
  for(const s of sides)m.face([s*w/2,y+1.671,.584],[s*w/2,y+2.552,.456],
    [s*w/2,y+2.49,.31],[s*w/2,y+1.69,.362],shade);
  m.face([-w/2,y+2.552,.456],[w/2,y+2.552,.456],[w/2,y+2.49,.31],[-w/2,y+2.49,.31],c);
}

// Individual lamellae sit against the curved apron. The ridges cast short
// shadows at the edges of the scales, even in a grazing view.
function scales(m,y,z,w,h,cols,rows,c,square) {
  const step=w/cols,lift=h/rows;
  const pt=(x,v,b=0)=>[x,v,z+b-.74*Math.max(0,Math.abs(x)-.206)];
  for(let j=0;j<rows;j++){
    const base=y+j*lift;
    for(let i=0;i<cols;i++){
      const x=(i-(cols-1)*.5)*step,l=x-step*.47,r=x+step*.47;
      const lo=base+(square?.017:lift*.46),top=base+lift;
      const a=pt(l,top),b=pt(l,lo,.016),d=pt(r,lo,.016),e=pt(r,top);
      const f=pt(x,base,.038),g=pt(x,top,.032);
      m.face(a,b,f,g,c);
      m.face(g,f,d,e,tint(c,.937));
    }
  }
}

function guardsman(m,y,c,rebuilt,lower,join) {
  const shade=tint(c,.88),lit=tint(c,1.055),cut=tint(c,.759);
  const sword=rebuilt||lower;
  carve(m,0,0,y,c,8,[
    [.242,.467,.316],[.96,.448,.339],[.962,.583,.468,0,cut],[1.05,.594,.471],
    [1.632,.528,.467],[1.751,.494,.444],[2.33,.587,.479],[2.487,.503,.384],[2.639,.307,.291]
  ]);
  carve(m,0,0,y,shade,8,[[1.537,.521,.422],[1.565,.553,.501],[1.678,.568,.506],[1.709,.48,.41]]);
  for(const s of sides){
    const p=(x,h,z)=>[s*x,y+h,z];
    // Leggings below two separate apron panels and the turned-up stone shoe.
    carve(m,s*.267,.17,y,c,6,[[.245,.213,.347],[.376,.202,.374],[.453,.16,.226],
      [.904,.179,.214],[1.066,.202,.194]]);
    m.beam(p(.155,.407,.39),p(.371,.407,.392),.055,shade);
    m.beam(p(.111,.492,.283),p(.134,.904,.33),.078,shade);
    m.beam(p(.411,.478,.278),p(.391,.933,.31),.076,shade);
    for(let j=0;j<3;j++)m.tri(p(.165,.591+j*.123,.371),p(.363,.612+j*.123,.369),p(.344,.654+j*.123,.369),cut);
    m.beam(p(.469,1.583,.026),p(.481,1.019,.097),.161,c);
    m.beam(p(.468,1.498,.121),p(.469,1.03,.177),.096,lit);
    if(!rebuilt)m.face(p(.084,1.537,.461),p(.304,1.543,.472),p(.393,1.254,.373),p(.064,1.258,.451),lit);
    if(!rebuilt)m.face(p(.098,1.24,.479),p(.296,1.239,.46),p(.384,1.056,.396),p(.081,1.043,.461),shade);
    // Stacked shoulder pieces continue into the ribbed forearm.
    const elbow=p(.445,sword?1.914:1.954,.19),wrist=p(.147,join,.478);
    m.beam(p(.348,2.354,-.03),elbow,.364,c,8);
    carve(m,s*.427,.105,y,c,6,[[1.779,0,0,.098],[1.907,.18,.185,.073],[2.055,.178,.209],[2.127,0]]);
    m.beam(p(.371,2.276,.023),p(.433,2.091,.11),.38,lit,8);
    m.beam(elbow,wrist,.291,lit,8);
    for(let j=0;j<3;j++) {
      const k=.151+j*.125,x=.459-.283*k,h=elbow[1]+(wrist[1]-elbow[1])*k,z=.204+.266*k;
      m.tri([s*(x+.033),h-.104,z+.149],[s*(x+.129),h+.069,z+.053],
        [s*(x+.093),h-.081,z+.143],cut);
    }
    m.beam(p(.217,join+(sword?.042:-.04),.413),wrist,.321,shade,8);
    m.beam(p(.241,2.489,.303),p(.379,2.028,.341),.075,lit);
  }
  if(rebuilt){
    scales(m,y+1.79,.452,.732,.556,6,5,c,lower);
    scales(m,y+1.023,.448,.758,.517,8,5,c,lower);
    m.box(0,.455,.087,.087,y+1.766,y+2.376,lit);
    diamond(m,0,.529,y+2.043,.128,.128,shade);
    m.box(0,.44,.496,.074,y+1.585,y+1.671,lit);
  }else{
    scales(m,y+2.154,.448,.573,.208,6,2,lit,true);
    scales(m,y+1.04,.452,.734,.234,6,2,c,false);
    boss(m,0,y+1.974,.397,.272,.185,.079,lit,8);
    for(const s of sides)m.tri([s*.308,y+2.07,.397],[s*.126,y+1.972,.471],[s*.264,y+1.962,.455],shade);
    diamond(m,0,.49,y+1.976,.155,.148,shade);
  }
  if(!sword)return;
  // In the older pair only the lower figure rests its hands on a long sword.
  m.box(0,.431,.155,.182,y+.238,y+join-.052,c);
  inset(m,0,.555,y+.298,.083,1.064,lit);
  m.box(0,.476,.341,.229,y+1.388,y+1.473,shade);
  for(const v of rebuilt?[.711,1.128]:[1.206])m.box(0,.457,.224,.293,y+v,y+v+.057,shade);
}

// The interlocking hands are cut from one block. Ridges go across its centre
// instead of leaving a gap between the sleeve ends.
function kaesongFigure(m,y,c,armed,rebuilt,lower) {
  const shade=tint(c,.786),lit=tint(c,1.07);
  m.box(0,0,1.087,1.085,y,y+.178,shade);
  m.box(0,0,1.042,1.04,y+.178,y+.252,c);
  const join=armed?(rebuilt||lower?1.703:2.138):2.058;
  if(armed)guardsman(m,y,c,rebuilt,lower,join);
  else magistrate(m,y,c,rebuilt);
  head(m,y,c,armed,rebuilt,lower);
  const h=y+join;
  carve(m,0,.508,h,c,8,[[-.137,0],[-.085,.242,.164],[.073,.237,.176],[.136,0]]);
  for(let j=0;j<3;j++){
    const v=h-.123+j*.067;
    m.face([-.134,v,.624],[.056,v+.021,.702],[.136,v+.097,.663],[-.126,v+.061,.667],lit);
    m.tri([-.124,v,.625],[.094,v+.035,.699],[.129,v+.066,.661],shade);
  }
}

// Paired civil officials hold a tablet in joined sleeves. The warriors wear
// lamellar coats and helmet flaps. At Hyonjong only the lower pair hold stone swords.
function officer(m,x,z,y,side,armed,c,style='tongmyong',lower=false) {
  m.frame(x,z,side*half,()=>{
    // The taller double pedestals at Ryokpho bring the row of eight
    // figures to about four metres, including helmet or cap.
    if(style==='tongmyong'){
      if(!m.near){
        carve(m,0,0,y,c,4,[[0,.807],[2.961,.678],[3.946,.396],[3.984,0]]);
        return;
      }
      const t=y+(armed?.42:.24);
      m.box(0,0,1.412,1.431,y,t,ashlar);
      m.rect(0,0,1.403,1.421,t+.118);
      y=t;
    }
    const helmet=armed?3.57:3.79;
    m.rect(0,0,1.04,1.08,y+helmet);
    if(!m.near){
      carve(m,0,0,y,c,4,[[0,.71],[2.6,.62],[3.6,.41],[3.6,0]]);
      return;
    }
    if(style!=='tongmyong'){
      kaesongFigure(m,y,c,armed,style==='taejo',lower);
      return;
    }
    tongCarving(m,y,armed,c);
    const dark=tint(c,.72),light=tint(c,1.09),shadow=tint(c,.51);
    m.box(0,0,1.09,1.11,y,y+.19,dark);
    m.box(0,0,.98,1,y+.19,y+.27,c);
    carve(m,0,0,y,c,8,[[.26,.53,.47],[.48,.52,.45],[1.53,.42,.4],[1.75,.46,.43],
      [2.32,.57,.43],[2.55,.41,.34],[2.69,.23,.24],[2.77,.2,.23]]);
    carve(m,0,.04,y,c,8,[[2.58,.19,.24,.09],[2.72,.29,.31,.06],[3.06,.32,.34],
      [3.17,.29,.34],[3.27,0]]);
    for(const s of sides){
      const hand=armed?1.76:2.14;
      m.beam([s*.39,y+2.39,0],[s*.47,y+1.82,.21],.38,c,6);
      m.beam([s*.47,y+1.82,.21],[s*.12,y+hand,.54],.34,light,6);
      m.beam([s*.26,y+hand-.05,.4],[s*.19,y+hand,.5],.39,dark,6);
      m.beam([s*.18,y+hand,.54],[s*.018,y+hand,.55],.23,light,5);
      for(let i=0;i<3;i++)inset(m,s*.098,.678,y+hand-.055+i*.06,.129,.022,dark);
      // Raking light catches the eyebrow, eyelid, folds and edge of each ear.
      m.tri([s*.23,y+3.04,.279],[s*.05,y+2.995,.39],[s*.18,y+2.97,.337],dark);
      diamond(m,s*.109,.381,y+2.923,.114,.05,shadow);
      m.tri([0,y+3.01,.375],[s*.096,y+2.814,.379],[0,y+2.819,.473],s>0?light:c);
      m.tri([s*.096,y+2.814,.379],[0,y+2.778,.372],[0,y+2.819,.473],dark);
      m.box(s*.289,.025,.085,.143,y+2.74,y+2.98,c);
      if(armed){
        m.box(s*.312,-.05,.105,.43,y+2.66,y+3.07,dark);
        for(let i=0;i<3;i++)m.box(s*.326,-.064,.13,.42,y+2.66+i*.127,y+2.73+i*.127,c);
        for(let i=0;i<5;i++){
          const v=y+.55+i*.19,p=s*.227;
          m.face([p-.086,v,.412],[p,v-.066,.431],[p+.086,v,.412],[p,v-.008,.433],dark);
        }
      }else{
        m.beam([s*.42,y+1.94,.35],[s*.32,y+.74,.39],.15,c);
        m.beam([s*.248,y+.43,.388],[s*.22,y+1.73,.345],.052,dark);
        m.beam([s*.3,y+2.5,.29],[0,y+2.22,.48],.075,dark);
      }
    }
    inset(m,0,.411,y+2.742,.14,.032,shadow);
    if(armed){
      carve(m,0,0,y,c,8,[[3.04,.39,.42],[3.13,.39,.42],[3.34,.25,.28],[3.39,.11],[3.56,.12],[3.61,0]]);
      m.beam([0,y+.31,.51],[0,y+2.04,.51],.156,c);
      m.box(0,.51,.56,.15,y+1.51,y+1.61,dark);
      for(let j=0;j<3;j++)m.box(0,.51,.22,.21,y+.53+j*.33,y+.59+j*.33,dark);
      for(const s of sides)m.tri([s*.21,y+2.72,.41],[0,y+2.24,.53],[0,y+2.686,.46],dark);
      for(const u of [-.075,0,.075])m.tri([u-.018,y+2.67,.475],[0,y+2.29,.548],[u+.018,y+2.67,.475],c);
    }else{
      m.box(0,-.135,.57,.39,y+3.08,y+3.76,c);
      m.box(0,.112,.64,.43,y+3.07,y+3.41,c);
      m.box(0,.113,.68,.45,y+3.07,y+3.13,dark);
      m.box(0,.536,.185,.083,y+1.91,y+2.56,light);
      diamond(m,0,.354,y+3.266,.27,.18,dark);
    }
  });
}

function table(m,x,z,y,c,w=3.6,d=1.75) {
  m.rect(x,z,w,d,y+.87);
  m.box(x,z,w,d,y+.48,y+.87,c,TEX.stone,4,1);
  if(!m.near)return;
  for(const a of sides)for(const b of sides){
    carve(m,x+a*(w/2-.51),z+b*(d/2-.4),y,tint(c,.86),8,
      [[0,.19],[.14,.29],[.34,.29],[.5,.19]]);
  }
}

function post(m,x,z,y,c) {
  m.rect(x,z,.71,.71,y+3.84);
  if(!m.near){m.box(x,z,.54,.54,y,y+3.75,c);return;}
  carve(m,x,z,y,c,8,[[0,.56],[.29,.56],[.4,.35],[.49,.33],[3.18,.28],
    [3.24,.41],[3.41,.38],[3.47,.23],[3.66,.33],[3.85,.24],[3.91,0]]);
}

function lantern(m,x,z,y,c,tall=false) {
  const h=tall?2.66:1.47,roof=y+h+.71,dark=tint(c,.67);
  m.rect(x,z,1.28,1.28,roof+.7);
  if(!m.near){
    m.box(x,z,.84,.84,y,roof,c);
    m.box(x,z,1.57,1.57,roof,roof+.19,c);
    return;
  }
  m.box(x,z,1.34,1.34,y,y+.17,dark);
  carve(m,x,z,y,c,8,[[.17,.69],[.31,.64],[.42,.42],[h-.36,.41],[h-.19,.75],[h-.1,.74],[h,.53]]);
  m.box(x,z,1.28,1.28,y+h-.1,y+h,c);
  m.box(x,z,.67,.67,y+h,roof,0x635c50);
  for(const u of sides)for(const v of sides)m.box(x+u*.44,z+v*.44,.19,.19,y+h,roof,c);
  m.box(x,z,1.26,1.26,roof-.13,roof,c);
  for(let a=0;a<4;a++)m.frame(x,z,half*a,()=>{
    m.face([-.92,roof+.15,.92],[0,roof,.92],[0,roof+.38,.18],[-.18,roof+.38,.18],c);
    m.face([0,roof,.92],[.92,roof+.15,.92],[.18,roof+.38,.18],[0,roof+.38,.18],c);
    m.beam([-.9,roof+.15,.9],[0,roof,.9],.108,dark);
    m.beam([0,roof,.9],[.9,roof+.15,.9],.108,dark);
  });
  carve(m,x,z,roof,c,8,[[.32,.29],[.46,.33],[.56,.2],[.75,.22],[.87,0]]);
}
// Main ridge and hip tiles follow a rising curve. Three end profiles cover
// the straight gables, pavilion half-hips and Tongmyong's fully hipped gate.
function roof(m,x,z,y,w,d,rise,style='gable',red=false) {
  const peak=style==='peak',hip=style==='hip'||peak;
  const e=style==='gable'?0:peak?.453:hip?.41:.21;
  const tile=red?0x895447:0x675b58,trim=tint(tile,.72);
  const nx=m.near?Math.max(6,Math.ceil(w/1.6)):4,levels=m.near?[0,.19,.42,.69,1]:[0,.42,1];
  const radius=t=>w/2-d*e*(hip?t:Math.min(1,t/.42));
  const pt=(u,t,s)=>[x+u*radius(t),y+rise*(.45*t+.55*t*t)+rise*.22*u**4*(1-.74*t),z+s*d*.5*(1-t)];
  const end=(s,v,t)=>[x+s*radius(t),pt(s,t,1)[1]-(1-v**4)*(1-t)*rise*.22,z+v*d*.5*(1-t)];
  const down=([a,b,c])=>[a,b-.2,c];
  const soffit=(p,q)=>{
    m.face(p,q,down(q),down(p),trim);
    m.tri(down(p),down(q),[x,y-.18,z],tint(wood,.63));
  };
  for(const s of sides){
    for(let i=0;i<nx;i++){
      const a=2*i/nx-1,b=2*(i+1)/nx-1;
      if(m.near)soffit(pt(a,0,s),pt(b,0,s));
      for(let j=1;j<levels.length;j++){
        const u=levels[j-1],v=levels[j];
        m.wall(pt(a,u,s),pt(b,u,s),pt(a,v,s),pt(b,v,s),tile,m.near?TEX.tile:0,w/nx/.257,3);
      }
    }
    if(m.near){
      const n=Math.round(w/.37);
      for(let i=0;i<n;i++){
        const k=2*(i+.5)/n-1,[u,h,v]=pt(k,0,s);
        diamond(m,u,v+.024*s,h-.117,.135,.115,red?cream:0xc3b19c);
        const px=x+(u-x)*.75,h2=h-.34-(h-y)*.23,pz=z+s*d*.19;
        m.face([u-.063,h-.23,v],[u+.063,h-.23,v],[px+.063,h2,pz],[px-.063,h2,pz],
          red?0x98624a:0x805047);
        if(red)diamond(m,u,v+s*.022,h-.25,.113,.089,cream);
      }
    }
    for(const a of sides)for(let j=1;j<levels.length;j++){
      const t=levels[j-1],u=levels[j];
      if(m.near)m.beam(pt(a,t,s),pt(a,u,s),.205,trim);
    }
    const last=hip?1:e?.42:0;
    if(!last && m.near)for(let i=-2;i<2;i++)soffit(end(s,i/2,0),end(s,(i+1)/2,0));
    if(last>0)for(let i=0;i<4;i++){
      const a=i/2-1,b=(i+1)/2-1;
      if(m.near)soffit(end(s,a,0),end(s,b,0));
      for(let j=1;j<levels.length && levels[j]<=last;j++){
        const t=levels[j-1],u=levels[j];
        if(u===1)m.tri(end(s,a,t),end(s,b,t),end(s,0,u),tile);
        else m.wall(end(s,a,t),end(s,b,t),end(s,a,u),end(s,b,u),tile,m.near?TEX.tile:0,d*.9,3);
      }
    }
    if(!hip){
      const r=pt(s,1,1),base=end(s,0,last);
      for(const face of sides){
        m.tri(end(s,face,last),end(s,face/2,last),base,red?oxide:wood);
        for(let j=1;j<levels.length;j++)if(levels[j-1]>=last)
          m.tri(pt(s,levels[j-1],face),base,pt(s,levels[j],face),red?oxide:wood);
      }
      if(m.near){
        const a=pt(s,last,1),b=pt(s,last,-1);
        m.beam(a,b,.22,wood);
        for(let i=-4;i<=4;i++){
          const h=(rise-.14)*(1-Math.abs(i)/5)*.73;
          if(h>.06)insetGable(m,r[0]+s*.034,a[1],z+i*d*(1-last)/10,h,umber);
        }
      }
    }
    if(m.near&&hip&&!peak){
      const [a,t,b]=pt(s,1,1);
      m.beam([a,t,b],[a+.18*s,t+.58,b],.38,oxide,6);
      m.beam([a+.18*s,t+.58,b],[a-.29*s,t+.99,b],.33,oxide,6);
      m.tri([a-.3*s,t+.92,b+.18],[a-.6*s,t+.97,b+.18],[a-.08*s,t+.5,b+.18],cream);
      for(const q of sides){
        const [u,v,w]=pt(s,0,q);
        m.beam([u,v,w],[u-.1*s,v+.47,w-.05*q],.24,oxide,5);
      }
    }
  }
  if(peak)carve(m,x,z,y+rise,0x623b32,m.near?8:4,[[0,.354],[.261,.367],[.84,.471],[.91,0]]);
  if(m.near){
    for(let i=0;i<4;i++)m.beam(pt(i/2-1,1,1),pt((i+1)/2-1,1,1),.28,trim,6);
    m.rect(x,z,w-.35,d-.35,y+rise,y-.24);
  }
}

function insetGable(m,x,y,z,h,c) {
  m.face([x,y,z-.04],[x,y,z+.04],[x,y+h,z+.04],[x,y+h,z-.04],c);
}

function column(m,x,z,y,ceiling,w=.42,foot=.33) {
  m.rect(x,z,w+.21,w+.21,ceiling);
  if(!m.near){m.box(x,z,w,w,y,ceiling,wood);return;}
  m.box(x,z,w+.22,w+.22,y,y+foot,tint(marble,.87));
  m.ring(x,z,w*.54,w*.54,y+foot,w*.49,w*.49,ceiling,wood,8,null);
  m.box(x,z,w+.16,w+.16,ceiling-.46,ceiling-.28,0x4c6553);
  m.box(x,z,w+.32,w+.32,ceiling-.26,ceiling-.04,oxide);
}

// Rhythmic painted brackets on the outer face of the tie beam.
function lintel(m,x,z,y,w,red=false) {
  const ground=red?0x693635:0x3b5c52;
  m.box(x,z,w,.39,y-.61,y,ground);
  if(!m.near)return;
  for(const s of sides){
    const p=z+s*.218;
    for(const dy of [.12,.42])inset(m,x,p,y-.61+dy,w,.05,cream);
    const n=Math.ceil(w/1.19);
    for(let i=0;i<n;i++){
      const u=x+w*((i+.5)/n-.5),t=y-.31;
      diamond(m,u,p,t,w/n*.96,.29,red?0xc69262:0xaec49f);
      diamond(m,u,p+s*.027,t,w/n*.66,.19,oxide);
      diamond(m,u,p+s*.052,t,.13,.145,cream);
    }
  }
  const n=Math.round(w/1.92);
  for(let i=0;i<n;i++){
    const u=x+w*((i+.5)/n-.5);
    m.box(u,z,.22,.61,y-.18,y+.14,wood);
    m.box(u,z,.51,.82,y+.04,y+.24,ground);
    for(const face of sides)diamond(m,u,z+face*.447,y+.133,.33,.14,cream);
  }
}

function door(m,x,z,y,w,h,grille=false) {
  if(!m.near)return;
  inset(m,x,z,y,w,h,umber);
  const panel=grille?0x41433c:0x743931;
  for(const side of sides){
    const u=x+side*w*.247;
    inset(m,u,z+.032,y+.12,w*.44,h-.24,panel);
    if(grille){
      for(let i=-2;i<=2;i++)inset(m,u+i*w*.067,z+.061,y+.63,.048,h-.86,oxide);
      for(let i=0;i<5;i++)inset(m,u,z+.066,y+.69+i*(h-.98)/5,w*.43,.049,oxide);
      diamond(m,u,z+.062,y+.382,w*.239,.31,cream);
      diamond(m,u,z+.091,y+.382,w*.17,.214,oxide);
    }else{
      for(const k of [.17,h-.19])inset(m,u,z+.069,y+k,w*.4,.056,0x4d3730);
      diamond(m,x+side*.135,z+.061,y+h*.45,.174,.206,cream);
      diamond(m,x+side*.135,z+.091,y+h*.45,.105,.137,umber);
    }
  }
}
// The 2011 Kaesong nomination, figures 33 and 35, supplies the shrine plan,
// open porch, separate side stairs and the column spacing of the gate.
function shrine(m,x,z,angle,y) {
  m.frame(x,z,angle,()=>{
    const floor=y+1.08,top=floor+4.65;
    m.box(0,0,11.34,7.06,y,floor,ashlar,TEX.stone,1.8,.46);
    m.box(0,0,9.65,5.48,floor,top,cream);
    m.rect(0,0,9.65,5.48,top);
    m.tread(0,0,11.34,7.06,floor);
    m.box(0,6.41,6.03,6.15,y,floor,ashlar,TEX.stone,1.8,.46);
    m.tread(0,6.41,6.03,6.15,floor);
    for(const s of sides){
      m.frame(s*3.015,7.26,-s*half,()=>flight(m,0,1.77,0,2.16,floor,6));
      for(const a of [-4.82,-2.05,2.05,4.82])column(m,a,s*2.74,floor,top);
      for(const d of [5.68,8.66])column(m,s*2.108,d,floor,top-.54,.4,.76);
      lintel(m,0,s*2.74,top-.11,10.57);
      m.frame(0,0,(1-s)*half,()=>{
        for(const u of [-3.42,0,3.42])door(m,u,2.78,floor,u?2.33:3.67,3.72,true);
      });
      m.frame(s*2.108,5.73,half,()=>lintel(m,0,0,top-.68,6.86));
    }
    roof(m,0,0,top+.11,14.62,8.41,2.84);
    m.frame(0,6.98,half,()=>roof(m,0,0,top-.42,7.68,7.46,2.37));
  });
}

function pavilion(m,x,z,y) {
  m.frame(x,z,half+.024,()=>{
    const floor=y+.18,top=floor+3.36;
    m.box(0,0,4.32,4.04,y,floor,marble);
    m.tread(0,0,4.32,4.04,floor);
    m.box(0,-1.61,3.4,.24,floor,top,wood);
    m.rect(0,-1.61,3.4,.24,top);
    for(const s of sides){
      for(const q of sides)column(m,s*1.67,q*1.61,floor,top,.33,.2);
      m.box(s*1.66,0,.24,3.22,floor,floor+1.45,marble,TEX.stone,.54,.28);
      m.rect(s*1.66,0,.24,3.22,top);
      if(m.near)for(let i=-7;i<=7;i++)m.box(s*1.66,i*.207,.13,.092,floor+1.45,top,wood);
      lintel(m,0,s*1.62,top-.1,3.9);
      door(m,s*1.22,1.66,floor,.84,2.49,true);
      m.rect(s*1.22,1.66,.84,.13,top);
    }
    m.box(0,-.28,1.46,.77,floor,floor+.39,ashlar);
    m.box(0,-.28,.94,.39,floor+.39,floor+2.29,0x544d49);
    m.rect(0,-.28,1.46,.77,floor+2.47);
    m.box(0,-.28,1.24,.63,floor+2.29,floor+2.47,granite);
    roof(m,0,0,top+.09,5.72,5.15,1.67,'half');
  });
}

function taejoGate(m,y) {
  m.frame(-.08,146.16,.011,()=>{
    for(const s of sides){
      for(const x of [-5.97,-2.365,2.365,5.97])column(m,x,s*1.89,y,y+5.24,.46,1.13);
      lintel(m,0,s*1.89,y+5.11,12.94);
      m.frame(s*5.97,0,half,()=>lintel(m,0,0,y+5.11,4.34));
    }
    roof(m,0,0,y+5.42,15.32,7.35,2.6,'half');
  });
}

function clippedPines(m,x,z,y,r,i) {
  if(!m.near)return;
  const leaf=[0x3d5e37,0x526931,0x75833d,0x567040,0x355c3f][i%5];
  carve(m,x,z,y,leaf,7,[[0,r,.88*r],[.49*r,.9*r,.8*r],[.83*r,.55*r,.5*r],[.97*r,0]]);
  if(r>1.03)m.rect(x,z,r,r,y+.84*r);
}

// Freestanding pines frame the approach in the exterior photographs. Keep
// trunks on the lawns so their crowns do not block the paths or stairways.
function pine(m,x,z,y,h,phase) {
  const u=x+.56*sin(phase),v=z+.35*cos(phase);
  m.rect(x,z,.56,.56,y+h*.54);
  m.beam([x,y-.17,z],[u,y+h*.74,v],.38,0x644936);
  if(!m.near){
    carve(m,u,v,y,0x476043,5,[[h*.48,0],[h*.59,2.91],[h*.88,1.94],[h,0]]);
    return;
  }
  for(let i=0;i<4;i++){
    const a=phase+i*2.36,r=i===3?0:h*(.241-.042*i);
    const px=u+r*cos(a),pz=v+r*sin(a),h0=y+h*(.46+.116*i),w=h*(.24-.017*i);
    const k=(h0-h*.17-y)/(.74*h);
    m.beam([x+k*(u-x),h0-h*.17,z+k*(v-z)],[px,h0+.34,pz],.161,0x6a5140);
    carve(m,px,pz,h0,tint(0x415e3c,.88+i*.063+.1*cos(phase)),6,
      [[0,0],[h*.06,w,w*.91],[h*.136,w*.68,w*.64],[h*.183,0]],a);
  }
}
// Hyonjong. The west and east circles are ways 697511951 and 697511952.
// The upper wall has two stairways. The central one only reaches the lanterns.
export function hyonjong(m) {
  const x=7.185;
  terrace(m,x,38,-11.8,10,0,5,granite,[[2.93,1.91,1.72],[11.44,1.91,1.72]]);
  terrace(m,x,38,10,15,-.9,5,granite,[[x-11.93,1.68,1.66],[x,2.27,1.66],[x+11.93,1.68,1.66]]);
  court(m,x,38,15,20.1,-1.8);
  flight(m,x,2.66,20.1,33.3,-1.8,40,granite);
  bank(m,x,38,2.66,20.1,33.3,-1.8,-9);
  court(m,x,38,33.3,48.9,-9);
  for(const s of sides){
    const u=x+s*x,r=s<0?6.83:6.61;
    mound(m,u,r,s<0?6.5:6.36);
    table(m,u,8.12,0,granite);
    lantern(m,u,12.97,-.9,granite);
    post(m,x+s*15.96,8.08,0,granite);
    for(const d of [-.93,.93]){
      officer(m,x+s*14.92,13.18+d,-.9,s,false,granite,'hyonjong',d>0);
      officer(m,x+s*14.92,18.23+d,-1.8,s,true,granite,'hyonjong',d>0);
    }
    for(const [i,deg] of [-52,44,72,101,129,157,185,214].entries()){
      const a=deg*DEG*s;
      beast(m,u+(r+.96)*sin(a),(r+.96)*cos(a),0,-a,i%2?'tiger':'sheep',granite,'hyonjong');
    }
    m.box(x+s*18.37,-1.3,.69,20.75,0,1.28,granite,TEX.stone,1.9,.54);
    m.rect(x+s*18.37,-1.3,.69,20.75,1.28);
    if(m.near){
      for(let i=0;i<6;i++)for(let j=0;j<5;j++){
        const z=21.55+i*2.16+.29*sin(i+j*11),r=1.27+.51*cos(i*3+j);
        const u=x+s*(3.52+3.11*j+.31*sin(i*8+j));
        clippedPines(m,u,z,-2.33-(z-20.1)*7.2/13.2,r*1.52,2*i+j);
      }
    }
  }
  m.box(x,-11.12,37,.76,0,1.31,granite,TEX.stone,1.9,.56);
  m.rect(x,-11.12,37,.76,1.31);
  for(const s of sides){
    pine(m,x+s*17.21,-5.83,0,9.81,s);
    pine(m,x+s*13.27,-9.28,0,10.91,s*3);
    pine(m,x+s*4.88,-9.41,0,8.85,s*2);
  }
  pine(m,-6.3,37.18,-9,9.52,1.41);
  pine(m,24.25,46.56,-9,8.97,-.41);
  shrine(m,17.25,37.33,-.031,-9);
}

// Hyonrung. The steps and hall centres follow the mapped route. The close
// pair of small stele pavilions face west across the approach.
export function taejo(m) {
  terrace(m,0,36,-15.46,16.24,0,9,marble,[[-.4,4.02,2.72]]);
  terrace(m,0,36,16.24,22.58,-1.62,8,marble,[[-.4,4.02,2.46]]);
  terrace(m,0,39.6,22.58,29,-3.06,15,marble,[[-.4,6.11,4.62]]);
  court(m,-.4,40,29,33.62,-5.76);
  mound(m,0,10.34,8.5,true);
  table(m,0,13.17,0,marble,4.06,1.88);
  lantern(m,-.4,20.56,-1.62,marble,true);
  for(const s of sides){
    post(m,s*14.96,14.5,0,marble);
    for(const f of sides){
      beast(m,s*10.84,f*10.84,0,-s*(f>0?PI/4:PI*.75),'tiger',marble,'taejo');
      officer(m,s*11.84,20.74+1.176*f,-1.62,s,false,marble,'taejo',f>0);
      officer(m,s*11.84,26.91+1.31*f,-3.06,s,true,marble,'taejo',f>0);
      m.box(s*17.17,f*8.64,1.68,11.86,0,1.75,ashlar,TEX.stone,1.78,.48);
      m.rect(s*17.17,f*8.64,1.68,11.86,1.75);
    }
  }
  m.box(0,-14.96,36,1.52,0,1.84,ashlar,TEX.stone,1.78,.48);
  m.rect(0,-14.96,36,1.52,1.84);
  path(m,-.21,60,33.62,66.27,-5.76,-7.18);
  flight(m,-.05,6.4,66.27,69.58,-7.18,10);
  bank(m,-.05,60,6.4,66.27,69.58,-7.18,-8.98);
  court(m,0,62,69.58,83.5,-8.98,-8.98,marble,true);
  shrine(m,-21.7,71.56,.049,-8.98);
  pavilion(m,20.65,80.5,-8.98);
  pavilion(m,20.96,74.56,-8.98);
  path(m,.07,57.6,83.5,134.17,-8.98,-13.66);
  flight(m,.11,6.41,134.17,135.8,-13.66,5);
  bank(m,.11,57.6,6.41,134.17,135.8,-13.66,-14.56);
  court(m,0,57.6,135.8,151.25,-14.56,-14.56,marble,true);
  taejoGate(m,-14.56);
  flight(m,-.14,10,151.25,154.74,-14.56,10);
  bank(m,-.14,49,10,151.25,154.74,-14.56,-16.36);
  court(m,-.14,21,154.74,170.6,-16.36,-16.36,ashlar,true);
  for(const s of sides){
    pine(m,s*5.9,-12.68,0,10.42,s*2.1);
    pine(m,s*14.7,-9.14,0,11.66,s*.88);
    pine(m,s*25.3,42,-6.1,9.91,s*1.69);
    pine(m,s*27.9,61,-6.94,8.24,s*3.28);
    pine(m,s*26.2,102.1,-10.72,10.84,s*2.63);
    pine(m,s*25.1,127.3,-13.05,9.16,s*1.03);
  }
}
// Ryokpho. The paired rows in the photographs are eight statues and eight
// horses. The first and third horses on the west wear long coats of mail.
// A recessed web of rough stone supports each riderless horse.
function stoneHorse(m,x,z,side,index) {
  m.frame(x,z,side*half,()=>{
    const heavy=side<0,mail=heavy&&index%2===0;
    const scale=heavy?1:.904;
    const c=marble,cut=0x988d7b,shade=tint(c,.828),lit=tint(c,1.072);
    const h=v=>v*scale;
    m.rect(0,.247,1.269,3.642,h(3.024));
    if(m.near)m.box(0,.079,1.263,2.963,0,.149,ashlar);
    if(!m.near){
      m.box(0,-.087,1.131,2.518,0,h(1.858),c);
      m.beam([0,h(1.448),.798],[0,h(2.577),1.105],.764,c,3);
      m.beam([0,h(2.523),1.068],[0,h(2.161),1.974],.511,c,3);
      return;
    }
    m.box(0,-.045,.573,1.699,.142,h(1.23),0xb5a996,TEX.stone,.61,.36);
    const carved=(x,z,p,n=8,col=c)=>carve(m,x,z,0,col,n,p.map(([u,...s])=>[h(u),...s]));
    for(const s of sides){
      const front=(heavy?s<0:s>0)===(index%2===0);
      carved(s*.36,-.882,[[.149,.185,.227],[.348,.149,.192],[.712,.123,.166,-.113],
        [1.015,.221,.288],[1.386,.269,.348,-.029]],6);
      if(front&&!mail){
        const knee=[s*.358,h(.932),1.253],toe=[s*.37,h(.451),.936];
        m.beam([s*.301,h(1.312),.875],knee,.335,c,6);
        m.beam(knee,toe,.216,c,6);
        carved(s*.361,.92,[[.344,.143,.171],[.466,.154,.164],[.595,.124,.139]],6,shade);
        m.beam([s*.359,h(.49),.937],[s*.254,h(.484),.603],.19,shade);
      }else{
        carved(s*.352,.914,[[.145,.171,.224],[.306,.14,.192],[.491,.1,.127,-.014],
          [.783,.157,.187,.022],[.953,.142,.192],[1.312,.24,.292]],6);
      }
    }
    carved(0,-.031,mail?[[.462,.623,1.323],[.717,.625,1.339],[1.28,.603,1.315],
      [1.644,.562,1.28],[1.884,.386,1.083],[1.966,0]]:
      [[.855,.214,.854],[.998,.442,1.123],[1.348,.563,1.346],[1.695,.541,1.272],[1.886,.397,1.047],[1.955,0]]);
    carved(0,.847,[[1.116,.423,.467],[1.752,.406,.542,.089],[2.33,.335,.422,.148],
      [2.672,.263,.376,.296],[2.768,.102,.202,.363]]);
    carved(0,1.606,[[1.993,0,0,.271],[2.051,.176,.202,.261],[2.224,.253,.386,.133],
      [2.472,.302,.523],[2.704,.218,.402,-.174],[2.79,.122,.167,-.238],[2.796,0,0,-.248]]);
    m.box(0,-.137,.98,1.217,h(1.718),h(1.993),shade);
    for(const s of sides){
      const p=(a,b,d)=>[s*a,h(b),d];
      const strap=(a,b,w=.057,color=cut)=>m.beam(p(...a),p(...b),w,color);
      // Ear, eye cup, bit, rein and the carved folds at the breast.
      m.face(p(.13,2.633,1.163),p(.218,3.034,1.038),p(.221,2.922,1.227),p(.243,2.617,1.349),c);
      m.tri(p(.122,2.665,1.192),p(.215,2.959,1.122),p(.151,2.753,1.306),cut);
      m.frame(s*.276,1.624,-s*half,()=>{
        boss(m,0,h(2.49),-.026,.144,.129,.068,shade);
        boss(m,-.015,h(2.481),.027,.088,.072,.051,lit);
        boss(m,-.023,h(2.472),.065,.033,.03,.02,cut,5);
      });
      strap([.227,2.615,1.382],[.269,2.288,1.765]);
      strap([.263,2.278,1.738],[.195,2.148,2.009],.066,shade);
      strap([.183,2.16,1.992],[.387,1.999,1.038],.054);
      strap([.381,2.01,1.064],[.536,1.738,.25],.068);
      m.tri(p(.158,2.14,1.935),p(.102,2.192,2.047),p(.178,2.182,1.953),cut);
      if(mail){
        m.face(p(.438,.523,1.307),p(.443,1.82,1.22),p(.283,2.347,1.426),p(.426,.619,1.358),c);
        for(let j=0;j<9;j++){
          const a=.511+j*.129,r=.595-.071*a;
          m.face(p(r,a,-.996),p(r,a,.998),p(r,a+.027,.986),p(r,a+.027,-.992),shade);
          const f=.43-.015*j;
          m.face(p(.01,a,1.437),p(f,a,1.276),p(f,a+.028,1.272),p(.01,a+.028,1.434),shade);
        }
        for(let i=0;i<8;i++){
          const a=i*.147,y=1.812+a*.702,z=1.03-a*.477;
          m.tri(p(.35-.057*i,y,z),p(.35-.057*i,y+.158,z-.045),p(.29-.044*i,y+.228,z-.189),shade);
        }
      }else{
        for(let i=0;i<4;i++){
          const a=.103+i*.091,y=1.481+a*.471,z=1.449-.364*a;
          m.tri(p(a-.053,y,z),p(a,y-.185,z+.031),p(a+.053,y+.024,z-.036),shade);
        }
        strap([.39,1.738,1.261],[.098,1.536,1.456],.055,shade);
      }
      // Curved saddlecloth with a projecting stirrup, seen in profile.
      m.face(p(.51,1.837,-.83),p(.518,1.872,.531),p(.61,1.188,.506),p(.593,1.21,-.816),c);
      m.face(p(.59,1.262,-.818),p(.608,1.212,.481),p(.609,1.259,.48),p(.598,1.316,-.81),shade);
      strap([.513,1.963,-.08],[.64,1.168,-.088],.084,shade);
      m.frame(s*.641,-.088,-s*half,()=>{
        for(const f of sides){
          m.beam([0,h(1.197),0],[f*.139,h(1.064),0],.063,cut);
          m.beam([f*.139,h(1.064),0],[f*.139,h(.929),0],.059,shade);
        }
        m.beam([-.166,h(.929),0],[.166,h(.929),0],.069,cut);
      });
    }
    if(mail)for(let j=0;j<5;j++){
      const v=2.169+.121*j,f=.71+j*.067;
      m.tri([0,h(v),f],[0,h(v+.207),f-.179],[0,h(v+.171),f+.129],shade);
    }
    m.beam([0,h(1.732),-1.114],[0,h(.514),-1.372],.23,shade);
    boss(m,0,h(2.127),2.046,.132,.038,.043,cut);
    if(!mail)boss(m,0,h(1.469),1.389,.116,.109,.114,lit,8);
  });
}

// The two small tigers stand on deep blocks in the band of river gravel.
function stoneTiger(m,x,z) {
  const c=marble,shade=0xb9b09c,dark=0x75685b;
  m.frame(x,z,0,()=>{
    m.rect(0,.037,1.102,1.951,1.779);
    m.box(0,0,1.137,1.939,.026,.332,ashlar);
    if(!m.near){
      m.box(0,-.049,.749,1.555,.331,1.17,c);
      m.box(0,.651,.606,.611,1.139,1.725,c);
      return;
    }
    carve(m,0,-.18,0,c,8,[[.321,.207,.639],[.596,.331,.703],[.921,.412,.885],
      [1.176,.341,.779],[1.265,.148,.48,.087],[1.27,0]]);
    for(const s of sides){
      const foot=(z,v)=>carve(m,s*.252,z,0,c,7,[[.324,.184,.237],[.464,.173,.219],
        [.634,.119,.146,-.084],[.997,v,.226,-.121],[1.184,.141,.216,-.13]]);
      foot(.686,.208);foot(-.544,.183);
      for(let j=-1;j<=1;j++)carve(m,s*.249+.093*j,.842,0,c,6,[[.324,.06,.087],[.391,.061,.091],[.432,0]]);
      const p=(a,b,d)=>[s*a,b,d];
      for(let i=0;i<3;i++)m.tri(p(.354,.842,-.339+.171*i),p(.381,1.05,-.407+.171*i),p(.382,1.042,-.281+.171*i),shade);
    }
    carve(m,0,.456,0,c,8,[[.763,.21,.247],[1.046,.392,.335],[1.389,.305,.337],[1.469,0]]);
    carve(m,0,.701,0,c,9,[[1.158,.21,.173],[1.352,.347,.289],[1.512,.338,.302],
      [1.648,.226,.212],[1.693,0]]);
    for(const s of sides){
      carve(m,s*.247,.561,0,c,6,[[1.489,.091,.096],[1.661,.089,.082],[1.712,0]]);
      diamond(m,s*.139,.964,1.551,.106,.053,dark);
      m.beam([s*.233,1.633,.859],[s*.061,1.569,1.021],.061,c);
      boss(m,s*.083,1.455,.938,.161,.108,.203,c,7);
      m.tri([s*.161,1.418,1.056],[s*.119,1.299,1.062],[s*.091,1.424,1.053],c);
    }
    boss(m,0,1.344,.976,.191,.086,.046,dark,8);
    boss(m,0,1.513,1.092,.098,.051,.048,shade);
    carve(m,0,.922,0,c,6,[[1.214,0],[1.274,.183,.116],[1.297,.157,.117]]);
    m.beam([0,.874,-.746],[.284,.619,-.786],.171,shade,6);
  });
}

// Curved bands follow the shoulders and the mail apron rather than being
// painted through the hands of the sword-bearing figures.
function tongCarving(m,y,armed,c) {
  const shade=tint(c,.79),cut=tint(c,.694),light=tint(c,1.069);
  if(armed){
    for(const s of sides){
      const p=(x,v,z)=>[s*x,y+v,z];
      // Lamellar ridges continue around the outside of each leg.
      for(let j=0;j<10;j++){
        const h=.386+j*.122,a=.474-.072*(h-.39),r=.436-.04*(h-.39);
        const q=(x,d,b)=>p(x,h+b,d);
        m.face(q(.093,r,0),q(.17,r,.028),q(a*.568,r,.028),q(a*.57,r,0),shade);
        m.face(q(a*.568,r,.028),q(a,.156,.028),q(a,.152,0),q(a*.57,r,0),shade);
        m.face(q(a,.156,.028),q(a,-.173,.028),q(a,-.174,0),q(a,.152,0),shade);
        if(j%2)m.face(q(a+.003,.036,.01),q(a+.008,.071,.01),q(a+.012,.071,.099),q(a+.004,.03,.094),shade);
      }
      for(let j=0;j<4;j++){
        const v=2.019+j*.105;
        m.face(p(.063,v,.407),p(.219,v,.407),p(.217,v+.027,.407),p(.063,v+.027,.407),shade);
        m.face(p(.251,v,.365),p(.361,v,.241),p(.358,v+.028,.245),p(.252,v+.028,.367),shade);
      }
      // Turned-up shoe under each hanging plate.
      carve(m,.24*s,.334,y,c,7,[[.262,.147,.204],[.337,.178,.222],[.453,.141,.18],[.523,0]]);
      m.beam(p(.35,.342,.471),p(.144,.344,.546),.046,shade,3);
      for(let j=0;j<4;j++){
        const x=.169+j*.072,t=1.82-.01*j;
        m.face(p(x,t-.173,.619-.741*(x-.184)),p(x,t+.11,.619-.741*(x-.184)),
          p(x+.032,t+.121,.607-.741*(x-.184)),p(x+.032,t-.158,.607-.741*(x-.184)),cut);
      }
      m.beam(p(.164,3.098,.388),p(.227,3.26,.163),.059,shade);
    }
    diamond(m,0,.422,y+3.116,.172,.177,shade);
    diamond(m,0,.449,y+3.121,.096,.101,light);
  }else{
    for(const s of sides){
      const p=(x,h,z)=>[s*x,y+h,z];
      // Deep sleeves, with several nested folds below the joined hands.
      carve(m,.403*s,.215,y,c,7,[[1.244,0],[1.31,.117,.204],[1.742,.206,.291],
        [2.146,.177,.229],[2.328,.113,.192],[2.373,0]]);
      for(let j=0;j<3;j++){
        const h=2.066-.156*j;
        const q=(a,v,u)=>p(a,h+.245*(v-.52)**2-.237*sin(PI*v)+u,.597-.272*v);
        for(let i=0;i<4;i++){
          const a=i/4,b=(i+1)/4;
          m.face(q(.255+a*.346,a,0),q(.255+b*.346,b,0),q(.255+b*.346,b,.032),q(.255+a*.346,a,.032),shade);
        }
      }
      for(let j=0;j<3;j++){
        const h=.339+j*.112;
        m.face(p(.097,h,.429),p(.28,h+.1,.398),p(.27,h+.137,.397),p(.088,h+.032,.437),shade);
        m.tri(p(.277,h+.093,.399),p(.289,h+.138,.397),p(.411,h-.017,.282),shade);
      }
      m.face(p(.055,1.705,.423),p(.074,.294,.46),p(.163,.37,.479),p(.143,1.626,.433),light);
      // A prominent chin and moustache on the stone bust.
      m.tri(p(.023,2.83,.387),p(.164,2.761,.32),p(.021,2.779,.393),shade);
      m.face(p(.145,2.724,.329),p(.041,2.486,.366),p(0,2.509,.446),p(0,2.717,.421),c);
    }
    inset(m,0,.344,y+3.231,.444,.028,shade);
    m.tri([-.137,y+1.737,.448],[0,y+1.595,.485],[.147,y+1.739,.452],shade);
  }
}

// The four steles stand on the east, opposite the ritual halls. Two have
// turtle pedestals and different crown profiles. Each has a modern reading
// stone beside it. The monument to the rebuilding stands by the lower court.
function strokes(m,x,y,z,dx,dy,w,c) {
  const scale=w/(2*Math.hypot(dx,dy)),a=dy*scale,b=-dx*scale;
  m.face([x+a,y+b,z],[x-a,y-b,z],[x+dx-a,y+dy-b,z],[x+dx+a,y+dy+b,z],c);
}

function crest(m,x,y,z,w,h,c) {
  const p=(i,f)=>{
    const a=i*.571,b=1-.052*i+f;
    return [x+w*b*cos(a),y+h*b*sin(a),z];
  };
  for(let i=0;i<13;i++)m.face(p(i,-.092),p(i,.092),p(i+1,.092),p(i+1,-.092),c);
}

function capStone(m,y,w,d,h,round) {
  const shade=0xc6bda9,light=0xf1ebdb;
  m.box(0,0,w*.81,d*.84,y,y+.12,ashlar);
  if(!m.near){
    m.box(0,0,w,d,y+.109,y+(round?.74:h),marble);
    return;
  }
  if(round){
    // Coiled relief, with a central cleft between the two dragons.
    m.box(0,0,w*.845,d*.88,y+.087,y+h*.588,shade);
    for(const s of sides){
      carve(m,s*w*.225,0,y,marble,8,[[.097,w*.273,d*.48],[.396,w*.297,d*.53],
        [.782,w*.244,d*.496],[.925,w*.186,d*.39],[1.057,0]]);
      for(const q of sides)m.frame(0,0,q<0?PI:0,()=>{
        const z=d*.501;
        boss(m,w*.206*s,y+.712,z-.093,.334,.286,.114,light,9);
        crest(m,w*.206*s,y+.713,z+.038,.261,.218,0xb1a896);
        boss(m,.175*s,y+.463,z-.039,.221,.163,.142,marble,8);
        boss(m,.16*s,y+.487,z+.095,.061,.043,.036,shade);
        m.tri([.452*s,y+.219,z],[.079*s,y+.354,z+.035],[.225*s,y+.24,z+.038],shade);
      });
    }
  }else{
    const a=w*.5,b=d*.5;
    m.ring(0,0,a*1.18,b*1.18,y+.115,a*1.414,b*1.414,y+h*.82,marble,4,marble,PI/4);
    for(const s of sides)m.frame(0,0,s<0?PI:0,()=>{
      const p=(t,v)=>[t*w,y+h*(.619+.068*cos(t*14)+v),b+.023];
      for(let j=0;j<10;j++){
        const k=j*.1-.5;
        const a=p(k,.156),u=p(k+.1,.156),b=p(k,.248),v=p(k+.1,.248);
        m.face(a,u,v,b,light);
        const top=([x,t])=>[x,t,0];
        m.face(b,v,top(v),top(b),ashlar);
        const x=(j-4.5)*w*.088;
        diamond(m,x,d*.493,y+h*(.524+.062*sin(j*1.853)),.103,.116,shade);
      }
      for(const s of sides){
        const z=d*.5+.056;
        const q=(i,v)=>[w*s*(.02+i*.056),y+.318+.071*sin(i*.766)+v,z];
        for(let i=0;i<7;i++)m.face(q(i,0),q(i+1,0),q(i+1,.059),q(i,.059),shade);
        boss(m,.152*s,y+.336,z-.042,.143,.099,.082,light);
      }
    });
  }
}

function turtleStele(m,x,z,y,round) {
  m.frame(x,z,half,()=>{
    const shade=0xbbb39e,light=0xf2ecdf;
    m.rect(0,.198,2.147,3.074,y+4.38);
    m.box(0,0,4.43,4.19,y,y+.053,grass);
    m.box(0,.096,2.21,2.898,y+.043,y+.145,ashlar);
    m.box(0,-.064,1.107,.55,y+.763,y+3.481,0xdcd6ca);
    if(!m.near){
      m.box(0,.04,1.803,2.395,y+.144,y+.876,marble);
      m.box(0,1.227,.527,.632,y+.218,y+1.129,marble);
    }else{
      carve(m,0,0,y,marble,10,[[.129,.721,.93],[.244,.978,1.28],[.387,1.039,1.331],
        [.466,1.027,1.323,0,shade],[.588,.933,1.16],[.856,.58,.667],[.92,.563,.659],[.928,0]]);
      // Carved shell and separate toes below the rim.
      for(const s of sides){
        for(const f of sides){
          const v=f*(f>0?1.047:.926);
          carve(m,s*.827,v,y,marble,6,[[.128,.245,.311],[.233,.224,.304],
            [.362,.209,.251,-.139*f],[.404,.166,.17,-.241*f]]);
          for(let j=-1;j<=1;j++)boss(m,s*.843+j*.096,y+.196,v+f*.216,.058,.069,.149*f,light);
        }
        for(let i=-2;i<=2;i++){
          const a=1.27*i/3;
          m.beam([s*.639*cos(a),y+.771,.717*sin(a)],[s*.955*cos(a),y+.513,1.187*sin(a)],.041,shade,3);
        }
      }
      m.beam([0,y+.387,.887],[0,y+.876,1.393],.492,marble,7);
      carve(m,0,1.388,y,marble,8,[[.743,.231,.302],[.881,.321,.314],[.979,.326,.361],
        [1.117,.237,.243],[1.209,0]]);
      for(const s of sides){
        boss(m,s*.188,y+1.054,1.567,.092,.088,.063,light);
        boss(m,s*.188,y+1.06,1.618,.041,.037,.03,0x908672);
        m.tri([s*.234,y+1.057,1.481],[s*.314,y+1.217,1.238],[s*.106,y+1.092,1.423],marble);
      }
      boss(m,0,y+.867,1.676,.223,.076,.097,shade,8);
      boss(m,0,y+.945,1.668,.205,.077,.134,light);
      // Historic text panels are cut lightly into the stone.
      if(round)scriptLines(m,.234,y+1.012,1.002,2.196,11,0xc3bcad);
      else for(let i=0;i<9;i++){
        const h=y+3.17-i*.205;
        inset(m,-.073,.239,h,.114,.026,0xc4beae);
        inset(m,-.025+i%3*.019,.239,h-.084,.022,.129,0xc9c2b2);
        diamond(m,.04,.241,h-.059,.075,.106,0xc9c2b2);
      }
    }
    m.frame(0,-.064,0,()=>capStone(m,y+3.469,round?1.306:1.668,.891,.655,round));
  });
}

// Use shallow lines to suggest small type where the reading is uncertain.
function scriptLines(m,z,y,w,h,n,c) {
  for(let i=0;i<n;i++)for(let j=0;j<6;j++){
    const x=(i-(n-1)*.5)*w/n,base=y+h*j/6;
    if((i*23+j*11)%21===3)continue;
    inset(m,x,z,base,.021+.014*((i+j)%2),h*(.107+.038*sin(1.6*i+j)),c);
    if(j%2)inset(m,x,z,base+.079,.053,.027,c);
  }
}

function readingStone(m,x,z,y) {
  m.frame(x,z,half,()=>{
    const u=y+.316,h=u+2.51,d=.235;
    m.rect(0,0,1.984,.998,h+.186);
    m.box(0,0,2.089,1.067,y,y+.196,ashlar);
    m.box(0,0,1.805,.834,y+.192,u,marble);
    const edge=[[-.692,u],[-.692,h],[-.512,h+.196],[.509,h+.196],[.692,h],[.692,u]];
    for(let i=0;i<5;i++){
      const [x,b]=edge[i],[q,t]=edge[i+1];
      m.face([x,b,-d],[x,b,d],[q,t,d],[q,t,-d],i===2?marble:0xafa995);
    }
    for(const s of sides){
      inset(m,0,s*d,u,1.384,2.51,0xbcb6a8);
      m.face([-.692,h,s*d],[.692,h,s*d],[.509,h+.196,s*d],[-.512,h+.196,s*d],0xbcb6a8);
    }
    if(m.near){
      scriptLines(m,.262,u+.142,1.136,2.315,11,0xe1dacb);
      for(let j=0;j<10;j++){
        const t=u+.331+j*.207;
        inset(m,.584,.267,t,.061,.043,0xece6d6);
        diamond(m,.59,.267,t+.081,.088,.074,0xeee8db);
      }
    }
  });
}

// The inscription on the 1993 memorial is arranged in two vertical columns.
// Each pair gives x and downward y on the local character grid.
function rebuildingText(m,y,z) {
  const letters={
    '東':'0191 1383861613 1484 5059 561809 567899',
    '明':'0107 01313707 0434 515728 51919979 5494 5696',
    '王':'1181 1474 0999 4149',
    '陵':'0109 012113252606 4171 6064 3494 5446 647586 5547 56768839 57688999',
    '改':'01313404 040837 606243 5393 83855639 546799',
    '建':'011303 032318 175999 41818434 3292 3585 3797 6068',
    '紀':'200314 421504 031546 2529 1709 3749 51818454 54588897',
    '念':'4104 4194 3464 157556 4758 1719 383989 6756 8799',
    '碑':'0131 2106 14343818 6032 4282854542 4484 636537 3797 7689'
  };
  for(const [col,text] of ['東明王陵','改建紀念碑'].entries()){
    for(const [i,key] of [...text].entries()){
      const px=col?-.194:.182,py=y+3.104-col*.185-i*.317;
      for(const line of letters[key].split(' ')){
        const point=k=>[px+(Number(line[k])-4.5)*.028,py+(4.5-Number(line[k+1]))*.028];
        for(let j=2;j<line.length;j+=2){
          const [a,b]=point(j-2),[u,v]=point(j);
          strokes(m,a,b,z,u-a,v-b,.029,0x594b40);
        }
      }
    }
  }
}

function restorationCourt(m,y) {
  const h=y+.72;
  m.frame(23.49,76.08,half,()=>{
    m.box(0,0,12.738,16.073,y-.615,h,ashlar,m.near?TEX.stone:0,1.43,.36,0xd6d1c0);
    m.tread(0,0,12.738,16.073,h);
    flight(m,0,7.04,8.0365,9.991,h,4,ashlar);
    for(const s of sides){
      const x=s*4.912;
      m.box(x,8.031,2.872,.542,h-.02,h+.737,granite,m.near?TEX.stone:0,1.12,.259);
      m.box(x,8.031,2.924,.648,h+.711,h+.806,marble);
      m.rect(x,8.031,2.889,.596,h+.803);
      m.box(s*6.208,-.15,.329,16.122,h-.046,h+.577,ashlar,m.near?TEX.stone:0,1.276,.281);
      m.rect(s*6.208,-.15,.331,16.122,h+.571);
    }
    m.box(0,-7.925,12.113,.382,h-.029,h+.575,ashlar,m.near?TEX.stone:0,1.003,.261);
    m.rect(0,-7.925,12.104,.384,h+.571);
    m.box(0,0,5.793,5.83,h,h+.068,grass);
    m.box(0,0,3.412,3.392,h+.057,h+.411,granite);
    m.box(0,0,3.201,3.176,h+.402,h+.486,marble);
    m.box(0,0,1.226,.921,h+1.337,h+3.833,0xdedbcf);
    m.rect(0,0,3.4,3.4,h+4.51);
    if(m.near){
      for(const s of sides){
        m.box(s*2.844,0,.117,5.857,h+.051,h+.139,ashlar);
        m.box(0,s*2.865,5.692,.117,h+.059,h+.139,ashlar);
      }
      m.ring(0,0,1.86,1.874,h+.472,1.133,1.118,h+.924,ashlar,4,marble,PI/4);
      m.box(0,0,1.573,1.514,h+.846,h+1.407,ashlar);
      for(let j=0;j<4;j++)m.frame(0,0,j*half,()=>{
        // Paired rings of open and upright lotus petals.
        for(let i=-1;i<=1;i++){
          const q=i*.829;
          const pt=(u,v,w)=>[q*v*.722+u,h+w,v];
          m.face(pt(-.401,1.414,.492),pt(0,1.514,.512),pt(0,.779,.964),pt(-.209,.788,.912),marble);
          m.face(pt(0,1.514,.512),pt(.401,1.414,.492),pt(.209,.788,.912),pt(0,.779,.964),0xded5c5);
        }
        for(let i=-2;i<=2;i++){
          const x=i*.292;
          m.face([x-.133,h+.911,.777],[x,h+.857,.841],[x,h+1.313,.881],[x-.114,h+1.427,.749],marble);
          m.face([x,h+.857,.841],[x+.136,h+.92,.777],[x+.118,h+1.427,.749],[x,h+1.313,.881],0xd8d1bf);
          m.tri([x-.114,h+1.427,.749],[x,h+1.313,.881],[x+.118,h+1.427,.749],marble);
        }
      });
      for(const s of sides)m.frame(s*.622,0,-s*half,()=>{
        for(let i=0;i<5;i++)crest(m,.067*cos(i*PI),h+1.642+i*.428,.028,.273,.212,granite);
        for(const a of sides)inset(m,a*.401,.026,h+1.436,.039,2.316,ashlar);
      });
      rebuildingText(m,h,.506);
    }else m.box(0,0,1.898,1.879,h+.459,h+1.374,marble);
    capStone(m,h+3.808,1.958,1.469,.766,false);
  });
}

// The reconstructed mound has a square dressed base that rounds towards
// the crown. A five metre band of pale river stones surrounds the platform.
function tongEarth(m) {
  m.frame(2.75,-58.85,.004,()=>{
    m.box(0,0,44,44,-.12,.035,granite,0,3,2,0xb19e82);
    m.tread(0,0,44,44,.035);
    m.rect(0,0,34,34,11.3);
    if(m.near){
      // Paving reaches the offering table, leaving gravel beside the tigers.
      m.wall([-7.034,.069,22],[6.921,.069,22],[-7.034,.069,16.905],[6.921,.069,16.905],
        0xe2d8c6,TEX.paving,13,5);
      for(let u=0;u<4;u++)m.frame(0,0,u*half,()=>{
        const hidden=x=>u===0&&x>-7.19&&x<7.086;
        for(let i=0;i<(u===0?376:155);i++){
          const x=42.93*((i*.6180339)%1-.5),z=19.387+1.778*sin(i*1.193+u)+.525*sin(i*4.841);
          if(hidden(x))continue;
          const r=.041+.036*(1+sin(i*8.726));
          const c=[0xd6b280,0xd8cdaf,0x846f5a,0xb39373,0xe9d6bc][i%5];
          m.tri([x-r,.062,z-r*.42],[x+.382*r,.086,z+r*.83],[x+r,.061,z-.67*r],c);
        }
        // Three staggered pale courses and a short projecting foot.
        for(let j=0;j<4;j++){
          const y=[.015,.216,.644,1.068][j],top=[.216,.644,1.068,1.51][j];
          const r=j?16.727:17,edge=r+.008;
          inset(m,0,r-.033,y,2*r,top-y,0x968977);
          let a=-r;
          for(let i=0;a<r-.002;i++){
            let b=a+2.42+.54*sin(5.9*i+u+j*4.62);
            if(!i&&j%2)b-=1;
            if(b>r-1.457)b=r;
            const t=tint(j?0xe4dbc7:0xb0a591,.941+.093*(.5+.5*cos(i*2.18+u+.51*j)));
            const left=a+(i?.02:0),right=b-(b===r?0:.019);
            inset(m,(left+right)/2,edge,y+.014,right-left,top-y-.024,t);
            m.face([left,top-.01,edge],[right,top-.01,edge],
              [right,top+.003,edge-.176],[left,top+.003,edge-.176],tint(t,1.031));
            a=b;
          }
          if(!j||j===3){
            const v=j?16.192:16.493;
            m.face([-r,top,r-.111],[r,top,r-.111],[v,top,v],[-v,top,v],j?marble:ashlar);
          }
        }
      });
    }else m.box(0,0,33.769,33.769,.028,1.5,0xd7ccb6);
    const n=m.near?40:16,levels=m.near?10:4;
    const point=(i,j)=>{
      const a=i*TAU/n,t=j/levels,r=16.596*(1-t);
      const f=q=>r*Math.sign(q)*Math.abs(q)**(.282+.718*t);
      const h=1.493+9.807*(1-(1-t)**1.442);
      return [f(cos(a)),h,f(sin(a))];
    };
    for(let j=0;j<levels;j++)for(let i=0;i<n;i++){
      const c=tint(0x819143,.876+.206*j/levels+.027*cos(i*4.356+j*.74));
      if(j===levels-1)m.tri(point(i+1,j),point(i,j),point(i,j+1),c);
      else m.face(point(i+1,j),point(i,j),point(i,j+1),point(i+1,j+1),c);
    }
  });
}

function listingStone(m) {
  // A small modern marker off the right edge of the flagstone walk.
  // Retain its proportions and the year. Fine lettering is unresolved.
  m.frame(12.56,-35.43,-.041,()=>{
    m.rect(0,0,.848,.528,.998);
    m.box(0,0,.861,.536,0,.145,ashlar);
    m.box(0,0,.728,.234,.139,.998,0xd6d0bf);
    if(!m.near)return;
    const c=0x927658;
    m.box(0,0,.756,.266,.941,1.014,marble);
    inset(m,0,.149,.335,.529,.024,c);
    for(const h of [.239,.419,.505])for(let j=0;j<6;j++){
      inset(m,(j-2.5)*.096,.148,h,.067,.023,c);
    }
    for(const [i,u] of [-.132,-.052,.028,.108].entries()){
      const p=(x,t)=>[u+.023*x,.732-.026*t,.147];
      if(i===3){
        m.face(p(-1,0),p(0,0),p(0,2),p(-1,2),c);
        m.face(p(-1,2),p(1,2),p(1,3),p(-1,3),c);
        m.face(p(1,0),p(2,0),p(2,4),p(1,4),c);
      }else if(i===0){
        for(const t of [0,2,4])m.face(p(-1,t),p(2,t),p(2,t+1),p(-1,t+1),c);
        m.face(p(1,1),p(2,1),p(2,2),p(1,2),c);
        m.face(p(-1,3),p(0,3),p(0,4),p(-1,4),c);
      }else{
        for(const a of [-1,1])m.face(p(a,0),p(a+1,0),p(a+1,5),p(a,5),c);
        for(const t of [0,4])m.face(p(0,t),p(1,t),p(1,t+1),p(0,t+1),c);
      }
    }
    for(const s of sides){
      for(let i=-1;i<=1;i++)inset(m,s*.142+i*.067,.151,.808,.033,.076,c);
      inset(m,s*.142,.151,.779,.189,.027,c);
      inset(m,s*.142,.151,.889,.19,.026,c);
    }
  });
}

function censer(m,x,z) {
  const shade=0xb1a994;
  m.rect(x,z,1.85,1.654,2.353);
  if(!m.near){
    carve(m,x,z,0,marble,5,[[0,.954],[1.391,.733],[2.172,0]]);
    return;
  }
  m.box(x,z,1.776,1.662,0,.218,granite);
  m.box(x,z,1.373,1.309,.218,.417,ashlar);
  carve(m,x,z,0,marble,12,
    [[.411,.517],[.587,.565],[.757,.381],[1.281,.607],[1.335,.681],[1.633,.664],
      [1.661,.577],[1.941,.341],[1.972,.142],[2.076,.197],[2.213,0]]);
  for(const s of sides){
    m.box(x+s*.712,z,.139,.144,1.162,2.259,marble);
    for(const a of sides)m.beam([x+a*.237,1.641,z+s*.557],[x+a*.113,1.479,z+s*.724],.066,shade);
    for(let i=0;i<9;i++){
      const p=t=>[x+.157*cos(t*TAU/9),1.371+.158*sin(t*TAU/9),z+s*.748];
      m.beam(p(i),p(i+1),.067,ashlar,4);
    }
    for(let i=0;i<3;i++){
      const [u,t]=[x+.284*(i-1),1.809];
      diamond(m,u,z+s*(i===1?.481:.374),t,.134,.072,shade);
    }
  }
}

function gateOrb(m,x,y) {
  m.rect(x,54.68,1.946,1.945,y+1.967);
  if(!m.near){
    m.box(x,54.68,1.683,1.681,y,y+.977,ashlar);
    carve(m,x,54.68,y,marble,4,[[.961,.418],[1.479,.519],[1.937,0]]);
    return;
  }
  m.box(x,54.68,2.024,2.011,y,y+.23,ashlar);
  m.box(x,54.68,1.639,1.633,y+.212,y+.494,marble);
  m.box(x,54.68,1.294,1.297,y+.482,y+.832,ashlar);
  m.box(x,54.68,1.541,1.537,y+.826,y+1.016,marble);
  carve(m,x,54.68,y,marble,10,
    [[1.01,.361],[1.231,.504],[1.525,.463],[1.762,.339],[1.916,.179],[1.966,0]]);
  for(let j=0;j<4;j++)m.frame(x,54.68,j*half,()=>{
    for(const s of sides){
      m.tri([s*.41,y+.801,.684],[s*.097,y+.641,.681],[s*.137,y+.778,.681],granite);
    }
    diamond(m,0,.687,y+.661,.171,.158,marble);
  });
}

// Long painted rails with a rolling vine below the brackets and a dark
// wave higher up. The ivory ends are picked out from the underside as well.
function paintedRail(m,x,z,h,w,upper=false) {
  if(!m.near){inset(m,x,z,h-.437,w,.917,0x6f392f);return;}
  m.box(x,z,w,.477,h-.43,h+.085,upper?0x643d32:0x6f392f);
  const k=upper?.132:.163;
  for(const f of sides){
    const t=z+f*.264;
    for(const s of sides)inset(m,x,t,h-.207+s*.222,w,.035,cream);
    for(let i=0;i<20;i++){
      const a=i*PI*.4,b=a+PI*.4;
      const p=(u,v,r)=>[x+w*(.05*u-.5),h-.176+k*.821*sin(v)+r,t+f*.031];
      m.face(p(i,a,-.028),p(i+1,b,-.028),p(i+1,b,.028),p(i,a,.028),upper?0xc48b49:0xe9cd8f);
      if(i%2===0){
        const u=x+w*((i+.42)/20-.5),v=h-.181-(sin(a)>0?.102:-.102);
        m.tri([u-.109,v,t],[u,v+.067,t],[u+.105,v-.042,t],upper?0xbda778:0x8c9c5b);
      }
    }
  }
}

function tongGate(m,y) {
  // Four massive posts carry a high central roof and two lower hips.
  m.frame(3.3,52.66,.004,()=>{
    const xs=[-8.37,-3.22,3.22,8.37];
    for(const x of xs){
      const h=y+(Math.abs(x)<4?6.72:5.55);
      m.rect(x,0,1.356,1.414,h);
      m.ring(x,0,.991,1.011,y,.765,.79,y+2.16,marble,4,marble,PI/4);
      m.box(x,0,.707,.738,y+2.16,h,0x62352c);
      m.box(x,0,.913,4.934,h-1.206,h-.902,wood);
      if(!m.near)continue;
      m.box(x,0,1.43,1.432,y,y+.13,ashlar);
      if(Math.abs(x)<4)m.box(x,0,.697,4.487,h-2.47,h-2.151,umber);
      for(const s of sides){
        const v=h-.765;
        m.beam([x,v-.866,s*.24],[x,v-.506,s*1.581],.427,0x664035);
        m.box(x,s*2.096,.911,1.002,v-.411,v-.171,oxide);
        m.box(x,s*2.142,1.053,1.287,v-.17,v+.072,umber);
        m.box(x,s*2.189,1.413,1.361,v+.069,v+.296,wood);
        m.beam([x,v+.228,s*1.17],[x,v+.624,s*3.068],.32,0x77513e);
        inset(m,x,s*2.846,v-.162,.438,.378,cream);
        diamond(m,x,s*2.874,v+.039,.272,.294,umber);
        diamond(m,x,s*2.903,v+.063,.096,.109,cream);
        for(let i=0;i<5;i++)diamond(m,x+.221*(i-2),s*2.889,v+.182,.183,.134,cream);
      }
    }
    for(let j=0;j<3;j++){
      const center=j===1,x=(xs[j]+xs[j+1])/2,w=xs[j+1]-xs[j];
      const h=y+(center?6.72:5.55);
      m.rect(x,0,w,5.32,h,h-1.721);
      for(const s of sides){
        paintedRail(m,x,s*2.161,h-1.191,w);
        if(!m.near)continue;
        paintedRail(m,x,s*2.172,h-.121,w+.3,true);
        for(let i=0;i<3;i++){
          const b=x+(i-1)*w*.293;
          const f=(t,v,d)=>[b+t,h+v,s*(2.33+d)];
          m.box(b,s*2.068,.241,.401,h-1.184,h-.183,wood);
          for(const a of sides){
            m.face(f(.095*a,-1.047,.01),f(.382*a,-.905,.012),f(.584*a,-.521,.012),f(.092*a,-.535,.01),0x533333);
            m.face(f(.139*a,-.919,.057),f(.277*a,-.843,.052),f(.412*a,-.636,.064),f(.286*a,-.702,.068),cream);
            m.tri(f(.113*a,-.868,.071),f(.253*a,-.726,.072),f(.128*a,-.686,.065),0xb99965);
          }
          m.box(b,s*2.243,.403,.619,h-.813,h-.657,0x774336);
          m.box(b,s*2.416,.643,.771,h-.648,h-.498,0x644939);
          m.box(b,s*2.406,.387,.866,h-.484,h-.237,umber);
          for(const a of [-1,0,1])inset(m,b+a*.099,s*2.85,h-.481,.052,.202,cream);
          diamond(m,b,s*2.844,h-.179,.144,.144,cream);
        }
      }
      if(center)for(const u of sides){
        m.beam([u*1.22,h-1.683,-3.41],[u*1.22,h-1.683,3.41],.251,umber,6);
        if(m.near)for(const v of sides)boss(m,u*1.22,h-1.683,v*3.411,.126,.127,.078*v,0xc29850,8);
      }
    }
    for(const s of sides){
      roof(m,s*6.48,0,y+5.55,7.14,6.28,1.58,'hip',true);
      m.frame(s*8.37,0,half,()=>paintedRail(m,0,0,y+4.63,4.81,true));
    }
    roof(m,0,0,y+6.72,11.84,8.96,1.95,'hip',true);
  });
}

// Light blue triangular fields recur on the upper frieze of the rebuilt
// halls. Their carved ends sit between the dark pillars and the tiled eaves.
function hallFrieze(m,x,z,h,w,n) {
  if(!m.near)return;
  inset(m,x,z,h-.966,w,.656,0x9dadb1);
  for(let i=0;i<n;i++){
    const u=x+w*((i+.5)/n-.5),r=w/n*.442;
    const p=(a,b,d)=>[u+a,h+b,z+d];
    for(const s of sides){
      m.face(p(0,-.878,.033),p(r*s,-.437,.033),p(r*s,-.327,.033),p(0,-.757,.033),0x654239);
      m.tri(p(0,-.586,.051),p(r*s,-.326,.051),p(0,-.308,.051),0xe3d4b3);
    }
    m.box(u,z,.19,.284,h-1.016,h-.293,wood);
    m.box(u,z+.067,.512,.449,h-.688,h-.548,0x6f4a37);
    inset(m,u,z+.31,h-.659,.247,.071,cream);
    diamond(m,u,z+.156,h-.882,.117,.168,cream);
  }
}

// The lateral limbs on the low old pine are propped up on narrow posts.
// Their length, the exact tree positions and the course of this walk beside
// the gravel apron are inferred from the photographs of the grove.
function ancientPine(m) {
  const wood=0x574639;
  m.rect(32,-56,.812,.817,4.78);
  m.rect(31.37,-55.987,1.23,.631,2.173);
  m.rect(21.731,-56.714,2.663,.456,2.138);
  if(!m.near){
    m.beam([32,-.173,-56],[29.878,2.708,-55.94],.602,wood,3);
    carve(m,25.235,-56.45,0,0x48603a,5,[[1.791,0],[3.016,5.993,2.173],[4.347,0]]);
    return;
  }
  m.beam([32,-.173,-56],[30.38,2.535,-55.91],.633,wood,6);
  m.beam([30.38,2.535,-55.91],[27.731,2.953,-56.409],.556,wood,6);
  m.beam([27.731,2.953,-56.409],[25.231,2.392,-56.48],.474,wood,5);
  m.beam([25.231,2.392,-56.48],[20.544,1.699,-56.83],.281,wood,5);
  for(const [x,h,z] of [[26.426,2.615,-56.43],[23.41,2.096,-56.6],[21.791,1.887,-56.76]]){
    m.rect(x,z,.119,.118,h);
    m.beam([x,0,z],[x,h,z],.093,0x635644);
    m.beam([x-.154,h-.178,z],[x+.18,h-.178,z],.104,0x69523e);
  }
  for(let i=0;i<8;i++){
    const x=20.612+i*1.159,y=1.724+i*.196,z=-56.748+i*.103;
    for(const s of sides){
      const p=[x+.737,y+.808,z+s*.984];
      m.beam([x,y,z],p,.138,0x6d5942,4);
      carve(m,p[0],p[2],p[1]-.14,tint(0x4a6739,.862+.12*s+.098*sin(i*2)),5,
        [[0,0],[.23,1.547,1.067],[.686,.844,.589],[.873,0]],s*.493+i);
    }
  }
}

function groveTree(m,x,z,y,h,j) {
  const dir=j*2.39,c=tint(0x3e6039,.896+.15*sin(2*j)+.072*cos(3*j));
  const dx=cos(dir)*h*.143,dz=sin(dir)*h*.102;
  const a=[x,y-.276,z],b=[x+dx*.587,y+h*.327,z+dz*.414],q=[x+dx,y+h*.768,z+dz];
  const w=h*.036;
  const u=(b[0]-x)*.324,v=(b[2]-z)*.324;
  m.rect(x+u,z+v,w*1.13+2*Math.abs(u),w*1.16+2*Math.abs(v),y+h*.466);
  if(!m.near){
    for(const [u,v] of [[w*.54,0],[0,w*.54]])m.face([x-u,y,z-v],[x+u,y,z+v],
      [q[0]+u*.41,q[1],q[2]+v*.41],[q[0]-u*.41,q[1],q[2]-v*.41],0x604839);
    const rim=row(5,i=>{
      const a=dir+i*TAU/5,r=h*(.397+.055*sin(j-i*2));
      return [q[0]+cos(a)*r,y+h*(.602+.092*cos(i*4+j)),q[2]+sin(a)*r];
    });
    for(let i=0;i<5;i++){
      const p=rim[i],v=rim[(i+1)%5];
      m.tri(p,v,[q[0]-.29,h+y,q[2]+.36],tint(c,1+.112*sin(i)));
      m.tri(v,p,[q[0],y+h*.324,q[2]],tint(c,.774));
    }
    return;
  }
  m.beam(a,b,w,0x624737,5);
  m.beam(b,q,w*.811,0x785238,5);
  for(let i=0;i<5;i++){
    const a=dir+i*2.39,r=i===4?0:h*(.244-i*.024),u=h*(.306-i*.029);
    const X=x+dx*cos(.278*i)+cos(a)*r,Z=z+dz+sin(a)*r,H=y+h*(.374+.114*i);
    const fork=[(x+X)*.5,H-.063*h,(z+Z)*.5];
    m.beam([x+dx*(.661+i*.116),H-.144*h,z+dz*(.64+i*.12)],fork,w*.454,3===i?0x704c38:0x5f4835,3);
    m.beam(fork,[X,H+.044*h,Z],w*.283,0x634b36,3);
    const rim=row(6,k=>{
      const b=a+k*TAU/6,v=u*(.896+.236*cos(k*3.86+i));
      return [X+cos(b)*v,H+h*(.086+.042*cos(j+3*k)),Z+sin(b)*v];
    });
    for(let k=0;k<6;k++){
      const p=rim[k],v=rim[(k+1)%6];
      m.tri(p,v,[X+.314,H+.169*h,Z+.135],tint(c,.964+.079*i+.071*sin(k*4+i)));
      m.tri(v,p,[X,H-.017*h,Z],tint(c,.688+.061*i));
    }
  }
}

// The south approach meets a road from the west. Two short transitions
// return the lane to the existing road grade. Break the curb at the junction
// and at the short flagged walk towards the separate rebuilding monument.
function royalLane(m,y) {
  const x=3.3,l=-2.38,r=8.98,a=71.91,b=89.13,c=91.06,road=0x9a948b;
  const delta=.172,t=y-delta;
  court(m,x,r-l,a,b,y,y,road);
  court(m,x,r-l,b,c,y,t,road);
  court(m,17.64,17.32,a,b,y,y,0x79864a);
  court(m,17.64,17.32,b,c,y,t,0x79864a);
  court(m,-9.94,15.12,a,b,y,y,0x778644);
  court(m,-9.94,15.12,b,c,y,t,0x778644);
  m.frame(-17.5,(a+b)/2,half,()=>court(m,0,b-a,0,2.2,y,t,0x778644));
  if(m.near)m.tread(-18.6,(b+c)/2,2.2,c-b,t);
  m.face([-19.7,t,c],[-17.5,t,c],[-17.5,y,b],[-19.7,t,b],0x778644);
  const stripe=(u,h)=>[u,h+.031,80.284-.021*u];
  const edge=(u,h)=>[u,h+.031,87.21-.021*u];
  for(const [u,v,h,k] of [[-19.7,-17.5,t,y],[-17.5,l,y,y]]){
    m.face(edge(u,h),edge(v,k),stripe(v,k),stripe(u,h),road);
  }
  const t0=13.499;
  m.wall([r,y+.032,78.467],[t0,y+.032,78.467],[r,y+.032,73.693],[t0,y+.032,73.693],
    0xd5cdbb,m.near?TEX.paving:0,5,5);
  if(!m.near)return;
  const point=(u,z,up)=>[u,y+up-delta*Math.max(0,(z-b)/(c-b)),z];
  for(const [u,f,g] of [[l,a,80.384],[l,87.241,b],[r,a,73.681],[r,78.473,b],[l,b,c],[r,b,c]]){
    for(let j=0;j<Math.ceil((g-f)/1.412);j++){
      const low=f+1.412*j,high=Math.min(low+1.386,g);
      if(low+.04>high)continue;
      const left=u-.103,right=u+.103;
      m.face(point(left,high,.135),point(right,high,.135),point(right,low,.135),point(left,low,.135),marble);
      for(const v of [left,right]){
        m.face(point(v,low,0),point(v,high,0),point(v,high,.135),point(v,low,.135),ashlar);
      }
      for(const z of [low,high])if(z!==b||z===high)m.face(point(left,z,0),point(right,z,0),point(right,z,.135),point(left,z,.135),granite);
    }
  }
  for(let i=0;i<5;i++){
    const z=73.09+i*3.7;
    const mark=(a,b)=>m.face(point(3.22,a,.035),point(3.38,a,.035),point(3.38,b,.035),point(3.22,b,.035),marble);
    if(z<b&&z+1.78>b){mark(z,b);mark(b,z+1.78);}
    else mark(z,z+1.78);
  }
  for(const s of sides)for(let i=0;i<5;i++){
    if(s<0&&i===3||s>0&&i===1)continue;
    const z=s<0&&i===2?79.29:72.94+i*4.116,h=y-delta*Math.max(0,(z-b)/(c-b));
    clippedPines(m,3.3+s*6.758,z,h,.826,i);
    m.rect(3.3+s*6.758,z,1.342,1.241,h+.824);
  }
}

// On the wide axial flights, neighbouring courses have staggered joints.
// The small bevel along each front edge catches the light from below.
function stoneStep(m,l,r,z,run,h,c,index) {
  const back=z+run-.02,lip=z+run,bed=tint(c,.661);
  m.face([l,h-.18,back],[r,h-.18,back],[r,h,back],[l,h,back],bed);
  m.face([l,h-.032,lip],[r,h-.032,lip],[r,h-.032,z],[l,h-.032,z],tint(c,.737));
  let x=l;
  for(let i=0;x<r-.051;i++){
    let u=x+1.972+.206*cos(index*.619+2.3*i)-(!i&&index%2?.949:0);
    if(r-u<.768)u=r;
    const a=i?x+.019:x,b=u===r?u:u-.015;
    const stone=tint(c,.959+.043*sin(2.773*i+index*1.723));
    m.face([a,h,z],[a,h,back],[b,h,back],[b,h,z],tint(stone,1.064));
    m.face([a,h-.027,lip],[b,h-.027,lip],[b,h,back],[a,h,back],tint(stone,1.137));
    m.face([a,h-.18,lip],[b,h-.18,lip],[b,h-.027,lip],[a,h-.027,lip],tint(stone,.853));
    x=u;
  }
}

function processionalGrove(m,middle,lower) {
  ancientPine(m);
  // The tomb walk is just inside the screen of pine trunks on the east.
  if(m.near){
    m.wall([28.12,.036,-31.09],[30.493,.036,-31.09],[28.12,.036,-78.29],[30.493,.036,-78.29],
      0xab9f88,TEX.paving,1,23);
    for(const s of sides){
      m.box(2.57+s*7.791,-22.638,.113,28.293,0,.092,ashlar);
      for(const [z,h,t,w] of [[-3.1,middle,middle+.481,57.85],[65.83,lower,lower+.363,58.47]]){
        const gap=z>0?16.38:17.08,a=(w-gap)/2,x=(z>0?3.3:2.57)+s*(gap+a)/2;
        m.box(x,z+.108,a,.437,h-.079,t,granite,TEX.stone,1.087,.212);
        m.box(x,z+.127,a,.484,t-.008,t+.074,ashlar);
        m.rect(x,z+.105,a,.457,t+.074);
      }
    }
  }
  const upper=[
    [-30,-14,11.3],[-22,-17,12.1],[-27,-28,11.9],[-19.7,-31.71,10.81],[-24.1,-37.34,12.44],[-19.71,-24.33,11.96],[-20.55,-39.61,13.15],[-30.14,-22.864,12.714],
    [-27.4,-47.3,10.24],[-22.51,-51.88,13.12],[-25.12,-59.46,12.79],[-23.72,-70,12.86],
    [-28.4,-75.22,11.07],[-24.27,-81.1,12.18],[-15.91,-81.44,10.96],[-8.6,-81.7,13.67],
    [-2.08,-81.17,12.232],[5.21,-81.39,13.44],[11.41,-81.23,11.735],[18.72,-81.61,12.54],[25.97,-75.11,12.897],[-12.32,-81.28,11.61],
    [26.69,-80.75,10.89],[31.03,-75.09,11.72],[26.11,-64.14,12.97],[31.74,-58.01,13.45],[31.62,-68.21,13.381],
    [26.22,-51.97,12.94],[31.74,-40.58,11.31],[31.41,-33.22,13.5],[28.014,-28.661,12.87],[25.96,-35.31,10.12],[20.78,-26.914,11.21],
    [28.217,-20.133,13.1],[21.551,-14.011,11.39],[16.41,-10.803,7.191]];
  const trees=[...upper.map(([x,z,h])=>[x,z,0,h]),...[
    [27.83,6.41,11.6],[23.97,14.11,12.7],[30.03,21.36,11.6],[24.22,25.68,11.4],
    [29.13,31.88,13.3],[23.78,39.77,10.29],[27.93,47.45,10.811],[24.03,52.67,10.53],
    [-28.221,4.61,11.546],[-27.31,10.79,11.223],[-20.64,11.32,12.941],[-30.04,53.64,9.72],[-19.874,6.14,9.73],[-18.17,54.04,11.26],[-24.47,54.19,9.236],
  ].map(([x,z,h])=>[x,z,middle,h]),
    [-14.93,68.74,lower,10.58],[-7.74,72.73,lower,9.2],[-15.38,78.24,lower,10.32],
    [17.17,67.27,lower,9.761],[28.31,67.7,lower,10.42],[25.02,85.73,lower,9.98]];
  trees.forEach(([x,z,y,h],j)=>groveTree(m,x,z,y,h,j));
}

function distantTimber(m,w,d,y,h) {
  for(const s of sides){
    const z=s*(d/2+.087);
    inset(m,0,z,h-.881,w,.841,umber);
    for(const u of [-.486,-.18,.18,.486])inset(m,w*u,z,y,.423,h-y-.881,wood);
    m.frame(s*(w/2+.087),0,half,()=>inset(m,0,0,h-.881,d,.841,umber));
  }
}

function eastHall(m,x,y,w,d,tower=false) {
  m.frame(x,0,0,()=>{
    const h=y+(tower?4.53:5.57);
    m.box(0,0,w,d,y,h,0xf2e7cf);
    m.rect(0,0,w,d,h);
    if(!m.near)distantTimber(m,w,d,y,h);
    else for(const s of sides){
      for(const u of [-.5,-.18,.18,.5])column(m,w*u,s*d/2,y,h,.41,.23);
      lintel(m,0,s*d/2,h-.28,w+.76,true);
      m.frame(s*w/2,0,half,()=>lintel(m,0,0,h-.28,d,true));
      if(m.near){
        m.frame(0,0,(s+1)*half,()=>{
          hallFrieze(m,0,d/2+.078,h-.51,w*.957,5);
          m.frame(w*.5,0,-half,()=>hallFrieze(m,0,.075,h-.538,d*.968,5));
          inset(m,0,d/2+.041,h-1.68,w,.41,umber);
          inset(m,0,d/2+.082,h-1.61,w-.25,.21,oxide);
          door(m,0,d/2+.087,y,w*.345,h-y-1.33);
          for(let i=0;i<7;i++)diamond(m,(i-3)*.365,d/2+.12,h-1.52,.119,.112,cream);
        });
        for(const u of [-.27,0,.27])column(m,w*s/2,u*d,y,h,.29,.22);
      }
    }
    roof(m,0,0,h,w+3.3,d+2.43,tower?1.46:2.73,tower?'hip':'half',true);
    if(tower){
      m.box(0,0,w*.82,d*.8,h,h+3.89,0xe5d9be);
      if(!m.near)distantTimber(m,w*.82,d*.8,h+1.091,h+3.89);
      else for(const s of sides){
        lintel(m,0,s*d*.4,h+3.58,w*.94,true);
        m.frame(s*w*.41,0,half,()=>lintel(m,0,0,h+3.58,d*.94,true));
        for(const q of sides)column(m,s*w*.41,q*d*.4,h+1.09,h+3.93,.37,.27);
      }
      for(const s of sides)m.frame(0,0,(s+1)*half,()=>{
        hallFrieze(m,0,d*.4+.073,h+3.722,w*.787,4);
        m.frame(w*.41,0,-half,()=>hallFrieze(m,0,.058,h+3.722,d*.782,4));
      });
      roof(m,0,0,h+3.89,w+1.27,d+.91,2.08,'peak',true);
    }
  });
}

function tongHalls(m,y) {
  m.frame(-25.13,31.27,-half-.028,()=>{
    const h=y+1.26;
    m.box(0,0,32.85,15.93,y,h,ashlar,TEX.stone,1.75,.41);
    m.tread(0,0,32.85,15.93,h);
    eastHall(m,-10.03,h,8.91,10.78);
    eastHall(m,9.79,h,8,8.74,true);
    m.box(0,0,11.52,4.74,h,h+3.16,0xf2e7cf);
    m.rect(0,0,11.52,4.74,h+3.16);
    if(!m.near)distantTimber(m,11.52,4.74,h,h+3.16);
    else for(const s of sides){
      lintel(m,0,s*2.37,h+3.19,11.61,true);
      m.frame(0,2.37*s,s<0?PI:0,()=>hallFrieze(m,0,.054,h+3.067,11.512,7));
      for(const a of [-4.52,-1.51,1.51,4.52])column(m,a,s*2.38,h,h+3.26,.29,.18);
    }
    roof(m,0,0,h+3.17,11.98,6.34,1.48,'gable',true);
    for(const u of [-10.03,9.79]){
      flight(m,u,3.68,7.965,10.519,h,7,marble,true);
      if(m.near)for(const s of sides){
        const x=u+s*1.975;
        m.rect(x,9.185,.342,2.715,h+.911);
        for(const t of [7.965,10.383]){
          const base=t<8?h:y+.12;
          m.box(x,t,.329,.348,base-.106,base+.908,ashlar);
          m.box(x,t,.365,.377,base+.886,base+.965,marble);
        }
        m.beam([x,h+.751,7.99],[x,y+.892,10.385],.214,marble);
      }
    }
    for(const [a,b] of [[-16.37,-11.87],[-8.19,7.95],[11.63,16.37]]){
      const n=Math.round((b-a)/1.75);
      m.rect((a+b)/2,7.84,b-a,.27,h+1.09);
      m.box((a+b)/2,7.84,b-a,.19,h+.29,h+.69,marble);
      m.box((a+b)/2,7.84,b-a,.21,h+.88,h+1,marble);
      if(m.near)for(let i=0;i<=n;i++)m.box(a+i*(b-a)/n,7.84,.24,.29,h,h+1.19,marble);
    }
  });
}

export function tongmyong(m) {
  const middle=-2.52,lower=-6.66;
  court(m,0,66,-83,-8,0);
  processionalGrove(m,middle,lower);
  const stones=[[-5.17,.038,-8.4],[10.31,.038,-8.4],[-5.17,.038,-36.79],[10.31,.038,-36.79]];
  m.wall(...stones,0xe0d6c2,m.near?TEX.paving:0,15,26);
  m.tread(2.57,-22.595,15.48,28.39,.038);
  tongEarth(m);
  listingStone(m);
  table(m,2.15,-40.82,.035,marble,4.06,1.9);
  lantern(m,2.16,-36.18,0,marble,true);
  for(const s of sides){
    for(let i=0;i<4;i++){
      const z=-12.96-i*5.64;
      officer(m,2.57+9.31*s,z,0,s,s<0,marble);
      stoneHorse(m,2.57+12.19*s,z+1.63,s,i);
    }
    stoneTiger(m,2.57+s*13.286,-39.121);
    censer(m,2.57+s*9.96,-9.17);
    post(m,2.57+s*14.22,-34.13,0,marble);
    gateOrb(m,3.3+s*11.85,middle);
    pine(m,2.57+s*(s>0?23.43:22.33),-69.59,0,11.27,s*3.22);
    pine(m,2.57+s*24.52,-45.44,0,9.93,s*2.78);
    pine(m,2.57+s*22.47,-21.61,0,10.26,s*.56);
  }
  flight(m,2.57,16.52,-8,-3.1,0,14,marble,true);
  bank(m,2.57,60,16.52,-8,-3.1,0,middle);
  court(m,0,66,-3.1,57.78,middle,middle,0xd6ccbd,[-17.16,22.136]);
  tongHalls(m,middle);
  tongGate(m,middle);
  for(const [z,round] of [[7.62,false],[28.4,true]]){
    turtleStele(m,19.73,z,middle,round);
    readingStone(m,19.73,z+5.54,middle);
  }

  flight(m,3.3,15.87,57.78,65.83,middle,23,ashlar,true);
  bank(m,3.3,59.4,15.87,57.78,65.83,middle,lower);
  court(m,3.3,59.4,65.83,71.91,lower,lower,ashlar,[-9.77,16.37]);
  royalLane(m,lower);
  restorationCourt(m,lower);
}
