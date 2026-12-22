import { loadCraft } from '../app-ext/craft-pack.js';
import { point } from './layout.js';

// Stationary aircraft share one draw and the existing low-detail flight
// model. Keep the wheels extended, including when seen from the tower.
export function parkedJets(T,craft,root,stands) {
  const positions=[],normals=[],colors=[],indices=[];
  function part(mesh,offset=[0,0,0]) {
    if(!mesh)return;
    const remap=new Map();
    for(const i of mesh.idx.subarray((mesh.near||0)*3)) {
      if(!remap.has(i)) {
        remap.set(i,positions.length/3);
        for(let k=0;k<3;k++) {
          positions.push(mesh.pos[3*i+k]+offset[k]);
          normals.push(mesh.norm[3*i+k]);
          colors.push(mesh.col[3*i+k]);
        }
      }
      indices.push(remap.get(i));
    }
  }
  part(craft.body);
  part(craft.glass);
  for(const p of craft.parts)part(p.mesh,p.at);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(indices);
  g.computeBoundingBox();
  const jets=new T.InstancedMesh(g,new T.MeshStandardMaterial({vertexColors:true,metalness:.18,roughness:.4,side:T.DoubleSide}),stands.length);
  jets.name='parked-airliners';
  const matrix=new T.Matrix4(),boxes=[];
  stands.forEach(({t,d},i)=>{
    const [x,z]=point(t,d,-76);
    matrix.makeRotationY(t.ry+Math.PI).setPosition(x-root.position.x,.06-g.boundingBox.min.y,z-root.position.z);
    jets.setMatrixAt(i,matrix);
    const pts=[point(t,d-2,-95),point(t,d-2,-56),point(t,d+2,-56),point(t,d+2,-95)];
    boxes.push({pts:new Float32Array(pts.flat()),x0:x-21,x1:x+21,z0:z-21,z1:z+21,top:root.position.y+6});
  });
  jets.castShadow=true;
  root.add(jets);
  return boxes;
}

let pack;
export function loadParkedJets() {
  return pack ||= loadCraft('airliner').catch(e=>{pack=null;throw e;});
}
