// Haedong Yonggungsa approach shops, Busan. World metres, x east and z south.
export const BOX = [197824, 197996, 263610, 263774];
export const AREAS = ['approach'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'approach' : null;
}
