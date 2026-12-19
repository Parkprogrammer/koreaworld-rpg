// Optional local finishes for the heritage guide.
export function paintHeritage(g,cell,lamps,art){
  const draw=cell===7?paintRiverHomes:cell===8?paintRiverHomesEdge:cell===9?paintRiverHomesGate:null;
  if(draw){
    draw(g,lamps,art);
    return true;
  }
  return false;
}

// Eight storeys by eight bays. A bay can have two, three or four sashes.
// The same sequence chooses the unlit curtain and its night reflection.
function paintRiverHomes(g,lamps){
  let s=703;
  const random=()=>((s=Math.imul(s,1664525)+1013904223)>>>0)/4294967296;
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  for(let j=0;j<8;j++)for(let i=0;i<8;i++){
    const x=i*32,y=j*32,bays=2+Math.floor(random()*2.2);
    const curtain=random(),d=random(),on=random(),h=19+Math.floor(random()*3);
    if(lamps){
      if(on>.91){
        box(x+2,y+2,28,h-3,d>.33?'#f4c487':'#88a6b4');
        if(curtain<.7)box(x+2,y+2,13,h-3,'#090d1f9b');
        for(let k=1;k<bays;k++)box(x+k*32/bays-.8,y+2,1.4,h-3,'#1b2530');
        box(x+2,y+h-5,28,4,'#13162073');
      }
      continue;
    }
    box(x,y,32,32,'#f1f2ef');
    box(x,y,32,h,d<.42?'#43586b':d<.7?'#334659':'#506273');
    box(x,y,32,3,'#14152377');
    box(x,y+4,32,2,'#b9d6e530');
    box(x+2,y+4,7+18*curtain,h-4,d>.63?'#ebdcc438':'#c0d7e429');
    for(let k=0;k<bays;k++){
      const u=x+k*32/bays;
      box(u,y,1.12,h,'#c4cdcd');
      box(u+1,y,1,h,'#27364e70');
      if(k===bays-1 && curtain>.45)box(u,y+7,32/bays,1,'#99afbe');
    }
    box(x,y+h,32,1.7,'#71808a');
    box(x,y+h+1,32,1,'#ffffff');
    box(x,y+30,32,2,'#b8c2c6');
    box(x,y+h+2,1,9,'#4854682b');
  }
}

// Two deep shop windows. Reflected sky lies over the display recess while
// the lower shelves and curtain divisions continue after the lamps come on.
function paintRiverHomesEdge(g,lamps){
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const v=g.createLinearGradient(0,0,0,256);
  v.addColorStop(0,lamps?'#241819':'#1d3345');
  v.addColorStop(.45,lamps?'#c28245':'#45769a');
  v.addColorStop(.58,lamps?'#a86539':'#23384a');
  v.addColorStop(1,lamps?'#261c1b':'#192232');
  box(0,0,256,256,v);
  for(let i=0;i<5;i++){
    const x=26+i*51;
    box(x-16,23,32,3,lamps?'#fff1bb':'#c5e2f340');
    box(x-21,30,42,165,lamps?'#3f303228':'#18203130');
    for(let j=0;j<3;j++){
      const y=117+27*j,ww=[4,9,4,5,6];
      for(let k=0;k<5;k++){
        const h=7+(13*k+i*3+j*2)%11;
        const c=['#be9357','#879893','#bb7248','#c4ab7d','#586675'][(k+j+i)%5];
        box(x-18+k*8,y-h,ww[k],h,c+(lamps?'be':'36'));
      }
      box(x-20,y,40,2,lamps?'#ebc590':'#a8b4b426');
    }
  }
  if(!lamps)for(let i=0;i<15;i++){
    const x=(37*i)%249,y=142-((i*197)%34);
    box(x,y,23,158-y,'#14243e38');
    box(x+12,y-11,7,17,'#253d5340');
  }
  for(let i=0;i<6;i++){
    box(51*i-2,0,4,256,lamps?'#0c070a':'#152335');
    box(51*i+2,0,1.5,256,lamps?'#161212':'#67869d');
  }
  box(0,177,256,3,lamps?'#251c1f':'#142436');
  box(0,180,256,1,lamps?'#705748':'#8397a2');
  box(0,211,256,45,lamps?'#141619':'#263346');
}

// Glazing of the lift spine. Copper cap light, warm lamp, shop sign
// and louvre are separate samples in the last rows of the sheet.
function paintRiverHomesGate(g,lamps){
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  box(0,0,256,174,lamps?'#010102':'#485c66');
  for(let x=0;x<6;x++)for(let y=0;y<6;y++){
    const a=x*42.67,b=y*29;
    if(lamps && (x*5+y*7)%13)continue;
    box(a+1,b+1,40.3,27,lamps?'#4a635e':(y+x)%3===1?'#65818b':'#5a747e');
    if(lamps)continue;
    box(a+2,b+3,38,3,'#c4c9d438');
    box(a,b+26,42,3,'#21364542');
    box(a+21,b,1.2,29,'#424d55');
  }
  box(0,176,84,33,lamps?'#ffc372':'#ffe0b5');
  box(86,176,83,33,lamps?'#a04d19':'#dc8a47');
  box(172,176,84,33,lamps?'#a3c3ec':'#e7eaf0');
  // A category sign. The writing in the street photograph is too
  // small to attribute a particular business to this corner.
  box(0,210,126,46,lamps?'#0f0707':'#bf552b');
  g.textAlign='center';
  g.textBaseline='middle';
  g.font='bold 33px sans-serif';
  if(!lamps){g.fillStyle='#733417';g.fillText('상 점',65,235);}
  g.fillStyle=lamps?'#fbbc69':'#ffe4a9';
  g.fillText('상 점',63,233);
  for(const x of [12,113])box(x,226,2,14,lamps?'#faac5d':'#eaa756');
  if(lamps)return;
  box(128,210,128,46,'#526173');
  for(let i=0;i<9;i++)box(128,211+i*5,128,2,'#aab2bb');
}
