// Generic step-through, metres, +Z forward. All dimensions except spec limits are estimates.
// The showroom and the small instanced models share stations and contact points.
import { Vector3 } from 'three';

const tau = 2 * Math.PI, sides = [-1, 1];
const rubber = 0x191d24, black = 0x212734, slate = 0x394551, steel = 0x87949e;
const silver = 0xbcc8cd, bronze = 0xb89263, ice = 0xc5f3ff, ruby = 0xf2273d;
const signedPow = (x, p) => Math.sign(x) * Math.abs(x) ** p;
const loop = (n, point) => Array.from({ length:n }, (_, i) => point(tau * i / n));

export function scooter(g, finish, { shape, part, tri, quad }) {
  const s = shape(), cub = finish === 'cub', hero = !finish, rider = finish === 'rider';
  const paint = hero ? 0xc8d6d7 : cub ? 0x902a12 : 0xf2f4f7;
  const band = (color, a, b) => {
    for (let i=0; i<a.length; i++) {
      const j=(i+1)%a.length;
      quad(s,color,a[i],a[j],b[j],b[i]);
    }
  };
  function shell(color, rings, caps = true) {
    for (let i=1; i<rings.length; i++) band(color,rings[i-1],rings[i]);
    if (caps) {
      const a=rings[0], b=rings.at(-1);
      for (let j=2; j<a.length; j++) {
        tri(s,color,a[0],a[j],a[j-1]);
        tri(s,color,b[0],b[j-1],b[j]);
      }
    }
  }
  // Cross sections [station, half width, bottom, top, lateral offset].
  const pod = (color, rows, n=hero?14:6, p=.68, caps=true) => shell(color,
    rows.map(([z,w,b,t,x=0])=>loop(n, a=>[x+w*signedPow(Math.cos(a),p),
      (b+t+(t-b)*signedPow(Math.sin(a),p))/2,z])),caps);
  // Horizontal sections [height, half width, centre, half depth].
  const upright = (color,rows,n=hero?14:6,p=.67) => shell(color,
    rows.map(([y,w,z,d])=>loop(n,a=>[w*signedPow(Math.cos(a),p),y,z-d*signedPow(Math.sin(a),p)])));
  const tube = (color,a,b,r,t=r,n=8) => {
    const u = new Vector3(...a), v = new Vector3(...b), ax=v.clone().sub(u).normalize();
    const l = new Vector3(0,Math.abs(ax.y)>.9?0:1,Math.abs(ax.y)>.9?1:0).cross(ax).normalize();
    const m = ax.clone().cross(l);
    const ring = (c,r) => loop(n, th=>c.clone().addScaledVector(l,r*Math.cos(th)).addScaledVector(m,r*Math.sin(th)).toArray());
    shell(color,[ring(u,r),ring(v,t)],rider ? t<.05 : hero || r>.032);
  };
  const bar = (color,a,b,r) => tube(color,a,b,r,r,hero ? 7 : 4);

  if (rider) {
    // Separate from the rack. Parked scooters, including the temporary garage mesh, stay empty.
    upright(0x344759,[[.748,.133,-.16,.1],[.86,.159,-.144,.122],[1.12,.206,-.084,.132],[1.251,.122,-.042,.085]],6);
    upright(0xbfcfc8,[[1.083,.204,-.092,.134],[1.114,.209,-.085,.136]],6);

    upright(0xdfe5e3,[[1.237,.112,-.023,.122],[1.314,.142,-.024,.162],[1.426,.132,-.038,.149],[1.478,.083,-.045,.094],[1.49,.024,-.05,.032]],8,.84);
    upright(0x1e3546,[[1.292,.138,-.012,.162],[1.32,.147,-.016,.162],[1.394,.143,-.019,.165]],8);
    for (const i of sides) {
      const limb = (c,a,b,r,t) => tube(c,[i*a[0],a[1],a[2]],[i*b[0],b[1],b[2]],r,t,5);
      limb(0x344759,[.156,1.146,-.071],[.246,.953,.09],.072,.054);
      limb(0x273541,[.24,.96,.075],[.27,1.01,.325],.057,.041);
      limb(rubber,[.27,1.013,.30],[.275,1.022,.385],.044,.038);
      limb(0x263142,[.093,.808,-.19],[.178,.701,.199],.102,.085);
      limb(0x283244,[.178,.729,.177],[.19,.422,.077],.081,.051);
      limb(black,[.19,.437,.024],[.19,.407,.254],.067,.047);
    }
    part(g,'body',s);
    return [];
  }

  const R=.252, front=.655, rear=-.66;
  const axle=g.userData.wheelContact={front,rear,track:0};
  // A single crowned tyre per axle, open cast spokes, inset rotor. The rim is rigid,
  // while the fork, mudguard and brake calliper stay fixed to the chassis.
  function wheel(z) {
    const n=hero?28:12;
    for (const i of sides) {
      const pt=(x,r,a)=>[i*x,R+r*Math.sin(a),z+r*Math.cos(a)];
      const ring=(x,r)=>loop(n,t=>pt(x,r,t));
      const annulus=(c,x0,r0,x1,r1)=>{
        const a=ring(x0,r0), b=ring(x1,r1);
        if(i>0) band(c,b,a); else band(c,a,b);
      };
      if(hero) {
        annulus(0x21242a,0,R,.032,.246);
        annulus(rubber,.032,.246,.051,.228);
        annulus(0x262930,.051,.228,.056,.194);
        annulus(black,.056,.194,.048,.168);
        annulus(slate,.048,.168,.05,.155);
        annulus(bronze,.0505,.162,.051,.155);
        annulus(0x48515b,.05,.155,0,.15);
        annulus(steel,.033,.115,.033,.091);
        annulus(slate,.033,.091,.033,.054);
        annulus(black,.033,.054,.057,.033);
        for(let j=0;j<16;j++){
          const a=tau*j/16;
          quad(s,rubber,pt(.034,.11,a),pt(.034,.11,a+.067),pt(.034,.099,a+.10),pt(.034,.099,a+.035));
        }
      } else {
        annulus(rubber,0,R,.056,.224);
        annulus(0x262b30,.056,.224,.046,.16);
        annulus(steel,.046,.16,0,.145);
      }
      for (let k=0;k<5;k++) {
        const a=tau*k/5;
        quad(s,hero?0x8a959c:steel,pt(.049,.026,a-.35),pt(.049,.156,a+.08),pt(.049,.156,a+.21),pt(.049,.026,a+.55));
        if(hero) {
          quad(s,slate,pt(.048,.051,a),pt(.048,.151,a-.24),pt(.048,.151,a-.15),pt(.048,.051,a+.42));
          quad(s,black,pt(.049,.026,a-.35),pt(.049,.156,a+.08),pt(.028,.156,a+.08),pt(.028,.026,a-.35));
        }
      }
    }
    tube(slate,[-.062,R,z],[.062,R,z],.038,.038,hero?12:6);
  }
  wheel(rear);
  const indices=s.c.length/3;
  wheel(front);
  if(hero) {
    // First two sets of indices are the two wheels, including their centred hubs.
    axle.rimIndices=indices;
    axle.radius=R;
  }

  // The traffic mesh omits internal sections and the underside trim.
  // Enclose the frame and the under-seat volume. Deck and saddle match the avatar anchors.
  if (!hero) pod(black,[[-.406,.129,.291,.548],[-.15,.126,.195,.49],[.29,.151,.193,.367],[.479,.111,.407,.515]],6);
  if (hero) pod(black,[[-.815,.11,.527,.634],[-.59,.18,.512,.733],[-.36,.18,.286,.687],[-.142,.118,.194,.56],[.285,.143,.19,.342],[.49,.137,.414,.678]]);
  pod(slate,[[-.799,.128,.574,.655],[-.624,.169,.544,.798],[-.31,.161,.473,.766],[-.077,.141,.37,.708],[.064,.098,.347,.716]],hero?14:6,.68,hero);
  pod(paint,[[-.822,.107,.61,.69],[-.709,.177,.594,.75],[-.505,.211,.541,.758],[-.287,.201,.482,.721],[-.082,.163,.428,.649],[.032,.102,.449,.582]]);
  const saddle=[[-.77,.121,.729,.785],[-.682,.18,.736,.839],[-.474,.19,.719,.838],[-.337,.181,.691,.802],...hero?[[-.24,.167,.661,.764]]:[],[-.115,.148,.649,.758],...hero?[[.012,.129,.627,.769]]:[],[.066,.087,.621,.732]];
  pod(0x191e26,saddle,hero?14:6,.56);
  // Leg shield sweeps into the beak. Leave the footwells and fork travel open.
  upright(black,[[.206,.135,.264,.061],[.371,.17,.401,.082],[.61,.198,.499,.113],[.93,.205,.467,.11],[.988,.154,.48,.096]]);
  upright(paint,[[.225,.127,.3,.053],[.416,.199,.43,.079],[.554,.219,.571,.119],[.69,.241,.621,.166],[.793,.248,.606,.18],[.916,.234,.584,.149],[.998,.15,.524,.112]],hero?16:8);
  upright(0x334d61,[[.897,.115,.67,.064],[.979,.178,.614,.054],[1.10,.156,.546,.029],[1.125,.113,.525,.014]],hero?14:6);
  upright(black,[[.925,.142,.454,.109],...hero?[[1.004,.157,.432,.108]]:[],[1.042,.118,.437,.074]],hero?12:6);

  // A curved mudguard over the front tread. It stays clear of the tyre on turns.
  const arc = (z,r,x,n) => Array.from({length:n+1},(_,j)=>{
    const a=(.17+.75*j/n)*Math.PI;
    return [x,R+r*Math.sin(a),z+r*Math.cos(a)];
  });
  for (const side of sides) {
    const at = (x,y,z) => [side*x,y,z];
    const panel = (c,points) => {
      const p=points.map(v=>at(...v));
      if(side<0)p.reverse();
      for(let j=2;j<p.length;j++)tri(s,c,p[0],p[j-1],p[j]);
    };
    const strut = (c,a,b,r) => bar(c,at(...a),at(...b),r);
    const strip = (c,pts,w) => {
      for(let j=1;j<pts.length;j++) {
        const [a,b,d]=pts[j-1], [x,y,z]=pts[j];
        panel(c,[[a,b,d],[x,y,z],[x,y+w,z],[a,b+w,d]]);
      }
    };
    const fender = (x1,r1,x2,r2,n) => {
      const a=arc(front,r1,side*x1,n), b=arc(front,r2,side*x2,n);
      for(let j=0;j<n;j++)quad(s,paint,a[j],a[j+1],b[j+1],b[j]);
    };
    fender(0,.293,.067,.279,hero?14:5);
    if(hero) fender(.067,.279,.076,.257,14);
    strut(steel,[.092,.248,front],[.098,.683,.526],.024);
    if(hero) strut(black,[.092,.23,.66],[.095,.41,.607],.034);
    strut(slate,[.096,.254,rear],[.117,.349,-.192],.054);
    // Wide, flat footboard and its bevel.
    panel(black,[[.072,.369,-.146],[.22,.369,-.107],[.223,.369,.289],[.159,.369,.371],[.072,.369,.362]]);
    panel(slate,[[.22,.369,-.107],[.223,.369,.289],[.159,.369,.371],[.155,.23,.293],[.156,.215,-.194]]);
    if(hero) panel(black,[[.22,.369,-.107],[.156,.215,-.194],[.17,.291,-.361],[.193,.423,-.225]]);
    panel(slate,[[.211,.317,.22],[.224,.37,.301],[.211,.601,.485],[.181,.51,.573],[.154,.23,.313]]);
    if(hero) strip(bronze,[[.211,.324,-.139],[.225,.33,.279],[.214,.586,.474]],.011);
    // Fork yoke, bar ends, mirrors. Grip centres at (+/- .275, 1.02, .35).
    strut(black,[.075,.984,.455],[.241,1.02,.35],.022);
    strut(rubber,[.211,1.02,.35],[.338,1.02,.35],.022);
    strut(slate,[.203,1.007,.398],[.312,1.086,.489],.009);
    pod(black,[[.452,.055,1.057,1.120,side*.311],...(hero?[[.476,.059,1.055,1.125,side*.31]]:[]),[.503,.038,1.072,1.116,side*.301]],hero?12:6);
    // The lamp housing is anchored on the front shield instead of floating ahead of it.
    const nose = ([x,y],d) => [x,y,.805-.088*(x/.237)**2-(y-.76)*.218+d];
    const lens = (c,pts,d) => panel(c,pts.map(pt=>nose(pt,d)));
    const brow=[[.016,.769],[.065,.84],[.143,.88],[.217,.904],[.209,.838],[.169,.751],[.078,.717],[.036,.73]];
    // Return the edge of each lamp to the painted cowl, visible at grazing angles.
    for(let j=0;j<brow.length;j++){
      const a=brow[j], b=brow[(j+1)%brow.length];
      panel(j>2?0x263240:paint,[nose(a,.014),nose(b,.014),nose(b,-.136),nose(a,-.136)]);
    }
    lens(0x131c27,brow,.014);
    lens(0x526679,[[.04,.777],[.08,.816],[.193,.865],[.15,.762],[.083,.74]],.022);
    lens(ice,[[.035,.789],[.072,.831],[.204,.893],[.182,.864],[.08,.816]],.033);
    lens(ice,[[.072,.749],[.135,.761],[.115,.782],[.076,.773]],.036);
    if(hero) lens(slate,[[.022,.752],[.121,.702],[.083,.697],[.024,.714]],.005);
    // Rear light follows the curve of the body, with an inset graphite surround.
    // Follow each station with short quads, so the lens never cuts through its housing.
    const tail = (c,d,lo,hi) => {
      const line=[[0,.634,-.893],[.079,.637,-.884],[.149,.66,-.834],[.177,.683,-.752]];
      strip(c,line.map(([x,y,z])=>[x,y+lo,z-d]),hi-lo);
    };
    panel(black,[[.177,.67,-.752],[.177,.746,-.752],[.139,.714,-.681],[.131,.647,-.683]]);
    tail(black,0,-.013,.063);
    tail(ruby,.004,.024,.044);
    if(hero) {
      pod(0x7895a2,[[.448,.041,1.07,1.109,side*.311],[.454,.044,1.068,1.111,side*.311]],10);
      strut(silver,[.217,1.02,.39],[.329,1.013,.393],.006);
      strut(steel,[.337,1.02,.35],[.348,1.02,.35],.02);
      strut(slate,[.206,1.02,.35],[.234,1.02,.35],.031);
      // Shoulder seam, grab rail and a tapered insert along the lower fairing.
      strip(0xa28261,saddle.slice(1,-1).map(([z,w,b,t])=>[w+.002,(b+t)/2,z]),.004);
      strut(steel,[.191,.742,-.432],[.202,.801,-.641],.013);
      strut(steel,[.202,.801,-.641],[.113,.804,-.801],.013);
      strut(steel,[.113,.804,-.801],[0,.804,-.801],.013);
      panel(0x303d4a,[[.171,.59,-.72],[.21,.54,-.527],[.202,.475,-.312],[.161,.444,-.111],[.179,.413,-.277]]);
      strip(steel,[[.19,.571,-.71],[.221,.542,-.502],[.216,.479,-.288],[.178,.455,-.149]],.007);
      strut(bronze,[.107,.34,-.66],[.149,.578,-.544],.019);
      strut(black,[.113,.35,-.657],[.15,.507,-.579],.025);
      strut(steel,[.106,.25,-.66],[.14,.353,-.634],.022);
      strut(steel,[.09,.252,front],[.117,.252,front],.018);
      strut(bronze,[.073,.246,.565],[.084,.32,.573],.029);
      strut(slate,[.085,.301,.571],[.092,.269,.651],.013);
      panel(black,[[.231,.839,.534],[.25,.768,.522],[.234,.65,.525],[.219,.58,.449]]);
      strip(steel,[[.239,.66,.536],[.248,.809,.585],[.219,.898,.519]],.009);
      for(let j=0;j<4;j++)strut(0x3d4145,[.138+.019*j,.368,-.045],[.138+.019*j,.368,.248],.003);
      lens(0x172430,[[.058,.778],[.103,.813],[.167,.842],[.138,.786],[.091,.768]],.028);
      lens(0xaac2d0,[[.079,.786],[.1,.807],[.135,.818],[.114,.791]],.031);
      lens(0xff9f34,[[.184,.817],[.208,.862],[.201,.817],[.179,.781]],.029);
      tail(ruby,.005,.003,.012);
    }
  }

  pod(slate,[[-.783,.058,.296,.42,.153],[-.711,.072,.258,.411,.153],[-.344,.069,.208,.31,.153],[-.229,.032,.238,.289,.115]]);
  if(hero) pod(black,[[-.739,.06,.216,.35,-.118],[-.639,.064,.153,.359,-.119],[-.252,.061,.21,.354,-.12]]);
  pod(black,[[-.94,.08,.381,.424],[-.848,.096,.52,.586],[-.678,.068,.553,.605]],hero?8:4);
  if(!hero) pod(black,[[-.891,.071,.61,.69],[-.747,.17,.585,.746]],6);
  if(hero) pod(black,[[-.893,.077,.608,.699],[-.842,.139,.572,.727],[-.727,.18,.609,.749]],hero?12:6);
  if (hero) {
    tube(steel,[.153,.359,-.807],[.153,.349,-.774],.045,.055,12);
    tube(rubber,[.153,.359,-.813],[.153,.359,-.806],.032,.032,12);
    pod(steel,[[-.753,.023,.304,.395,.201],[-.688,.026,.283,.389,.211],[-.382,.021,.251,.306,.213]],8);
    // Recessed instrument face and edge of the visor, no painted-on speed.
    pod(slate,[[.334,.123,.976,1.024],[.373,.141,.978,1.052]],12);
    const socket=(c,w,b,t,z)=>quad(s,c,[-w,b,z],[w,b,z],[w*.93,t,z+.024],[-w*.93,t,z+.024]);
    socket(black,.123,.975,1.041,.312);
    socket(0x223b4c,.109,.983,1.033,.31);
    // Bezel and tick marks, without a fabricated reading.
    for(const side of sides) {
      for(let j=0;j<9;j++){
        const a=(j-4)*.37, x=side*.065;
        const tick=(a,r)=>[x+r*Math.sin(a),.996+r*Math.cos(a),.307+.47*(.013+r*Math.cos(a))];
        quad(s,j===8?0xf19b54:0x99dadd,tick(a,.022),tick(a,.028),tick(a+.08,.028),tick(a+.08,.022));
      }
    }
    for(const i of sides)tube(steel,[.092*i,.554,-.913],[.098*i,.472,-.947],.008);
    pod(0xbfc6c6,[[-.954,.103,.442,.557],[-.942,.107,.439,.559]],8,.36);
  } else {
    upright(black,[[.767,.13,-.717,.156],[.847,.21,-.717,.202]],6);
    const h=cub?1.121:1.24;
    upright(cub?0x406944:paint,[[.842,.205,-.73,.204],[h,.217,-.73,.21]],8,.39);
    upright(cub?0x254037:black,[[h-.021,.225,-.73,.216],[h+.035,.207,-.73,.2]],8,.36);
    quad(s,cub?slate:0xe5c861,[-.151,.93,-.943],[.151,.93,-.943],[.151,.982,-.943],[-.151,.982,-.943]);
    if(cub) {
      upright(slate,[[.93,.131,.74,.092],[1.085,.167,.736,.119]],8,.55);
      upright(black,[[1.069,.176,.736,.124],[1.095,.176,.736,.124]],8,.55);
    }
  }
  part(g,'body',s);
  return [[0,.76,-.12],[0,.837,-.508]];
}
