import {parts} from './parts.js';
export function stops(c){
  const screens=parts(c,6,.22),trim=parts(c,24),list=[];
  let next=0;
  return {update(){
    if(next>c.time)return;
    next=c.time+.85;screens.reset();trim.reset();list.length=0;
    if((c.g.weather?.liveData?.tempC??0)>6)return;
    const data=c.scene.userData;
    for(const group of [data.xsS,data.xsP])for(const p of group||[]){
      if(list.length>=3)break;
      const {x,z,tx:u,tz:v}=p;
      if(!(Math.hypot(c.p.x-x,c.p.z-z)<28&&Math.abs(u*u+v*v-1)<.05))continue;
      const y=c.g.surfaceAt(x,z,c.p.y,1);
      if(!(Math.abs(y-c.p.y)<3))continue;
      list.push({x,z,y,u,v});
      const yaw=Math.atan2(-v,u);
      for(const k of [-1.91,1.91]){
        const X=x+k*u,Z=z+k*v;
        screens.put(X,y+1.11,Z,.015,1.98,1.27,yaw,0x86bbcc);
        for(const h of [.14,1.17,2.1])trim.put(X,y+h,Z,.031,.048,1.28,yaw,0x466374);
        trim.put(X,y+1.17,Z,.034,.021,.39,yaw,0xfc9b32);
      }
    }
  },sample(s,x,y,z){
    for(const a of list){
      const u=x-a.x,v=z-a.z;
      if(Math.abs(y-a.y)<.42&&Math.abs(u*a.u+v*a.v)<1.85&&Math.abs(u*a.v-v*a.u)<.65){
        s.clean=true;s.ice=false;s.snow=0;s.wet=.13;
      }
    }
  },dispose(){trim.dispose();screens.dispose();}};
}
