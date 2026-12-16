// One draw for the dressed body at middle distance. Keep the player's live
// skeleton and moving face. Bake material tints, never joint positions.
export function compactDouble(THREE, root) {
  const parts = [];
  let vertices = 0, indices = 0, face;
  root.traverse(o => {
    if (o.name === 'avatar-face') { face = o; return; }
    if (!o.isMesh || !o.visible || !o.material.visible || o.name === 'citizen-carry' || o.name === 'handheld-phone') return;
    const g = o.geometry;
    if (!g.attributes.normal) return;
    parts.push(o);
    vertices += g.attributes.position.count;
    indices += g.index?.count ?? g.attributes.position.count;
  });
  if (!vertices) return;
  const geo = new THREE.BufferGeometry();
  const attr = (key, n, Type = Float32Array) => {
    const array = new Type(vertices * n);
    geo.setAttribute(key, new THREE.BufferAttribute(array, n));
    return array;
  };
  const pos = attr('position', 3), norm = attr('normal', 3), color = attr('color', 3);
  const ids = attr('skinIndex', 4, Uint16Array), weights = attr('skinWeight', 4);
  const index = vertices > 65535 ? new Uint32Array(indices) : new Uint16Array(indices);
  const bones = [], inverses = [];
  let v = 0, k = 0;
  for (const part of parts) {
    const { attributes: a, index: ix } = part.geometry, mat = part.material;
    const offset = bones.length, tint = mat.color.toArray();
    // The source meshes can have different bind transforms. Absorb each
    // bind into its own palette so all positions use the same output space.
    if (part.isSkinnedMesh) {
      const sk = part.skeleton;
      for (let i = 0; i < sk.bones.length; i++) {
        bones.push(sk.bones[i]);
        inverses.push(sk.boneInverses[i].clone().multiply(part.bindMatrix));
      }
    } else {
      bones.push(part);
      inverses.push(new THREE.Matrix4());
    }
    const n = a.position.count, count = ix?.count ?? n;
    for (let i = 0; i < count; i++) index[k++] = v + (ix ? ix.getX(i) : i);
    for (let i = 0; i < n; i++, v++) {
      for (let j = 0; j < 3; j++) {
        pos[v*3+j] = a.position.getComponent(i,j);
        norm[v*3+j] = a.normal.getComponent(i,j);
        color[v*3+j] = tint[j] * (mat.vertexColors && a.color ? a.color.getComponent(i,j) : 1);
      }
      if (part.isSkinnedMesh) for (let j = 0; j < 4; j++) {
        ids[v*4+j] = offset + a.skinIndex.getComponent(i,j);
        weights[v*4+j] = a.skinWeight.getComponent(i,j);
      } else { ids[v*4] = offset; weights[v*4] = 1; }
    }
  }
  geo.setIndex(new THREE.BufferAttribute(index,1));
  const mat = new THREE.MeshToonMaterial({ vertexColors:true, gradientMap:parts.find(o => o.material.gradientMap)?.material.gradientMap || null });
  const mesh = new THREE.SkinnedMesh(geo, mat);
  mesh.bind(new THREE.Skeleton(bones, inverses), new THREE.Matrix4());
  mesh.name = 'avatar-compact';
  mesh.frustumCulled = false;
  mesh.visible = false;
  root.add(mesh);
  let faceVisible;
  return {
    set(on) {
      if (mesh.visible === on) return;
      for (const part of parts) part.visible = !on;
      if (face) {
        if (on) faceVisible = face.visible;
        face.visible = on || faceVisible;
      }
      mesh.visible = on;
    },
    dispose() {
      mesh.removeFromParent();
      mesh.skeleton.dispose(); geo.dispose(); mat.dispose();
    },
  };
}
