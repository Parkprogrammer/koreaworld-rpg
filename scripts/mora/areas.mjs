// Mora Station and Sinmora shopping streets, Busan. World metres, x east and z south.
export const BOX = [177307, 177783, 263541, 264009];
export const AREAS = ['shops'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'shops' : null;
}
