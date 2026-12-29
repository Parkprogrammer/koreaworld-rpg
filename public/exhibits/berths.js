// Water that the ships of places.js take up: a fishing boat of public/hanriver/port-boats.js, whose berth is an estimate, makes way for them.
// Rows are [middle x, middle z, heading in degrees, half length, half breadth] in the world, with room for a boat; tests/exhibits.mjs compares them with places.js.
const TAKEN = [
  [-23016, 174950, 117, 58, 13],
  [-13493, 74958, 319, 58, 13],
  [-13479, 74946, 319, 68, 12],
  [79225, 291107, 90, 25, 10],
  [127641, 302037, 204, 25, 10],
  [127624, 302075, 204, 26, 11],
  [127608, 302113, 204, 22, 10],
  [127591, 302151, 204, 25, 10],
];
export const berthed = (x, z) => TAKEN.some(([cx, cz, h, l, w]) => {
  const a = h * Math.PI / 180, dx = x - cx, dz = z - cz;
  return Math.abs(dx * Math.sin(a) - dz * Math.cos(a)) < l && Math.abs(dx * Math.cos(a) + dz * Math.sin(a)) < w;
});
