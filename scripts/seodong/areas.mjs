// Seodong Miro Market, Busan. World metres, x east and z south.
export const BOX = [187374, 187621, 260731, 260948];
export const AREAS = ['miro'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'miro' : null;
}
