// Huinnyeoul coastal lane, Yeongdo, Busan. World metres, x east and z south.
export const BOX = [182115, 182695, 275742, 276395];
export const AREAS = ['coast'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'coast' : null;
}
