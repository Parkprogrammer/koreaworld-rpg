// Shared by terrain, wall and road. Explicit, unwrapped gradients keep mip
// selection continuous at the 32 px guard bands and across material masks.
// The atlas is linear data. Rows are flipped by the Three.js image upload.
export const scans = `
uniform sampler2D tScanTint,tScanRelief;
uniform float uScans;
vec3 surfaceRead(sampler2D source,vec2 uv,vec2 dx,vec2 dy){
  return textureGrad(source,uv,dx,dy).rgb;
}
struct SurfaceSample {vec3 tint;vec2 slope;float rough;};
SurfaceSample readScan(vec2 tile,vec2 uv,vec2 dx,vec2 dy){
  vec2 p=tile*.5+.015625+fract(uv)*.46875;
  // At 32 texels per pixel the detail has already faded to its local mean.
  float lod=min(1.,.032/max(max(length(dx),length(dy)),.0001))*.46875;
  vec3 tint=surfaceRead(tScanTint,p,dx*lod,dy*lod);
  vec3 packedN=surfaceRead(tScanRelief,p,dx*lod,dy*lod)-.50196;
  return SurfaceSample(clamp(tint*1.99219,.16,2.),packedN.xy*1.38,packedN.z*.33333);
}
`;
