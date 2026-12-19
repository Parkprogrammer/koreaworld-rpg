// Cells for glazed shop bays, stucco panels and weathered balcony fronts.
export function paintHeritage(g,cell,lamps) {
  if(cell<7||cell>10)return false;
  const rect=(x,y,w,h,c)=>{
    g.fillStyle=lamps?'#000':c;
    g.fillRect(x,y,w,h);
  };
  const paper='#eaddce',ink='#49545c',grey='#b2b1ac',warm='#d2b496';
  rect(0,0,256,256,'#c4b4a5');
  function pane(x,y,w,h,c,seed,lit) {
    rect(x,y,w,h,c);
    if(lamps){
      if(!lit)return;
      const glow=g.createLinearGradient(0,y,0,y+h);
      glow.addColorStop(0,seed&1?'#f2d696':'#a8c2c5');
      glow.addColorStop(1,seed&1?'#774320':'#535d6b');
      g.fillStyle=glow;g.fillRect(x+2,y+2,w-4,h-4);
      return;
    }
    const sky=g.createLinearGradient(0,y,0,y+h);
    sky.addColorStop(0,seed%2?'#617783':'#586566');
    sky.addColorStop(.54,c);sky.addColorStop(1,'#252f39');
    g.fillStyle=sky;g.fillRect(x,y,w,h);
    rect(x,y,w,2,'#25323e');
    rect(x+1,y+1,2,h-1,'#2b3233');
    if(seed%7===2){
      rect(x+2,y+2,w*.38,h-2,'#998b81');
      rect(x+5,y+2,w*.1,h-2,'#c1aea2');
    }
    if(seed%5===3)rect(x+1,y,w-1,h*.64,'#96a4a4');
    rect(x+4,y+4,w-8,1,'#889498');
  }
  if(cell===7) {
    // Six frame styles, with a separate row of door leaves for the shops.
    for(let j=0;j<3;j++)for(let i=0;i<4;i++){
      const x=i*64,y=j*85,n=j*4+i;
      rect(x,y,64,85,n%3?grey:paper);
      rect(x+1,y+1,62,82,ink);
      rect(x+3,y+3,58,78,j===2?'#658690':'#ccc8bb');
      for(let a=0;a<2;a++){
        const k=n*2+a,q=x+6+a*28;
        pane(q,y+6,24,15,'#344656',k,false);
        pane(q,y+24,24,54,j===2?'#34566c':'#39474d',k,[1,4,13,14,17,18,21].includes(k));
      }
      if(j===2){
        rect(x+4,y+61,56,2,'#a4bdc4');
        if(i<2)rect(x+4,y+64,56,15,'#526d80');
        else for(const u of [27,35])rect(x+u,y+45,2,11,'#ece1bf');
      }
    }
  }
  if(cell===8&&!lamps){
    const panel=['#bc8271','#dbb3a5','#aa7b6d','#b07c71'];
    for(let i=0;i<4;i++) {
      const y=i*34;
      rect(0,y,256,34,paper);
      rect(2,y+3,252,28,'#ab9384');
      rect(4,y+4,248,26,panel[i]);
      for(let u=0;u<32;u++){
        rect(4+u*7.75,y+4,1,26,'#ffffff2c');
        rect(5+u*7.75,y+4,1,26,'#00000012');
      }
      rect(5,y+17,246,1,'#ae8072');
      rect(4,y+5,247,2,'#00000022');
    }
    // Open block screens visible between the corner balconies.
    rect(0,140,84,116,'#978679');
    for(let i=0;i<6;i++)for(let j=0;j<8;j++){
      const x=i*14,y=140+j*14;
      rect(x+1,y+1,13,13,'#baa38f');
      rect(x+3,y+3,8,9,'#524d46');
      rect(x+4,y+3,7,7,'#34393a');
      rect(x+5,y+11,6,1,'#cdba9f');
    }
    rect(86,139,170,117,'#aa7765');
    for(let j=0;j<18;j++)for(let i=0;i<14;i++){
      const x=86+12*i,y=140+6*j;
      rect(x+1,y+1,11,5,(5*i+7*j)%9===0?'#9d6c5e':'#bb8b79');
    }
    // A roundel and horizontal bands. Individual letters are unresolved.
    g.beginPath();g.arc(169,172,21,0,Math.PI*2);g.fillStyle='#994139';g.fill();
    g.beginPath();g.arc(169,172,16,0,Math.PI*2);g.fillStyle='#ad6550';g.fill();
    for(let i=0;i<6;i++)rect(113,199+i*8,[81,74,121,67,96,51][i],2,plain(i));
    function plain(i){return i%2?'#d9b6a2':'#d1a792';}
  }
  if(cell===9&&!lamps) {
    rect(0,0,256,256,grey);
    // White remnants on the two red parapets. No guessed names or slogans.
    for(let i=0;i<2;i++){
      const y=2+43*i;
      rect(0,y,256,40,'#8a352a');
      rect(1,y+2,254,35,i===0?'#b94537':'#aa3a2f');
      rect(2,y+3,252,1,'#e09775');
      for(let k=0;k<17;k++){
        const left=6+k*14.52;
        if((k+4*i)%9===3)continue;
        rect(left,y+9+(k*7)%5,11-k%4,4,'#e6d7bf');
        rect(left+(k*7)%6,y+11,3,10+k%4,paper);
        rect(left+8,y+10,3,15+k%5,'#f3e7d1');
        rect(left+1,y+24,8,2,'#d9bda1');
      }
    }
    // Four faded painted concrete bays. The vertical bleed starts under a drip edge.
    for(let i=0;i<4;i++){
      const x=64*i;
      rect(x,90,64,166,['#ebe2d7','#f1e6d3','#dfded6','#cacac3'][i]);
      rect(x,90,64,4,'#00000024');
      for(let k=0;k<13;k++){
        const u=1+(i*17+k*11)%58;
        rect(x+u,94,1+(i+k)%3,2+(i*23+k*9)%52,'#645f540f');
      }
      for(let j=1;j<4;j++)rect(x,90+41*j,64,1,'#00000010');
      rect(x,90,1,166,'#00000010');
    }
  }
  if(cell===10&&!lamps){
    rect(0,0,256,256,'#c8c0b1');
    for(let i=0;i<16;i++)for(let j=0;j<12;j++){
      rect(i*16,j*20,15,19,(i+7*j)%5?'#bda99d':'#b9a497');
      rect(i*16,j*20,15,1,'#dbcabe');
    }
    rect(0,242,256,14,warm);
  }
  return true;
}
