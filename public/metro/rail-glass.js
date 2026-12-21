import { makePlate } from './metro-signs.js';

// Keep the tint separate from the opaque stiles. A closed leaf should
// reveal the illuminated entrance even when reflections are disabled.
export function glassDoors(T,boxes,root,bays,z) {
  const glass=new T.MeshStandardMaterial({color:0x8dcbdc,roughness:.16,metalness:.16,
    transparent:true,opacity:.19,depthWrite:false});
  const steel=new T.MeshStandardMaterial({vertexColors:true,roughness:.34,metalness:.28});
  const leaves=[];
  for(const x of bays) for(const sign of [-1,1]) {
    const trim=0xbac9d1;
    const frame=new T.Mesh(boxes([
      [.054,2.94,.084,-sign*.717,1.47,0,trim],[.042,2.94,.068,sign*.733,1.47,0,trim],
      [1.5,.107,.085,0,.054,0,trim],[1.5,.07,.085,0,2.905,0,trim],
      [1.5,.075,.052,0,1.16,0,0xdde9e6],[1.5,.026,.052,0,1.09,0,0x4899af],
      [.038,.43,.043,-sign*.585,1.15,-.079,0x475867]
    ]),steel);
    frame.name='rail-sliding-door';
    frame.add(new T.Mesh(new T.BoxGeometry(1.45,2.84,.027).translate(0,1.49,0),glass));
    frame.position.set(x+sign*.76,0,z);
    root.add(frame);
    leaves.push({frame,x,sign});
  }
  return (u,v)=>{
    for(const {frame,x,sign} of leaves) {
      // The approach starts at walking distance and clears a running
      // character before they reach the threshold.
      const d=Math.hypot(Math.max(0,Math.abs(u-x)-1.36),v-z);
      const t=Math.min(1,Math.max(0,(5.6-d)/3.8));
      frame.position.x=x+sign*(.76+1.51*t*t*(3-2*t));
    }
  };
}

// The street entrance has a shallow wind lobby before the indoor
// renderer takes over. Continue its yellow strip and stair direction.
export function vestibule(T,root,body,lights,w,station,line) {
  const stone=0xd3cfc4,rail=0x9eabb2,blue=0x203c56;
  const slope=Math.sign(station.hub.rise);
  body.push([w-.2,3.05,.09,0,1.5,.26,stone],[3.32,2.68,.07,0,1.33,.16,0x45535c],
    [w-.32,.09,2.78,0,2.99,-1.18,0xf0efe5],[.41,.026,2.87,0,.023,-1.33,0xf3be28],
    [3.4,.5,.12,0,2.48,-.42,blue]);
  makePlate(T,root,'platform',3.25,.48,0,2.48,-.49,Math.PI)
    .paint('타는 곳','Platforms',line,slope<0?2:0);
  for(const side of [-1,1]) {
    const x=side*(w/2+1.65)/2;
    body.push([w/2-1.88,.17,.12,x,1.52,.15,blue],[.16,2.98,2.54,side*1.75,1.49,-1.09,stone],
      [.061,.064,2.48,side*1.57,.92,-1.12,rail],[.09,2.92,.16,side*1.51,1.46,-.28,rail],
      [.89,1.86,.42,x,.93,-.12,blue],[.95,.14,.47,x,1.86,-.12,rail],
      [.61,.076,.18,x,.77,-.37,rail]);
    lights.push([.63,.49,.031,x,1.29,-.35,0x8dcdee],
      [w/2-.52,.055,.21,side*w/4,2.91,-1.32,0xffefd3],
      [.053,2.4,.04,side*1.56,1.21,-2.86,0x96efbc]);
  }
  if(slope>0) for(let i=0;i<5;i++)
    body.push([3.02,.17,.303,0,.085+i*.17,-1.15+i*.30,i%2?0xa8b3ba:0xc3cacf]);
  else lights.push([1.67,.083,.068,0,2.05,.06,0xfff1dc]);
}
