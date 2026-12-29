// Yongho alley market, Busan. World metres, x east and z south.
export const BOX = [188174, 188469, 271600, 271990];
export const AREAS = ['alley'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'alley' : null;
}
