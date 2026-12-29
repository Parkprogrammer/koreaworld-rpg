// Daeyeon university dining streets, Busan. World metres, x east and z south.
export const BOX = [187070, 187764, 269225, 269810];
export const AREAS = ['college'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'college' : null;
}
