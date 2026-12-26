// Places on the mountains that are no summits: the altars of Taebaeksan and the shelters, with their positions.
// Altars (drystone.js builds them). The building map holds a plain box on each footprint; public/app-ext/korea-stream.js leaves those out.
export const ALTARS = [ // latitude, longitude of the footprints
  { k: 'cheonwang', lat: 37.09644, lon: 128.91649, a: 7.36 / 2, b: 8.26 / 2, h: 2.4, sign: '천왕단' },
  { k: 'janggun', lat: 37.0988, lon: 128.91601, a: 2.7, b: 3.6, h: 1.9, sign: '장군단' },
];
/** [x, z] on the map: the point inside each footprint */
export const ALTAR_DROP = ALTARS.map(({ lat, lon }) => [(lon - 126.978) * 88237.38064104556, (37.5665 - lat) * 110950]);
// Shelters (shelters.js builds their yards). Places: middle of the largest building of each group in public/korea/m_*.bin, recognised by its lonely spot on the ridge and by the published walking
//   distances between neighbours (never shorter than the straight line: tests/mountain-peaks.mjs). Distances: safety map of Jirisan national park (Chibatmok to Saejae: 1.8 and 3.0 km added).
export const SHELTERS = [
  { k: 'jangteomok', name: '장터목대피소', lat: 35.33252, lon: 127.71625, to: [['천왕봉', 1.7], ['세석대피소', 3.4], ['백무동', 5.8], ['중산리', 5.3]] },
  { k: 'seseok', name: '세석대피소', lat: 35.31811, lon: 127.6934, to: [['장터목대피소', 3.4], ['백무동', 6.5], ['거림', 6]] },
  { k: 'chibatmok', name: '치밭목대피소', lat: 35.34863, lon: 127.75038, to: [['새재', 4.8]] },
  { k: 'huiungak', name: '희운각대피소', lat: 38.1328, lon: 128.46499, to: [] },
  { k: 'hyangjeokbong', name: '향적봉대피소', lat: 35.85856, lon: 127.74685, to: [] },
];
