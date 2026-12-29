// Wolnae harbour and Gilcheon shops, Busan. World metres, x east and z south.
export const BOX = [202855, 203498, 248156, 248722];
export const AREAS = ['tackle'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'tackle' : null;
}
