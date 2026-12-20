// Renderer-neutral inspection of the current skinned pose. No name,
// location, save or wardrobe metadata is written into the exported GLB.
import { Document,NodeIO } from '@gltf-transform/core';
import { Vector3,Color,BufferGeometry,Float32BufferAttribute } from 'three';
import { pathToFileURL } from 'node:url';
import { readFileSync,writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { collection } from '../../../public/avatar/collection.js';
import { atelier } from './atelier.mjs';
import { fitPortrait,checkSculpt } from './portrait.mjs';
import { fabric } from './fabric.mjs';

export function sections(root,level='shared') {
  const layers=[];
  root.updateMatrixWorld(true);
  root.traverseVisible(mesh=>{
    if (!mesh.isMesh) return;
    const geo=mesh.geometry;
    const materials=[mesh.material].flat();
    const groups=geo.groups.length && Array.isArray(mesh.material) ? geo.groups :
      [{start:0,count:geo.index?.count??geo.attributes.position.count,materialIndex:0}];
    for (const {start,count,materialIndex} of groups) {
      const material=materials[materialIndex];
      if (!material?.visible || material.opacity<=0) continue;
      const index=[],vertices=[],colours=[],remap=new Map();
      for(let j=start;j<start+count;j++) {
        const i=geo.index?geo.index.getX(j):j;
        if (!remap.has(i)) {
          const c=material.color?.clone()||new Color();
          if (material.vertexColors && geo.attributes.color)
            c.multiply(new Color().fromBufferAttribute(geo.attributes.color,i));
          remap.set(i,vertices.length);
          vertices.push(i);
          colours.push(c.r,c.g,c.b);
        }
        index.push(remap.get(i));
      }
      if (!vertices.length) continue;
      const name=material.name || mesh.name || 'cloth';
      const rough=material.roughness??(/hair/i.test(name)?.47:/skin/i.test(name)?.56:.79);
      layers.push(fabric({name,mesh,index,vertices,colours,rough},level));
    }
  });
  return layers;
}

export function sample(layer) {
  const {mesh,vertices}=layer, v=new Vector3(),p=new Float32Array(vertices.length*3);
  for (let i=0;i<vertices.length;i++) {
    mesh.getVertexPosition(vertices[i],v).applyMatrix4(mesh.matrixWorld);
    if (!Number.isFinite(v.x+v.y+v.z)) throw Error('Invalid fitted point');
    v.toArray(p,i*3);
  }
  return layer.smooth?layer.smooth(p):p;
}

export async function display(root,level='shared') {
  const doc=new Document(),block=doc.createBuffer();
  const scene=doc.createScene('Studio');
  const attr=(t,a)=>doc.createAccessor().setBuffer(block).setType(t).setArray(a);
  for (const layer of sections(root,level)) {
    const xyz=sample(layer),g=new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(xyz,3));
    g.setIndex(layer.index);
    g.computeVertexNormals();
    const mat=doc.createMaterial(layer.name).setDoubleSided(true)
      .setRoughnessFactor(layer.rough).setMetallicFactor(0);
    const prim=doc.createPrimitive().setMaterial(mat)
      .setAttribute('POSITION',attr('VEC3',xyz))
      .setAttribute('NORMAL',attr('VEC3',g.attributes.normal.array))
      .setAttribute('COLOR_0',attr('VEC3',new Float32Array(layer.colours)))
      .setIndices(attr('SCALAR',g.index.array));
    const model=doc.createMesh(layer.name).addPrimitive(prim);
    scene.addChild(doc.createNode(layer.name).setMesh(model));
    g.dispose();
  }
  return new NodeIO().writeBinary(doc);
}

async function run() {
  const {values:{look,input,output,level}}=parseArgs({options:{
    look:{type:'string',default:'1'},level:{type:'string',default:'ultra'},
    input:{type:'string'},output:{type:'string'}
  }});
  if (!output?.endsWith('.glb') || !['shared','mini','full','ultra'].includes(level))
    throw Error('Select --output filename.glb and --level shared, mini, full or ultra');
  const {label,...preset}=collection[Number(look)]||{};
  if (!label && !input) throw Error('Unknown collection look');
  const {base,sculpt={}}=input?JSON.parse(readFileSync(input,'utf8')):{base:preset};
  checkSculpt(sculpt);
  const studio=await atelier();
  try {
    const model=await studio.dress(base);
    const face=['mini','full','ultra'].includes(level) && fitPortrait(model,sculpt,level);
    const bytes=await display(model.obj,level);
    writeFileSync(output,bytes,{flag:'wx',mode:0o600});
    console.log('외형 / Appearance',face?level:'shared',bytes.byteLength,'bytes');
    model.dispose();
  } finally {studio.dispose();}
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) await run();
