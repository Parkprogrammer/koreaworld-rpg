import {local, point, lineup} from './layout.js';

// Coordinates relative to the public door. The A321 model faces +Z.
// Its first left door is 5.3 m aft of the nose, with a 3.4 m sill.
export const jetX=-10, jetZ=-76, sill=3.45, elbow=jetZ+21-5.3;
export const hallHalf=8;
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const sign=text=>globalThis.__i18n?.tr?.(text)??text;
const gateHint=()=>sign('여객청사 정문에서 탑승교를 따라 기내로 들어가세요.');
export const floorAt=z=>.12+(sill-.12)*clamp((6-z)/12,0,1);

// A union of walkable rectangles, already inset for the pedestrian.
// Only neighboring landings overlap. The apron under the bridge is separate.
function allowed(x,z,open) {
  const w=Math.abs(x);
  if(z>=19.8)return true;
  if(z>=17.8)return w<2.2;
  if(z>6)return w<5.35;
  if(z>-6)return w<2.1;
  if(z>-16.8)return w<5.35;
  if(!open)return false;
  if(z>=elbow-1.03 && w<1.05)return true;
  const dz=Math.abs(z-elbow);
  if(x>=jetX && x<1 && dz<(x<jetX+2.4 ? .43 : 1.02))return true;
  return Math.abs(x-jetX)<.46 && z>elbow-7 && z<elbow+.47;
}

export function boarding(field,stands,ready,detach) {
  let inside, ticket, flight, passenger;
  function clear() {
    if(passenger)passenger.hallEye=false;
    inside=ticket=passenger=undefined;
  }
  function walk(p,oldX,oldZ,st,toast) {
    if(inside && (passenger!==st || ticket!==st.tpFrom || !st.hallEye))clear();
    if(!inside) {
      if(!st.onGround || st.bike || Math.abs(p.y-field.y)>.65)return;
      for(const stand of stands) {
        const {t}=stand, [d,k]=local(t,oldX,oldZ);
        if(Math.abs(d-t.door)>2.35 || k<19 || k>25)continue;
        inside=stand; passenger=st; ticket=st.tpFrom;
        break;
      }
      if(!inside)return;
    }
    const {t}=inside;
    const [d,k]=local(t,oldX,oldZ), [nx,nz]=local(t,p.x,p.z);
    if(Math.abs(d-t.door)>17 || k<elbow-8 || k>26) {clear();return;}
    const open=ready()&&!inside.away;
    // Substeps prevent sprinting through a railing or the bend at low fps.
    const steps=Math.max(1,Math.ceil(Math.hypot(nx-d,nz-k)/.15));
    const dx=(nx-d)/steps,dz=(nz-k)/steps;
    let x=d-t.door,z=k;
    for(let i=0;i<steps;i++) {
      // A wall guides a running player toward the narrow door rather
      // than snagging them on the frame when they round the bend.
      if(x+dx<-1 && dx<0 && x>=jetX+1 && Math.abs(z-elbow)<1.04)
        z+=clamp(elbow-z,dx*.5,-dx*.5);
      if(dz>0 && z<elbow+1.5 && Math.abs(x)<1.06)
        x+=clamp(-x,-dz,dz);
      const a=x+dx,b=z+dz;
      if(allowed(a,z,open))x=a;
      if(allowed(x,b,open))z=b;
    }
    if(z>24.95||z>19.8&&Math.abs(x)>2.65) {clear();st.hallEye=false;return;}
    [p.x,p.z]=point(t,t.door+x,z);
    if(k>=23 && z<23)st.camPitch=.02;
    if(k>elbow+4 && z<=elbow+4)toast(sign('← 왼쪽 기내 입구'));
    if(d-t.door>jetX+1 && x<=jetX+1)
      toast(sign('기내 도착! F 또는 여객기 출발 버튼을 누르세요.'));
    if(!open && k>-16.7 && z<=-16.7)toast(sign('탑승 준비 중'));
    st.hallEye=true;
    st.vy=0;
    return field.y+floorAt(z);
  }
  function cabin(st) {
    if(!inside || !ready() || inside.away || passenger!==st || ticket!==st.tpFrom ||
       !st.hallEye || st.mode!=='walk')return;
    const [d,k]=local(inside.t,st.pos.x,st.pos.z);
    if(Math.abs(d-inside.d)<=1 && k<=elbow+.5 && k>=elbow-7.1 &&
       Math.abs(st.pos.y-field.y-sill)<.2)return inside;
  }
  function block(st,id,toast) {
    if(flight || inside || id==='airliner' && st.pos.y<field.y+12 &&
        st.pos.x>=field.x0 && st.pos.x<=field.x1 && st.pos.z>=field.z0 && st.pos.z<=field.z1) {
      toast(gateHint());
      return true;
    }
    return false;
  }
  function use(st,fleet,toast,setMode,force) {
    if(flight && st.mode==='drive')return true;
    if(st.mode!=='walk')return false;
    if(!inside) {
      // A pilot can return to their own aircraft after landing.
      if(!force && st.car.pos.distanceTo(st.pos)<=9)return false;
      return block(st,fleet.currentId,toast);
    }
    if(force || !cabin(st)) {toast(gateHint());return true;}
    const {t}=inside;
    const car=st.car;
    const [x,z]=point(t,inside.d,jetZ);
    car.pos.set(x,field.y,z); car.yaw=t.ry+Math.PI;
    fleet.selectVehicle('airliner',true);
    flight={stand:inside,time:0,toast};
    detach(inside,true);
    clear();
    st.hallEye=false; st.camYaw=car.yaw; st.camPitch=.28;
    st.pos.copy(car.pos);
    setMode('drive');
    toast(sign('탑승교 분리 후 후진합니다. 활주로까지 이동은 생략합니다.'));
    return true;
  }
  function pushback(st,dt) {
    if(!flight)return false;
    const {stand,toast}=flight, {t}=stand, car=st.car;
    if(st.mode!=='drive'||car.id!=='airliner') {
      flight=null;
      return false;
    }
    flight.time+=dt;
    if(flight.time-dt<1)stand.extend(1-.74*clamp(flight.time,0,1));
    const f=clamp((flight.time-1)/6,0,1);
    const [x,z]=point(t,stand.d,jetZ-f*f*(3-2*f)*49);
    car.pos.set(x,field.y,z);
    if(f===1) {
      const r=field.strips[0], a=lineup(...point(r,140));
      car.pos.set(a.x,field.y,a.z);
      car.yaw=st.camYaw=Math.atan2(-a.dx,-a.dz);
      flight=null;
      toast(sign('이륙 준비 완료! W 가속, 스페이스바 기수 올리기'));
    }
    return true;
  }
  function update(p) {
    if(inside && (passenger.mode!=='walk'||ticket!==passenger.tpFrom||!passenger.hallEye))clear();
    for(const s of stands)if(s.away && flight?.stand!==s) {
      const [d,k]=local(s.t,p.x,p.z);
      if(Math.hypot(d-s.d,k-jetZ)>100)detach(s,false);
    }
  }
  return {walk,block,use,pushback,update,cabin,clear,get inside(){return !!inside;}};
}
