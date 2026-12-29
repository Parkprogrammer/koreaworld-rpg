// Beomil jewellery street, Busan. World metres, x east and z south.
export const BOX = [183515, 183866, 268649, 269270];
export const AREAS = ['gold'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'gold' : null;
}
