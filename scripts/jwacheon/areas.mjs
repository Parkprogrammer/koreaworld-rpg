// Jwacheon furniture street west, Busan. World metres, x east and z south.
export const BOX = [183081, 183322, 269740, 269957];
export const AREAS = ['furniture'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'furniture' : null;
}
