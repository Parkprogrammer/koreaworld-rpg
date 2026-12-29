// BIFF Square, Kkangtong Market and Bosu Book Street, Busan. World metres, x east and z south.
export const BOX = [180500, 181105, 273145, 273940];
export const AREAS = ['square', 'market', 'books'];
export function areaOf(x, z) {
  if (x >= 180800 && x <= 181080 && z >= 273670 && z <= 273940) return 'square';
  if (x >= 180505 && x <= 180866 && z >= 273314 && z <= 273613) return 'market';
  if (x >= 180500 && x <= 181105 && z >= 273145 && z <= 273313) return 'books';
  return null;
}
