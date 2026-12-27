// Beaches of Busan. How a row is written: public/beach/index.js.
//   Haeundae, sources: line from data/osm-beaches.json (ODbL); open 26 June to 15 September 2026, six stretches of hired parasols, no bathing in
//   front of Pale de CZ (asiae.co.kr, 16 June 2026); 9 to 18 h. Where each stretch begins, the ranks, colours, towers and rope are estimates.
export const SITES = [
  {
    id: 'haeundae', name: '해운대해수욕장', at: [129.1615, 35.1580], r: 1000, sand: 'pale', open: ['06-26', '09-15'], hours: [9, 18],
    line: [[129.154773, 35.155678], [129.154904, 35.155879], [129.155799, 35.156424], [129.157119, 35.156971], [129.159004, 35.157602], [129.161084, 35.158102], [129.163137, 35.158519], [129.165338, 35.158731], [129.16639, 35.158878], [129.167785, 35.158897], [129.168531, 35.158904], [129.16904, 35.158792]],
    rows: [
      { a: 130, b: 250, back: 15, ranks: 4, gap: 3.4, kind: 'mat', colors: [0x2f6fb3] }, { a: 290, b: 410, back: 15, ranks: 4, gap: 3.4, kind: 'mat', colors: [0xd9483b] },
      { a: 450, b: 570, back: 15, ranks: 4, gap: 3.4, kind: 'bed', colors: [0xf0c23c] }, { a: 610, b: 730, back: 15, ranks: 4, gap: 3.4, kind: 'mat', colors: [0x2f9c8a] },
      { a: 770, b: 880, back: 15, ranks: 4, gap: 3.4, kind: 'bed', colors: [0x2f6fb3] }, { a: 1090, b: 1190, back: 15, ranks: 4, gap: 3.4, kind: 'mat', colors: [0xe07b39] },
    ],
    swim: [{ a: 120, b: 890, out: 70 }, { a: 1070, b: 1200, out: 60 }],
    towers: [190, 350, 510, 670, 830, 1130], people: 1,
  },
];
