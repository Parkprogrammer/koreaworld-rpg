// Yeonji Market west of Busan Citizens Park, Busan. World metres, x east and z south.
export const BOX = [182690, 183069, 265511, 265990];
export const AREAS = ['market'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'market' : null;
}
