// Munhyeon gopchang alley, Busan. World metres, x east and z south.
export const BOX = [184385, 184617, 269531, 269841];
export const AREAS = ['grills'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'grills' : null;
}
