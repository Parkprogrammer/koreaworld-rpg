// Cheonseong harbour road, Busan. World metres, x east and z south.
export const BOX = [161652, 162413, 280832, 282318];
export const AREAS = ['road'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'road' : null;
}
