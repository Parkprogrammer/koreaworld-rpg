// Gaegeum Alley Market, Busan. World metres, x east and z south.
export const BOX = [180283, 180613, 267810, 268113];
export const AREAS = ['alley'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'alley' : null;
}
