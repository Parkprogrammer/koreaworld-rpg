import {logSpend} from '../lib/spend-log.js';

const fare=3000,key='seoulworld-rpg.yeouido.ticket.v1';
const {sin,cos,PI,hypot,atan2}=Math;
const office=[-3517.7,4630.1],dock=[-3492,4509],angle=-.82;
const gap=(p,[x,z])=>hypot(p.x-x,p.z-z);
const gate=[dock[0]+cos(angle)*2.23+sin(angle)*61,dock[1]-sin(angle)*2.23+cos(angle)*61];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

// Walk in ship coordinates so turns carry both feet and view direction.
// The aft stair opening and the seat rows use the same dimensions as the mesh.
export function createRide(ship,travel,storage){
  let ticket=false,busy=false,area='',x=0,z=0,yaw=0,clock=0,active=true;
  let panel,previous,oldPitch;
  try{ticket=storage?.getItem(key)==='1';}catch{}
  function save(owned){
    ticket=owned;
    try{if(owned)storage?.setItem(key,'1');else storage?.removeItem(key);}catch{}
  }
  const onShip=()=>area==='cabin'||area==='stairs'||area==='deck';
  function release(st){
    if(area&&st){st.camPitch=oldPitch;st.vy=0;}
    area='';
  }
  function action(p){
    if(area==='pier')return z<=13.7?'board':z>=58?'leave':'';
    if(onShip())return clock>=travel?'exit':area==='cabin'&&Math.abs(x)<1.4&&z>1.75?'return':'';
    if(gap(p,office)<6&&Math.abs(p.y-11)<4)return ticket?'transfer':'buy';
    if(gap(p,gate)<7&&Math.abs(p.y-8)<4)return ticket?'pier':'missing';
    return '';
  }
  function status(p){
    const a=action(p);
    if(busy)return '결제 중';
    if(a==='buy')return '유람선 매표소   E  승선권 구매  3,000원';
    if(a==='transfer')return '승선권 1장   E  2터미널 입구로 이동';
    if(a==='missing')return 'E  매표소로 이동  /  '+Math.round(gap(p,office))+'m';
    if(a==='pier')return '2터미널   E  승선교 진입';
    if(a==='board')return 'E  승선하기  /  대기 시간 건너뛰기';
    if(a==='exit')return '2터미널 도착   E  하선';
    if(area==='pier')return '승선구까지 '+Math.max(0,Math.ceil(z-13))+'m  /  W 전진'+(a==='leave'?'  /  E 육지로':'');
    if(onShip()){
      const place=area==='deck'?'2층 갑판':area==='stairs'?'계단':'1층 선실';
      const sec=Math.ceil(travel-clock);
      return place+'   '+(clock<0?'출항 '+Math.ceil(-clock)+'초 전':'귀항까지 '+Math.floor(sec/60)+'분 '+sec%60+'초')+
        (a==='return'?'   E  귀항까지 건너뛰기':area==='cabin'?'   선미 중앙 계단으로 2층 이동':area==='deck'?'   중앙 계단으로 1층 이동':'');
    }
    return ticket&&gap(p,gate)<350?'승선권 1장  /  2터미널 '+Math.round(gap(p,gate))+'m':'';
  }
  function use(st,quests,toast){
    const p=st.pos,a=action(p);
    if(busy)return true;
    if(!a)return !!area;
    if(a==='buy'){
      busy=true;
      Promise.resolve().then(quests).then(q=>{
        if(!active||action(p)!=='buy'||st.mode!=='walk')return;
        if(!q.addWon(-fare)){toast('잔액이 부족해요. 승선권은 3,000원입니다.');return;}
        save(true);
        if(storage)logSpend('🚢','여의도 유람선 승선권',fare,Date.now(),storage);
        toast('승선권 1장 구매 완료. 2터미널로 가세요.');
      }).catch(()=>toast('지갑을 열 수 없습니다. 다시 시도하세요.')).finally(()=>busy=false);
    }else if(a==='missing'){
      p.set(-3516.3,12,4628.65);st.camYaw=2.39;st.camPitch=.07;st.vy=0;
      toast('매표소에서 승선권을 구매하세요.');
    }else if(a==='transfer'||a==='leave'||a==='exit'){
      release(st);
      p.set(gate[0],7.72,gate[1]);st.camYaw=angle;st.vy=0;
      if(a==='exit')toast('여의도 2터미널에 도착했습니다.');
    }else if(a==='pier'){
      oldPitch=st.camPitch;st.camPitch=.08;
      area='pier';x=2.23;z=57.8;st.camYaw=angle;
    }else if(a==='board'){
      save(false);area='cabin';x=0;z=0;clock=-8;yaw=angle;
      st.camYaw=angle+PI/2;st.camPitch=.09;
      toast('승선 완료. 중앙 계단으로 올라가면 야외 갑판입니다.');
    }else if(a==='return')clock=travel;
    return true;
  }
  function move(X,Z){
    if(area==='pier'){
      x=clamp(X,.73,3.71);z=clamp(Z,11.12,59.55);return;
    }
    if(area==='stairs'){
      x=X;z=clamp(Z,-.59,.59);
      if(x>=-6)area='cabin';
      if(x<=-11)area='deck';
      return;
    }
    const below=area==='cabin';
    if(Math.abs(Z)<.61&&((below&&x>=-6&&X< -6)||(!below&&x<=-11&&X> -11))){
      area='stairs';x=X;z=Z;return;
    }
    if(X< -5.75&&X> -11.25&&Math.abs(Z)<1.1){
      if((below?x>=-6:x<=-11)&&Math.abs(Z)<.61){x=X;z=Z;}
      return;
    }
    if(below){
      if(Math.abs(Z)>1.05&&Math.abs(Z)<2.94&&[-11.9,-8.8,-5.7,-2.6,3.2,6.3,9.4].some(u=>Math.abs(X-u)<1.18))return;
      x=clamp(X,-13.21,10.84);z=clamp(Z,-3.15,3.15);
    }else{
      if(X>4.38&&Math.abs(Z)<3.24)return;
      if(Math.abs(Z)>.77&&Math.abs(Z)<2.93&&[-4.68,-2.24,.2].some(u=>Math.abs(X-u)<1.04))return;
      if(Math.abs(Z)>3.19&&[-12.73,-8.25,-4.1,2.5,3.61,11.79].some(u=>Math.abs(X-u)<.34))return;
      x=clamp(X,-14.04,11.77);z=clamp(Z,-3.69,3.69);
    }
  }
  function walk(st,dt,fwd,side,run,vel){
    if(!area)return false;
    const p=st.pos,pier=area==='pier',a=pier?angle:ship.rotation.y;
    if(!pier){
      const delta=atan2(sin(a-yaw),cos(a-yaw));
      st.camYaw+=delta;st.yaw+=delta;yaw=a;
    }
    const heading=st.camYaw+PI-atan2(side,fwd),distance=(fwd||side)?dt*(run?4:2.35):0;
    const ox=x,oz=z;
    for(let i=0,n=Math.ceil(distance/.08);i<n;i++){
      move(x+sin(heading-a)*distance/n,z);
      move(x,z+cos(heading-a)*distance/n);
    }
    const speed=hypot(x-ox,z-oz)/Math.max(dt,.001);
    vel.set(sin(heading)*speed,0,cos(heading)*speed);
    st.vy=0;st.onGround=true;
    if(speed>.01){st.yaw=heading;st.walkPhase+=dt*speed*1.7;}
    const h=area==='stairs'?1.67+(-6-x)*.635:area==='deck'?4.845:1.67;
    if(pier)p.set(dock[0]+cos(a)*x+sin(a)*z,4.82+Math.max(0,z-17)*2.75/43,dock[1]-sin(a)*x+cos(a)*z);
    else {ship.updateMatrixWorld();p.set(x,h,z).applyMatrix4(ship.matrixWorld);}
    return true;
  }
  function view(st,camera,target){
    const p=st.pos,cp=cos(st.camPitch);
    camera.position.set(p.x,p.y+1.57,p.z);
    target.set(p.x-sin(st.camYaw)*cp,p.y+1.57-sin(st.camPitch),p.z-cos(st.camYaw)*cp);
  }
  return {
    get area(){return area;},get ticket(){return ticket;},get aboard(){return onShip();},
    advance(dt,t){if(!onShip())return t;clock=Math.min(travel,clock+dt);return Math.max(0,clock);},
    action,status,use,walk,view,release,
    hud(text,click){
      if(previous===text)return;
      previous=text;
      if(!panel&&text){
        panel=document.createElement('button');
        panel.style.cssText='position:fixed;z-index:45;left:50%;bottom:19%;transform:translateX(-50%);max-width:90vw;padding:12px 20px;border:1px solid #fbda8e;border-radius:12px;background:#102a40ec;color:#fff;font:bold 14px system-ui;cursor:pointer;white-space:pre-wrap';
        panel.onclick=()=>{click();panel.blur();};
        document.body.append(panel);
      }
      if(panel){panel.hidden=!text;panel.textContent=text;}
    },
    dispose(){active=false;panel?.remove();}
  };
}
