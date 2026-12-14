// One batch for the nearby ground contacts when the real shadow map is off.
// Soft ellipses approximate the footprint and a short cast shadow.
// Keep them short on hills. A jump softens the contact without lifting it.
const LIMIT = 24, RANGE = 18, FADE = 13;
export function footShade(T, scene) {
  const sun = scene.children.find(o => o.isDirectionalLight);
  const size = 32, rgba = new Uint8Array(size * size * 4).fill(255);
  for (let i = 0; i < size * size; i++) {
    const x = ((i % size) + .5) / size * 2 - 1, z = (Math.floor(i / size) + .5) / size * 2 - 1;
    rgba[i*4 + 3] = Math.round(255 * Math.max(0,1 - x*x - z*z) ** 2);
  }
  const map = new T.DataTexture(rgba,size,size);
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  const geo = new T.BufferGeometry(), quads = LIMIT * 2;
  const xyz = new T.BufferAttribute(new Float32Array(quads*12),3).setUsage(T.DynamicDrawUsage);
  const tint = new T.BufferAttribute(new Uint8Array(quads*16).fill(255),4,true).setUsage(T.DynamicDrawUsage);
  const uv = new Float32Array(quads*8), indices = [];
  for (let i = 0; i < quads; i++) {
    const j = 4*i;
    uv.set([0,0,1,0,1,1,0,1],i*8);
    indices.push(j,j+2,j+1, j,j+3,j+2);
  }
  geo.setIndex(indices);
  geo.setAttribute('position',xyz);
  geo.setAttribute('color',tint);
  geo.setAttribute('uv',new T.BufferAttribute(uv,2));
  const mat = new T.MeshBasicMaterial({map,color:0x10162a,vertexColors:true,transparent:true,
    depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,toneMapped:false});
  const mesh = new T.Mesh(geo,mat);
  mesh.name = 'pedestrian-contact';
  mesh.visible = mesh.frustumCulled = false;
  scene.add(mesh);
  let count, ux, uz, reach, strength;
  function ellipse(x,y,z,w,l,alpha) {
    const i = count++ * 4;
    const wx = uz*w, wz = -ux*w, lx = ux*l, lz = uz*l;
    xyz.setXYZ(i,   x-wx-lx,y,z-wz-lz);
    xyz.setXYZ(i+1, x+wx-lx,y,z+wz-lz);
    xyz.setXYZ(i+2, x+wx+lx,y,z+wz+lz);
    xyz.setXYZ(i+3, x-wx+lx,y,z-wz+lz);
    for (let k = i; k < i+4; k++) tint.array[k*4+3] = Math.round(255*alpha);
  }
  function feet(x,y,z,h,alpha) {
    const r = h / 1.7;
    ellipse(x,y,z,.54*r,.47*r,.48*alpha);
    if (strength > .01) {
      const d = reach*h;
      ellipse(x+ux*d,y,z+uz*d,.45*r,d+.34*r,strength*alpha);
    }
  }
  function update(actors, player, showPlayer, night, overcast) {
    count = 0;
    if (!sun || sun.castShadow) return hide();
    const p = sun.position, t = sun.target.position;
    const dx = t.x-p.x, dz = t.z-p.z, len = Math.hypot(dx,dz);
    ux = len ? dx/len : 0; uz = len ? dz/len : 1;
    reach = len ? Math.min(.52,.42*len/Math.max(1,p.y-t.y)) : 0;
    strength = !night && len && p.y > t.y ? .34 * (1-Math.min(1,overcast)) : 0;
    let remaining = LIMIT;
    if (showPlayer) { feet(player.x,player.y+.02,player.z,1.7,1); remaining--; }
    for (const a of actors) {
      if (!remaining) break;
      if (a._gy == null || a.ab || a.kdT || a.sit || a.dgT > 0) continue;
      const dx = a.x-player.x, dz = a.z-player.z, d = dx*dx + dz*dz;
      if (d >= RANGE*RANGE) continue;
      remaining--;
      const lift = a.buskLift || 0;
      feet(a.x,a._gy-lift+.02,a.z,a.hM,Math.min(1,(RANGE*RANGE-d)/(RANGE*RANGE-FADE*FADE)) * (1 - Math.min(.8,lift*3)));
    }
    if (!count) return hide();
    geo.setDrawRange(0,count*6);
    xyz.needsUpdate = tint.needsUpdate = true;
    mesh.visible = true;
  }
  function hide() { mesh.visible = false; }
  function dispose() { scene.remove(mesh); geo.dispose(); map.dispose(); mat.dispose(); }
  return {update,hide,dispose};
}
