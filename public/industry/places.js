// The industrial complexes of South Korea outside Seoul: [id, x, z, reach], metres in the game's plane (x east, z south of Seoul City Hall).
//   The only thing that is read before a player comes near one. What stands there: public/data/industry/<id>.json (scripts/bake-industry.mjs, data/industry/sites.json).
export const PLACES = [
  ['ulsan-yard', 217100, 227300, 2000], ['okpo-yard', 152150, 298650, 1300], ['gohyeon-yard', 143100, 295500, 1300], ['samho-yard', -53700, 313500, 1100],
  ['yeongdo-yard', 182950, 273950, 500], ['gunsan-yard', -39350, 177200, 900], ['jinhae-yard', 152950, 272950, 700],
  ['ulsan-petro', 210600, 229500, 2300], ['onsan-petro', 208700, 235500, 2000], ['yeosu-petro', 64700, 301500, 2400], ['daesan-petro', -51400, 62600, 2500],
  ['pohang-steel', 213300, 172700, 1900], ['gwangyang-steel', 67300, 293700, 2400], ['dangjin-steel', -24700, 64100, 1800],
];
/** Whether (x, z) lies in one of them: there the estimated chimneys of public/props/industry.js stay away */
export const inPlace = (x, z) => PLACES.some(([, a, b, r]) => Math.hypot(x - a, z - b) < r);
