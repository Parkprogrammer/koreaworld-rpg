// Yangjeong Station shops and flower market, Busan. World metres, x east and z south.
export const BOX = [184414, 184878, 265507, 265887];
export const AREAS = ['shops'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'shops' : null;
}
