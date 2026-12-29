// Amnam Park approach and Wonyang-ro hotels, Busan. World metres, x east and z south.
export const BOX = [179491, 180296, 277292, 278006];
export const AREAS = ['approach'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'approach' : null;
}
