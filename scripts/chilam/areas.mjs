// Chilam conger eel port, Busan. World metres, x east and z south.
export const BOX = [201077, 201455, 251220, 251981];
export const AREAS = ['conger'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'conger' : null;
}
