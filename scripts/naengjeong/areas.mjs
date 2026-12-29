// Naengjeong college streets, Busan. World metres, x east and z south.
export const BOX = [179091, 179562, 267968, 268530];
export const AREAS = ['college'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'college' : null;
}
