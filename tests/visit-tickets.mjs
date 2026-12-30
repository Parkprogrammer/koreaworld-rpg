// Palace tickets and the stamp booklet (public/visit/tickets-core.js)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from '../public/visit/tickets-core.js';

const at = (d, h = 12) => Date.parse(d + 'T00:00:00+09:00') + h * 36e5, S = (d, h, p) => C.ticketState(at(d, h), p);
// 2026-12-24 is a Thursday
let s = S('2026-12-24', 10, 'gyeongbokgung'); assert.equal(s.phase, 'open'); assert.equal(s.close, 17); assert.equal(s.last, 16); assert.equal(s.won, 3000); assert.equal(s.free, '');
assert.equal(S('2026-12-24', 16.2, 'gyeongbokgung').phase, 'last'); assert.equal(S('2026-12-24', 16.2, 'changdeokgung').phase, 'open', 'half an hour longer');
assert.equal(S('2026-12-24', 19, 'deoksugung').phase, 'open', 'evenings'); assert.equal(S('2026-12-24', 21, 'changgyeonggung').phase, 'after');
s = S('2026-12-24', 8, 'jongmyo'); assert.equal(s.phase, 'before'); assert.equal(s.next, at('2026-12-24', 9)); assert.equal(s.guided, true);
assert.equal(S('2026-12-25', 12, 'jongmyo').guided, false, 'free walk on Christmas');
// weekly closing days differ
for (const [p, d] of [['gyeongbokgung', '2026-12-22'], ['jongmyo', '2026-12-22'], ['changdeokgung', '2026-12-21'], ['changgyeonggung', '2026-12-21'], ['deoksugung', '2026-12-21']]) {
  assert.equal(S(d, 12, p).shut, 'weekly', p); assert.equal(S(d, 12, p).canEnter, false);
}
assert.equal(S('2026-12-20', 23, 'deoksugung').next, at('2026-12-22', 9), 'over the closed Monday');
// a holiday on the closing day: 2026-08-17 is the substitute Monday for Liberation Day
assert.equal(S('2026-08-17', 12, 'changdeokgung').shut, ''); assert.equal(S('2026-08-18', 12, 'changdeokgung').shut, 'moved'); assert.equal(S('2026-08-19', 12, 'changdeokgung').shut, '');
assert.equal(S('2026-08-18', 12, 'gyeongbokgung').shut, 'weekly', 'its own Tuesday stays');
// summer and winter
assert.equal(S('2026-07-01', 12, 'gyeongbokgung').close, 18.5); assert.equal(S('2027-01-02', 12, 'changdeokgung').close, 17.5); assert.equal(S('2027-02-03', 12, 'changdeokgung').close, 18); assert.equal(S('2027-02-03', 12, 'gyeongbokgung').close, 17);
for (const p in C.PALACES) for (let m = 1; m < 13; m++) assert.ok(S(`2027-${String(m).padStart(2, '0')}-15`, 12, p).close >= 17, p + m);
// free Wednesdays: every week at four of them, the last one of the month at Gyeongbokgung
assert.equal(S('2026-12-23', 12, 'deoksugung').free, 'culture'); assert.equal(S('2026-12-23', 12, 'gyeongbokgung').free, ''); assert.equal(S('2026-12-30', 12, 'gyeongbokgung').free, 'culture');
assert.equal(S('2026-09-09', 12, 'jongmyo').free, '', 'not before October'); assert.equal(S('2026-09-25', 12, 'gyeongbokgung').free, 'festival', 'Chuseok');
// who pays
s = S('2026-12-24', 10, 'changdeokgung');
assert.deepEqual(C.fareOf(s), { won: 3000, why: '' }); assert.deepEqual(C.fareOf(s, { age: 30, hanbok: true }), { won: 0, why: 'hanbok' });
assert.equal(C.fareOf(s, { age: 24 }).why, 'young'); assert.equal(C.fareOf(s, { age: 25 }).won, 3000); assert.equal(C.fareOf(s, { age: 64 }).won, 3000); assert.equal(C.fareOf(s, { age: 65 }).why, 'old');
// the game clock on the real date, also just after midnight
assert.equal(C.gameNow(at('2026-12-24', .5), 10), at('2026-12-24', 10)); assert.equal(C.gameNow(5, undefined), 5); assert.equal(C.clock(17.5), '17:30');
// tickets
let k = {}; const D = '2026-12-24'; assert.equal(C.show(k, 'deoksugung', D), ''); C.buyDay(k, 'deoksugung', D); assert.equal(C.show(k, 'deoksugung', D), 'day'); assert.equal(C.show(k, 'deoksugung', D), 'again');
assert.equal(C.show(k, 'deoksugung', '2026-12-25'), '', 'one day only');
k = {}; C.buyCombi(k, '2026-08-31'); assert.equal(C.show(k, 'jongmyo', D), 'combi'); assert.equal(C.holds(k, 'jongmyo', '2026-12-26'), '', 'once each'); assert.equal(C.combiLeft(k, D).length, 4);
assert.equal(C.combiLeft(k, '2027-02-27').length, 4); assert.equal(C.combiLeft(k, '2027-02-28').length, 0, 'six months'); assert.equal(C.show(k, 'gyeongbokgung', D, true), 'free'); assert.equal(C.combiLeft(k, D).length, 4, 'a free visit costs no part');
assert.ok(C.COMBINED.won < Object.values(C.PALACES).reduce((a, p) => a + p.won, 0));
// stamps
k = {}; const all = C.PAGES.flatMap(p => p.of); assert.equal(new Set(all).size, 14); let full = 0, r;
for (const id of all) { r = C.press(k, id, D, { tilt: .1234, ink: .8 }); assert.equal(r.first, true); full += r.full; }
assert.equal(full, 3); assert.equal(r.all, true); assert.equal(C.press(k, 'jongmyo', '2026-12-25').first, false); assert.deepEqual(k.stamps.jongmyo, [D, .12, .8]);
assert.equal(k.pass, '2027-01-23'); assert.equal(C.holds(k, 'jongmyo', '2027-01-23'), 'pass'); assert.equal(C.holds(k, 'jongmyo', '2027-01-24'), '');
// words and marks
const files = ['tickets.js', 'tickets-core.js'].map(f => 'public/visit/' + f).filter(f => fs.existsSync(f)); for (const f of files) assert.ok(!/[\u2014\u2013\u00B7]/.test(fs.readFileSync(f, 'utf8')), f);
console.log('visit tickets ok');
