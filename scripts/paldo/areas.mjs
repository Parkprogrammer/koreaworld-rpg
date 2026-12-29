// Suyeong Paldo Market, Busan. World metres, x east and z south.
export const BOX = [188466, 188808, 265745, 266148];
export const AREAS = ['bazaar'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'bazaar' : null;
}
