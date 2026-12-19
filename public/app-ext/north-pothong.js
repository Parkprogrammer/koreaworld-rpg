// Optional Pothong River atlas. No network textures.
export function paintHeritage(g,cell,lamps){
  if(cell!==12)return false;
  if(!lamps){
    const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
    fill(0,0,256,228,'#77766f');
    let seed=3656;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const tones=['#aaa8a0','#b6b4ac','#aba99e','#aaa8a2','#acaea9','#b1afa4'];
    for(let j=0;j<18;j++)for(let i=-1;i<9;i++){
      const x=2+i*28+(j%2)*14,y=2+j*12.1;
      fill(x+.33,y+.22,27.45,11.68,tones[Math.floor(rand()*6)]);
      fill(x+.66,y+.47,26.9,.58,'rgba(255,248,236,.36)');
      fill(x+.24,y+.75,.6,10.75,'rgba(36,32,22,.17)');
    }
    for(let i=0;i<4400;i++)fill(rand()*256,rand()*223,rand()*1.3+.3,.79,
      rand()>.47?'rgba(13,14,19,.09)':'rgba(245,246,249,.16)');
  }
  g.fillStyle=lamps?'#ffe3a2':'#e4e6d6';g.fillRect(0,231,256,25);
  return true;
}
