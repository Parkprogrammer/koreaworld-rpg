// Hwamyeong station avenue, Busan. World metres, x east and z south.
export const BOX = [179090, 179617, 258447, 258958];
export const AREAS = ['plaza'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'plaza' : null;
}
