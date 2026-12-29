// Nampo, Bosu and Gukje Market, Busan. World metres, x east and z south.
export const BOX = [180500, 181820, 273145, 274280];
export const AREAS = ['square', 'market', 'books', 'fish', 'fashion', 'vintage'];
export function areaOf(x, z) {
  if (x >= 180800 && x <= 181080 && z >= 273670 && z <= 273940) return 'square';
  if (x >= 180505 && x <= 180866 && z >= 273314 && z <= 273613) return 'market';
  if (x >= 180500 && x <= 181105 && z >= 273145 && z <= 273313) return 'books';
  if (x >= 180735 && x <= 181478 && z >= 273941 && z <= 274280) return 'fish';
  if (x >= 181081 && x <= 181820 && z >= 273585 && z <= 273940) return 'fashion';
  if (x >= 180867 && x <= 181080 && z >= 273314 && z <= 273669) return 'vintage';
  return null;
}
