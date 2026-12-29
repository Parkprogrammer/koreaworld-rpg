// Dongam harbour and Osiria restaurants, Busan. World metres, x east and z south.
export const BOX = [198035, 198840, 262621, 263204];
export const AREAS = ['harbour'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'harbour' : null;
}
