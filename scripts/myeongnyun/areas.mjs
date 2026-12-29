// Myeongnyun dining streets east of Dongnae Station, Busan. World metres, x east and z south.
export const BOX = [185285, 185795, 261687, 262035];
export const AREAS = ['dining'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'dining' : null;
}
