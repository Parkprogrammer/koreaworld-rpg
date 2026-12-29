// Seunghak campus streets in Hadan, Busan. World metres, x east and z south.
export const BOX = [174936, 175420, 272046, 272515];
export const AREAS = ['campus'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'campus' : null;
}
