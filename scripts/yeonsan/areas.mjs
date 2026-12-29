// Yeonsan Junction, Busan. World metres, x east and z south.
export const BOX = [185466, 185849, 264033, 264354];
export const AREAS = ['junction'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'junction' : null;
}
