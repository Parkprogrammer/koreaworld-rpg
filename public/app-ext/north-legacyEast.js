// Optional local finishes for the heritage guide.
export function paintHeritage(g,cell,lamps,art){
  const draw=cell===7?paintAcademy:cell===8?paintAcademyEdge:cell===9?paintAcademyGate:null;
  if(draw){
    draw(g,lamps,art);
    return true;
  }
  return false;
}

// Pebbledash, mortar, dressed blocks and the summer skin of the climbing vines.
function paintAcademy(g,lamps){
  if(lamps)return;
  let seed=3721;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const poly=(p,c)=>{
    g.beginPath();g.moveTo(...p[0]);
    for(let i=1;i<p.length;i++)g.lineTo(...p[i]);
    g.fillStyle=c;g.fill();
  };
  r(0,0,256,256,'#c2b6a1');
  r(0,0,140,116,'#c9bda6');
  for(let i=0;i<1310;i++)r(rand()*136,rand()*113,.3+rand(),.45+rand()*.78,
    ['#dfd6bf','#b6aa95','#d7c7ad','#a49681','#d2cab6'][i%5]);
  for(const y of [2,40,80,112]){
    r(1,y,138,.92,'#a99a87');
    r(1,y+1,138,.75,'#e2d7c2');
  }
  const masonry=(x,y,w,h,num,n,base,palette,highlight)=>{
    r(x-1,y-1,w+2,h+2,base);
    const sx=w/num,sy=h/n;
    for(let j=0;j<n;j++)for(let i=0;i<=num;i++){
      const u=x+sx*(i-(j%2)*.5),a=Math.max(u,x),b=Math.min(u+sx,x+w)-a;
      if(b<1.5)continue;
      const z=y+j*sy;
      r(a+.42,z+.41,b-.82,sy-.82,palette[Math.floor(rand()*palette.length)]);
      r(a+.64,z+.44,b-1.31,.74,highlight);
    }
  };
  masonry(144,2,110,112,8,17,'#c5a288',['#974d34','#995239','#8d4635','#b16a48','#8f503e','#a25c46'],'#bd7e5c');
  masonry(2,119,152,73,4,4,'#726e62',['#ab9e87','#928b7e','#988f80','#aeaa95','#9a978f'],'#cbc2ad');
  masonry(2,196,152,57,5,3,'#9d968d',['#c5beb0','#bdb8b0','#c5c1b9','#c2bfb5','#c6beb4'],'#dfd4c3');
  for(let i=0;i<520;i++){
    const x=2+150*rand(),y=119+70*rand();
    r(x,y,1.1+rand()*2,.6+rand()*.65,i%2?'#b6ae98':'#766e62');
  }
  r(157,115,99,141,'#405230');
  for(let i=0;i<290;i++){
    const x=163+rand()*86,y=120+rand()*128,s=2.2+rand()*5,d=(rand()-.5)*s;
    const c=['#557232','#8ca84c','#758e43','#506d34','#b0b64e','#90a951','#5d8734','#7d9d4e'][i%8];
    poly([[x-s,y-s*.38],[x-s*.31,y-s*.33],[x+d*.36,y-s*.73],[x+s*.74,y-s*.47],[x+s*.62,y+s*.25],[x+d,y+s],[x-s*.78,y+.24*s]],c);
    poly([[x+d*.36,y-s*.72],[x+s*.74,y-s*.47],[x+s*.62,y+s*.25],[x+d,y+s],[x,y]],i%4?'#5d7238':'#405427');
  }
}

// Rounded upper panes and shallow segmental lower transoms are both
// visible on the teaching hall. The darker alternate has an open casement.
function paintAcademyEdge(g,lamps){
  const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(x,y,u,v,c,w)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);
    g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  const rim=lamps?'#040403':'#423e36',sash=lamps?'#171510':'#f3eee2';
  const reveal=lamps?'#080806':'#817b6f',cream=lamps?'#090807':'#c8bfaa';
  const glass=lamps?'#11100d':'#536973',deep=lamps?'#030407':'#202c36';
  r(0,0,256,256,cream);
  function pane(x,y,w,h,rise,k){
    const hole=(pad,c)=>{
      const b=w/2-pad,t=rise-pad*.77;
      g.beginPath();g.moveTo(x+pad,y+h-pad);
      for(let i=0;i<=20;i++){
        const a=Math.PI*i/20;
        g.lineTo(x+w/2-b*Math.cos(a),y+rise+pad*.23-t*Math.sin(a));
      }
      g.lineTo(x+w-pad,y+h-pad);g.fillStyle=c;g.fill();
    };
    const bar=y+rise+3.1;
    const light=lamps&&k===1;
    const reflected=light?'#d5b175':glass;
    hole(0,reveal);hole(2.9,rim);hole(5.6,sash);hole(8.5,light?'#917347':deep);
    r(x+8,bar,w-16,h+y-bar-8,k===2?deep:reflected);
    if(k!==2){
      for(const i of [0,1]){
        const u=x+8.6+i*(w/2-8);
        r(u,bar+4,w/2-10,(h-rise)*.46,light?'#c6a46d':lamps?rim:i?'#3c4f57':'#374651');
        r(u+1.1,bar+5,2.4,h+y-bar-14,light?'#efe2a6':lamps?rim:'#9bacae');
      }
    }
    r(x+6.8,bar-.7,w-13.6,5,sash);
    r(x+w/2-1.5,y+7,3.2,h-14,sash);
    if(k===2){
      r(x+w/2+2.3,bar+4.5,w/2-11,h+y-bar-13,glass);
      line(x+7,bar+4.7,x+w/2-6,bar+11,sash,1.8);
      line(x+w/2-6,bar+11,x+w/2-6,y+h-16,sash,2.7);
      line(x+w/2-6,y+h-16,x+7,y+h-8,sash,1.8);
    }
    for(let j=1;j<4;j++){
      const v=bar+(h+y-bar-5)*j/4;
      r(k===2?x+w/2:x+6.7,v,k===2?w*.5-6.7:w-13,1.6,sash);
    }
    r(x+2,y+h-5,w-4,4,sash);
  }
  pane(4,5,75,126,36,0);pane(91,5,75,126,14,1);pane(177,5,75,126,36,2);
  r(4,141,59,75,reveal);r(7,145,53,68,rim);r(10,149,46,61,deep);
  r(32,146,2.3,64,cream);r(8,166,50,2.3,cream);
  r(4,225,60,25,rim);
  for(let i=0;i<6;i++)r(6,226+i*4,56,1.7,cream);
  r(71,142,93,109,reveal);r(74,145,87,106,sash);
  const wood=lamps?'#090707':'#612e24';
  r(78,148,79,19,deep);r(78,171,79,80,wood);
  for(let i=0;i<2;i++){
    const a=81+39*i;
    r(a,174,34,44,rim);
    r(a+2,176,30,38,lamps?'#6c5638':'#3a464c');
    r(a+1,222,32,24,lamps?rim:'#8d4a30');
    r(a+3,223,28,20,wood);
    r(a+(i?1:30),210,2.8,14,lamps?deep:'#d0b478');
  }
  r(116,147,2.5,20,sash);
  for(let i=0;i<2;i++)pane(173+40*i,142,39,109,20,0);
}

// Reuse the supplied still artwork only above the main entrance.
function paintAcademyGate(g,lamps,art){
  const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const rim=lamps?'#090808':'#633d24',gold=lamps?'#282015':'#c59649';
  r(0,0,256,256,lamps?'#000000':'#a39b8b');
  r(0,0,163,111,lamps?'#131414':'#878d8e');
  if(art){
    g.save();
    if(lamps)g.globalAlpha=.33;
    g.drawImage(art,4,4,156,104);
    g.restore();
  }
  const wood=lamps?'#070503':'#643324',dark=lamps?'#060605':'#201e1a';
  r(167,116,87,139,dark);r(169,118,82,133,lamps?'#0c0a09':'#93543a');
  for(let i=0;i<2;i++){
    const x=172+39*i;
    r(x,121,37,19,wood);
    r(x,143,37,108,wood);
    for(let j=0;j<3;j++){
      r(x+3,147+j*34,31,31,dark);
      r(x+4,148+j*34,29,29,lamps?rim:'#87513a');
      r(x+6,149+j*34,26,27,wood);
    }
    r(x+(i?1:32),185,3.5,19,rim);
    r(x+(i?1.2:32.2),186,2.2,16,gold);
  }
  if(lamps)return;
  let seed=1728;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  r(165,2,91,111,'#4f4b40');
  for(let j=0;j<7;j++){
    const y=3+15.3*j;
    for(let x=166;x<252;){
      const w=Math.min(252-x,13+rand()*13);
      if(w<=2)break;
      g.beginPath();g.moveTo(x,y+3);g.lineTo(x+w*.44,y+.3);
      g.lineTo(x+w-.7,y+2);g.lineTo(x+w-1,y+11);
      g.lineTo(x+w*.58,y+14.9);g.lineTo(x+.6,y+12);
      g.fillStyle=['#81705d','#857f70','#736653','#685846','#91836f'][Math.floor(rand()*5)];g.fill();
      r(x+2,y+2,w*.45,.8,'#af9c83');
      x+=w;
    }
  }
  r(1,115,159,140,'#50645e');
  for(let i=0;i<73;i++){
    const x=4+rand()*136,y=118+rand()*112;
    r(x,y,6+rand()*12,4+rand()*15,i%2?'#49605a':'#455951');
  }
  for(let i=0;i<295;i++){
    const x=3+rand()*138,y=117+rand()*134;
    r(x,y,1.5+rand()*14,.52+rand()*.85,['#708280','#586e69','#88938b','#374c46','#586f67'][i%5]);
  }
}
