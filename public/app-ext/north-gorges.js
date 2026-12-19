// Optional local finishes for the heritage guide.
export function paintHeritage(g,cell,lamps,art){
  const draw=cell===7?paintOuterRidge:cell===8?paintInnerRidge:null;
  if(draw){
    draw(g,lamps,art);
    return true;
  }
  return false;
}

// Eroded pegmatite, pools, a continuous strip for moving white water,
// lichen, the tops of trees, and the green boards of the suspension spans.
function paintOuterRidge(g,lamps) {
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  box(0,0,256,256,lamps?'#000':'#ddd5c5');
  if(lamps)return;
  let s=13401;
  const rand=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296);
  const line=(x,y,a,b,w,c)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.lineWidth=w;g.strokeStyle=c;g.stroke();
  };
  const dot=(x,y,w,d,a,c)=>{
    g.beginPath();g.ellipse(x,y,w,d,a,0,2*Math.PI);g.fillStyle=c;g.fill();
  };
  const pick=colors=>colors[Math.floor(rand()*colors.length)];
  // Broad mineral washes followed by mica flakes, quartz and broken seams.
  box(0,0,150,168,'#e9e5dc');
  for(let i=0;i<235;i++){
    const x=13+rand()*124,y=12+rand()*144;
    dot(x,y,4+rand()*9,1.3+rand()*4,-.42+rand()*.73,pick(['#ffffff44','#bbada12a','#fff7d429','#99889119','#b8afb136']));
  }
  for(let i=0;i<1810;i++){
    const n=rand();
    dot(2+rand()*146,2+rand()*164,.18+n*.83,.18+.33*n,rand()*3,
      pick(['#82777269','#584c4850','#e3d3acba','#fffcf4ba','#fffaf4dc','#a7a4ac6b','#ac908273']));
  }
  for(const [a,b,dx,dy,n,r] of [[0,107,5,-2.1,24,.6],[59,84,-1,-6.2,16,.43],[52,100,3.9,-1,29,.65],
      [67,95,1.1,4,19,.44],[102,0,1.9,4,18,.39],[149,138,-4.3,.7,33,.4],[9,159,.65,-3.1,25,.45]]){
    let x=a,y=b;
    for(let j=0;j<n;j++){
      const u=Math.max(.25,Math.min(149,x+dx+3*rand()-1.5)),v=Math.max(.25,Math.min(167,y+dy+3*rand()-1.5));
      line(x-.25,y+.8,u-.25,v+.8,1.1,'#fffff6a8');
      line(x,y,u,v,.31+rand()*r,j%7?'#44392fd0':'#655b5263');
      if(rand()>.74)line(x,y,Math.min(149,x+4*rand()),Math.max(0,y-5*rand()),.45,'#85715a85');
      x=u;y=v;
    }
  }
  box(150,0,60,168,'#d5e8e0');
  for(let i=0;i<445;i++){
    const x=158+44*rand(),y=1+rand()*165,w=.85+rand()*6.5;
    dot(x,y,w,.1+rand()*.82,.21*Math.sin(y/12),pick(['#e3f0efc6','#fffffff1','#87bba85b','#4997913c','#a2d9d985']));
  }
  box(210,0,46,168,'#b7e1dc');
  for(let i=0;i<326;i++){
    const x=212+42*rand(),y=165*rand(),d=4+rand()*34,u=x+1.6*(rand()-.5);
    const c=pick(['#28758337','#4ca2bb37','#fcfffdce','#fbffff70','#fffddc80']);
    for(const y0 of [y,y-164])if(y0+d>0)line(x,Math.max(y0,0),u,Math.min(y0+d,166),.29+rand()*1.43,c);
  }
  for(let i=0;i<244;i++)dot(212+42*rand(),2+162*rand(),.24+.75*rand(),.41+1.31*rand(),0,'#fffffff3');
  box(0,168,116,88,'#a3988c');
  for(let i=0;i<230;i++){
    const x=9+rand()*98,y=175+rand()*75,h=.68+3.7*rand();
    dot(x,y,h*1.78,h,rand()-.5,pick(['#70704cc0','#bac696be','#a9b383a8','#7169508a','#644d4071']));
    for(let j=0;j<3;j++)dot(x+5*rand()-2,y+3*rand()-2,rand()*1.5+.34,.15+rand(),0,'#d7dca5d9');
  }
  box(116,168,70,88,'#b8b79e');
  for(let i=0;i<440;i++){
    const x=119+64*rand(),y=171+80*rand();
    const c=pick(['#edf3d5b8','#9a997edb','#ffeebdbe','#6d6f56ac','#525649a8','#f5f6dabc']);
    dot(x,y,1+rand()*1.45,.34+rand()*.7,rand()*3,c);
    line(x-.9,y+1.7,x+1.4,y+.7,.5,'#fbffcb7e');
  }
  box(186,168,70,88,'#6e9581');
  for(let i=0;i<280;i++){
    const x=187+68*rand(),y=170+84*rand();
    line(x,y,Math.min(256,x+rand()*23+.4),y+rand()-.5,.16+.66*rand(),
      pick(['#433e2f8f','#d4dac885','#47786480','#e1cda38b']));
  }
  for(const y of [171,181,191,201,211,221,231,241,251]){
    line(186,y,256,y,1.3,'#3d443b');line(186,y+1,256,y+1,.76,'#cec9a3');
    for(const x of [193,249])dot(x,y+5,.93,.83,0,'#2f4138');
  }
}

// A drawing of the inscription. Four pairs are read top to bottom from
// the right. The cursive forms and surviving small marks are approximations.
function paintInnerRidge(g,lamps) {
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  rect(0,0,256,256,lamps?'#000':'#ded6c4');
  if(lamps)return;
  const line=(x,y,a,b,w,c)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  let s=11273;
  const rand=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296);
  function grain(x,y,w,h,n) {
    for(let i=0;i<n;i++){
      const u=x+rand()*w,v=y+rand()*h,b=rand()*.95+.13;
      line(u,v,Math.min(x+w,u+rand()*3),Math.max(y,v-rand()*1.4),b,['#90775a62','#6756525c','#fff3d8b7','#fffcec9c','#b29b898f'][i%5]);
    }
  }
  for(let i=0;i<74;i++){
    const x=rand()*256,y=rand()*256;
    for(let j=0;j<6;j++)line(x+j,y+2*j,x+18*rand()+9,y+2*j-7,1.5,j%2?'#bc8f6624':'#faf2d227');
  }
  // A narrow dark edge and a pale lip to each irregular cut.
  function cuts(cx,cy,k,strokes) {
    for(const [off,thick,c] of [[1.26,1.25,'#fff8e2'],[-.34,1.13,'#5e5046'],[.31,.68,'#95816b']]){
      for(const pts of strokes){
        for(let i=0;i+3<pts.length;i+=2){
          const w=k*thick*(1.4+1.18*Math.sin((i+1.3)/(pts.length-1)*Math.PI));
          const x=cx+pts[i]*k,y=cy+pts[i+1]*k+off,a=cx+pts[i+2]*k,b=cy+pts[i+3]*k+off;
          line(x,y,a,b,w,c);
          if(i>0){g.beginPath();g.arc(x,y,w*.49,0,2*Math.PI);g.fillStyle=c;g.fill();}
        }
      }
    }
  }
  // 蓬萊
  cuts(192,7,1.04,[
    [5,10,17,8,41,5],[14,4,16,13],[32,1,26,13],
    [23,12,16,19,32,13,28,20,19,25],[18,16,24,19,31,22,41,23],
    [19,28,34,25],[18,33,34,30],[14,38,26,35,39,34],[27,23,25,42],
    [4,18,8,22],[3,29,10,26,8,33,10,36,7,42,3,45,10,40,15,40,28,44,41,46,46,44]
  ]);
  cuts(190,63,1.08,[
    [6,11,22,8,42,5],[13,3,17,15],[33,2,27,15],
    [3,22,19,18,37,16],[22,10,23,22,20,43,17,47,12,42],
    [13,22,9,29,4,33],[11,25,16,29],[32,17,28,25,36,30],
    [23,19,18,29,10,38,3,42],[22,23,29,31,37,36,45,37]
  ]);
  // 楓岳
  cuts(131,6,1.05,[
    [1,18,15,12],[12,4,11,23,8,44,6,42],[12,15,2,33],[10,19,15,24],
    [20,10,18,26,15,39,11,46],[18,10,37,3,40,5,36,30,38,39,45,44,47,34],
    [34,11,23,17],[29,16,26,36],[22,22,20,29,30,27,33,21,21,24],
    [19,40,29,35,33,33],[31,31,35,37]
  ]);
  cuts(128,64,1.05,[
    [34,3,15,9,12,26],[10,17,38,11],[29,15,27,25],[3,30,25,25,46,22],
    [24,27,21,41],[6,34,5,45,33,39,36,44,38,29]
  ]);
  // The 元 in the third column has a long, curling terminal stroke.
  cuts(64,5,1.16,[
    [7,10,12,12,27,8,35,4],[0,23,20,17,39,14,42,16,37,18],
    [18,19,20,22,13,35,5,42,0,43],
    [33,16,26,22,20,33,20,40,25,44,34,45,42,42,46,34,45,25,41,24,38,28,39,34]
  ]);
  cuts(66,65,1.04,[
    [19,2,15,12,3,26],[12,17,14,22,12,42,10,45,9,39],
    [40,9,41,12,35,19,26,26,17,30],[30,1,25,22,23,31,24,39,29,43,41,42,46,38,44,28]
  ]);
  // 洞天
  cuts(7,6,1.04,[
    [4,8,11,13,7,14],[2,21,8,23],[1,34,4,40,7,31,13,21],
    [17,9,16,29,13,43],[14,10,36,5,45,5,44,18,41,39,37,46,29,40],
    [20,18,36,13],[22,24,20,34,22,37],[21,26,33,22,34,24,30,33,21,34]
  ]);
  cuts(5,64,1.1,[
    [9,12,27,9,39,5],[2,25,19,19,41,14],[24,10,23,22,18,31,9,40,2,43],
    [22,21,30,30,38,34,47,36,42,39,34,37]
  ]);
  // 萬瀑洞
  cuts(7,131,1,[
    [3,10,42,5],[11,3,15,15],[32,2,27,14],[9,17,10,28,29,25,34,14,8,18],[11,23,31,19],
    [21,16,21,37],[6,30,4,45],[6,33,39,27,37,43,30,39],[12,40,28,35],[28,32,31,38]
  ]);
  cuts(58,131,1,[
    [5,7,10,12],[2,19,7,22],[1,36,3,41,10,26],[18,6,17,15,33,13,36,3,17,6],[18,11,33,8],
    [13,21,38,17],[20,16,20,24],[31,14,30,23],[9,28,22,24,40,22],
    [21,26,15,31,8,34],[30,24,39,29,46,30],[23,29,24,46,19,42],
    [16,31,20,34],[19,36,10,42],[36,30,29,36,39,41]
  ]);
  cuts(109,130,1,[
    [4,9,10,14],[1,20,7,23],[1,36,4,40,11,24],[16,10,15,29,13,43],
    [15,10,38,5,43,8,39,40,35,44,28,39],[21,17,35,13],[21,23,21,34,30,31,32,21,21,24]
  ]);
  grain(0,0,255,255,2820);
  // The visible name on the small freestanding marker, 금강문.
  rect(0,187,122,69,'#e3dfd0');
  const sign=(x,y,a,b)=>line(x,y,a,b,3.4,'#8a352e');
  const square=(x,y,w,h)=>{
    sign(x,y,x+w,y);sign(x+w,y,x+w,y+h);sign(x+w,y+h,x,y+h);sign(x,y+h,x,y);
  };
  sign(11,198,33,198);sign(33,197,32,208);sign(8,211,36,211);square(13,216,18,10);
  sign(46,198,60,198);sign(60,197,59,204);sign(59,204,46,212);sign(67,195,67,213);sign(67,203,74,203);
  g.beginPath();g.ellipse(57.7,221,9.7,6.1,0,0,2*Math.PI);g.strokeStyle='#8a352e';g.lineWidth=3.4;g.stroke();
  square(88,197,18,10);sign(82,213,112,213);sign(97,213,97,221);sign(87,217,87,228);sign(86,227,109,227);
  for(let i=0;i<24;i++)rect(19+3.55*i,234+rand(),1+1.4*rand(),1.8+rand()*2,'#575146');
  for(let i=0;i<15;i++)rect(32+3.89*i,242+rand(),1+1.6*rand(),1.2+rand()*2,'#8d7560');
  grain(0,188,120,66,326);
  // The historical board is documented. Its line count is inferred.
  for(let i=0;i<19;i++){
    for(const k of [1,0]){
      const b=171+4*i+.77*k,c=k?'#ffefdb':'#564f47';
      line(170,b,244,b,.84,c);line(b,170,b,244,.84,c);
    }
  }
  for(const a of [3,9,15])for(const b of [3,9,15]){
    g.beginPath();g.arc(171+4*a,171+4*b,1.22,0,2*Math.PI);g.fillStyle='#554b3e';g.fill();
  }
  // Short, discontinuous marks for the other weathered cuts, without names.
  for(let j=0;j<8;j++)for(let i=0;i<4;i++){
    const x=164+i*21+rand()*6,y=126+j*4;
    line(x,y,x+3+rand()*14,y-rand(),.54,'#72624a');
    line(x+4,y-2,x+3,y+1,.52,'#584c3e');
  }
  for(let j=0;j<4;j++)for(let i=0;i<2;i++){
    const x=130+14*i,y=193+j*14;
    for(let q=0;q<7;q++)line(x+rand()*10,y+rand()*9,x+rand()*10,y+rand()*9,.72,'#524c479a');
  }
}
