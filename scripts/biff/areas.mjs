// BIFF Square and Bupyeong Kkangtong Market, Busan. World metres, x east and z south.
export const BOX = [180505, 181080, 273314, 273940];
export const AREAS = ['square', 'market'];
export function areaOf(x, z) {
  if (x >= 180800 && x <= 181080 && z >= 273670 && z <= 273940) return 'square';
  if (x >= 180505 && x <= 180866 && z >= 273314 && z <= 273613) return 'market';
  return null;
}
