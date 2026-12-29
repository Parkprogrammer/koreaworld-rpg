// Beomeosa Station and Cheongnyong-dong, Busan. World metres, x east and z south.
export const BOX = [185965, 186655, 254089, 254700];
export const AREAS = ['cheongnyong'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'cheongnyong' : null;
}
