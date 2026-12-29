// Danggam Market, Busan. World metres, x east and z south.
export const BOX = [181853, 182215, 266475, 266750];
export const AREAS = ['market'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'market' : null;
}
