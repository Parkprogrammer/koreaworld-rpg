export function pavement(c){
  const a=c.g.streamer.frostGrid;
  let wait=0;
  return {update(dt){
    if(!a||(wait-=dt)>0)return;
    wait=c.g.env?.quality==='low'?.55:.28;
    const {x,y,z}=c.p;
    a[0]=Math.round(x/2)*2;a[1]=y;a[2]=Math.round(z/2)*2;a[3]=1;
    for(let i=0;i<64;i++){
      const X=a[0]+(i%8)*2-7,Z=a[2]+(i>>3)*2-7;
      const h=c.g.surfaceAt(X,Z,y,1.3);
      const s=c.at(X,Number.isFinite(h)?h:y,Z);
      a[i+4]=Math.round(31*Math.min(1,s.snow/Math.max(.01,c.cover)))+32*Math.round(s.wet*31)+(s.ice?1024:0);
    }
  },dispose(){if(a)a[3]=0;}};
}
