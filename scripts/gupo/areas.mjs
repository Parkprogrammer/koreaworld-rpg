// Gupo Market noodle lanes, Busan. World metres, x east and z south.
export const BOX = [178465, 178856, 261480, 261861];
export const AREAS = ['noodle'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'noodle' : null;
}
