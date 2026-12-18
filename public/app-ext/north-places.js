// Decorative surfaces used only at individual northern sites.
export function paintHeritage(g,cell,lamps,art) {
  const draw=cell===7?paintRetail:cell===8?paintAntiquity:null;
  if(!draw)return false;
  draw(g,lamps,art);
  return true;
}

// Three photographed shopfronts. All lettering, metalwork and reflections
// are painted locally. The screen carries a generic skyline, without adverts.
function paintRetail(g,lamps) {
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(x,y,u,v,c,w=1)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  const type=(word,x,y,step,size,c,edge,shadow)=>{
    g.font='bold '+size+'px "Noto Serif CJK KR","Noto Sans CJK KR",serif';
    g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
    for(let i=0;i<word.length;i++){
      const u=x+step*(i+.5),w=step*.843;
      if(!lamps){
        g.strokeStyle=shadow;g.lineWidth=3.1;g.strokeText(word[i],u+1.2,y+1.5,w);
        g.strokeStyle=edge;g.lineWidth=2.1;g.strokeText(word[i],u,y,w);
      }
      g.fillStyle=c;g.fillText(word[i],u,y,w);
    }
  };
  fill(2,2,252,42,lamps?'#080707':'#e4e1dc');
  type('광복지구상업중심',4,22.4,31,29,lamps?'#c6503f':'#962123','#faf8ec','#8b8682');
  fill(2,47,154,46,lamps?'#050605':'#6ec8c8');
  type('원산백화점',4,69,30,30,lamps?'#943c27':'#9e1c17','#edd6b9','#5a7c7a');
  // The small cast emblem on the dark horizontal courses has a boar
  // profile above and a tapered ribbon below the shop name.
  if(!lamps) {
    fill(160,47,94,47,'#d6d1c5');
    for(let i=0;i<5;i++)fill(160,50.4+i*9.47,94,2.84,'#68765c');
    for(const [k,ink] of [[1.35,'#39372d'],[0,'#95866b']]){
      g.beginPath();
      g.moveTo(186,67+k);g.lineTo(193,64+k);g.lineTo(191,61+k);
      g.lineTo(198,59+k);g.lineTo(199,54+k);g.lineTo(203,56+k);
      g.bezierCurveTo(211,47+k,225,54+k,225,67+k);
      g.strokeStyle=ink;g.lineWidth=2.2;g.stroke();
      line(191,65+k,198,65+k,ink,1.7);
      line(167,80+k,208,86+k,ink,1.8);
      line(208,86+k,246,80+k,ink,1.8);
    }
    type('만수교고기상점',162,72.1,12.8,12,'#655d49','#a69980','#443e34');
  }
  // Broad blue bands reflect the staggered floors of the apartment blocks.
  fill(2,97,126,61,lamps?'#0c151a':'#557b97');
  for(let i=0;i<6;i++) {
    const x=3+20.5*i;
    fill(x,99,20.5,56,lamps?(i===1||i===4?'#ac9669':'#0c161b'):['#496b84','#81a1b2','#87a8ae','#9ab5b9','#7893a7','#48647c'][i]);
    if(!lamps&&i>0&&i<5) {
      for(let j=0;j<5;j++) {
        const y=100+j*11+i;
        line(x,y,x+19,y-4,'#ced5ce',3.6);
        line(x+4,y+4,x+14,y+2,'#344a5b',3.5);
      }
    }
    fill(x,98,1.6,58,lamps?'#010203':'#33444d');
  }
  fill(3,108,124,1.8,lamps?'#010101':'#233b4a');
  // A six-light bay in the shop on the corner in Wonsan.
  fill(132,97,122,61,lamps?'#080a0c':'#b5c0c0');
  for(let i=0;i<6;i++) {
    const x=134+i*19.78,lit=i===1||i===3;
    fill(x,99,18,56,lamps?(lit?'#83705b':'#020506'):['#2f424e','#425864','#30454d'][i%3]);
    fill(x,99,18,12,lamps?'#101114':'#60727b');
    fill(x,111,18,1.62,lamps?'#050505':'#bbbbb4');
    if(!lamps)fill(x+3,116,2,24,'#c0d4d023');
  }
  // Original stylised image at the scale of the outdoor display.
  fill(2,162,104,48,lamps?'#263542':'#62819b');
  for(let i=0;i<20;i++) {
    const h=5+(i*19)%17;
    fill(3+i*5,202-h,5,h,lamps?'#1e262e':'#738795');
    fill(3+i*5,202-h,5,2,lamps?'#b5ab79':'#b7c4bb');
  }
  fill(31,179,46,24,lamps?'#242932':'#3e4d54');
  for(let i=0;i<3;i++) {
    const x=31+i*6,y=191-i*8,w=46-i*12;
    fill(x,y,w,5,lamps?'#9c9988':'#afc2c4');
    fill(x-3,y-2,w+6,2,lamps?'#142433':'#283e4e');
  }
  fill(3,202,102,7,lamps?'#682423':'#813a47');
  // Entry glazing, a kiosk display and a residential bay with curtains.
  fill(2,214,104,39,lamps?'#151514':'#263d43');
  for(let i=0;i<5;i++) {
    const x=4+20*i;
    fill(x,219,17,29,lamps?i%2?'#a9945b':'#51473d':i%2?'#476572':'#3a4b54');
    fill(x,222,17,1.7,lamps?'#d2bd89':'#a2b2a7');
    for(let j=0;j<4;j++)fill(x+1+4*j,241-j%3,2.9,6+j%3,lamps?'#1d2226':['#96715d','#6a8790','#b0996d','#60786f'][(i+j)%4]);
  }
  fill(110,162,70,91,lamps?'#050708':'#c2c2b7');
  for(let j=0;j<3;j++) {
    fill(112+j*22,164,20,86,lamps?(j?'#090d10':'#b4915d'):'#3f4d58');
    fill(112+j*22,165,j?7:14,84,lamps?'#493a28':'#a69c8b');
  }
  fill(111,183,67,3,lamps?'#020304':'#b2b0a6');
  fill(184,162,70,91,lamps?'#000':'#d7d4cf');
  if(lamps)return;
  for(let j=0;j<12;j++){
    fill(184,163+j*8,70,.7,'#b8b5af');
    for(let i=0;i<5;i++)fill(184+i*16,163+j*8,.6,8,'#c1beb9');
  }
}

// Cell 8. Interrupted veins of gneiss, the stone case and weathered tilework.
function paintAntiquity(g,lamps){
  if(lamps)return;
  let seed=376144;
  const r=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  function line(x,y,a,b,w,c){
    g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.strokeStyle=c;g.lineWidth=w;g.stroke();
  }
  rect(0,0,256,256,'#e4dfce');
  // Coarse crystals and quartz threads, crossing seams and oxide flecks.
  for(let i=0;i<25;i++){
    let x=3+r()*42,y=4+94*r();
    for(let j=0;j<12;j++){
      const a=x+3+r()*5,b=Math.max(4,Math.min(98,y-3+r()*5.6));
      line(x,y,a,b,r()*3.8+.84,i%3?'#736a5725':'#ffffff98');
      line(x,y+1.95,a,b+1.95,.84,'#ffffffa9');x=a;y=b;
    }
  }
  for(let i=0;i<3400;i++){
    rect(2+137*r(),1+98*r(),.43+1.87*r(),.48+1.59*r(),
      ['#ffffffef','#81685883','#fffcebdf','#31261e50','#79775354'][i%5]);
  }
  for(let i=0;i<22;i++){
    const x=8+r()*123,y=5+r()*89;
    for(let j=0;j<14;j++)
      rect(x+7*r()-4,y+r()*6-3,.68+3.4*r(),.64+2.24*r(),i%2?'#9354253f':'#7b8e3937');
  }
  // Interior detail is intentionally obscured behind reflective glass.
  rect(144,0,112,96,'#252c29');
  for(const [y,d,c] of [[2,19,'#363e33'],[23,37,'#52594b'],[62,31,'#424d4b']]){
    rect(147,y,106,d,c);
    line(152,y+2,251,y+1,1.75,'#c0bbb040');
    line(149,y+d-3,250,y+d-1,2.54,'#0b100e81');
  }
  for(let i=0;i<63;i++){
    const x=147+r()*100,y=67+r()*21;line(x,y,x+2,y-r()*7,1.2,'#9ba8943d');
    const u=147+r()*87,v=3+r()*14;rect(u,v,2+r()*14,1+r()*3,'#b4b4812a');
  }
  line(152,82,158,10,3,'#19292868');
  line(198,82,211,8,4.74,'#283f3c40');
  line(178,57,182,9,5.42,'#fffdf21d');
  line(210,59,222,11,10.87,'#bdd6d31d');
  rect(167,8,12,7,'#a7d1d338');
  for(let i=0;i<1340;i++)rect(146+104*r(),2+88*r(),.52+1.81*r(),1.33*r()+.48,i%3?'#dbe0d122':'#261d1a4b');
  // Ground cover and vine leaves. Vary blade direction in short runs.
  rect(0,104,96,72,'#e5ead2');
  rect(96,104,48,72,'#b8be91');
  for(let i=0;i<460;i++){
    const x=6+82*r(),y=112+60*r(),u=x+1.4*Math.sin(.22*x+.07*y);
    line(x,y,u+2*r()-1,y-1-6*r(),.65+r(),i%2?'#64644063':'#fffdebc2');
    if(i%4)continue;
    const a=101+36*r(),b=118+54*r();
    line(a,b,a+3,b-9,1,'#4654329e');
    for(let j=0;j<4;j++){
      const p=a+j*.71,q=b-2*j,s=j%2?-1:1;
      line(p,q,p+s*(2*r()+1.7),q-1.9,1.38+2.42*r(),j<2?'#4a5a3185':'#fcffcfca');
    }
  }
  // Eight rows of overlapping concave tiles between the raised seams.
  rect(144,96,112,80,'#525554');
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){
    const x=144+14*i,y=96+10*j;
    rect(x+1,y,12,9,i%2?'#757a79':'#6d7373');
    rect(x+2,y,3,9,'#535656');
    rect(x+9,y,2,9,'#8a8c87');
    rect(x+1,y+8,12,1,'#9c9f99');
    rect(x+11,y,3,10,'#404141');
    rect(x+12,y,1.55,9,'#acaeaa');
  }
  g.textAlign='center';g.textBaseline='middle';
  // Retain the clearly visible name on the rounded field marker.
  rect(0,176,24,80,'#d7e1dd');
  g.fillStyle='#393128';g.font='bold 10px "Noto Serif CJK KR",Batang,serif';
  for(const [i,ch] of [...'룡동리고인돌떼'].entries())g.fillText(ch,12,185+i*10.4,10);
  rect(24,176,72,80,'#c6b8a4');
  // Only the opening date is legible here. Suggest the other weathered cuts.
  g.font='bold 11px "Noto Serif CJK KR",Batang,serif';
  for(const [i,ch] of [...'崇禎後三庚寅二月'].entries()){
    const x=87-9*Math.floor(i/5),y=188+i%5*13.6;
    g.fillStyle='#ece3ce';g.fillText(ch,x+.76,y+.91,8.55);
    g.fillStyle='#60493a';g.fillText(ch,x,y,8.55);
  }
  for(let i=0;i<5;i++)for(let j=0;j<(i===4?2:5);j++){
    const x=69-9*i,y=188+j*13.6;
    for(let k=0;k<5;k++){
      const a=x+6*r()-3,b=y+6*r()-3;
      line(a,b,x+r()*6-3,y+r()*8-4,.54+r()*.75,'#5b422d83');
    }
  }
  rect(96,176,70,80,'#eee6d0');
  for(let i=0;i<1800;i++){
    const x=28+132*r(),y=177+75*r();
    rect(x,y,.3+r()*2.4,.56+r()*2.1,i%2?'#67594746':'#fffcf2a9');
  }
  // Outer wall courses. The blocks next to the passage are individual solids.
  rect(96,214,70,42,'#928676');
  for(let i=0;i<4;i++){
    let x=98,y=218+8.5*i,n=0;
    while(x<160){
      const w=Math.min(164-x,10+9*r());
      const c=['#d5ccbb','#f2e9da','#ded4be','#e4d8c4'][(n+3*i)%4];
      rect(x+.64,y+.54,w-.86,7.68,c);
      rect(x+1,y+.61,w-1.83,1,'#fffaf1b0');
      rect(x+.79,y+6.32,w-.93,1.71,'#75655459');
      rect(x+.47,y+1,1.3,6.87,'#88755c73');
      x+=w;n++;
    }
  }
  for(let i=0;i<496;i++)rect(98+r()*64,218+r()*32,1.64,.77+r()*.93,i%2?'#6558495d':'#fffef987');
  rect(166,176,90,40,'#ece8dc');
  rect(171,180,80,1,'#73634e');
  rect(171,195,80,.88,'#73634e');
  g.font='bold 11px "Noto Serif CJK KR",Batang,serif';
  g.fillStyle='#35291b';g.fillText('태백산성 서문',211,188,79);
  g.font='9px "Noto Sans CJK KR","Malgun Gothic",sans-serif';
  g.fillText('황해북도 평산군',211,203,79);
  rect(171,211,80,1,'#73634e');
  // Layered paint on the beams and bracket ends under the west eaves.
  rect(166,216,90,40,'#74443a');
  for(const [y,h,color] of [[220,32,'#d7a16e'],[222,28,'#1f413d'],[224,24,'#3d806b'],[227,18,'#254b42']])
    rect(166,y,90,h,color);
  for(let i=0;i<4;i++){
    const x=178+22*i;
    for(const s of [-1,1]){
      line(x-10,236,x,236+7*s,2.8,'#63a58b');
      line(x,236+7*s,x+10,236,2.8,'#abc795');
    }
    rect(x-4,232,8,8,'#7e312a');rect(x-2,234,4,4,'#e8bc69');
  }
}
