import assert from 'node:assert/strict';
import test from 'node:test';
import { findStops } from '../public/phone/transit/directory.js';

// No DOM, game or optional phone app is needed to check the text matcher.
globalThis.document = { baseURI: 'https://offline.invalid/' };
const { match } = await import('../public/phone/phone.js');
delete globalThis.document;

test('every precomposed Hangul syllable keeps its initial in mixed queries', () => {
  const initials = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  for (let initial = 0; initial < initials.length; initial++) {
    for (let offset = 0; offset < 588; offset++) {
      const syllable = String.fromCharCode(0xac00 + initial * 588 + offset);
      const label = 'A ' + syllable + ' 12';
      assert.equal(match(label, 'a' + initials[initial] + '12'), true);
      assert.equal(match(label, syllable + '1'), true);
      assert.equal(match(label, initials[(initial + 1) % initials.length] + '1'), false);
    }
  }
});

test('literal jamo, foreign names, punctuation and noninitial queries match the original rules', () => {
  const initials = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  for (const label of ['7-2번 (학교)', 'ㄱㄴ 마을', 'Busan Station', '강릉역 2번', '여수 EXPO🚆', '마을']) {
    const text = label.toLowerCase().replace(/\s+/g, '');
    const converted = text.replace(/[가-힣]/g, c => initials[Math.floor((c.charCodeAt(0) - 44032) / 588)]);
    for (const q of ['', 'ㄱㄴ', '2ㅂ', 'ㄹㅇ2', '🚆', '역', 'expo', '7-2', 'school', 'busan', '마ㅇ', 'ᄆ']) {
      assert.equal(match(label, q), text.includes(q) || converted.includes(q), label + ' / ' + q);
    }
  }
});

test('native labels are matched once per miss, translated names still outrank partial matches', () => {
  const stops = ['마을입구', '학교', '시장'].map((name, i) => ({ name, x: i, z: 0, id: 's' + i }));
  const pack = { stops };
  const calls = [];
  const trace = (name, q) => { calls.push(name); return match(name, q); };
  assert.deepEqual(findStops(pack, stops[0], '없는말', s => s, trace), []);
  assert.deepEqual(calls, stops.flatMap(s => [s.name, s.id]));
  const names = name => name === '학교' ? 'Village' : 'Village road';
  const hits = findStops(pack, stops[0], 'Village', names, match);
  assert.deepEqual(hits.map(([s]) => s.id), ['s1', 's0', 's2']);
});

test('school and apartment sign variants preserve direction, exact results and service days', () => {
  const stops = ['온양온천초교 건너', '온양온천초교', '삼일APT후문', '청솔아파트', '동신초등학교', '기초교육원']
    .map((name, i) => ({ name, x: i, z: 0, id: 's' + i }));
  const routes = [{ name: '10', stops: [0, 1, 2, 3, 4] }, { name: '11', stops: [4, 0], departures: [] }];
  const pack = { stops, routes };
  const search = (q, role, filter) =>
    findStops(pack, stops[0], q, s => s, match, filter, role, 480, true).map(([s]) => s.id);
  assert.deepEqual(search('온양온천 초등학교'), ['s1', 's0']);
  assert.deepEqual(search('온양온천초등학교 건너'), ['s0']);
  assert.deepEqual(search('온양온천초등학교', 'exit'), ['s1']);
  assert.deepEqual(search('삼일아파트 후문', 'board'), ['s2']);
  assert.deepEqual(search('청솔 APT'), ['s3']);
  assert.deepEqual(search('동신초교', 'board'), []);
  assert.deepEqual(search('동신초교', 'exit'), ['s4']);
  assert.deepEqual(search('청솔APT', 'board', 'rail'), []);
  assert.deepEqual(search('기초등학교'), []);
  assert.deepEqual(search('삼일아파트 정문'), []);
  assert.deepEqual(search('APT'), ['s2']);
  const direct = { ...stops[0], name: '청솔APT', id: 'literal' };
  assert.deepEqual(findStops({ stops: [...stops, direct] }, direct, '청솔apt', s => s, match)
    .map(([s]) => s.id), ['literal']);
});

test('equal-distance hub candidates across grid cells preserve the original cell and platform order', () => {
  const stops = [50, -50, 50, -50, -50, -50, -50].map((x, i) => ({ id: 'k' + i, x, z: 0, name: '마을' }));
  const pack = { stops, hubs: [['station', 'Hillside', 37.5665, 126.978]] };
  const hits = findStops(pack, { x: 0, z: 0 }, 'Hillside', s => s, match);
  assert.deepEqual(hits.map(([s]) => s.id), ['k1', 'k3', 'k4', 'k5']);
});

test('initials preserve overlapping matches, spaces, digits and long repeated prefixes', () => {
  assert.ok(match('가 가 가 나', 'ㄱㄱㄴ'));
  assert.ok(match('A-강릉역 2번', 'a-ㄱㄹㅇ2ㅂ'));
  assert.ok(!match('강릉역', 'ㄱㄹㅇ2'));
  for (const n of [30, 31, 32, 100]) {
    const name = '가'.repeat(n + 3) + '나';
    assert.ok(match(name, 'ㄱ'.repeat(n) + 'ㄴ'));
    assert.ok(!match(name, 'ㄱ'.repeat(n) + 'ㄷ'));
  }
});

test('school and apartment aliases keep the junction, direction and branch school', () => {
  const pairs = [
    ['연수초교사거리', '연수초등학교사거리'],
    ['북평초교삼거리', '북평초등학교삼거리'],
    ['본리초교네거리1', '본리초등학교네거리1'],
    ['내서초등학교-맞은편', '내서초교-맞은편'],
    ['옥림아파트교차로', '옥림APT교차로'],
    ['하양초교 화성분교 건너', '하양초등학교 화성분교 건너'],
    ['서도초등학교서편2', '서도초교서편2'],
    ['문산초등학교/코아루', '문산초교/코아루'],
    ['장양초등학교;장양리', '장양초교;장양리'],
    ['신연수(풍림아파트)', '신연수(풍림APT)'],
  ];
  const stops = pairs.map(([name], i) => ({ name, id: 's' + i, x: i, z: 0 }));
  const routes = [{ stops: [...stops.keys(), 0] }];
  const search = q => findStops({ stops, routes }, stops[0], q, String, match, '', 'board').map(([s]) => s.id);
  pairs.forEach(([, q], i) => assert.deepEqual(search(q), ['s' + i], q));
  for (const q of ['연수초등학교삼거리', '서도초교동편2', '본리초등학교네거리2', '하양초등학교 화성분교 정문']) {
    assert.deepEqual(search(q), []);
  }
  stops.push({ ...stops[0], name: pairs[0][1], id: 'literal' });
  routes[0].stops.unshift(stops.length - 1);
  assert.deepEqual(search(pairs[0][1]), ['literal']);
});

test('terminal alias keeps boarding and alighting platforms separate', () => {
  const stops = [0, 1].map(i => ({ name: '분평아파트단지종점', id: 's' + i, x: i, z: 0 }));
  const pack = { stops, routes: [{ stops: [0, 1] }] };
  const search = role => findStops(pack, stops[0], '분평APT단지종점', String, match, '', role).map(([s]) => s.id);
  assert.deepEqual(search('board'), ['s0']);
  assert.deepEqual(search('exit'), ['s1']);
});

test('short airport names find international airport bays alongside a station or entrance', () => {
  const stops = ['청주공항역', '청주국제공항', '청주공항입구', '청주국제공항입구',
    '대구국제공항앞', '대구국제공항건너', '제주국제공항(600번)', '양양국제공항']
    .map((name, i) => ({ name, id: 's' + i, x: i, z: 0 }));
  const pack = { id: 'kr-chungcheong-cheongju', stops, routes: [{ stops: [...stops.keys(), 0] }] };
  const search = (q, filter = '') => findStops(pack, stops[0], q, String, match, filter, 'board').map(([s]) => s.name);
  assert.deepEqual(search('청주 공항'), ['청주국제공항', '청주공항역', '청주공항입구', '청주국제공항입구']);
  assert.deepEqual(search('청주공항역'), ['청주공항역']);
  assert.deepEqual(search('청주공항입구'), ['청주공항입구']);
  assert.deepEqual(search('청주국제공항'), ['청주국제공항', '청주국제공항입구']);
  assert.deepEqual(search('대구공항'), ['대구국제공항앞', '대구국제공항건너']);
  assert.deepEqual(search('제주공항'), ['제주국제공항(600번)']);
  assert.deepEqual(search('양양공항'), ['양양국제공항']);
  assert.deepEqual(search('양양공항', 'coach'), []);
  assert.deepEqual(search('청주공항', 'rail'), ['청주공항역']);
});

test('airport name expansion keeps exact signs and respects service direction', () => {
  const stops = ['제주공항', '제주국제공항', '제주국제공항'].map((name, i) =>
    ({ name, id: 's' + i, x: i, z: 0 }));
  const pack = { stops, routes: [{ stops: [1, 0, 2] }] };
  const search = role => findStops(pack, stops[0], '제주공항', String, match, '', role).map(([s]) => s.id);
  assert.deepEqual(search('board'), ['s0', 's1']);
  assert.deepEqual(search('exit'), ['s0', 's2']);
});

test('regional native spelling shortcuts preserve translated labels and Korean platform codes', () => {
  const stops = ['Airport', '청주 국제 공항', '별관', '시청앞'].map((name, i) =>
    ({ name, x: i, z: 0, id: i === 2 ? '청주공항' : 's' + i }));
  const pack = { id: 'kr-chungcheong-cheongju', stops };
  const names = name => name === 'Airport' ? '청주공항' : name;
  const query = text => findStops(pack, stops[0], text, names, match).map(([s]) => s.id);
  assert.deepEqual(query('청주공항'), ['청주공항', 's0', 's1']);
  assert.deepEqual(query('시청'), ['s3']);
  assert.deepEqual(query('ㅅㅊ'), ['s3']);
});
