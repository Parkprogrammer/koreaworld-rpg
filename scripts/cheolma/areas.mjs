// Cheolma beef restaurants, Busan. World metres, x east and z south.
export const BOX = [191111, 192833, 253879, 254790];
export const AREAS = ['hanwoo'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'hanwoo' : null;
}
