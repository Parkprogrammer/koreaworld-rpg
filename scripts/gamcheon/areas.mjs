// Gamcheon Culture Village, Busan. World metres, x east and z south.
export const BOX = [179068, 179397, 273715, 274009];
export const AREAS = ['ridge'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'ridge' : null;
}
