// Yeonhwa-ri seafood lane, Busan. World metres, x east and z south.
export const BOX = [198040, 198540, 260265, 260980];
export const AREAS = ['divers'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'divers' : null;
}
