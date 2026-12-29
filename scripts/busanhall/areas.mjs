// Lunch streets by Busan City Hall, Busan. World metres, x east and z south.
export const BOX = [184611, 184895, 264741, 265088];
export const AREAS = ['lunch'];
export function areaOf(x, z) {
  return x >= BOX[0] && x <= BOX[1] && z >= BOX[2] && z <= BOX[3] ? 'lunch' : null;
}
