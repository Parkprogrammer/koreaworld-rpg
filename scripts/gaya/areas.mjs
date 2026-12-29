// Gaya-dong by Dong-eui University Station, Busan. World metres, x east and z south.
export const BOX = [181023, 181529, 267595, 268105];
export const AREAS = ['station'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'station' : null;
}
