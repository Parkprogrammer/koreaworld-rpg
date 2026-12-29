// Goejeong Station outlet and market, Busan. World metres, x east and z south.
export const BOX = [177643, 178068, 273627, 274036];
export const AREAS = ['outlet'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'outlet' : null;
}
