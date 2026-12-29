// Ilgwang beach and old village, Busan. World metres, x east and z south.
export const BOX = [198838, 199420, 254830, 255885];
export const AREAS = ['strand'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'strand' : null;
}
