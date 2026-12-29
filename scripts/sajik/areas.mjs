// Sajik ballpark dining streets, Busan. World metres, x east and z south.
export const BOX = [183490, 184234, 262767, 263140];
export const AREAS = ['ballpark'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'ballpark' : null;
}
