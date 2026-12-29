// Gunam-ro and the market entrance, Haeundae, Busan. World metres, x east and z south.
export const BOX = [192280, 192775, 266530, 267120];
export const AREAS = ['beach'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'beach' : null;
}
