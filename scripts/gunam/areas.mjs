// Gunam-ro and Haeridan-gil, Busan. World metres, x east and z south.
export const BOX = [192230, 192775, 266232, 267120];
export const AREAS = ['beach', 'rail'];
export function areaOf(x, z) {
  if (x >= 192280 && x <= 192775 && z >= 266530 && z <= 267120) return 'beach';
  if (x >= 192230 && x <= 192567 && z >= 266232 && z <= 266524) return 'rail';
  return null;
}
