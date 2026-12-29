// Yeonhwa-ri and Daebyeon port, Busan. World metres, x east and z south.
export const BOX = [198040, 199195, 259130, 260980];
export const AREAS = ['divers', 'anchovy'];
export function areaOf(x, z) {
  if (x >= 198040 && x <= 198540 && z >= 260265 && z <= 260980) return 'divers';
  if (x >= 198222 && x <= 199195 && z >= 259130 && z <= 260245) return 'anchovy';
  return null;
}
