// Banyeo-dong hillside shops, Busan. World metres, x east and z south.
export const BOX = [189790, 190141, 262501, 263000];
export const AREAS = ['shops'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'shops' : null;
}
