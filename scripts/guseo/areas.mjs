// Guseo Station market shops, Busan. World metres, x east and z south.
export const BOX = [186235, 186521, 257096, 257465];
export const AREAS = ['station'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'station' : null;
}
