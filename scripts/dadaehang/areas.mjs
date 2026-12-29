// Dadaepo Port Station and Dadae Market, Busan. World metres, x east and z south.
export const BOX = [175711, 176173, 278286, 278728];
export const AREAS = ['fishmarket'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'fishmarket' : null;
}
