// Jangsan Station commercial towers, Busan. World metres, x east and z south.
export const BOX = [193793, 194373, 266006, 266382];
export const AREAS = ['towers'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'towers' : null;
}
