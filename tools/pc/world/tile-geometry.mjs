// One conversion for baked GLBs, national close-ups and streamed scenery.
// Keep shore depths, crossing flags and floor coordinates in the same UVs.
import { windowCoordinates } from './windows.mjs';

export function tileGeometry(doc,buffer,scene,anchor,national) {
  const attr = (type, array) => doc.createAccessor().setType(type).setBuffer(buffer).setArray(array);
  const materials = new Map();
  function add(name, group, part, shore = null) {
    if (!part?.idx.length) return;
    const { pos, idx, col, norm, detail } = part;
    const local = pos.map((v, i) => v - anchor[i % 3]);
    const prim = doc.createPrimitive().setAttribute('POSITION', attr('VEC3', local)).setIndices(attr('SCALAR', idx));
    if (col) {
      const rgb = col.map(v => Math.max(0, Math.min(1, v)));
      // Road ribbons store the junction mask in green. A standard GLB viewer
      // needs asphalt here, otherwise every junction turns green or magenta.
      if (group === 'road' && detail) {
        // Preserve worker ribbon metres, width/lane tags, junction clearance
        // and crossing flags as UV channels for PC road shaders.
        const tags = new Float32Array(detail.length * 2);
        prim.setAttribute('TEXCOORD_0', attr('VEC2', part.uv));
        prim.setAttribute('TEXCOORD_1', attr('VEC2', tags));
        for (let i = 0; i < detail.length; i++) {
          tags[i*2] = detail[i];
          tags[i*2 + 1] = detail[i] === 2 ? col[i*3] * 30 + (col[i*3 + 1] >= .5 ? 32 : 0) +
            (col[i*3 + 2] >= .5 ? 64 : 0) : col[i*3 + 1];
          if (detail[i] >= 10) rgb[i*3 + 1] = (rgb[i*3] + rgb[i*3 + 2]) / 2;
          // Crossing pads encode half-width, lanes and stop flags as RGB.
          if (detail[i] === 2) rgb.set([.17, .175, .18], i * 3);
        }
      }
      prim.setAttribute('COLOR_0', attr('VEC3', rgb));
    }
    const windows=national && windowCoordinates(group,part.uv);
    if (windows) {
      prim.setAttribute('TEXCOORD_0',attr('VEC2',windows.uv));
      prim.setAttribute('TEXCOORD_1',attr('VEC2',windows.tag));
    }
    if (shore) prim.setAttribute('TEXCOORD_0', attr('VEC2', shore));
    if (norm) prim.setAttribute('NORMAL', attr('VEC3', norm));
    if (!materials.has(group)) {
      const mat = doc.createMaterial(group).setMetallicFactor(0).setRoughnessFactor(.8);
      if (group === 'water') mat.setBaseColorFactor([.035, .16, .18, 1]).setRoughnessFactor(.19);
      materials.set(group, mat);
    }
    prim.setMaterial(materials.get(group));
    scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)));
  }
  return add;
}
