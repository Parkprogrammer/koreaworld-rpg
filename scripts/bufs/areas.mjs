// Busan University of Foreign Studies shopfronts, Busan. World metres, x east and z south.
export const BOX = [185848, 186279, 255155, 255684];
export const AREAS = ['namsan'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'namsan' : null;
}
