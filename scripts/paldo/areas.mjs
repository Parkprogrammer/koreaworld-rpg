// Suyeong Paldo Market and Mangmi, Busan. World metres, x east and z south.
export const BOX = [187923, 188808, 265300, 266148];
export const AREAS = ['bazaar', 'books'];
export function areaOf(x, z) {
  if (x >= 188466 && x <= 188808 && z >= 265745 && z <= 266148) return 'bazaar';
  if (x >= 187923 && x <= 188301 && z >= 265300 && z <= 265712) return 'books';
  return null;
}
