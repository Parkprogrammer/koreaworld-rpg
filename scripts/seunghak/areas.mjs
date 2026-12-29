// Seunghak campus and Hadan junction, Busan. World metres, x east and z south.
export const BOX = [174936, 175715, 272046, 273244];
export const AREAS = ['campus', 'crossing'];
export function areaOf(x, z) {
  if (x >= 174936 && x <= 175420 && z >= 272046 && z <= 272515) return 'campus';
  if (x >= 175197 && x <= 175715 && z >= 272780 && z <= 273244) return 'crossing';
  return null;
}
