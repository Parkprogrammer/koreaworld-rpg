// Centum City Station facing BEXCO, Busan. World metres, x east and z south.
export const BOX = [189861, 190289, 265893, 266514];
export const AREAS = ['plaza'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'plaza' : null;
}
