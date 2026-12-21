import { railLines } from './intercity.js';
import { makePlate } from './metro-signs.js';

// Forecourt offsets (metres) and inbound bearings (degrees) relative
// to the platform pin. Derived from the front edge in props-ext/station-halls.json
// and the four hub doors in ktx-stations.json (OSM contributors, ODbL).
// Missing and two-value approaches are estimates adjusted against live tiles.
const approaches={
  0:[76,-46], // 서울
  1:[-43,-72,66.4], // 광명
  2:[2,-112,-78.5], // 천안아산
  3:[-38,318,130.7], // 오송
  4:[-19,41,-158.8], // 대전
  5:[44,-21,-21.1], // 김천구미
  6:[207,-264,-33.6], // 동대구
  7:[-4,92,143.8], // 경주
  8:[19,188,87.2], // 울산
  9:[126,-2,101.6], // 부산
  10:[102,-22], // 용산
  12:[15,40,-107.6], // 익산
  13:[-31,-1,-122.8], // 정읍
  14:[-66,68,-162.8], // 광주송정
  15:[7,-45,-49.0], // 나주
  16:[-3,14,75.3], // 목포
  17:[7,-57,120.4], // 전주
  18:[90,-47,-110.5], // 남원
  19:[-48,-10,149.6], // 순천
  20:[5,25,168.5], // 여수엑스포
  21:[-11,25,148.5], // 밀양
  23:[-43,-10,123.6], // 창원중앙
  24:[-33,122,-126.5], // 창원
  25:[22,-8,-130.2], // 마산
  26:[-34,-24,20.4], // 진주
  27:[25,-34], // 수서
  29:[-31,30,-174.4], // 평택지제
  30:[-80,6], // 청량리
  31:[-48,6,120.3], // 양평
  34:[44,-75,158.6], // 강릉
  36:[128,-2,-23.4], // 제천
  37:[-86,-106,112.8], // 영주
  39:[-30,-46], // 영등포
  40:[63,0], // 수원
  42:[22,-95,-52.0], // 평택
};
export function railEntrances(T,scene,boxes,stations,streamer,surfaceAt,metro) {
  const collider=streamer?.collider;
  for(const s of stations) {
    const [dx,dz,angle]=approaches[s._i-2000] || [38,0];
    s.exitX=s.x+dx; s.exitZ=s.z+dz;
    s.exitYaw=angle==null ? Math.atan2(-dx,-dz) : angle*Math.PI/180;
    s.anchor={x:s.exitX,z:s.exitZ,yaw:s.exitYaw};
  }
  let active,root;
  function dispose() {
    if(!root) return;
    root.removeFromParent();
    root.traverse(o=>{
      o.geometry?.dispose();
      o.material?.map?.dispose();
      o.material?.dispose();
    });
    active=root=null;
  }
  function clear(x,z,yaw) {
    const y=surfaceAt(x,z);
    for(const d of [-7,-4,-2,0]) {
      const p={x:x+d*Math.sin(yaw),z:z+d*Math.cos(yaw)};
      const track=scene.userData.railNear?.track?.(p.x,p.z,6);
      if(track && Math.abs(track[2]-y)<3) return false;
      if(collider?.hits?.(p,1.93) || Math.abs(surfaceAt(p.x,p.z)-y)>.57) return false;
      for(const across of [-1.9,0,1.9]) {
        if(collider?.kindAt?.(p.x+across*Math.cos(yaw),p.z-across*Math.sin(yaw),true,y)===1) return false;
      }
    }
    return !metro.some(m=>Math.hypot(m.exitX-x,m.exitZ-z)<8 ||
      m._xe?.some(e=>Math.hypot(e.x-x,e.z-z)<8));
  }
  function locate(s) {
    const anchor=s.anchor;
    if(clear(s.exitX,s.exitZ,s.exitYaw)) return;
    for(let r=4;r<=112;r+=4) for(let i=0;i<20;i++) {
      const yaw=anchor.yaw+Math.PI*.1*i;
      const x=anchor.x+r*Math.sin(yaw),z=anchor.z+r*Math.cos(yaw);
      const bearing=Math.atan2(s.x-x,s.z-z);
      if(clear(x,z,bearing)) {
        s.exitX=x;s.exitZ=z;s.exitYaw=bearing;
        return;
      }
    }
  }
  function show(s) {
    dispose();
    active=s;
    root=new T.Group();
    root.name='rail-entrance';
    scene.add(root);
    const line=railLines[s.lines[0]],colour=parseInt(line.color.slice(1),16);
    const specs=[[4.8,.21,5,0,3.58,-.5,0xb8c4ca],[4.5,.87,.15,0,3.02,-2.86,colour],
      [4.5,.078,.18,0,2.55,-2.86,0xf9bf38],[3.8,.05,.39,0,.026,-2.69,0xefbd33]];
    for(const side of [-1,1]) {
      for(const z of [-2.6,1.6]) specs.push([.29,3.53,.29,side*1.93,1.72,z,0x566271],
        [.39,.52,.38,side*1.93,.26,z,0xbec5ca]);
      specs.push([.14,.8,4.18,side*1.93,.4,-.5,0x99a9b5],[.07,.07,4.18,side*1.93,.86,-.5,0x283748],
        [.14,.044,3.9,side*1.2,3.43,-.46,0xfff4ce]);
    }
    root.add(new T.Mesh(boxes(specs),new T.MeshStandardMaterial({vertexColors:true})));
    const brands=[...new Set(s.lines.map(id=>railLines[id].brand==='mugunghwa'?'무궁화호':railLines[id].brand.toUpperCase()))];
    makePlate(T,root,'rail-entry',4.38,.78,0,3.02,-2.95,Math.PI)
      .paint(s.name+'역',brands.join(' / '),line);
  }
  function update(pos) {
    const s=stations.find(s=>Math.abs(s.x-pos.x)<480 && Math.abs(s.z-pos.z)<480);
    if(!s) {dispose();return;}
    if(s!==active) {
      show(s);
      s.trackVersion=null;
    }
    // A teleport can place the camera before the tile's collision mesh
    // is ready. Never lock the first provisional entrance into a road.
    const version=scene.userData.railNear?.version || 0;
    if(s.trackVersion!==version && Math.hypot(pos.x-s.exitX,pos.z-s.exitZ)<380 &&
        (!streamer?.isChunkLoaded || streamer.isChunkLoaded(Math.floor(s.exitX/500),Math.floor(s.exitZ/500))) &&
        (!collider?.roadReady || collider.roadReady(s.exitX,s.exitZ,30))) {
      locate(s);
      s.trackVersion=version;
    }
    s.y=surfaceAt(s.exitX,s.exitZ);
    root.position.set(s.exitX,s.y,s.exitZ);
    root.rotation.y=s.exitYaw;
    return s;
  }
  return {update,dispose,get active(){return active;}};
}
