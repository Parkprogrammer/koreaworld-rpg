// Sasang and Gwaebeop, Busan. World metres, x east and z south.
export const BOX = [176536, 177444, 266404, 267092];
export const AREAS = ['terminal', 'food'];
export function areaOf(x, z) {
  if (x >= 176536 && x <= 177112 && z >= 266443 && z <= 266936) return 'terminal';
  if (x >= 177114 && x <= 177444 && z >= 266404 && z <= 267092) return 'food';
  return null;
}
