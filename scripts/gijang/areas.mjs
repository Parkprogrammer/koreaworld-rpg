// Gijang Market crab restaurants, Busan. World metres, x east and z south.
export const BOX = [197198, 197566, 257487, 257936];
export const AREAS = ['crab'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'crab' : null;
}
