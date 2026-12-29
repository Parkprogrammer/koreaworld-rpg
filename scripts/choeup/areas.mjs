// Busan Children’s Grand Park entrance, Busan. World metres, x east and z south.
export const BOX = [182408, 182787, 264325, 264795];
export const AREAS = ['entrance'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'entrance' : null;
}
