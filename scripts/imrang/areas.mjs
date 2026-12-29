// Imrang beach, Busan. World metres, x east and z south.
export const BOX = [201230, 202450, 248900, 249775];
export const AREAS = ['beach'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'beach' : null;
}
