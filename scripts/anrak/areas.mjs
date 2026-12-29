// Oncheoncheon Cafe Street, Busan. World metres, x east and z south.
export const BOX = [187083, 187747, 263357, 263721];
export const AREAS = ['cafes'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'cafes' : null;
}
