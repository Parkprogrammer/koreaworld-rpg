import { railLines } from './intercity.js';
import { makePlate } from './metro-signs.js';
import { shift } from './metro-rail.js';

// The map pin is on the facade. The walk trigger sits at the outer
// automatic doors of the wind lobby, 2.6 m before the building collider.
export function railEntrances(T,scene,boxes,stations,streamer,surfaceAt,metro) {
  const collider=streamer?.collider;
  let active,root,leaves;
  function dispose() {
    if(!root) return;
    root.removeFromParent();
    root.traverse(o=>{
      o.geometry?.dispose();
      o.material?.map?.dispose();
      o.material?.dispose();
    });
    active=root=leaves=null;
  }
  function clear(p,half) {
    const y=surfaceAt(p.x,p.z);
    for(const d of [-2.6,-4,-6,-8]) {
      const q=shift(p,0,d);
      if(collider?.hits?.(q,1.18) || Math.abs(surfaceAt(q.x,q.z)-y)>.72) return false;
      const width=d===-2.6 ? half : 1.3;
      for(const u of [-width,0,width]) {
        const {x,z}=shift(q,u,0);
        const track=scene.userData.railNear?.track?.(x,z,2.7);
        if(track && Math.abs(track[2]-y)<3) return false;
        if(collider?.kindAt?.(x,z,true,y)===1) return false;
      }
    }
    return !metro.some(m=>Math.hypot(m.exitX-p.x,m.exitZ-p.z)<6 ||
      m._xe?.some(e=>Math.hypot(e.x-p.x,e.z-p.z)<6));
  }
  function locate(s) {
    const a=s.hub.front,half=s.hub.half===12?4.1:6.7;
    let best,score=Infinity;
    // Slide along the wall before backing away. Prefer a door with a
    // solid building behind it. Never rotate it onto an unrelated street.
    for(const lateral of [0,3,-3,6,-6,10,-10,15,-15,21,-21,29,-29,40,-40]) {
      if(Math.abs(lateral)>score) break;
      for(const depth of [0,1.5,-1.5,3,-3,5,-5,8,-8,12,-12,17,-17,23,-23]) {
        const cost=Math.abs(lateral)+Math.abs(depth)*1.3;
        if(cost>=score) continue;
        const p=shift(a,lateral,depth);
        if(!clear(p,half)) continue;
        const backed=collider?.hits?.(shift(p,0,1.5),.6);
        const rank=cost+(backed?0:5);
        if(rank<score) {best=p;score=rank;}
      }
    }
    if(best) {s.exitX=best.x;s.exitZ=best.z;}
  }
  function show(s) {
    dispose();
    active=s;
    root=new T.Group();
    root.name='rail-entrance';
    scene.add(root);
    const line=railLines[s.lines[0]],colour=parseInt(line.color.slice(1),16);
    const {style}=s.hub,local=style==='local';
    const w=local?8.4:13.6,trim=style==='timber'?0x774532:0x465766;
    const rim=style==='srt'?0x6b3159:style==='bridge'?0x973f37:0xc2cbd1;
    const lights=[],panes=[];
    const body=[[w,.32,5.3,0,4.12,-1.46,trim],[w,.19,5.31,0,4.33,-1.46,rim],
      [w,.94,.19,0,3.51,-2.78,colour],[w,.055,.21,0,3.03,-2.78,0xfaca4b],
      [w,.23,4.7,0,-.115,-1.32,0x949b9d],[3.4,.028,.31,0,.021,-2.64,0xefbd33],
      [.39,.038,4.6,0,.02,-4.94,0xe8b139],[3.25,3,.07,0,1.49,.26,0x1b2937]];
    body.push([2.69,.13,.07,0,2.68,-.38,rim]);
    for(const k of [-1,1]) {
      const side=w/2-1.52,mid=k*(1.52+side/2);
      panes.push([side,3,.064,mid,1.5,-2.62,0x6894ae]);
      lights.push([.12,.027,2.84,k*.94,2.97,-1.23,0xfff1da],
        [w/2-.88,.054,.095,k*w/4,3.94,-3.95,0xf4fcff]);
      body.push([side,3,.13,mid,1.48,-.34,0x304051],
        [side,.88,.19,mid,1.5,-.44,0x748795],
        [.11,2.86,.09,k*1.37,1.43,-.38,0xa8afb4],
        [side,.41,.19,mid,.21,-2.62,trim],
        [side,.06,.2,mid,1.23,-2.62,0xdce6eb],[.24,4.2,3.9,k*(w/2-.12),2,-.81,rim],
        [.22,3.05,2.94,k*1.59,1.5,-1.22,trim],[.19,3.94,.19,k*(w/2-.42),1.96,-3.64,trim],
        [w/2-.81,.058,.21,k*w/4,3.93,-3.28,0xfff5dd]);
      for(let x=1.56;x<w/2;x+=1.25) body.push([.072,3.04,.23,k*x,1.5,-2.63,trim]);
      for(let i=0;i<4;i++)body.push([.07,4.2,.07,k*(w/2-.41),2.08,-2+i*.86,trim]);
    }
    // The headhouse meets the station wall behind the doors. Carry the
    // roof rhythm down to pedestrian scale, including a soffit over each
    // underground SRT entrance and sloped ribs at the vaulted stations.
    if(style==='srt') {
      body.push([w+.28,.27,7.8,0,4.51,-.38,rim],[w,4.55,.22,0,2.2,3.4,trim]);
      for(const side of [-1,1]) {
        body.push([.23,4.4,6.12,side*(w/2-.1),2.2,.39,trim],
          [.16,1.35,6.04,side*w/2,2.4,.39,rim]);
        lights.push([w/2-.3,.07,.08,side*w/4,4.49,-4.31,0xe2bfff]);
      }
    } else if(!local) {
      const vaulted=['arch','arc','vault'].includes(style);
      const wood=style==='timber' || style==='mall';
      for(let i=-6;i<6;i++) {
        const x=(i+.5)*w/12,h=vaulted?1.92-.036*(i+.5)**2:wood?.62:1.38;
        body.push([w/12+.01,h,.15,x,4.4+h/2,-.97,wood?0x8e6746:0x48697e],
          [w/12+.04,.15,1.77,x,4.4+h,-1.65,rim,0,0,vaulted?-.064*(i+.5):0],
          [.064,h,.22,x-w/24,4.4+h/2,-1.01,trim]);
        if(style==='truss') body.push([.078,1.78,.092,x,5.09,-1.15,rim,0,0,i%2?.69:-.69]);
        if(wood) body.push([.085,.13,3.5,x,3.92,-2.25,0xc29159]);
      }
    }
    for(let i=-2;i<=2;i++) body.push([.014,.009,2.21,i*1.33,.008,-2.54,0x66737d]);
    root.add(new T.Mesh(boxes(body),new T.MeshStandardMaterial({vertexColors:true,roughness:.49})),
      new T.Mesh(boxes(lights),new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})),
      new T.Mesh(boxes(panes),new T.MeshStandardMaterial({vertexColors:true,roughness:.22,
        transparent:true,opacity:.62,depthWrite:false})));
    leaves=[-1,1].map(k=>{
      const door=new T.Mesh(boxes([[1.5,2.98,.06,0,1.5,0,0x375970],
        [1.51,.15,.08,0,1.18,0,0xe6eae8],[.065,3,.11,-k*.72,1.5,0,trim],
        [1.52,.16,.09,0,.09,0,trim]]),new T.MeshStandardMaterial({vertexColors:true}));
      door.position.set(k*.76,0,-2.75);
      root.add(door);
      return door;
    });
    const names=s.lines.map(id=>railLines[id].brand).map(b=>b==='mugunghwa'?'무궁화호':b.toUpperCase());
    makePlate(T,root,'rail-entry',Math.min(w-1,7.5),.89,0,3.51,-2.89,Math.PI)
      .paint(s.name+'역',[...new Set(names)].join(' / '),line);
  }
  function prepare(s) {
    const version=scene.userData.railNear?.version || 0;
    const {x,z}=s.hub.front;
    if(s.trackVersion!==version && (!streamer?.isChunkLoaded ||
        streamer.isChunkLoaded(Math.floor(x/500),Math.floor(z/500))) &&
        (!collider?.roadReady || collider.roadReady(x,z,30))) {
      locate(s);
      s.trackVersion=version;
    }
    s.y=surfaceAt(s.exitX,s.exitZ);
  }
  function update(pos) {
    const s=stations.find(s=>Math.abs(s.exitX-pos.x)<480 && Math.abs(s.exitZ-pos.z)<480);
    if(!s) {dispose();return;}
    if(s!==active) {show(s);s.trackVersion=null;}
    prepare(s);
    root.position.set(s.exitX,s.y,s.exitZ);
    root.rotation.y=s.exitYaw;
    const door=shift({x:s.exitX,z:s.exitZ,yaw:s.exitYaw},0,-2.6);
    const d=Math.hypot(pos.x-door.x,pos.z-door.z);
    const gap=.76+Math.min(1,Math.max(0,(4.4-d)/2.6))*1.47;
    leaves[0].position.x=-gap;
    leaves[1].position.x=gap;
    return s;
  }
  return {update,prepare,dispose,get active(){return active;}};
}
