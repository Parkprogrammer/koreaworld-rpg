// Beomil and Busanjin Market, Busan. World metres, x east and z south.
export const BOX = [183323, 183899, 268649, 269922];
export const AREAS = ['gold', 'fabric'];
export function areaOf(x, z) {
  if (x >= 183515 && x <= 183866 && z >= 268649 && z <= 269270) return 'gold';
  if (x >= 183323 && x <= 183899 && z >= 269271 && z <= 269922) return 'fabric';
  return null;
}
