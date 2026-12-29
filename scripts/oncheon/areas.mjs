// Oncheonjang hot spring streets, Busan. World metres, x east and z south.
export const BOX = [185480, 186185, 259875, 260595];
export const AREAS = ['spa'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'spa' : null;
}
