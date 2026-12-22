import {serviceClock} from '../metro/metro-clock.js';
import {airports,point,local} from './layout.js';

// Compressed game timetable, not live airline data. Every regional airport
// has a return connection via Jeju. The clock is shared with rail service.
const hub=airports.find(a=>a.code==='CJU');
const links={
  ICN:['PUS','CJU'], GMP:['CJU','PUS','USN','KWJ','RSU','KPO','HIN','CJU'],
  PUS:['GMP','CJU','ICN'], CJU:airports.filter(a=>a!==hub).map(a=>a.code),
  USN:['GMP','CJU'], KWJ:['GMP','CJU'], RSU:['GMP','CJU'], KPO:['GMP','CJU'], HIN:['GMP','CJU']
};
export const clock=serviceClock();
export const period=120, opens=6, closes=62, departure=102;
export function schedule(field,t,ms) {
  const i=airports.indexOf(field), terminal=field.terminals.indexOf(t);
  const offset=(i*13+terminal*60)%period;
  const slot=Math.floor((ms/1000-offset)/period);
  const start=slot*period+offset, elapsed=ms/1000-start;
  const routes=links[field.code]||['CJU'];
  const dest=airports.find(a=>a.code===routes[(slot%routes.length+routes.length)%routes.length]);
  const number='KO'+(100+i*50+terminal*20+slot%20);
  const at=start+departure;
  const time=new Date((at+9*3600)*1000).toISOString().slice(11,19);
  return {slot,start,dest,number,elapsed,at,time,open:elapsed>=opens&&elapsed<closes,
    left:Math.ceil(at-ms/1000),next:Math.ceil((elapsed<opens?opens:period+opens)-elapsed)};
}
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>x*x*(3-2*x);
const mix=(p,q,f)=>p.map((v,i)=>v+(q[i]-v)*f);
const length=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);

// Follow the painted apron, parallel taxiway and first runway connector.
// Round corners before sampling by distance, including the turn onto the strip.
function taxiway(t) {
  const r=t.runway, link=t.link, stand=point(t,t.door-10,-76);
  const ramp=point(t,0,-128), attach=point(link,clamp(local(link,...ramp)[0]/link.length)*link.length);
  const pts=[stand,point(t,t.door-10,-128),ramp,attach,point(link,0),point(r,90),point(r,155)];
  // Wonju and Gunsan have remote passenger buildings. Preserve the existing
  // gap over public streets, transferring to the remote apron at the cut.
  if(t.remote)pts.splice(2,1);
  const path=[pts[0]];
  let transfer;
  for(let i=1;i<pts.length-1;i++) {
    if(t.remote && i===2)transfer=path.length;
    const a=pts[i-1],b=pts[i],c=pts[i+1],u=length(a,b),v=length(b,c);
    if(u<.01||v<.01){path.push(b);continue;}
    const radius=Math.min(23,u*.42,v*.42);
    const p=mix(b,a,radius/u),q=mix(b,c,radius/v);
    for(let j=0;j<=10;j++){
      const f=j/10;
      path.push(mix(mix(p,b,f),mix(b,q,f),f));
    }
  }
  path.push(pts.at(-1));
  const dist=[0];
  for(let i=1;i<path.length;i++)
    dist.push(dist[i-1]+(i===transfer?0:length(path[i-1],path[i])));
  const total=dist.at(-1);
  function sample(d) {
    let i=1;
    while(i<path.length-1&&dist[i]<=d)i++;
    return mix(path[i-1],path[i],clamp((d-dist[i-1])/Math.max(.001,dist[i]-dist[i-1])));
  }
  return {total,sample};
}

// Same trajectory in reverse for arrival. The rotation phase is part of
// pushback, before forward taxi. Speed and journey duration are game-scaled.
function ground(field,t) {
  const {total,sample}=taxiway(t), r=t.runway;
  const taxi=6+Math.max(8,(total-52)/105);
  const end=taxi+23;
  function pose(sec) {
    let pos,yaw,pitch=0,height=0,stage;
    if(sec<taxi) {
      const q=clamp((sec-1.6)/4.4), f=clamp((sec-6)/(taxi-6));
      const d=sec<6?52*ease(q):52+(total-52)*ease(f);
      pos=sample(d);
      const a=sample(Math.max(0,d-1)),b=sample(Math.min(total,d+1));
      yaw=Math.atan2(b[0]-a[0],b[1]-a[1]);
      if(sec<6) {
        const p=sample(51),q=sample(53);
        const turn=Math.atan2(q[0]-p[0],q[1]-p[1])-t.ry;
        yaw=t.ry+Math.atan2(Math.sin(turn),Math.cos(turn))*ease(clamp((sec-3.3)/2.7));
      }
      stage=sec<1.6?'release':sec<6?'push':'taxi';
    } else {
      const s=sec-taxi;
      const d=s<=10?155+4*s*s:555+80*(s-10)+2*(s-10)**2;
      pos=point(r,d);
      yaw=Math.atan2(r.u,r.v);
      height=Math.max(0,s-10)**2*1.5;
      pitch=.19*ease(clamp((s-8)/4));
      stage=s<=10?'roll':'climb';
    }
    return {x:pos[0],y:field.y+height,z:pos[1],yaw,pitch,stage,gear:height<32};
  }
  return {pose,end,taxi};
}

export function itinerary(field,t,dest) {
  const target=dest.terminals[dest.code==='PUS'?1:0];
  const out=ground(field,t),back=ground(dest,target);
  const a=out.pose(out.end),b=back.pose(back.end);
  const span=Math.hypot(b.x-a.x,b.z-a.z);
  const cruise=24+span/4200, duration=out.end+cruise+back.end;
  const lead=Math.min(12000,span*.19);
  const p=[a.x,a.z],q=[b.x,b.z];
  const u=[a.x+Math.sin(a.yaw)*lead,a.z+Math.cos(a.yaw)*lead];
  const v=[b.x+Math.sin(b.yaw)*lead,b.z+Math.cos(b.yaw)*lead];
  function curve(f) {
    const m=mix(u,v,f);
    return mix(mix(mix(p,u,f),m,f),mix(m,mix(v,q,f),f),f);
  }
  function pose(sec) {
    if(sec<=out.end)return out.pose(sec);
    if(sec>=duration-back.end) {
      const s=back.pose(Math.max(0,duration-sec));
      s.yaw+=Math.PI;
      // Nose towards the terminal for the final straight into the stand.
      if(duration-sec<6) {
        const delta=back.pose(6).yaw+Math.PI-target.ry;
        s.yaw=target.ry+Math.atan2(Math.sin(delta),Math.cos(delta))*ease(clamp((duration-sec-3.3)/2.7));
      }
      s.pitch*=-.32;
      s.stage=({climb:'approach',roll:'land',taxi:'arrive',push:'dock',release:'dock'})[s.stage];
      return s;
    }
    const f=(sec-out.end)/cruise, g=ease(f);
    const [x,z]=curve(g), [X,Z]=curve(Math.min(1,g+.0001));
    const h=ease(clamp(Math.min(f,1-f)*4));
    return {x,z,y:(a.y*(1-g)+b.y*g)*(1-h)+3100*h,
      yaw:Math.atan2(X-x,Z-z),pitch:(f<.5 ? .19 : -.06)*(1-h),stage:'cruise',gear:false};
  }
  return {duration,pose,target,taxi:out.taxi};
}

// A passenger borrows only an aircraft mesh, never the player's saved vehicle.
// This object outlives the origin's streamed geometry.
export function passengerTrip(st,field,t,run,toast) {
  const route=itinerary(field,t,run.dest),ticket=st.tpFrom;
  let elapsed=0, aircraft,pose=route.pose(0),stage;
  const end=()=>{
    aircraft?.removeFromParent();
    st.airRide=null;
    st.hallEye=false;
    st.vy=0;
  };
  return {
    run,route,get stage(){return stage;},get elapsed(){return elapsed;},
    step(dt,scene,createAircraft,coll,velocity) {
      if(ticket!==st.tpFrom||st.mode!=='walk')return end();
      if(!aircraft) {
        aircraft=createAircraft('airliner');
        scene.add(aircraft);
      }
      elapsed=Math.min(route.duration,elapsed+dt);
      pose=route.pose(elapsed);
      const {x,y,z,yaw,pitch,gear}=pose;
      velocity.set(x-st.pos.x,y-st.pos.y,z-st.pos.z).multiplyScalar(1/Math.max(.001,dt));
      st.pos.set(x,y,z);
      st.hallEye=true;st.yaw=yaw;st.walkPhase=0;
      aircraft.position.copy(st.pos);
      aircraft.rotation.set(-pitch,yaw,0,'YXZ');
      const wheels=aircraft.getObjectByName('gear');
      if(wheels)wheels.visible=gear;
      for(const name of ['fanL','fanR']) {
        const fan=aircraft.getObjectByName(name);
        if(fan)fan.rotation.z+=dt*(gear?13:54);
      }
      if(stage!==pose.stage) {
        stage=pose.stage;
        if(stage==='cruise'||stage==='approach')toast(run.number+'   →   '+run.dest.code);
      }
      const remaining=route.duration-elapsed;
      if(remaining<45 && coll.airport?.reserve(route.target,remaining)) {
        if(remaining===0) {
          end();velocity.set(0,0,0);
          coll.airport.arrive(route.target,st,toast);
        }
      } else if(remaining===0) {
        // Keep rendering at the gate while a slow destination downloads.
        this.wait=(this.wait||0)+dt;
        if(this.wait>12) {
          const [ex,ez]=route.target.entry;
          end();st.pos.set(ex,run.dest.y,ez);velocity.set(0,0,0);
          toast(run.dest.code);
        }
      }
    },
    view(camera,target) {
      const {x,y,z,yaw}=pose, apron=['release','push','dock'].includes(stage);
      const angle=yaw+(apron ? .87 : (stage==='climb'||stage==='roll' ? .42 : .24));
      const distance=apron?52:59;
      camera.position.set(x-Math.sin(angle)*distance,y+(apron?16:12),z-Math.cos(angle)*distance);
      target.set(x+Math.sin(yaw)*6,y+4,z+Math.cos(yaw)*6);
    }
  };
}
