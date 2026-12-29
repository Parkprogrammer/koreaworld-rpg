// Nampo, old town and Daepyeong, Busan. World metres, x east and z south.
export const BOX = [180500, 181820, 273040, 274992];
export const AREAS = ['square', 'market', 'books', 'fish', 'fashion', 'vintage', 'print', 'repair'];
export function areaOf(x, z) {
  if (x >= 180800 && x <= 181080 && z >= 273670 && z <= 273940) return 'square';
  if (x >= 180505 && x <= 180866 && z >= 273314 && z <= 273613) return 'market';
  if (x >= 180500 && x <= 181105 && z >= 273145 && z <= 273313) return 'books';
  if (x >= 180735 && x <= 181478 && z >= 273941 && z <= 274280) return 'fish';
  if (x >= 181081 && x <= 181820 && z >= 273585 && z <= 273940) return 'fashion';
  if (x >= 180867 && x <= 181080 && z >= 273314 && z <= 273669) return 'vintage';
  if (x >= 181335 && x <= 181653 && z >= 273040 && z <= 273370) return 'print';
  if (x >= 181171 && x <= 181633 && z >= 274480 && z <= 274992) return 'repair';
  return null;
}
