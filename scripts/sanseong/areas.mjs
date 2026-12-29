// Geumjeongsanseong village, Busan. World metres, x east and z south.
export const BOX = [182834, 183920, 256607, 257985];
export const AREAS = ['village'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'village' : null;
}
