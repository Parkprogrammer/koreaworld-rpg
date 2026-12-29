// Dongnae dining streets and market, Busan. World metres, x east and z south.
export const BOX = [185285, 186121, 261687, 262315];
export const AREAS = ['dining', 'market'];
export function areaOf(x, z) {
  if (x >= 185285 && x <= 185795 && z >= 261687 && z <= 262035) return 'dining';
  if (x >= 185796 && x <= 186121 && z >= 261981 && z <= 262315) return 'market';
  return null;
}
