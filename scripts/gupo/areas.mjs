// Gupo station, market and Deokcheon, Busan. World metres, x east and z south.
export const BOX = [178003, 179342, 261289, 262170];
export const AREAS = ['noodle', 'youth', 'station'];
export function areaOf(x, z) {
  if (x >= 178465 && x <= 178856 && z >= 261480 && z <= 261861) return 'noodle';
  if (x >= 178902 && x <= 179342 && z >= 261289 && z <= 261748) return 'youth';
  if (x >= 178003 && x <= 178464 && z >= 261635 && z <= 262170) return 'station';
  return null;
}
