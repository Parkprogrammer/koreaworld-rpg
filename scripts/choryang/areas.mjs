// Choryang Chinatown and Shanghai Street, Busan. World metres, x east and z south.
export const BOX = [181560, 181908, 271830, 272250];
export const AREAS = ['shanghai'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'shanghai' : null;
}
