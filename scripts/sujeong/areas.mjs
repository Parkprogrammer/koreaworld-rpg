// Sujeong-dong near Busanjin Station, Busan. World metres, x east and z south.
export const BOX = [182356, 182674, 270227, 270570];
export const AREAS = ['market'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'market' : null;
}
