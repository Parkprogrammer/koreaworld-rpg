// Pyongyang. Surviving palace earthworks, the modern stone mausoleum at
// Kangdong and the reconstructed cloister next to King Tongmyong's tomb.
// +Z faces the visitor at each main entrance. Heights are local metres.
import { PI, TAU, sin, cos, TEX, tint } from './model-kit.mjs';

const sides=[-1,1], quarter=PI/2;
const ivory=0xede6d6,granite=0xd3cdbc,light=0xe2ddce,ash=0xada795;
const charcoal=0x494539,ink=0x58514a,grass=0x718344,clay=0x997857;
const green=0x405e35,wood=0x613c2e,red=0x792c26,plaster=0xf3e7d3;
const noise=(x,z)=>.5+.5*sin(39.936*x+25.404*z);
const list=(n,f)=>Array.from({length:n},(_,i)=>f(i));

function quad(m,x,z,w,d,y,c,tex=0,bay=1.57) {
  const l=x-w/2,r=x+w/2,a=z-d/2,b=z+d/2;
  m.wall([l,y,b],[r,y,b],[l,y,a],[r,y,a],c,m.near?tex:0,w/bay,d/bay);
}

// Vertical walls stop below the floor. Only the finished upper face is
// tiled, to avoid a second coplanar layer on large courts.
function platform(m,x,z,w,d,lo,y,c,tex=0,bay=1.57,side=ash) {
  const p=[[x-w/2,z+d/2],[x+w/2,z+d/2],[x+w/2,z-d/2],[x-w/2,z-d/2]];
  for(let i=0;i<4;i++){
    const [a,b]=p[i],[u,v]=p[(i+1)%4];
    m.wall([a,lo,b],[u,lo,v],[a,y,b],[u,y,v],side,m.near?TEX.stone:0,(i%2?d:w)/2.4,(y-lo)/.51);
  }
  quad(m,x,z,w,d,y,c,tex,bay);
  m.tread(x,z,w,d,y);
}

function slope(m,x,w,z,f,h,t,c,depth=1.66) {
  const a=x-w/2,b=x+w/2;
  m.face([a,t,f],[b,t,f],[b,h,z],[a,h,z],c);
  if(depth)for(const u of [a,b])m.face([u,h-depth,z],[u,t-depth,f],[u,t,f],[u,h,z],clay);
  const n=Math.max(1,Math.ceil(Math.abs(h-t)/.171));
  for(let i=0;i<n;i++){
    const q=(i+.5)/n;
    m.tread(x,z+(f-z)*q,w,(f-z)/n,h+(t-h)*q);
  }
}

// The same division controls the visible step and the walker's elevation.
function steps(m,x,w,z,f,h,t,n,c=light,rail=.22) {
  const l=x-w/2,r=x+w/2,d=(f-z)/n,rise=(h-t)/n;
  if(!m.near)m.face([l,t,f],[r,t,f],[r,h,z],[l,h,z],c);
  else for(let i=0;i<n;i++){
    const a=z+d*i,b=a+d,y=h-rise*i;
    const shade=tint(c,.961+.067*noise(x,i));
    m.wall([l,y,b],[r,y,b],[l,y,a],[r,y,a],shade,w>5?TEX.paving:0,w/2.14,1);
    m.face([l,y-rise,b],[r,y-rise,b],[r,y,b],[l,y,b],tint(shade,.824));
    m.tread(x,(a+b)/2,w,d,y);
  }
  for(const s of sides){
    const a=x+w*.5*s,b=a+s*rail,lip=rail>.3 ? .218:.137;
    const p=(xx,k,dy)=>[xx,h+(t-h)*k+dy,z+(f-z)*k];
    const count=m.near?Math.ceil((f-z)/5):1;
    for(let i=0;i<count;i++){
      const u=i/count,v=(i+1)/count;
      m.face(p(a,u,lip),p(a,v,lip),p(b,v,lip),p(b,u,lip),tint(c,i%2 ? .958:1.038));
    }
    for(const u of [a,b])m.face(p(u,0,lip),p(u,1,lip),p(u,1,-1.36),p(u,0,-1.36),tint(c,.88));
    for(const u of [0,1])m.face(p(a,u,lip),p(b,u,lip),p(b,u,-.34),p(a,u,-.34),c);
  }
}

// A contour describes height, two radii and an optional forward shift.
// A pointed end is a triangle fan, not a ring of zero-length edges.
function form(m,x,z,y,rings,c,n=8,phase=0) {
  const at=(r,i)=>{
    const [h,w,d=w,v=0]=r,a=phase+i*TAU/n;
    return [x+w*cos(a),y+h,z+v+d*sin(a)];
  };
  for(let j=1;j<rings.length;j++){
    const a=rings[j-1],b=rings[j];
    for(let i=0;i<n;i++){
      if(!a[1])m.tri(at(a,0),at(b,i+1),at(b,i),c);
      else if(!b[1])m.tri(at(a,i+1),at(a,i),at(b,0),c);
      else m.face(at(a,i+1),at(a,i),at(b,i),at(b,i+1),c);
    }
  }
  for(const r of [rings[0],rings[rings.length-1]])if(r[1]){
    for(let i=1;i<n-1;i++)m.tri(at(r,0),at(r,i),at(r,i+1),c);
  }
}

function oval(m,x,z,y,rx,rz,ry,c,n=6) {
  form(m,x,z,y,[[-ry,0],[-.418*ry,rx*.933,rz*.933],[ry*.436,rx,rz],[ry,0]],c,n,PI/n);
}

function tree(m,x,z,y,h,k=1) {
  m.beam([x,y-2.1,z],[x+.18,y+h*.84,z],.31,wood,5);
  m.rect(x,z,.47,.47,y+h*.72);
  const c=tint(green,.81+.297*noise(k,x));
  if(!m.near){
    form(m,x,z,y,[[h*.238,0],[h*.46,h*.25],[h,0]],c,5);
    return;
  }
  for(let i=0;i<5;i++){
    const a=k+2.39*i,off=h*(.201-.034*i),v=y+h*(.37+.117*i);
    const u=x+off*cos(a),w=z+off*sin(a),r=(.204-.021*i)*h;
    m.beam([x+.11,v-h*.184,z],[u,v,w],.118,wood);
    form(m,u,w,v,[[-r*.73,0],[-r*.32,r,r*1.07],[r*.42,r*.774,r*.803,.225*r],
      [r*1.19,0]],tint(c,.907+.047*i),6,a);
  }
  oval(m,x+.2,z,y+.798*h,.142*h,.135*h,.207*h,tint(c,1.11));
}

// Tangun. The 1994 stepped monument is represented as it appears today.
// The rear stone closure is external. The underground chamber is omitted.
function pyramid(m) {
  const heights=[0,2.61,5.17,7.65,10.12,12.56,14.97,17.35,19.7,22];
  const widths=[50,45.68,41.5,37.4,33.3,29.22,25.15,21.14,17.13];
  m.rect(0,0,50,50,22);
  for(let i=0;i<9;i++){
    const y=heights[i],t=heights[i+1],w=widths[i],r=w/2;
    if(!m.near){
      m.box(0,0,w,w,y,t,ivory);
      continue;
    }
    // Alternating end joints keep the long, shallow granite courses legible.
    const n=Math.round(w/2.58);
    for(let j=0;j<4;j++)m.frame(0,0,j*quarter,()=>{
      for(let k=0;k<2;k++){
        const d=(t-y)/2,lo=y+k*d,hi=lo+d,count=n+(i+k+j)%2;
        let left=-r;
        for(let q=0;q<count;q++){
          const v=noise(i+3*j+q,7*k+q);
          const b=q===count-1?r:-r+w*(q+1)/count+(v-.5)*.41;
          const c=tint(0xe8dfcd,.896+.141*noise(i+j+q*2.51,k+q));
          const l=left,a=r-.029;
          m.face([l,lo,r],[b,lo,r],[b,hi-.036,r],[l,hi-.036,r],c);
          m.face([l,hi-.036,r],[b,hi-.036,r],[b,hi,a],[l,hi,a],tint(c,1.056));
          if(!k)m.face([l,hi,a],[b,hi,a],[b,hi,r],[l,hi,r],ash);
          left=b;
        }
      }
      if(i<8){
        const q=widths[i+1]/2;
        m.wall([-r,t,r-.029],[r,t,r-.029],[-q,t,q],[q,t,q],light,TEX.paving,n,1);
      }
    });
    if(i===8)quad(m,0,0,w-.058,w-.058,22,light,TEX.paving,2.14);
  }
  if(m.near)m.frame(0,0,PI,()=>{
    for(const s of sides){
      m.box(s*.443,25.037,.864,.157,.014,2.065,0xb0ab9c);
      m.box(s*.942,25.094,.131,.243,0,2.084,light);
      for(const h of [.583,1.56])m.box(.661*s,25.129,.29,.079,h,h+.081,0x817b6d);
      m.box(.093*s,25.142,.075,.084,.87,1.125,ink);
    }
    m.box(0,25.09,2.22,.267,2.059,2.24,light);
    m.box(0,25.286,2.41,.52,0,.121,ash);
  });
}

function tiger(m,x,z,angle) {
  m.frame(x,z,angle,()=>{
    const c=0xccc8b9;
    m.box(0,0,2.69,6.2,0,.526,ash);
    m.rect(0,0,2.69,6.2,3.91);
    if(!m.near){
      oval(m,0,-.36,1.36,1.031,2.57,1.24,c,5);
      oval(m,0,1.75,2.61,.88,1.17,1.25,light,5);
      return;
    }
    // A sloping back, folded haunches and straight front legs, as in the
    // corner photograph. The chin juts forward of the supporting stone.
    form(m,0,0,0,[[.526,.918,2.518,-.107],[1.073,1.106,2.49,-.3],
      [1.852,1.034,2.02,.212],[2.622,.96,1.3,.91],[3.2,.628,.86,1.37]],c,10);
    form(m,0,.644,0,[[.526,.676,1.166],[1.293,.636,.996],[1.728,.563,.88],
      [2.598,.752,1.418]],0xb5b19f,7);
    for(const s of sides){
      oval(m,s*.76,-1.53,1.118,.521,1.246,.632,c);
      oval(m,s*.964,-.722,.771,.331,.868,.256,light);
      form(m,s*.749,0,0,[[.693,.388,.49,2.195],[1.31,.362,.448,1.91],
        [2.191,.53,.609,1.496],[2.671,.34,.49,1.21]],light,7);
      oval(m,s*.799,2.408,.942,.507,.642,.412,c);
      for(let i=0;i<4;i++){
        const u=(.431+i*.239)*s,v=2.816-.059*Math.abs(i-1.5);
        oval(m,u,v,.771,.128,.274,.209,light,5);
        m.beam([u,.985,v+.113],[u,1.119,v+.162],.073,ash);
      }
      oval(m,s*.628,1.792,2.994,.436,.595,.642,granite);
      oval(m,s*.747,1.921,3.689,.26,.213,.244,c);
      oval(m,s*.744,2.066,3.734,.142,.103,.121,ash);
    }
    oval(m,0,1.858,2.628,1.029,.768,.675,c,10);
    form(m,0,0,0,[[2.632,.489,.542,1.88],[2.984,.923,.729,1.951],
      [3.41,.872,.751,1.976],[3.783,.593,.533,1.958],[3.937,.256,.317,1.916]],light,10);
    oval(m,0,2.705,3.382,.197,.204,.387,c,8);
    oval(m,0,2.619,2.916,.55,.33,.372,0x746a58,8);
    oval(m,0,2.708,2.745,.501,.341,.188,light);
    for(const s of sides){
      oval(m,s*.399,2.574,3.466,.192,.139,.113,ink);
      oval(m,s*.394,2.658,3.48,.124,.084,.085,ivory);
      m.beam([s*.154,3.481,2.688],[s*.603,3.666,2.423],.124,granite,5);
      oval(m,s*.668,2.113,3.117,.287,.349,.409,light);
      oval(m,s*.301,2.736,3.201,.331,.301,.244,granite);
      form(m,s*.258,2.924,0,[[2.882,0],[3.062,.069],[3.126,.075]],ivory,5);
      for(let i=0;i<3;i++){
        const h=3.129+i*.063;
        m.beam([s*.168,h,3.018],[s*.495,h+.016,2.993],.027,0x8c8877);
      }
    }
    oval(m,0,2.959,3.286,.159,.118,.11,0x878272);
    const tail=[[-.27,1.641,-2.21],[-.847,1.303,-2.61],[-1.05,.907,-2.305],
      [-1.149,.683,-1.486],[-1.092,.742,-.937]];
    for(let i=1;i<tail.length;i++)m.beam(tail[i-1],tail[i],.261,c,6);
  });
}
function retainer(m,x,z,y,s,i) {
  const prince=i<2,high=prince?4.34:4.58;
  const stone=tint(0xd3cebd,.934+.105*noise(x,z));
  m.frame(x,z,s*quarter,()=>{
    m.box(0,0,2.35,2.46,y-1.52,y+.23,ash);
    m.box(0,0,2.12,2.24,y+.23,y+.63,light);
    m.rect(0,0,2.35,2.46,y+high+.18);
    if(!m.near){
      form(m,0,0,y,[[.63,.89,.73],[2.95,.52],[high,0]],stone,5);
      return;
    }
    for(const k of sides){
      oval(m,k*.323,.139,y+.786,.244,.439,.199,granite);
      if(!prince)form(m,k*.337,0,y,[[.857,.193,.229],[1.52,.254,.32]],stone,6);
    }
    form(m,0,0,y,[[prince ? .844:1.171,.862,.633],[1.662,.734,.57],
      [2.321,.538,.453],[3.084,.707,.474],[3.411,.435,.34]],stone,9);
    form(m,0,0,y,[[2.204,.623,.494],[2.37,.603,.491]],ash,9);
    m.box(0,.511,.269,.106,y+2.174,y+2.363,light);
    const hand=prince?2.768:2.43+.151*(i%3);
    for(const k of sides){
      for(let j=0;j<2;j++){
        const u=k*(.173+.241*j);
        m.beam([u*.73,y+2.193,.42-.054*j],[u*1.35,y+(prince ? .912:1.226),.571-.089*j],.078,granite);
      }
      m.beam([k*.251,y+3.394,.299],[-k*.335,y+2.621,.427],.129,light);
      m.beam([k*.511,y+3.132,.031],[k*.697,y+2.476,.271],.464,stone,6);
      m.beam([k*.697,y+2.476,.271],[k*.211,y+hand,.662],.394,light,6);
      oval(m,k*.108,.709,y+hand+.067*k,.15,.146,.151,granite);
    }
    form(m,0,0,y,[[3.291,.231],[3.517,.306,.296,.064],[3.876,.342,.306,.053],[4.016,.255,.244]],light,8);
    oval(m,0,.363,y+3.663,.079,.105,.117,stone);
    for(const k of sides){
      m.beam([k*.082,y+3.766,.367],[k*.215,y+3.793,.312],.037,ink);
      oval(m,k*.29,.056,y+3.646,.064,.094,.147,stone,5);
    }
    if(prince){
      form(m,0,0,y,[[3.844,.354,.343],[4.068,.385,.346],[4.24,.089]],granite,8);
      oval(m,0,-.067,y+4.213,.146,.132,.146,ash);
      m.box(0,.755,.194,.092,y+hand-.21,y+hand+.57,ivory);
    }else{
      form(m,0,0,y,[[3.818,.361,.367],[4.145,.327,.312],[4.239,.098]],ash,7);
      form(m,0,-.077,y,[[4.18,.126],[high,0]],granite,5);
      m.beam([0,y+.655,.661],[0,y+hand+.208,.794],.103,granite,5);
      m.box(0,.749,.514,.144,y+2.072,y+2.155,light);
      if(i%2)form(m,0,.275,y,[[3.143,0],[3.483,.231,.194],[3.602,.204,.164]],ash,7);
    }
  });
}

function memorialPost(m,x,z) {
  const n=m.near?8:5;
  form(m,x,z,0,[[0,.998],[.602,.998],[.654,.681],[1.035,.681],
    [1.141,.482],[5.785,.471],[5.87,.581],[6.428,.569],[6.557,.689],[6.862,.571],[7.119,0]],light,n,PI/n);
  m.rect(x,z,1.88,1.88,7.119);
  if(m.near){
    oval(m,x,z,7.037,.382,.382,.394,granite,8);
    for(let i=0;i<8;i++){
      const a=i*TAU/8;
      oval(m,x+.487*cos(a),z+.487*sin(a),6.421,.097,.09,.143,ivory,5);
    }
  }
}

function lantern(m,x,z,y) {
  form(m,x,z,y,[[0,1.303],[.365,1.303],[.617,.796],[.751,.78],
    [1.041,.422],[3.139,.416],[3.448,1.086],[3.622,1.244]],granite,8,PI/8);
  m.rect(x,z,2.24,2.24,y+6.5);
  if(m.near){
    for(const s of sides)for(const u of sides){
      m.box(x+.753*s,z+.753*u,.227,.227,y+3.618,y+4.883,light);
      m.box(x+.768*s,z+.768*u,.41,.41,y+4.676,y+4.854,ivory);
    }
    m.box(x,z,1.163,1.163,y+3.619,y+4.84,ash);
    m.box(x,z,2.5,2.5,y+4.843,y+5.023,light);
  }else m.box(x,z,1.74,1.74,y+3.619,y+5.013,light);
  form(m,x,z,y,[[4.971,2.28],[5.186,2.359],[5.482,1.19],[5.873,.532]],light,4,PI/4);
  oval(m,x,z,y+6.032,.327,.327,.468,granite);
}

function blade(m,x,z,y) {
  m.box(x,z,2.739,2.739,y,y+.364,ash);
  form(m,x,z,y,[[.364,1.511],[1.993,1.118]],light,4,PI/4);
  m.rect(x,z,2.739,2.739,y+7);
  // Bronze dagger profile with broad lower shoulders and a central ridge.
  const patina=0x524c41;
  form(m,x,z,y,[[1.989,.383,.327],[3.021,.394,.36],[3.163,.588,.512],[3.3,.445,.408]],patina,7);
  form(m,x,z,y,[[3.229,.394,.154],[4.037,.432,.182],[5.332,.25,.118],
    [5.474,.294,.119],[6.595,.138,.093],[7,0]],patina,4);
  if(m.near)form(m,x,z,y,[[3.294,.079,.177],[4.06,.078,.214],[6.879,0]],0x766653,4);
}

function altar(m) {
  for(const s of sides){
    m.box(1.731*s,29.06,.814,1.28,0,.936,granite);
    m.box(1.731*s,29.06,1.009,1.487,0,.2,ash);
  }
  m.box(0,29.06,5.26,1.837,.88,1.343,light);
  m.rect(0,29.06,5.26,1.837,1.343);
  form(m,0,32.17,0,[[0,1.044],[.371,1.044],[.569,.782],[.808,.705],
    [1.151,.973],[1.496,1.093],[1.576,1.096],[1.689,.927]],granite,8,PI/8);
  m.rect(0,32.17,2.093,2.093,1.689);
  if(m.near){
    m.disc(0,32.17,.712,1.676,1.706,0x4c463f,12);
    for(const s of sides)for(const z of [31.79,32.55])
      m.beam([.968*s,1.252,z],[1.236*s,1.797,z],.112,ash);
    for(const s of sides)m.beam([s*1.236,1.797,31.76],[s*1.236,1.797,32.58],.115,granite);
  }
}

function steles(m,y) {
  platform(m,-29.45,174.2,19.74,20.27,y-2.2,y+.559,light,TEX.paving);
  platform(m,-17.4025,174.2,4.355,10.18,y-2.2,y,ash,TEX.paving);
  m.frame(-19.58,174.2,-quarter,()=>steps(m,0,8.137,0,1.289,y+.559,y,3));
  m.box(-31,172.86,8,4.061,y+.559,y+1.058,ash);
  m.box(-31,172.86,7.295,3.604,y+1.054,y+1.557,granite);
  m.box(-31,172.86,5.239,1.983,y+1.552,y+8.055,ivory);
  m.box(-31,172.86,6.002,2.843,y+8.03,y+8.559,light);
  m.rect(-31,172.86,8,4.061,y+8.559);
  if(m.near){
    for(let i=0;i<14;i++){
      const h=y+6.08-i*.238;
      m.box(-31,173.859,3.252+.58*noise(1,i),.052,h,h+.062,ash);
    }
  }
  for(const x of [10.811,12.254]){
    m.box(x,167.86,1.065,1.005,y,y+.27,ash);
    m.box(x,167.86,.813,.525,y+.263,y+2.147,x>12?0xc5b08c:granite);
    m.rect(x,167.86,1.065,1.005,y+2.147);
    if(m.near && x<12){
      for(let i=0;i<5;i++)m.box(x-.226+i*.108,168.14,.032,.047,y+.44,y+1.817,0x847869);
    }
  }
  for(const s of sides)for(let i=0;i<5;i++){
    const x=.5+s*(8.79+1.536*i),z=179.417,t=[10,7.61,5.21,3.47,1.51][i];
    m.box(x,z,1.533,1.767,y,y+.351,ash);
    form(m,x,z,y,[[.342,.868,.896],[t-.23,.756,.786],[t,.702,.721]],light,4,PI/4);
    m.rect(x,z,1.533,1.767,y+t);
  }
}
function approach(m,z,f,h,t,n,w,strip) {
  const x=.5;
  steps(m,x,w,z,f,h,t,n,granite,.382);
  const bank=w/2+.382;
  for(const s of sides){
    slope(m,x+s*(bank+strip/2),strip,z,f,h,t,grass,3.74);
    const count=Math.ceil((f-z)/7.42);
    for(let i=0;i<count;i++){
      const k=(i+.5)/count,v=z+(f-z)*k,y=h+(t-h)*k;
      const q=x+s*(bank+strip-.943);
      if(m.near){
        m.box(q,v,1.715,3.559,y-.863,y+.641,0x425930);
        m.box(q,v-.26,1.631,3.004,y+.554,y+.951,0x526c36);
        m.rect(q,v,1.715,3.559,y+.951);
      }
      if(i%2===0)tree(m,q+s*(1.86+.746*cos(i)),v,y-1.186,7.635+3.245*noise(q,i),s*i);
    }
  }
}

export function tangun(m) {
  const court=-1.08,h=-2.72,lower=-22.2,end=-39.31;
  platform(m,0,0,97.5,101.7,-3.617,court,0x788454);
  platform(m,0,0,80,84,court,0,0xd3cfc3,TEX.paving,1.085,granite);
  pyramid(m);
  altar(m);
  for(const s of sides){
    memorialPost(m,s*37.846,39.671);
    lantern(m,s*11.81,46.661,court);
    quad(m,s*25.93,0,1.795,51.78,.028,0xb9aa8f,TEX.stone,.471);
    quad(m,0,s*25.93,50.059,1.797,.028,0xb9aa8f,TEX.stone,.471);
    for(const q of sides){
      tiger(m,s*28.581,q*28.58,-Math.atan2(s,q));
      blade(m,45.542*s,47.288*q,court);
    }
  }
  // The flight boundaries follow the mapped pedestrian terraces. The split
  // of the reported 289 steps between the four flights is an estimate.
  steps(m,0,16.872,42,44.83,0,court,6,light,.357);
  quad(m,0,47.821,18.56,5.996,court+.025,granite,TEX.paving);
  platform(m,0,57.091,38.12,12.482,-4.338,court,granite,TEX.paving);
  steps(m,.5,25.689,63.332,67.207,court,h,10,granite,.35);
  for(const s of sides)slope(m,.5+s*16.55,6.709,63.332,67.207,court,h,grass,2.87);
  platform(m,.5,78.403,38.728,22.392,-5.34,h,grass);
  quad(m,.5,78.41,18.47,22.36,h+.038,granite,TEX.paving);
  approach(m,89.599,156.854,h,lower,132,17.828,10.18);
  for(const s of sides){
    for(const [i,z] of [73.413,83.777,99.28,114.521,129.713,145.032].entries()){
      const y=z<89.599?h:h+(lower-h)*(z-89.599)/67.255;
      retainer(m,.5+s*(i<2?13.052:12.462),z,y,s,i);
    }
  }
  platform(m,.5,178.83,31.45,43.952,lower-3.364,lower,0xcac4b6,TEX.paving);
  steles(m,lower);
  approach(m,200.806,300.917,lower,end,141,17.068,7.887);
  platform(m,.5,307.733,25.718,13.632,end-1.67,end,0xbab6aa,TEX.paving,2.552);
  if(m.near){
    for(let j=0;j<3;j++)quad(m,.5,302.87+j*4.135,.162,2.461,end+.024,light);
    for(const s of sides)for(let j=0;j<12;j++){
      const z=-40.21+j*7.41;
      m.box(s*48.14,z,.79,6.42,court,court+.491,tint(green,.941+.174*noise(j,s)));
    }
  }
}
// Anhak. The exposed pads and rows follow the joint 2006 field survey,
// figs. 29 to 31 and 42. At ground level the site is mostly grass, traces
// of cultivation, paths and low footings. No timber buildings remain.
function meadow(m,x,z,w,d,h,c=grass) {
  m.box(x,z,w,d,h-4.41,h,0x837248,0,1,1,c);
  m.tread(x,z,w,d,h);
}

function patch(m,x,z,y,w,d,c,n=7) {
  const p=i=>{
    const a=TAU*i/n,k=.74+.269*noise(i%n+x,z);
    return [x+w*k*cos(a),y,z+d*k*sin(a)];
  };
  for(let i=0;i<n;i++)m.tri([x,y,z],p(i+1),p(i),c);
}

function bladeClump(m,x,z,y) {
  for(let i=0;i<5;i++){
    const a=i*2.39+x,b=.19*noise(z,i),u=x+b*sin(a),v=z+b*cos(a);
    const dx=.061*cos(a),dz=.061*sin(a);
    m.tri([u-dx,y,v-dz],[u+dx,y,v+dz],[u-2*dz,y+.109+b,v+2*dx],
      tint(i%2?0x617631:0x89943f,.82+noise(i,x)*.348));
  }
}

function scar(m,x,z,h,width,round=false) {
  const k=noise(x,z),y=h+.058+.114*k;
  if(!m.near){
    if(round)m.box(x,z,width,width*.92,h,y,granite);
    return;
  }
  const c=tint(0xc3b8a0,.79+.218*k),d=width*(.817+.211*k);
  const a=x-width/2,b=a+width,u=z-d/2,v=u+d,r=width*(.09+.166*k);
  const p=[[a+r,v],[b,v],[b,u+r],[b-r,u],[a,u],[a,v-r]];
  const point=(j,q)=>[p[j][0],q,p[j][1]];
  for(let i=0;i<6;i++){
    const j=(i+1)%6;
    m.face(point(i,h),point(j,h),point(j,y),point(i,y),tint(c,.86+.089*noise(i,x)));
    if(i>0&&i<5)m.tri(point(0,y),point(i,y),point(j,y),c);
  }
  if(round){
    const r=width*.316;
    m.ring(x,z,r,r,y,r-.052,r-.052,y+.073,ash,8,light,PI/8);
  }
  m.tread(x,z,width-.087,d-.075,y+(round ? .069:0));
  if(k>.884)bladeClump(m,x+.36*width,z+.49*d,h);
}

// Faded or covered seats read as darker grass, not missing columns.
// Each row is a single trace of the survey rather than a complete hall.
function traces(m,x,z,h,nx,nz,dx,dz,scale,cut=.57) {
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const u=x+(i-(nx-1)/2)*dx,v=z+(j-(nz-1)/2)*dz,k=noise(u,v);
    if(k>cut)scar(m,u,v,h,scale*(.85+.17*noise(i+j,x)));
    else if(m.near && k>.18)patch(m,u,v,h+.023,scale*.611,scale*.516,tint(0x68763c,.918+.22*k),6);
  }
}

function traceWall(m,x,z,w,d,h) {
  m.box(x,z,w,d,h,h+.076,0x918763,m.near?TEX.stone:0,1.52,.241,0xada384);
}

// Low cultivated strips give way to broken turf at their short ends.
function furrows(m,x,z,w,d,h,k) {
  const c=tint(k>0?0x81944c:0x9b8b56,.924+.083*sin(k));
  quad(m,x,z,w,d,h+.021,c);
  if(!m.near)return;
  const rows=Math.floor(d/1.861);
  for(let i=0;i<rows;i++){
    const p=.5+noise(i,z)*2.317,rz=z-d/2+d*(i+.5)/rows;
    if(i%13!==7)quad(m,x+.11*cos(i),rz,w-p,.31+.27*noise(x,i),h+.047,tint(c,.785+.098*sin(i+z)));
    if(i%4===2)bladeClump(m,x-w/2+p,rz,h+.046);
  }
}

function facing(m,x,z,w,y,t) {
  if(!m.near)return;
  const dh=(t-y)/4;
  for(let i=0;i<4;i++){
    const n=17+i%2;
    let a=x-w/2;
    for(let j=0;j<n;j++){
      const q=noise(i+x,j+z),b=j===n-1?x+w/2:x-w/2+w*(j+1)/n+.278*(q-.5);
      const low=y+i*dh,hi=low+dh-.031,v=z+.071+.109*q;
      if(i<2 || q>.153){
        const c=tint(0xa6a08f,.861+.24*noise(j,i));
        m.face([a+.023,low,v],[b-.012,low,v],[b-.052,hi,v],[a+.041,hi,v],c);
        m.face([a+.041,hi,v],[b-.052,hi,v],[b-.038,hi+.025,z],[a+.026,hi+.025,z],tint(c,1.084));
        if(q>.661)m.face([a+.023,low,v],[a+.041,hi,v],[a,hi,z],[a,low,z],tint(c,.79));
      }
      a=b;
    }
  }
}

function southEnclosure(m) {
  const y=-3.05,t=-1.79;
  meadow(m,0,90.24,137.82,170.48,y,0x778747);
  // The stone field to the north of the gate is 57.1 by 27.3 metres.
  platform(m,0,74.36,57.1,27.3,y,t,0x81884b,0,1,0x979077);
  for(const s of sides){
    facing(m,16.078*s,88.01,24.941,y,t);
    traceWall(m,s*28.311,74.36,.391,26.623,t);
    traceWall(m,s*15.942,87.747,23.881,.331,t);
    traceWall(m,s*16.654,60.994,21.773,.318,t);
    traces(m,s*62.03,98.471,y,3,31,4.09,4.044,1.074,.488);
    traces(m,s*45.273,75.446,y,7,2,4.078,8.438,.97,.749);
    traceWall(m,s*45.139,71.021,31.931,.287,y);
    traceWall(m,s*45.139,79.869,31.931,.254,y);
    furrows(m,s*37.98,116.4,31.622,52.74,y,s);
    if(m.near)for(let j=0;j<25;j++){
      const a=3.62+.886*j;
      const u=s*(a+.178*sin(j)),v=88.311+.661*noise(j,u);
      if(j%3!==2)scar(m,u,v,y,.568+.377*noise(s,j));
      if(j%4===2)oval(m,u-.31,v+.613,y+.053,.291,.216,.158,0x958978);
      if(j%2)bladeClump(m,u,v+.409,y);
    }
  }
  // Front approach and a narrower exit into the surviving north passage.
  steps(m,0,6.613,88.01,90.982,t,y,7,ash,.282);
  m.frame(0,60.71,PI,()=>steps(m,0,5.712,0,2.978,t,y,7,ash));
  const rows=['OOOOOOOOOOOO','OOOOOOOOOOOO','xx........xx',
    'xx.OOOOOOOOO','x..OOOOOOOOx'];
  for(let j=0;j<5;j++)for(let i=0;i<12;i++){
    const type=rows[j][i];
    if(type==='.')continue;
    const x=(i-5.5)*4.527,z=65.177+j*4.699;
    if(type==='O')scar(m,x,z,t,1.626,true);
    else patch(m,x,z,t+.026,.868,.793,0x706c48);
  }
  // South court, outer colonnades, north return and four rows behind the hall.
  traces(m,0,168.221,y,31,3,4.229,4.452,1.036,.54);
  traces(m,0,12.741,y,26,3,4.182,4.425,1.018,.661);
  traces(m,0,37.972,y,4,8,4.127,4.369,.959,.74);
  traces(m,62.03,31.927,y,3,4,4.09,4.044,.911,.73);
  if(m.near){
    const edge=(i,s)=>[.51*sin(i*.41)+i*.042+s*(1.47+.693*noise(i,s)),y+.046,91.08+3.489*i];
    for(let i=0;i<24;i++){
      m.face(edge(i,-1),edge(i,1),edge(i+1,1),edge(i+1,-1),tint(0x98885c,.964+.049*noise(i,2)));
      for(const s of sides){
        const u=s*(4.716+7.304*noise(i,1.1*s)),v=94.581+i*2.891;
        patch(m,u,v,y+.031,1.247+.787*noise(1,i),.692,tint(grass,.889+.189*sin(i)));
        if(i%3!==2)bladeClump(m,u,v,y+.035);
        if(i%4!==2)bladeClump(m,s*2.31+.531*cos(i),v,.027+y);
      }
    }
  }
}

function southGate(m) {
  // The laser survey places the southern entrance 4.5 m below the hall.
  const y=-6.29;
  meadow(m,0,304,41.232,31.123,y,0x807d41);
  for(const s of sides){
    platform(m,s*11.821,305,15.692,22.084,y,y+.223,0x8f8558);
    traces(m,s*11.821,305,y+.223,3,3,4.879,5.117,1.358,.279);
    traceWall(m,s*18.991,305,.411,21.124,y+.223);
    for(let i=0;i<3;i++)tree(m,s*(16.557+1.213*cos(i)),293+i*11.164,y,6.82+1.853*noise(i,s),i*s);
  }
  quad(m,0,304,5.436,30.64,y+.034,0x9a875f);
  slope(m,0,5.436,175.48,288.4385,-3.05,y,0x99865b,0);
  for(const s of sides){
    slope(m,s*6.637,7.838,175.48,288.4385,-3.05,y,0x7d8546,2.74);
    if(m.near)for(let i=1;i<24;i++){
      const z=176.392+4.569*i;
      bladeClump(m,s*(3.453+3.69*noise(s,i)),z,-3.05-3.24*(z-175.48)/112.9585);
    }
  }
}

// The northern clusters are less distinct on the aerial image. Only
// boundaries and short groups of seats are indicated in these areas.
function northernTraces(m) {
  const h=.241;
  meadow(m,4,-49.5,113,75,h,0x74804a);
  slope(m,1.1,11.33,-12,5,h,-3.05,0x95824f,3.2);
  platform(m,3.4,-52.5,67.206,20.17,h,h+.227,0x807f48);
  traces(m,3.4,-52.5,h+.227,15,4,4.317,4.27,1.21,.52);
  for(const s of sides){
    traces(m,3.4+s*47.26,-50.164,h,2,15,3.913,4.354,.981,.598);
    traceWall(m,3.4+s*35.92,-76.21,21.78,.363,h);
    traceWall(m,3.4+s*23.254,-42.76,19.228,.359,h+.227);
    traces(m,3.4+s*27.844,-74.968,h,8,2,4.31,4.28,.971,.641);
    furrows(m,3.4+s*24.861,-26.4,31.762,24.541,h,s*1.3);
  }
  traces(m,3.4,-82.662,h,22,2,4.426,4.122,1,.695);

  const y=2.676;
  meadow(m,2,-163,108,92,y,0x6f824e);
  for(const [z,w,cols] of [[-183.11,62,14],[-150.767,56.4,13]]){
    platform(m,2,z,w,12.48,y,y+.223,0x897f51);
    traces(m,2,z,y+.223,cols,3,4.288,4.389,1.119,.486);
    traceWall(m,2,z+5.961,w-.481,.283,y+.223);
  }
  for(const s of sides)traces(m,2+s*43.52,-168.818,y,3,16,4.101,4.483,.98,.647);
  traces(m,2,-123.665,y,20,2,4.399,4.24,.836,.571);
  furrows(m,3.715,-165.942,61.46,14.191,y,2.35);

  for(const [x,z,y,w,d] of [[-133,-119,.565,99,135],[-147,-238,2.773,129,47],[186,-241,-1.51,74,46]]){
    meadow(m,x,z,w,d,y,0x768346);
    const width=Math.min(57.62,w*.598);
    for(const s of sides){
      const v=z+s*d*.311;
      platform(m,x,v,width,9.336,y,y+.168,0x8d8a52);
      traces(m,x,v,y+.168,Math.floor(width/4.174),2,4.198,5.69,1.072,.547);
      traces(m,x+s*(w*.5-5.224),z,y,2,Math.floor(d/4.906),4.32,4.603,.981,.639);
    }
    if(d>80){
      traces(m,x,z,y,10,3,4.437,4.128,1.218,.56);
      traceWall(m,x,z+6.79,47.288,.376,y);
      furrows(m,x-1.61,z+20.742,61.27,19.7,y,2);
    }
  }
}
// A 20 m sampling of the local DEM along the four surviving banks.
// The axes differ: the southern and northern lengths are not square to
// the excavated column grid. Gaps coincide with gates or surviving tracks.
function rampart(m,side,across,levels,breaches) {
  const start=across?[-300,305*side+20.1]:[303*side,-300-20*side];
  const point=(i,w,h)=>across?[start[0]+20*i,h,start[1]-1.34*i+w]:
    [start[0]+w,h,start[1]+20*i];
  const crown=i=>.939+2.641*noise(i+side,across?3:1);
  const profile=i=>{
    const y=levels[i],h=(breaches.includes(i)||breaches.includes(i-1)) ? .38 : crown(i);
    const v=across&&side<0&&i===8?5.93:h;
    const k=.557*cos(i+side);
    return [point(i,-5.271,y-1.861),point(i,-3.711,y+.197),
      point(i,-1.295+k,y+v*.875),point(i,1.202+k,y+v),
      point(i,3.926,y+.222),point(i,5.18,y-1.793)];
  };
  for(let i=0;i<30;i++){
    if(breaches.includes(i))continue;
    const a=profile(i),b=profile(i+1);
    for(let j=0;j<5;j++){
      const c=j===2?0x728142:j===0||j===4?0x756743:0x677b3d;
      m.face(a[j],b[j],b[j+1],a[j+1],tint(c,.917+.156*noise(i,j)));
    }
    if(i===0||breaches.includes(i-1))
      for(let j=2;j<6;j++)m.tri(a[0],a[j-1],a[j],clay);
    if(i===29||breaches.includes(i+1))
      for(let j=2;j<6;j++)m.tri(b[0],b[j],b[j-1],clay);
    const box=[a[1],b[1],b[4],a[4]].map(([x,,z])=>[x,z]);
    m.block(box,Math.max(a[3][1],b[3][1]));
    if(m.near&&i%4===1){
      const [x,y,z]=a[2];
      tree(m,x,z,y-.42,5.18+2.11*noise(i,side),side*i);
    }
  }
}

export function anhak(m) {
  southEnclosure(m);
  southGate(m);
  northernTraces(m);
  rampart(m,-1,false,[1.2,-.1,-1.5,-2.2,-2.7,-3.3,-4,-4.6,-5.1,-5.6,-6.1,-6.4,
    -6.7,-7,-7.3,-7.6,-7.9,-8,-8.1,-8.3,-8.6,-8.7,-8.9,-9.1,-9.3,-9.6,-9.9,-10.2,-10.5,-10.8,-11.2],[16,17]);
  rampart(m,1,false,[3.1,1.6,.4,-.5,-1.4,-2.1,-3,-3.7,-4.3,-4.9,-5.4,-6,-6.6,-7.1,
    -7.6,-8,-8.3,-8.6,-8.9,-9.1,-9.4,-9.6,-9.9,-10.1,-10.5,-10.7,-11,-11.2,-11.5,-11.8,-12.3],[18]);
  rampart(m,-1,true,[1.6,2.6,3.3,4,4.1,4.5,4.9,5.2,5.5,5.8,6.3,6.9,7.7,8.3,7.7,
    6.9,5.5,4,2.8,1.7,1.5,1.5,1.9,2.2,2.5,2.8,2.9,3,3.4,3.6,3.6],[0,1,13]);
  rampart(m,1,true,[-11.2,-10.3,-9.8,-9.3,-8.8,-8.2,-7.8,-7.4,-7.4,-7.4,-7.7,-7.9,
    -7.9,-7.3,-6.6,-6.6,-6.6,-7.8,-9,-9.6,-10.3,-11,-11.2,-11.6,-12.1,-12.4,-12.4,-12.5,-12.5,-12.4,-12.4],[7,14,15,22]);
}
// Chongrungsa. Three halls and an octagonal seven-storey stone pagoda
// are visible in the modern court. The gateway opens in the eastern bay.
const tile=0x754a43,soffit=0x694137,blue=0x527578,ochre=0xc28b4b;
const roofTop=(h,r,t,u)=>h+r*(.53*t+.47*t*t)+(.197+.311*(1-t)**2)*u**6;

function roof(m,w,d,h,r,type='hip') {
  const gable=type==='gable',skirt=type==='skirt';
  const rx=w*.5,rz=d*.5,ix=gable?rx-.138:skirt?6.72:w*.224,iz=skirt?4.55:0;
  const p=(side,s,t,u)=>{
    const a=rx+(ix-rx)*t,b=rz+(iz-rz)*t,y=roofTop(h,r,t,u);
    return side?[s*a,y,b*u]:[a*u,y,s*b];
  };
  const rows=m.near?4:1;
  for(const side of [false,true])for(const s of sides){
    if(gable && side)continue;
    const width=side?d:w,n=m.near?Math.ceil(width/1.834):2;
    for(let i=0;i<n;i++){
      const l=2*i/n-1,u=2*(i+1)/n-1;
      const a=p(side,s,0,l),b=p(side,s,0,u);
      const under=q=>[q[0],q[1]-.238,q[2]];
      m.face(under(a),under(b),b,a,soffit);
      if(m.near)m.face(under(a),under(b),[b[0]*.69,h-.378,b[2]*.69],[a[0]*.69,h-.378,a[2]*.69],wood);
      for(let j=0;j<rows;j++){
        const v=j/rows,k=(j+1)/rows;
        const a=p(side,s,v,l),b=p(side,s,v,u),c=p(side,s,k,u),e=p(side,s,k,l);
        if(side&&!skirt&&j===rows-1)m.tri(a,b,c,tile,m.near?TEX.tile:0);
        else m.face(a,b,c,e,tint(tile,.921+.098*v),m.near?TEX.tile:0,
          [[0,v],[1,v],[1,k],[0,k]]);
      }
      if(m.near){
        for(let j=0;j<5;j++){
          const mid=l+(u-l)*(j+.5)/5,f=.105/width;
          const z0=p(side,s,0,mid-f),z1=p(side,s,0,mid+f);
          const q=(r,y)=>[r[0]+(side?s*.043:0),r[1]-y,r[2]+(side?0:s*.043)];
          m.face(q(z0,.197),q(z1,.197),q(z1,.086),q(z0,.086),j%2?0xd7b490:0xca9f79);
          // Rafter tails run inwards from the curved edge to the tie beams.
          const rib=(p,t)=>[p[0]*(1-t),p[1]-.295+(h-p[1]-.141)*t/.31,p[2]*(1-t)];
          m.face(rib(z0,.006),rib(z1,.006),rib(z1,.31),rib(z0,.31),j%2?0x93624c:0x88523d);
          m.face(rib(z0,.005),rib(z1,.005),q(z1,.212),q(z0,.212),0xdebe94);
        }
      }
    }
    if(!side)for(const q of sides)for(let i=0;i<rows;i++){
      const a=p(false,s,i/rows,q),b=p(false,s,(i+1)/rows,q);
      if(m.near)m.beam(a,b,.208,tint(tile,.79));
      if(gable){
        const t=v=>[v[0]-.82*q,v[1]-.187,v[2]*.787];
        const low=v=>[v[0]-.82*q,h-.511,v[2]*.787];
        m.face(low(a),low(b),t(b),t(a),plaster);
        if(m.near)m.beam(t(a),t(b),.287,red);
      }
    }
  }
  quad(m,0,0,w*.69,d*.69,h-.378,wood);
  if(!skirt){
    const n=m.near?8:2;
    const at=u=>[ix*u,roofTop(h,r,1,u)+.064,0];
    for(let i=0;i<n;i++)m.beam(at(i*2/n-1),at((i+1)*2/n-1),.299,tint(tile,.86));
    if(m.near)for(const s of sides){
      const [x,y]=at(s);
      m.beam([x,y,0],[x+.107*s,y+.531,0],.276,tint(tile,.81));
      m.beam([x+.107*s,y+.531,0],[x-.187*s,y+.619,0],.213,tint(tile,.81));
      m.beam([x-.187*s,y+.619,0],[x-.311*s,y+.474,0],.162,tint(tile,.81));
    }
  }
}

function panel(m,x,z,w,y,t,c) {
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,t,z],[x-w/2,t,z],c);
}

function brush(m,x,y,u,v,z,w,c) {
  const d=w*.5/(Math.hypot(x-u,y-v)||1),a=(y-v)*d,b=(u-x)*d;
  m.face([x+a,y+b,z],[x-a,y-b,z],[u-a,v-b,z],[u+a,v+b,z],c);
}

// Three-character boards read right to left. Each encoded stroke is a
// polyline in a 10 by 10 square, in the order observed on the frontage.
const strokes={
  '定':'4051 1214 128283 2474 4448 4555 251809 27486999',
  '陵':'0109 012113252616 4282 6164 3484 5446 647586 5647 56865839 57688999',
  '寺':'1272 4044 0494 0686 656958 2738',
  '普':'1122 7162 0282 3235 5255 1314 7374 0595 2629696626 2767',
  '光':'4145 1224 7264 0585 45473819 55587998',
  '殿':'111407 11414313 2326 4346 1444 0646 2709 3749 536261818393 54846759 55678899',
  '極':'1219 0323 1306 1426 3191 5142636968 3436464434 74857968 758799 3999',
  '樂':'1003230515 8073937595 4032 3235555232 3353 4549 0686 462809 466899',
  '龍':'2021 0141 1224 3324 0444 1519 154549 1646 1747 6163 6282 638565 6557599998 6686 6787',
  '華':'0181 2022 6062 1383 2426 6664 0585 1777 4349'
};

function plaque(m,label,z,y,h) {
  if(!m.near)return;
  const w=3.03*h;
  m.box(0,z,w,.177,y-h*.5,y+h*.5,0x7c5939);
  panel(m,0,z+.116,w-.113,y-h*.5+.06,y+h*.5-.06,0x322c2a);
  [...label].forEach((ch,i)=>{
    const u=(1-i)*h*.916;
    for(const s of strokes[ch].split(' ')){
      const p=j=>[u+(Number(s[j])-4.5)*h*.068,y+(4.5-Number(s[j+1]))*h*.074];
      for(let j=2;j<s.length;j+=2)brush(m,...p(j-2),...p(j),z+.146,.055*h,ivory);
    }
  });
}

function column(m,x,z,y,h,r) {
  if(!m.near){
    m.box(x,z,r*2,r*2,y,y+h,red);
    return;
  }
  const n=9;
  form(m,x,z,y,[[0,r*1.46],[.144,r*1.46],[.223,r*1.146]],granite,n);
  form(m,x,z,y,[[.217,r],[h*.43,r*1.018],[h,r*.891]],red,n);
  m.box(x,z,r*2.426,r*2.426,y+h-.21,y+h+.077,wood);
}

function brackets(m,w,y,h,n,scale=1) {
  // Pale blue chevrons and red, ochre and grey motifs between the posts.
  const span=w/n;
  m.box(0,0,w,.213,y,y+.334*scale,wood);
  m.box(0,0,w+.157,.286,h-.253,h,red);
  if(!m.near)return;
  for(let i=0;i<n;i++){
    const x=-w/2+(i+.5)*span;
    panel(m,x,.141,span-.038,y+.037,y+.328*scale,0x608890);
    panel(m,x,.177,span-.031,h-.235,h-.114,blue);
    for(let j=0;j<4;j++){
      const u=x+span*((j+.5)/4-.5),q=span*.093;
      const k=y+.118*scale;
      brush(m,u-q,k,u,k+.144*scale,.197,.053,ochre);
      brush(m,u,k+.144*scale,u+q,k,.197,.053,ochre);
      panel(m,u,.217,.114,k-.033,k+.062,0xeabe78);
      panel(m,u,.197,.146,h-.216,h-.154,plaster);
    }
    for(const s of sides){
      const u=x+s*.253*span;
      brush(m,u-.515,y+.354*scale,u,h-.206,.178,.128,soffit);
      brush(m,u+.515,y+.354*scale,u,h-.206,.178,.128,soffit);
      brush(m,u-.515,y+.354*scale,u,h-.206,.206,.047,ochre);
      brush(m,u+.515,y+.354*scale,u,h-.206,.206,.047,ochre);
      m.box(u,.12,.51,.43,h-.413,h-.238,0x744736);
      m.box(u,.21,.678,.678,h-.262,h-.117,blue);
      panel(m,u,.364,.313,h-.365,h-.277,0xb07d4b);
    }
  }
  for(let i=0;i<=n;i++){
    const x=-w/2+i*span;
    for(let j=0;j<3;j++)m.box(x,.217+j*.183,.523+j*.091,.427+j*.203,y+.21+j*.265,y+.384+j*.265,
      [0x764438,0x55696a,0x965544][j]);
    panel(m,x,.456,.216,y+.212,y+.347,ochre);
  }
}

function doors(m,x,z,w,y,t) {
  m.box(x,z,w,.144,y,t,0x572527);
  if(!m.near)return;
  for(const s of sides){
    panel(m,x+s*(w*.5-.037),z+.094,.129,y,t,wood);
    for(let j=0;j<5;j++){
      panel(m,x+s*(.077+j*.092)*w,z+.099,.048,y+.068,t-.095,0x692e27);
      for(const a of [y+.227,t-.227])panel(m,x+s*(.068+j*.084)*w,z+.161,.048,a,a+.043,0xb09d6e);
    }
  }
  panel(m,x,z+.138,.061,y,t,charcoal);
  for(let i=0;i<10;i++){
    const a=i*TAU/10,b=(i+1)*TAU/10,r=.208,h=y+(t-y)*.462;
    m.tri([x,h,z+.162],[x+r*cos(a),h+r*sin(a),z+.162],[x+r*cos(b),h+r*sin(b),z+.162],i%2?0x585145:0x726551);
  }
}

function screen(m,x,z,w,y,h) {
  panel(m,x,z,w,y,h,0x402e27);
  for(const k of [y,h])panel(m,x,z+.051,w+.16,k-.057,k+.057,red);
  for(const s of sides)panel(m,x+s*w/2,z+.087,.113,y-.98,h+.257,red);
  const n=Math.ceil(w/.117);
  for(let i=1;i<n;i++)panel(m,x-w/2+i*w/n,z+.069,.047,y,h,0x854336);
}

function hall(m,main,label) {
  const w=main?15.69:14.066,d=main?11.93:8.677,b=main?19.44:19.12;
  const depth=main?16.38:13.116,y=main?1.264:1.033,h=main?5.912:5.489,n=main?5:3;
  platform(m,0,0,b,depth,0,y,granite,TEX.paving,1.131,ash);
  steps(m,0,main?4.284:3.111,depth/2,depth/2+(main?3.024:2.356),y,0,main?7:6,light,.26);
  m.box(0,0,w,d,y,h,plaster);
  m.rect(0,0,w,d,main?13.619:9.34);
  for(const s of sides){
    m.frame(0,s*d/2,s<0?PI:0,()=>{
      m.box(0,.049,w,.19,y,y+.164,red);
      for(let i=0;i<=n;i++)column(m,-w/2+w*i/n,.098,y,h-y-.681,main ? .262:.32);
      if(m.near){
        for(let i=0;i<n;i++){
          const x=(i+.5)*w/n-w/2;
          if(i===Math.floor(n/2)&&s>0)doors(m,x,.022,main?2.183:2.43,y,h-1.252);
          else screen(m,x,.083,main?1.923:2.692,y+1.021,h-1.523);
        }
      }
      brackets(m,w,h-1.265,h,n);
      if(s>0)plaque(m,label,.861,h-.626,main ? .927:.782);
    });
    m.frame(s*w/2,0,-s*quarter,()=>{
      m.box(0,.033,d,.133,y,y+.165,red);
      m.box(0,.043,d,.154,y+1.183,y+1.292,red);
      m.box(0,.058,d,.174,h-1.237,h-1.036,red);
      if(m.near)for(const u of sides)column(m,u*d*.196,.027,y,h-y-.563,.218);
    });
  }
  if(!main)return roof(m,19.31,13.57,h,3.331,'gable');
  roof(m,22.01,17.474,h,2.106,'skirt');
  m.box(0,0,13.99,9.841,7.681,10.16,plaster);
  for(const s of sides){
    m.frame(0,s*4.921,s<0?PI:0,()=>{
      for(let i=0;i<=5;i++)m.box((i-2.5)*2.798,.013,.313,.312,7.834,9.735,red);
      brackets(m,13.982,8.64,10.16,5);
      panel(m,0,.141,13.47,8.17,8.351,red);
    });
    m.box(s*7,0,.304,9.75,8.21,8.424,red);
    m.box(s*7,0,.302,9.75,9.584,9.941,soffit);
  }
  roof(m,18.97,14.395,10.16,3.217);
}
function templeGate(m) {
  m.frame(0,40.13,0,()=>{
    const h=5.529,y=.157;
    platform(m,0,0,20.32,12.937,-1.434,y,granite,TEX.paving,1.11);
    for(const x of [-4.592,0,4.592])steps(m,x,2.692,6.4685,8.1185,y,-.62,4,granite,.261);
    m.rect(0,0,18.816,10.348,8.78,3.715);
    for(const s of sides){
      m.frame(0,s*4.841,s<0?PI:0,()=>{
        for(const x of [-6.897,-2.299,2.299,6.897]){
          column(m,x,0,y,h-y-.94,.32);
          m.rect(x,0,.626,.626,h);
        }
        brackets(m,13.794,3.813,5.263,3,1.22);
        if(s>0)plaque(m,'定陵寺',1.068,4.432,1.089);
      });
      const x=s*7.755;
      m.box(x,0,1.621,9.94,y,5.347,plaster);
      m.box(x,0,1.698,9.943,y,.958,0x878587,TEX.stone,.914,.24);
      m.box(x,0,1.709,9.981,.931,1.048,wood);
      m.rect(x,0,1.741,10.01,5.347);
    }
    // Two leaves closed, the right pair folded back inside the passage.
    m.box(0,0,13.874,.316,3.375,5.352,plaster);
    for(const u of [-4.598,0,4.598]){
      for(const s of sides){
        const x=u+s*1.898;
        m.box(x,0,1.018,.519,y,3.59,red);
        m.rect(x,0,1.018,.519,3.59);
      }
      m.box(u,0,3.033,.411,2.813,3.537,wood);
      if(m.near)screen(m,u,.22,2.841,2.926,3.394);
      if(u<4){
        doors(m,u,.143,2.86,y,2.91);
        m.rect(u,0,2.956,.445,3.582);
      }else{
        for(const s of sides){
          m.box(u+s*1.365,-.754,.135,1.497,y,2.861,red);
          m.rect(u+s*1.365,-.754,.194,1.508,2.862);
        }
      }
    }
    roof(m,20.741,13.473,h,3.018);
  });
}

// Each covered gallery has an enclosing plaster wall, an open inner line
// of columns and a roof meeting the next wing at a mitred corner.
function gallery(m,x,z,a,w,n,left,right) {
  m.frame(x,z,a,()=>{
    const span=(d)=>[-w/2+left*d,w/2+right*d];
    const [p,q]=span(2.288);
    m.box((p+q)/2,2.288,q-p,.357,.164,2.719,plaster);
    m.box((p+q)/2,2.301,q-p,.438,1.463,1.561,red);
    m.box((p+q)/2,2.301,q-p,.443,2.324,2.434,red);
    m.rect((p+q)/2,2.288,q-p,.424,3.391);
    const [l,r]=span(-2.108);
    m.box((l+r)/2,-2.108,r-l,.216,2.409,2.614,wood);
    m.rect(0,0,w,5.597,3.74,2.428);
    if(m.near)for(let i=0;i<n;i++){
      const u=l+(r-l)*(i+.5)/n,v=p+(q-p)*(i+.5)/n;
      m.box(v,2.288,.177,.497,.151,2.758,red);
      m.box(u,-2.108,.221,.221,.158,2.465,red);
      m.box(u,-2.108,.389,.445,2.228,2.419,wood);
      m.rect(u,-2.108,.286,.286,2.49);
      for(const s of sides){
        const a=u+s*.64;
        brush(m,u,2.403,a,2.836,-2.262,.14,wood);
      }
    }
    for(const s of sides){
      const [a,b]=span(3.037*s);
      const r=3.037*s;
      m.wall([a,2.881,r],[b,2.881,r],[-w/2,3.941,0],[w/2,3.941,0],
        tile,m.near?TEX.tile:0,(b-a)/.205,8);
      m.box((a+b)/2,r,b-a,.171,2.679,2.881,soffit);
      m.face([a,2.679,r],[b,2.679,r],[w/2,3.707,0],[-w/2,3.707,0],wood);
    }
    m.box(0,0,w,.28,3.823,4.063,0x4d3831);
  });
}

function pagoda(m) {
  const oct=PI/8,stone=0xcfc6ab;
  const slab=(h,t,w,u,c)=>{
    m.ring(0,0,w,w,h,u,u,t,c,8,null,oct);
    const at=i=>[u*cos(oct+i*PI/4),t,u*sin(oct+i*PI/4)];
    for(let i=1;i<7;i++)m.tri(at(0),at(i),at(i+1),c);
  };
  // Stone on the modern octagonal base, with seven separately upturned
  // roof stones and a stacked finial measured against the base photograph.
  if(m.near)m.disc(0,0,5.242,.012,.041,grass,24);
  slab(0,.628,2.56,2.56,ash);
  slab(.628,.948,1.776,1.776,granite);
  slab(.948,1.333,1.358,1.358,stone);
  slab(1.333,1.682,1.51,1.51,light);
  m.block(list(8,i=>[2.56*cos(oct+i*quarter/2),2.56*sin(oct+i*quarter/2)]),12.5);
  let y=1.682;
  for(const [i,h] of [3.441,4.714,5.854,6.891,7.846,8.692,9.483].entries()){
    const r=1.889-.128*i,b=1.172-.089*i;
    slab(y,h-.36,b,b-.038,stone);
    if(!m.near)slab(h-.36,h+.08,r,r*.681,light);
    else{
      slab(h-.397,h-.279,b+.073,b+.121,ash);
      slab(h-.279,h-.171,b+.19,b+.25,granite);
      for(let j=0;j<8;j++){
        const a=oct+j*PI/4;
        const u=(b-.013)*cos(a),v=(b-.013)*sin(a);
        m.ring(u,v,.074,.074,y,.071,.071,h-.391,light,4,light,a);
        const pt=(k,w,t)=>{
          const x=cos(a)*(1-k)+cos(a+PI/4)*k;
          const z=sin(a)*(1-k)+sin(a+PI/4)*k;
          return [x*w,t,z*w];
        };
        for(let p=0;p<2;p++){
          const l=p*.5,q=l+.5;
          const lip=(k,off)=>pt(k,r,h+off+Math.abs(.5-k)*.237);
          m.face(lip(l,-.143),lip(q,-.143),lip(q,0),lip(l,0),light);
          m.face(lip(l,0),lip(q,0),pt(q,b-.076,h+.171),pt(l,b-.076,h+.171),granite);
          m.face(lip(q,-.143),lip(l,-.143),pt(l,b+.22,h-.231),pt(q,b+.22,h-.231),ash);
        }
      }
    }
    y=h+.129;
  }
  form(m,0,0,y,[[0,.371],[.226,.362],[.394,.272],[.593,.327],[.884,.22]],granite,8,oct);
  const rings=[[10.424,.233]];
  for(let i=0;i<(m.near?5:1);i++){
    const h=10.424+i*.213,r=.287-.011*i;
    rings.push([h+.099,r],[m.near?h+.213:11.489,r-.064]);
  }
  form(m,0,0,0,rings,ash,8,oct);
  slab(11.489,11.758,.228,.392,light);
  if(m.near)for(let i=0;i<10;i++){
    const a=TAU*i/10;
    oval(m,.333*cos(a),.333*sin(a),11.809,.078,.076,.149,light,5);
  }
  oval(m,0,0,11.966,.214,.214,.318,granite,9);
  m.beam([0,12.166,0],[0,12.5,0],.052,0x795f44);
}

export function chongrung(m) {
  platform(m,0,0,88.214,90.37,-2.279,0,0xb5a17d,TEX.paving,2.183);
  platform(m,0,56.732,30.511,23.094,-2.51,-.62,0xa59a86,TEX.paving,3.71);
  for(const s of sides){
    platform(m,40.47*s,0,5.81,77.03,0,.177,granite,TEX.paving,2.127);
    gallery(m,40.47*s,0,-s*quarter,82.84,22,-1,1);
    platform(m,s*26.78,41.42,33.24,5.81,0,.177,granite,TEX.paving,2.233);
    gallery(m,s*24.616,41.42,0,31.708,8,s<0?-1:0,s>0?1:0);
  }
  platform(m,0,-41.42,86.75,5.81,0,.177,granite,TEX.paving,2.233);
  gallery(m,0,-41.42,PI,80.94,20,-1,1);
  templeGate(m);
  m.frame(0,-25.417,0,()=>hall(m,true,'普光殿'));
  m.frame(-27.551,8.176,-quarter,()=>hall(m,false,'極樂殿'));
  m.frame(26.077,6.132,quarter,()=>hall(m,false,'龍華殿'));
  m.frame(0,4.135,0,()=>pagoda(m));
  if(m.near){
    // Flat grass edges and irregular paving patches in the open court.
    for(const s of sides){
      quad(m,31.319*s,-12.117,10.446,13.95,.027,0x818545);
      quad(m,14.388*s,-27.603,8.043,19.669,.024,0x7d8846);
      for(let j=0;j<9;j++)bladeClump(m,s*(12.123+j*.321),-17.988,.035);
    }
    for(let i=0;i<56;i++){
      const x=-28.44+(i%8)*8.116+1.29*noise(1,i),z=-11.57+Math.floor(i/8)*6.88;
      if(Math.abs(x)<16||z>18)patch(m,x,z,.027,.398+.978*noise(2,i),.168+.522*noise(i,3),
        tint(0xbdaf94,.861+.168*noise(i,x)));
    }
  }
}
