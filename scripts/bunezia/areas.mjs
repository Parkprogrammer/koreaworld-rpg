// Jangnim harbour warehouses and shops, Busan. World metres, x east and z south.
export const BOX = [174074, 174967, 275559, 276125];
export const AREAS = ['wharf'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'wharf' : null;
}
