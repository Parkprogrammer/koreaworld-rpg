// Busan National University of Education gate, Busan. World metres, x east and z south.
export const BOX = [185214, 185509, 262751, 263120];
export const AREAS = ['gate'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'gate' : null;
}
