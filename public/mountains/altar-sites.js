// Altars of Taebaeksan (drystone.js builds them). The building map holds a plain box on each footprint; public/app-ext/korea-stream.js leaves those out.
export const ALTARS = [ // latitude, longitude of the footprints
  { k: 'cheonwang', lat: 37.09644, lon: 128.91649, a: 7.36 / 2, b: 8.26 / 2, h: 2.4, sign: '천왕단' },
  { k: 'janggun', lat: 37.0988, lon: 128.91601, a: 2.7, b: 3.6, h: 1.9, sign: '장군단' },
];
/** [x, z] on the map: the point inside each footprint */
export const ALTAR_DROP = ALTARS.map(({ lat, lon }) => [(lon - 126.978) * 88237.38064104556, (37.5665 - lat) * 110950]);
