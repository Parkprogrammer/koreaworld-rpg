// Dadaepo beach and the entrance to Molundae, Busan. World metres, x east and z south.
export const BOX = [175040, 175910, 279161, 279843];
export const AREAS = ['sunset'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'sunset' : null;
}
