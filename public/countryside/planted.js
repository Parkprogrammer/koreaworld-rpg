// Trees of the game for a site of the countryside, for out.trees() of public/nature/index.js: they stand in the tree pool of the streets, so they have its leaves,
// seasons and wind and add no draw call.
const { cos, sin } = Math;

/** A tree of height h, turned by `turn`, leaning towards the angle a: 16 numbers, column by column */
export function standing(x, y, z, h, wide, turn, a, lean) {
  const c = cos(turn) * h * wide;
  const s = sin(turn) * h * wide;
  return [c, 0, -s, 0, cos(a) * lean * h, h, sin(a) * lean * h, 0, s, 0, c, 0, x, y, z, 1];
}
