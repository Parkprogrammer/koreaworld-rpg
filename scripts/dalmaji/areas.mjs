// Dalmaji-gil, Cheongsapo and Mipo, Busan. World metres, x east and z south.
export const BOX = [193402, 195725, 266570, 267518];
export const AREAS = ['art', 'harbour', 'pier'];
export function areaOf(x, z) {
  if (x >= 193827 && x <= 194804 && z >= 266942 && z <= 267518) return 'art';
  if (x >= 195037 && x <= 195725 && z >= 266570 && z <= 267144) return 'harbour';
  if (x >= 193402 && x <= 193822 && z >= 266855 && z <= 267475) return 'pier';
  return null;
}
