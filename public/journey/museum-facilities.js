// Facility words and operator codes in the national museum register.
// The compact integer travels with its provincial page. Decode labels and
// dates only for the six visible cards, with no nationwide client lookup.
export const operators = [
  ['국립','National'],
  ['공립','Local public'],
  ['사립','Private'],
  ['대학','University'],
];
export const facilities = [
  ['parking','주차장','Parking'],
  ['wc','화장실','Restrooms'],
  ['nursing','수유실','Nursing room'],
  ['cafe','카페','Cafe'],
  ['rest','휴게 공간','Rest area'],
  ['locker','물품 보관','Storage'],
  ['shop','기념품점','Gift shop'],
  ['experience','체험 공간','Activity room'],
  ['library','도서실, 자료실','Reading room'],
  ['auditorium','강당, 공연장','Auditorium'],
];

export const day = 86400000;
export const since = Date.UTC(2019,0,1);
// Bits 0..1: operator, 2..11: explicit facilities, 12+: days since 2019.
const days = code=>Math.floor(code/4096);
export const validFacts = code=>Number.isSafeInteger(code) && code>0 &&
  days(code)>0 && days(code)<=Math.floor((Date.UTC(2026,11,31)-since)/day);
export const operator = code=>code & 3;
export const amenities = code=>(code>>2)&1023;

export function describe(code,en) {
  const stamp = new Date(since+days(code)*day).toISOString().slice(0,10);
  const mask = amenities(code);
  const labels = [];
  for (let i=0;i<facilities.length;i++) {
    if (mask & 1<<i) labels.push(facilities[i][en?2:1]);
  }
  const type = operators[operator(code)][en?1:0];
  return [type,stamp,...labels].join(' / ');
}
