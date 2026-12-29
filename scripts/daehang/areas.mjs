// Gadeok Daehang and Saebaji harbours, Busan. World metres, x east and z south.
export const BOX = [162835, 163927, 282938, 284382];
export const AREAS = ['mullet'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'mullet' : null;
}
