// Taejongdae entrance and Gamji beach, Busan. World metres, x east and z south.
export const BOX = [185072, 185784, 277380, 278156];
export const AREAS = ['park'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'park' : null;
}
