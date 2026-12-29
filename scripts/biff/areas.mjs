// BIFF Square and the cinema block, Busan. World metres, x east and z south.
export const BOX = [180800, 181080, 273670, 273940];
export const AREAS = ['square'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'square' : null;
}
