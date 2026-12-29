// Pusan National University shopping streets, Jangjeon, Busan. World metres, x east and z south.
export const BOX = [185858, 186454, 258905, 259393];
export const AREAS = ['campus'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'campus' : null;
}
