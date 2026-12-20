// These meshes already incorporate the slope at multiple points, so a
// single terrain sample must never displace them. This includes the wall
// crossings over streams, and the Parnas steps fitted to the 28 m datum
// in scripts/fit-parnas.mjs. Use the same rule at bake time and at load.
export function hasFixedGround(id) {
  return id === 'samseong-parnas' || id.startsWith('hanyang-wall-');
}
