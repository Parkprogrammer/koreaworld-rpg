// Songjeong surf shops and beachfront, Busan. World metres, x east and z south.
export const BOX = [195570, 196688, 264480, 265613];
export const AREAS = ['surf'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'surf' : null;
}
