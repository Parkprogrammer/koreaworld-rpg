// Daejeon, eunhaeng. World metres, x east and z south.
export const BOX = [39520, 39890, 137180, 137575];
export const AREAS = ['skyroad'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'skyroad' : null;
}
