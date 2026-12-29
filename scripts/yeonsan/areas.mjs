// Yeonsan Junction and food alleys, Busan. World metres, x east and z south.
export const BOX = [185466, 185986, 263813, 264354];
export const AREAS = ['junction', 'obang'];
export function areaOf(x, z) {
  if (x >= 185466 && x <= 185849 && z >= 264033 && z <= 264354) return 'junction';
  if (x >= 185596 && x <= 185986 && z >= 263813 && z <= 264029) return 'obang';
  return null;
}
