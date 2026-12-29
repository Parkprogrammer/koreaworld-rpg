// Myeongji Ocean City retail avenue, Busan. World metres, x east and z south.
export const BOX = [169708, 170074, 275325, 276058];
export const AREAS = ['avenue'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'avenue' : null;
}
