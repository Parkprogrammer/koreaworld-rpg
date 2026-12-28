// Shared by two streets on Wihwa Island. Loaded at the first of the
// two stops to enter range. No global materials or terrain are retained.
const {max,min,floor}=Math;

// Texture borders stay inside each cell when the mip level changes.
export function sheet(T,height,seed){
  const w=512,data=new Uint8Array(w*height*4).fill(255);
  function* area([left,top,width,rows],pixel){
    const tone=n=>min(255,max(0,n));
    for(let y=-3;y<rows+3;y++){
      for(let x=-3;x<width+3;x++){
        seed=Math.imul(seed,1664525)+1013904223|0;
        const a=min(width-1,max(0,x)),b=min(rows-1,max(0,y));
        const [t,r=0,g=0,z=0,h=255]=pixel(a,b,(seed>>>23)/256-1);
        const at=4*(left+x+(height-1-top-y)*w);
        data[at]=tone(t+r);data[at+1]=tone(t+g);data[at+2]=tone(t+z);data[at+3]=h;
      }
      if((y&15)===0)yield;
    }
  }
  function finish(){
    const map=new T.DataTexture(data,w,height);
    map.colorSpace=T.SRGBColorSpace;
    map.magFilter=T.LinearFilter;
    map.minFilter=T.LinearMipmapLinearFilter;
    map.generateMipmaps=map.needsUpdate=true;
    return map;
  }
  return {area,finish};
}

// Split each patch across the tile grid and then the diagonal of each
// cell. Continue the print at intersections instead of starting a new
// copy on each triangle. Collect all pavement panels consecutively.
export function paving(k,ground,world,height){
  const paint=[],first=k.count;
  function lay(poly,color,lift){
    for(let axis=0;axis<3;axis++){
      const vals=poly.map(p=>axis===2?p[0]+p[1]:p[axis]);
      const line=10*(1+floor((min(...vals)+.0001)/10));
      if(line+.0001>=max(...vals))continue;
      const halves=[[],[]];
      for(let i=0;i<poly.length;i++){
        const j=(i+1)%poly.length,a=poly[i],b=poly[j],p=vals[i]-line,q=vals[j]-line;
        if(p<=0)halves[0].push(a);
        if(p>=0)halves[1].push(a);
        if(p*q<0){
          const cut=a.map((v,h)=>v+(b[h]-v)*p/(p-q));
          for(const half of halves)half.push(cut);
        }
      }
      for(const half of halves)lay(half,color,lift);
      return;
    }
    const v=([,,u,t,r,s])=>{
      paint.push(r,s);
      return [u,ground(u,t)+lift,t];
    };
    const a=poly[0];
    const area=(b,c)=>(b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1]);
    for(let i=1;i+1<poly.length;i++){
      const b=poly[i],c=poly[i+1],d=poly[i+2];
      if(area(b,c)<.00002)continue;
      const pair=d&&area(c,d)>.00002;
      k.face(v(a),v(b),v(c),pair?v(d):null,color);
      if(pair)i++;
    }
  }
  function* strip(a,b,l,r,color,art,lift=.036,span=4,alongZ=false){
    const n=Math.ceil((b-a)/span);
    for(let i=0;i<n;i++){
      const u=a+i*(b-a)/n,t=a+(i+1)*(b-a)/n;
      const p=(x,v,q,j)=>{
        const a=alongZ?v:x,b=alongZ?x:v;
        return [...world(a,b),a,b,(art[0]+q*art[2])/512,1-(art[1]+j*art[3])/height];
      };
      const poly=[p(u,r(u),0,1),p(t,r(t),1,1),p(t,l(t),1,0),p(u,l(u),0,0)];
      lay(alongZ?poly.reverse():poly,color,lift);
      if((i&7)===6)yield;
    }
  }
  function align(g){
    const uv=g.attributes.uv;
    for(let i=0;i<paint.length;i+=2)uv.setXY(first+i/2,paint[i],paint[i+1]);
  }
  return {strip,align};
}

// Both figures stand on local ground and face -z. Build from the
// soles up so garments and facial details move with the right bone.
// The two outfits, hairstyles, poses and work tools are site specific.
export function islander(k,rings,skin,hair,navy){
  const {box}=k,sides=[-1,1];
  function face(a,b,c,d,t){
    k.face(a,b,c,null,t);
    k.face(a,c,d,null,t);
  }
  const groups=[],joint=(name,x,y,z)=>groups.push([name,[x,y,z],k.count]);
  joint('feet',0,0,0);
  for(const s of sides){
    const x=.113*s,z=.066*s;
    rings(k,[[x,.009,z-.049,.065,.146],[x,.037,z-.049,.07,.146,0x312c32],
      [x,.064,z-.041,.07,.137,0x924838],[x,.099,z,.061,.083,0x312c32]],6);
    rings(k,[[x,.073,z,.073,.074],[x,.149,z,.097,.096,0x252c37],
      [x*.946,.405,z*.76-.04,.09,.102,navy],[x*.891,.452,z*.681-.036,.094,.11,navy],
      [x*.74,.72,.003,.103,.131,navy],[x*.743,.842,0,.092,.107,navy]],7);
  }
  function features(){
    joint('head',0,1.358,-.045);
    rings(k,[[0,1.349,-.101,.044,.047],[0,1.384,-.078,.076,.081,skin],
      [0,1.44,-.065,.096,.096,skin],[0,1.534,-.062,.094,.094,skin],
      [0,1.579,-.05,.075,.079,skin]],10);
    for(const s of sides){
      box(.091*s,1.451,-.045,.021,.042,.02,skin);
      const p=(u,v)=>[u*s,v,-.159+.053*(v-1.45)+.652*max(0,u-.03)];
      face(p(.019,1.456),p(.03,1.456),p(.03,1.465),p(.02,1.463),hair);
      face(p(.03,1.456),p(.049,1.458),p(.047,1.466),p(.03,1.465),hair);
      face(p(.016,1.476),p(.029,1.48),p(.029,1.488),p(.014,1.484),hair);
      face(p(.029,1.48),p(.058,1.476),p(.054,1.484),p(.029,1.488),hair);
      k.face(p(.014,1.423),[0,1.423,-.177],p(0,1.468),null,skin);
      k.face(p(0,1.416),[0,1.423,-.177],p(.014,1.423),null,0xad6947);
      k.face(p(.021,1.403),p(0,1.397),p(0,1.405),null,0x934135);
    }
    rings(k,[[0,1.37,-.013,.069,.039],[0,1.442,-.003,.099,.067,hair],
      [0,1.526,-.048,.112,.11,hair],[0,1.552,-.065,.105,.105,hair]],10);
  }
  return {groups,joint,face,features};
}
