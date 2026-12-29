// Nampo, Bumin, old town and northern Yeongdo, Busan. World metres, x east and z south.
export const BOX = [179987, 182542, 273040, 275005];
export const AREAS = ['square', 'market', 'books', 'fish', 'fashion', 'vintage', 'print', 'repair', 'wharf', 'bridge', 'fishcakes', 'coastal', 'college'];
export function areaOf(x, z) {
  if (x >= 180800 && x <= 181080 && z >= 273670 && z <= 273940) return 'square';
  if (x >= 180505 && x <= 180866 && z >= 273314 && z <= 273613) return 'market';
  if (x >= 180500 && x <= 181105 && z >= 273145 && z <= 273313) return 'books';
  if (x >= 180735 && x <= 181478 && z >= 273941 && z <= 274280) return 'fish';
  if (x >= 181081 && x <= 181820 && z >= 273585 && z <= 273940) return 'fashion';
  if (x >= 180867 && x <= 181080 && z >= 273314 && z <= 273669) return 'vintage';
  if (x >= 181335 && x <= 181653 && z >= 273040 && z <= 273370) return 'print';
  if (x >= 181171 && x <= 181633 && z >= 274480 && z <= 274992) return 'repair';
  if (x >= 182060 && x <= 182542 && z >= 273930 && z <= 274474) return 'wharf';
  if (x >= 181645 && x <= 182055 && z >= 274285 && z <= 274625) return 'bridge';
  if (x >= 181955 && x <= 182277 && z >= 274664 && z <= 275005) return 'fishcakes';
  if (x >= 180345 && x <= 180722 && z >= 274100 && z <= 274575) return 'coastal';
  if (x >= 179987 && x <= 180340 && z >= 273043 && z <= 273462) return 'college';
  return null;
}
