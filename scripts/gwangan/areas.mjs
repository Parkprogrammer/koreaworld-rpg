// Gwangan, Millak and Namcheon, Busan. World metres, x east and z south.
export const BOX = [188201, 190285, 267280, 268799];
export const AREAS = ['shore', 'port', 'bakeries'];
export function areaOf(x, z) {
  if (x >= 188350 && x <= 189095 && z >= 267470 && z <= 268410) return 'shore';
  if (x >= 189128 && x <= 190285 && z >= 267280 && z <= 267805) return 'port';
  if (x >= 188201 && x <= 188643 && z >= 268413 && z <= 268799) return 'bakeries';
  return null;
}
