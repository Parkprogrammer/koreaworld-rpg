// Gupo Market and Deokcheon youth street, Busan. World metres, x east and z south.
export const BOX = [178465, 179342, 261289, 261861];
export const AREAS = ['noodle', 'youth'];
export function areaOf(x, z) {
  if (x >= 178465 && x <= 178856 && z >= 261480 && z <= 261861) return 'noodle';
  if (x >= 178902 && x <= 179342 && z >= 261289 && z <= 261748) return 'youth';
  return null;
}
