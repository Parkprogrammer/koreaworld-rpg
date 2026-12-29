// Gamcheon harbour east side eateries, Busan. World metres, x east and z south.
export const BOX = [178587, 179147, 275473, 276258];
export const AREAS = ['wharf'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'wharf' : null;
}
