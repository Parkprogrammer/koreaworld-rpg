// Jwa-dong Traditional Market, Busan. World metres, x east and z south.
export const BOX = [193578, 194034, 265339, 265595];
export const AREAS = ['market'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'market' : null;
}
