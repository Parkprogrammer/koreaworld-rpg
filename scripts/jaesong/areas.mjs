// Jaesong Market and nearby restaurants, Busan. World metres, x east and z south.
export const BOX = [189218, 189621, 263831, 264238];
export const AREAS = ['market'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'market' : null;
}
