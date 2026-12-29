// Gwangalli beachfront, Busan. World metres, x east and z south.
export const BOX = [188350, 189095, 267470, 268410];
export const AREAS = ['shore'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'shore' : null;
}
