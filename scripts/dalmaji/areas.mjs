// Dalmaji-gil galleries and cafes, Busan. World metres, x east and z south.
export const BOX = [193827, 194804, 266942, 267518];
export const AREAS = ['art'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'art' : null;
}
