// Gwangalli beach and Millak waterfront, Busan. World metres, x east and z south.
export const BOX = [188350, 190285, 267280, 268410];
export const AREAS = ['shore', 'port'];
export function areaOf(x, z) {
  if (x >= 188350 && x <= 189095 && z >= 267470 && z <= 268410) return 'shore';
  if (x >= 189128 && x <= 190285 && z >= 267280 && z <= 267805) return 'port';
  return null;
}
