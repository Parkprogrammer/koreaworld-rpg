// Songdo beach and Amnam seafood restaurants, Busan. World metres, x east and z south.
export const BOX = [179581, 180568, 275864, 276829];
export const AREAS = ['beach'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'beach' : null;
}
