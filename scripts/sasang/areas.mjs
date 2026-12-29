// Sasang station and intercity bus terminal streets, Busan. World metres, x east and z south.
export const BOX = [176536, 177112, 266443, 266936];
export const AREAS = ['terminal'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'terminal' : null;
}
