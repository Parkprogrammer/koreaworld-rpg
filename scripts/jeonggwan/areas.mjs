// Jeonggwan New Town centre, Busan. World metres, x east and z south.
export const BOX = [193797, 194258, 248808, 249278];
export const AREAS = ['centre'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'centre' : null;
}
