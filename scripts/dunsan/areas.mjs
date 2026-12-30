// Daejeon, dunsan. World metres, x east and z south.
export const BOX = [35000, 35390, 134535, 134930];
export const AREAS = ['timeworld'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'timeworld' : null;
}
