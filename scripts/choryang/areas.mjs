// Choryang, pork rib alley and Ibagu hillside, Busan. World metres, x east and z south.
export const BOX = [180890, 182044, 271309, 272250];
export const AREAS = ['shanghai', 'ribs', 'hillside'];
export function areaOf(x, z) {
  if (x >= 181560 && x <= 181908 && z >= 271830 && z <= 272250) return 'shanghai';
  if (x >= 181768 && x <= 182044 && z >= 271309 && z <= 271660) return 'ribs';
  if (x >= 180890 && x <= 181757 && z >= 271432 && z <= 271829) return 'hillside';
  return null;
}
