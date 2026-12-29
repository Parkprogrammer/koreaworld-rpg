// Gaya-daero west of Jurye Station, Busan. World metres, x east and z south.
export const BOX = [178044, 178671, 267572, 268213];
export const AREAS = ['west'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'west' : null;
}
