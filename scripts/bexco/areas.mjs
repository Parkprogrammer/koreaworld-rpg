// U-dong near BEXCO Station, Busan. World metres, x east and z south.
export const BOX = [190694, 191339, 265639, 266631];
export const AREAS = ['udong'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'udong' : null;
}
