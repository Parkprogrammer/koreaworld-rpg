// Deokpo Market and Station, Busan. World metres, x east and z south.
export const BOX = [176636, 177102, 265364, 265754];
export const AREAS = ['market'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'market' : null;
}
