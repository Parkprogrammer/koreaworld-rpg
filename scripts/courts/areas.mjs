// Geoje-dong law offices, Busan. World metres, x east and z south.
export const BOX = [184735, 185022, 263532, 263848];
export const AREAS = ['offices'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'offices' : null;
}
