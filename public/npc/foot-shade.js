// One batch for the nearby ground contacts when the real shadow map is off.
// Soft ellipses approximate the footprint and a short cast shadow.
// Keep them short on hills. A jump softens the contact without lifting it.
const LIMIT = 24, RANGE = 18, FADE = 13;
// Forward sole centres (cm) for a 1.70 m citizen. Nine baked walking clips
// use the same phase. The opposite shoe trails by half a cycle.
const STEP = [26,28,19,9,-3,-14,-26,-31,-39,-47,-44,-31,-14,4,14,24];
export function footShade(T, scene, fitted) {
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
  function ellipse(x,y,z,w,l,alpha,s = ux,c = uz) {
    const i = count++ * 4;
    const wx = c*w, wz = -s*w, lx = s*l, lz = c*l;
    xyz.setXYZ(i,   x-wx-lx,y,z-wz-lz);
    xyz.setXYZ(i+1, x+wx-lx,y,z+wz-lz);
    xyz.setXYZ(i+2, x+wx+lx,y,z+wz+lz);
    xyz.setXYZ(i+3, x-wx+lx,y,z-wz+lz);
    const value = Math.round(255*alpha);
    for (let k = i; k < i+4; k++) tint.array[k*4+3] = value;
  }
  // Spend only spare quads from the original buffer. No light, material
  // or surface query per foot. Avoid planting a sole on an uncertain step.
  let spare;
  let u, v, weight;
  function support(side, mode, phase, near) {
    weight = 1;
    if (mode > 0) {
      const f = ((phase || 0)*16 + (side < 0 ? 8 : 0)) % 16, i = f | 0;
      if (mode === 2) {
        // Allow flight between strides. The right heel of the detailed
        // running clip lands one frame later than its baked counterpart.
        weight = Math.max(0, Math.min(1, f - (near && side < 0 ? 1 : 0), (7-f)*.5));
        u = side*.055;
        v = .47 - .134*f + .07*Math.max(0,f-5);
        return;
      }
      u = side*.1;
      if (fitted && !near) {
        // fitCitizenWalk plants rows 1 to 9 and rolls onto the toe at row 7.
        weight = Math.max(0, Math.min(1, f, (11-f)*.5));
        v = .395 - .085*Math.min(f,9) + .11*Math.min(1,Math.max(0,f-6));
        return;
      }
      v = (STEP[i] + (STEP[(i+1)&15]-STEP[i])*(f-i)) * .01;
      weight = .5 + .5*Math.min(1, f, Math.abs(f-8), 16-f);
    } else {
      u = side > 0 ? .15 : -.06;
      v = side > 0 ? -.20 : .17;
    }
    // The avatar and fitted idle share the corrected root.
    if (near || fitted) v += .14;
  }
  function soles(a,x,y,z,r,alpha) {
    const s = Math.sin(a.yaw), c = Math.cos(a.yaw);
    r *= a.wf || 1;
    for (let side = 1; side >= -1; side -= 2) {
      support(side,a.gaitMode,a.p,a._av);
      if (a.fadeMode != null) {
        const x0 = u, z0 = v, w0 = weight, mix = a.fadeWeight;
        support(side,a.fadeMode,a.fadePhase,a._av);
        u = x0 + (u-x0)*mix; v = z0 + (v-z0)*mix; weight = w0 + (weight-w0)*mix;
      }
      if (weight > 0) ellipse(x+(u*c+v*s)*r,y,z+(v*c-u*s)*r,.16*r,.27*r,.41*alpha*weight,s,c);
    }
  }
  function feet(x,y,z,h,alpha,a,detail = 0) {
    const r = h / 1.7;
    const grip = detail && (a.soloCanopy || a.passGrip);
    const canopy = grip ? detail : 0;
    ellipse(grip ? x+(grip.x-x)*.37*canopy : x, y, grip ? z+(grip.z-z)*.37*canopy : z,
      .54*r+.19*canopy, .47*r+.23*canopy, (.48-.19*detail)*alpha);
    if (detail) soles(a,x,y,z,r,alpha*detail);
    if (strength > .01 && spare > 0) {
      spare--;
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
    // Reserve the soft footprint first, then spend the remaining quads
    // on close shoe contacts and short casts. Never grow the batch.
    spare = quads - Math.min(LIMIT, actors.length + (showPlayer ? 1 : 0));
    let remaining = LIMIT;
    if (showPlayer) { feet(player.x,player.y+.02,player.z,1.7,1); remaining--; }
    for (const a of actors) {
      if (!remaining) break;
      if (a._gy == null || a.ab || a.kdT || a.sit || a.dgT > 0) continue;
      const dx = a.x-player.x, dz = a.z-player.z, d = dx*dx + dz*dz;
      if (d >= RANGE*RANGE) continue;
      remaining--;
      const lift = a.buskLift || 0;
      const y = a._gy-lift;
      let detail = 0;
      if (spare >= 2 && d < 64 && !lift && !a.ch?.wy && !a.st?.trail && Number.isFinite(a._syT) && Number.isFinite(a.yaw)) {
        detail = Math.max(0, Math.min(1,(64-d)/39, 1.5-35*Math.abs(a._syT-y)));
        if (a.fadeMode === -2) detail *= 1 - a.fadeWeight;
        if (detail) spare -= 2;
      }
      feet(a.x,y+.02,a.z,a.hM,Math.min(1,(RANGE*RANGE-d)/(RANGE*RANGE-FADE*FADE)) * (1 - Math.min(.8,lift*3)),a,detail);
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
