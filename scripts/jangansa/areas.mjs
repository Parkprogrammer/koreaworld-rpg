// Jangansa approach restaurants, Busan. World metres, x east and z south.
export const BOX = [199745, 200295, 243492, 244065];
export const AREAS = ['gardens'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'gardens' : null;
}
