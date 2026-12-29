// Yongho-dong approach to Igidae, Busan. World metres, x east and z south.
export const BOX = [188300, 189293, 270742, 271194];
export const AREAS = ['trail'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'trail' : null;
}
