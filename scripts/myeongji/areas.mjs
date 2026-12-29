// Myeongji estuary seafood market, Busan. World metres, x east and z south.
export const BOX = [172042, 172540, 272055, 272440];
export const AREAS = ['estuary'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'estuary' : null;
}
