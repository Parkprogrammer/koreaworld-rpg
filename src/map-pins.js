// Return a pin relative to the centre of the circular map. The player's
// mark is lower on the map in driving mode. Preserve the original bearing
// even when two pins have to share the same part of the rim.
export function placePin(x,y,oy,radius,used) {
  const dx = x, dz = y-oy, d = Math.hypot(dx,dz);
  const ux = d ? dx/d : 0, uz = d ? dz/d : -1;
  const limit = Math.sqrt(radius*radius-(ux*oy)**2)-uz*oy;
  const r = Math.min(limit,Math.max(d,49));
  const px = ux*r, py = oy+uz*r;
  const free = (u,v) => Math.hypot(u,v-oy)>=46 && Math.hypot(u,v)<=radius+.01 &&
    used.every(([a,b]) => Math.hypot(u-a,v-b)>=52);
  let q = [px,py];
  if (!free(px,py)) {
    // Prefer a small lateral offset. Keep near pins connected to their
    // actual positions, and far bearings on the rim.
    const angle = Math.atan2(py,px), dist = Math.hypot(px,py);
    for (let i=1; i<=24; i++) {
      const t = angle + (i%2 ? 1 : -1)*Math.ceil(i/2)*Math.max(.28,55/Math.max(50,dist));
      const u = dist*Math.cos(t), v = dist*Math.sin(t);
      if (free(u,v)) { q = [u,v]; break; }
    }
    if (!free(...q)) {
      for (let i=0; i<8; i++) {
        const u = px+55*Math.cos(i*Math.PI/4), v = py+55*Math.sin(i*Math.PI/4);
        if (free(u,v)) { q = [u,v]; break; }
      }
    }
  }
  used.push(q);
  return { x:q[0], y:q[1], angle:Math.atan2(uz,ux), off:d>limit };
}
