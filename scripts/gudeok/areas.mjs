// Gudeok Stadium and Dongdaesin streets, Busan. World metres, x east and z south.
export const BOX = [179597, 180138, 271667, 272210];
export const AREAS = ['stadium'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'stadium' : null;
}
