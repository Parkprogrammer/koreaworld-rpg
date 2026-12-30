import { ok } from 'node:assert/strict';
import { reserve, status, finish, checkIn, visit } from '../public/journey/lodging/reservation.js';

const room = {site:'a', id:'twin', open:true, capacity:3, arrive:900, depart:660, hold:540};
const yes = () => true, sites = new Set(['ski']);
for (const nights of [1, 2, 7, 30]) for (const day of [10, 364, 365, 20452]) {
  const w = {}, now = day * 1440, end = now + 1440 * nights + 660;
  const rates = Array.from({length:nights}, (_, i) => 100 + i);
  ok(reserve(w, now, room, day, 3, rates));
  ok(!reserve(w, now, room, day, 1, rates));
  ok(status(w.stay, now+899) === 'reserved');
  ok(status(w.stay, now+900) === 'arrival');
  ok(status(w.stay, now+1440) === (nights === 1 ? 'arrival' : 'arrival'));
  const clock = () => now+900;
  ok(!await checkIn(w, 'b', clock, yes, yes));
  ok(!await checkIn(w, 'a', clock, yes, () => false));
  let present = true;
  ok(!await checkIn(w, 'a', clock, () => present, (_, valid) => {
    present = false;
    return valid();
  }));
  const p = checkIn(w, 'a', clock, yes, (amount, valid) =>
    amount === rates.reduce((a,b) => a+b) && valid());
  ok(!finish(w, clock(), 'a', 'cancel'));
  ok(!await checkIn(w, 'a', clock, yes, yes));
  ok(await p);
  ok(!visit(w, clock(), 'b', 'ski', sites));
  ok(!visit(w, clock(), 'a', 'boat', sites));
  ok(visit(w, clock(), 'a', 'ski', sites));
  w.stay = JSON.parse(JSON.stringify(w.stay));
  ok(!visit(w, clock(), 'a', 'ski', sites));
  ok(status(w.stay, end-1) === 'guest');
  ok(status(w.stay, end) === 'expired');
  ok(finish(w, end, 'a', 'clear'));
}
for (const rates of [[], [-1], [NaN], [100,Infinity], [Number.MAX_SAFE_INTEGER,1]]) {
  const w = {};
  ok(!reserve(w, 0, room, 1, 1, rates));
}
ok(!reserve({}, 0, room, 1, 4, [1]));
ok(!reserve({}, 0, {...room,open:false}, 1, 2, [1]));
const w = {};
ok(reserve(w, 0, room, 1, 2, [1]));
ok(finish(w, 0, 'a', 'cancel'));
ok(reserve(w, 0, room, 0, 2, [1]));
ok(await checkIn(w, 'a', () => 900, yes, yes));
ok(finish(w, 901, 'a', 'checkout'));

for(const [site, types] of Object.entries({"yp-dragon":{"triple":3,"deluxeTwin":2,"deluxeFamilyTwin":3,"superiorTwin":2,"superiorDouble":2,"superiorFamilyTwin":3},"hh-0102":{"deluxe":4,"royal":7},"hh-0701":{"deluxeHotel":4,"platinum":4},"hh-0801":{"deluxeJazzHotel":2,"platinum":4},"hh-0901":{"deluxeCinemaHotel":2,"deluxeOceanHotel":4}}) for(const [id,capacity] of Object.entries(types)) {
 const unit={...room,site,id,capacity};
 const x={};
 ok(!reserve(x, 0, unit, 1, capacity+1,[1]));
 ok(reserve(x, 0, unit, 1, capacity,[1]));
 ok(!finish(x, 0, 'wrong', 'cancel'));
 ok(finish(x, 0, site, 'cancel'));
}
