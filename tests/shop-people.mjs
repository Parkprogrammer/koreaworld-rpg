// 가게 안 사람들 (public/interact/shop-people.js, interiors.js real 모드):
//   손님과 직원이 거리 시민 명단에서 온 실제 시민인지, 직원은 가게마다 같은 사람인지, 시간대 곡선대로 붐비고 비는지,
//   손님이 들어와 앉고 먹고 계산하고 나가는지, 가까이 가면 말 걸기가 나오는지 본다. 브라우저 없이 three와 가짜 캔버스로 돌린다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';

const ctx = new Proxy({}, { get: (t, k) => (k === 'measureText' ? () => ({ width: 10 }) : k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : t[k] ?? (() => {})), set: (t, k, v) => ((t[k] = v), true) });
const el = () => ({ getContext: () => ctx, style: {}, remove() {}, width: 0, height: 0 });
globalThis.document = { createElement: el, body: { appendChild() {} }, baseURI: 'http://localhost/' };
globalThis.innerWidth = 960; globalThis.innerHeight = 600;
THREE.CanvasTexture.prototype.dispose = () => {};

const J = JSON.parse(fs.readFileSync(new URL('../public/data/city-interact.json', import.meta.url)));
const { buildInterior, LAYER } = await import('../public/interact/interiors.js');
const { shopPeople } = await import('../public/interact/shop-people.js');

// 가짜 시민 명단: 나이 고르게, 절반은 지금(12~13시) 점심 일과
const citizens = Array.from({ length: 160 }, (_, i) => ({ uuid: 'c' + i, displayName: '시민' + i, age: 8 + (i * 7) % 80, sex: i % 2 ? '남자' : '여자', plan: i % 2 ? [[12, 13, 'lunch_local', 'work']] : [[9, 18, 'work_focus', 'work']] }));
const mkN = () => ({ pool: () => citizens, citizens, meshes: [], guests: [], guestOnly: false, open: false, opened: null, openDrawer(u) { this.opened = u; } });
const board = J.board.food.map(r => [r[0], r[1]]);
function open(sk, hour, name = '석촌 손칼국수', opts = {}) {
  const kind = J.rooms[sk], room = buildInterior(THREE, kind, name, J.menu[kind], sk, { real: true, board }), N = opts.N || mkN();
  const sp = shopPeople({ G: {}, N, room, O: new THREE.Vector3(100, 20, 200), name, kind, sk, J, hourNow: () => hour, T: J.t, fmt: (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? ''), THREE, LAYER, ...opts });
  return { room, N, sp };
}

// 1. 실제 모드에서는 구 인형을 만들지 않고 cast로 넘긴다. 식당: 계산대 직원과 요리사, 좌석 28
{
  const { room } = open('food', 12.5);
  assert.ok(room.cast.some(c => c.role === 'cook') && room.cast.some(c => c.role === 'staff'), 'restaurant has cook and counter staff');
  assert.equal(room.seats.length, 28, '7 four-seat tables');
  assert.ok(!room.group.children.some(o => o.isInstancedMesh && o.geometry.type === 'SphereGeometry'), 'no sphere-doll people in real mode');
  assert.ok(room.group.children.some(o => o.isPointLight), 'interior point lights exist');
  const r2 = buildInterior(THREE, 'conv', 'y', [], 'conv', { real: true }), mOf = r => r.group.children.find(o => o.isInstancedMesh).material;
  assert.equal(mOf(room), mOf(r2), 'rooms share one material, so re-entering does not recompile shaders'); r2.dispose(); assert.ok(!mOf(room).__disposed, 'shared material kept');
  assert.ok(!buildInterior(THREE, 'rest', 'z', [], 'food', { real: true, low: true }).group.children.some(o => o.isPointLight), 'phones get no interior point lights');
  const old = buildInterior(THREE, 'rest', 'x', [], 'food');
  assert.ok(old.group.children.some(o => o.isInstancedMesh && o.geometry.type === 'SphereGeometry'), 'fallback dolls kept when NPC models are missing');
}
// 2. 점심 식당: 손님이 차 있고, 모두 명단의 시민, 직원은 같은 가게면 같은 사람
{
  const a = open('food', 12.5), b = open('food', 12.5), ia = a.sp.info(), ib = b.sp.info();
  assert.ok(ia.seated >= 8, `lunch restaurant is busy (${ia.seated})`);
  assert.deepEqual(ia.staff, ib.staff, 'same staff every visit');
  assert.ok(a.N.guests.length === ia.n && a.N.guestOnly, 'guests handed to npc.js, street drawing paused');
  assert.ok(a.N.guests.every(q => citizens.some(c => c.uuid === q.id)), 'every person is a pool citizen');
  const kids = ia.list.filter(r => r[2] === 'cust' && r[1] < 13).length;
  assert.ok(kids <= 2, 'few unaccompanied children at lunch');
  // 시간이 가면 먹고, 계산하고, 나가고, 새 손님이 들어온다
  const first = new Set(ia.list.filter(r => r[2] === 'cust').map(r => r[0])), seen = new Set();
  for (let i = 0; i < 9000; i++) { a.sp.update(0.1, 0, 3); for (const r of a.sp.info().list) seen.add(r[3]); if (i % 5 === 0) await new Promise(r => setImmediate(r)); } // 길 찾기 약속이 풀리게 가끔 양보
  const now = a.sp.info();
  assert.ok(['pay', 'out', 'in', 'eat'].every(s => seen.has(s)), 'states seen: ' + [...seen]);
  assert.ok(now.list.filter(r => r[2] === 'cust').some(r => !first.has(r[0])), 'new customers came in');
  assert.ok(seen.has('take') && seen.has('bring'), 'server takes orders and brings food');
  // 숟가락: 먹는 손님 수만큼, 한 입 동안 그릇(0.84 m)과 입(약 1.1 m) 사이를 오간다
  // The lights can coincidentally have the same count as the diners.
  const spoon = a.room.group.children.find(o => o.isInstancedMesh && o.geometry.type === 'BoxGeometry'
    && o.instanceMatrix.count === a.room.seats.length && o.material.isMeshStandardMaterial);
  assert.ok(spoon, 'spoon batch has one slot per seat');
  assert.equal(spoon.count, now.list.filter(r => r[3] === 'eat' && r[4] === 'sit').length, 'one spoon per eating customer');
  if (spoon.count) { const ys = new Set(), M = new THREE.Matrix4(), P3 = new THREE.Vector3(); for (let i = 0; i < 40; i++) { a.sp.update(0.1, 0, 3); spoon.getMatrixAt(0, M); ys.add(Math.round(P3.setFromMatrixPosition(M).y * 20)); } assert.ok(Math.max(...ys) - Math.min(...ys) >= 3, 'spoon moves between bowl and mouth'); }
  // 플레이어 주문: 홀 직원이 받으러 오고(take), 조리 뒤 가져오면(bring) 콜백. 더 시키면 같이 온다
  let got = 0; const s0 = a.room.seats[0];
  assert.ok(a.sp.orderFor(s0[0], s0[1], () => got++) && a.sp.orderFor(s0[0], s0[1], () => got++), 'server takes player orders');
  const st2 = new Set(); for (let i = 0; i < 1200 && got < 2; i++) { a.sp.update(0.1, 0, 3); st2.add(a.sp.info().list.find(r => r[2] === 'server')?.[3]); if (i % 5 === 0) await new Promise(r => setImmediate(r)); }
  assert.equal(got, 2, 'both dishes arrive (' + [...st2] + ')');
  assert.ok(st2.has('take') && st2.has('bring'));
  // 말 걸기
  // 배달을 기다리는 동안 기존 손님은 식사를 마치고 나갈 수 있다.
  const c = a.sp.info().list.find(r => r[2] === 'cust' && r[4] === 'sit'), out = [];
  assert.ok(c, 'a seated customer remains after serving');
  a.sp.near(c[5] + 0.5, c[6], out);
  assert.equal(out[0]?.kind, 'talk'); out[0].run(); assert.ok(a.N.opened, 'talk opens the citizen drawer');
  a.sp.dispose(); assert.equal(a.N.guests.length, 0); assert.equal(a.N.guestOnly, false);
}
// 3. 새벽 3시 식당은 비고, 카페 손님 나이대는 젊다
{
  assert.equal(open('food', 3).sp.info().seated, 0, 'restaurant empty at 3 am');
  let sum = 0, n = 0; for (let i = 0; i < 6; i++) for (const r of open('cafe', 14).sp.info().list) if (r[2] === 'cust') { sum += r[1]; n++; }
  assert.ok(n && sum / n < 48, `cafe customers skew young (${(sum / n).toFixed(1)})`);
}

// 같은 의자를 예약한 손님과 겹치지 않는다. 서빙과 결제 사이에 일어서도 받은 자리만 남긴다.
{
  const shop = { x: -2275.8, z: 9387.7 }, G = { life: { state: {} }, manifest: { worldId: 'a' } };
  const N = Object.assign(mkN(), { life: { n: citizens[0] } });
  const visit = (opt = {}) => open('food', 3, '진우리참치', { G, N, shop, ...opt });
  const first = visit(), s = first.room.seats[0], p = first.sp;
  assert.equal(p.sit(...s), true);
  assert.ok(p.taken(...s)); assert.equal(p.sit(...s), false);
  const cold = p.ticket();
  cold('paid'); p.stand();
  assert.equal(p.taken(...s), false);
  assert.ok(p.sit(...s)); cold('served');
  assert.equal(G.life.state.dining, undefined, 'left before service, sitting back down is a new visit');
  const tab = p.ticket();
  tab('served'); p.stand(); p.dispose();
  assert.equal(G.life.state.dining, undefined, 'unpaid');
  tab('paid');
  G.life.state = JSON.parse(JSON.stringify(G.life.state));
  const repeat = visit();
  assert.equal(repeat.sp.welcome(), J.t.oldSeatLeft);
  assert.equal(repeat.sp.seatLabel(s[0], s[1]), J.t.sitAgain);
  assert.ok(repeat.sp.sit(...s)); assert.ok(!repeat.sp.welcome());
  repeat.sp.dispose();
  for (const opt of [{ shop: { ...shop, x: -2222.9 } }, { N: { ...N, life: { n: citizens[1] } } }, { G: { ...G, manifest: { worldId: 'b' } } }]) {
    const other = visit(opt); assert.ok(!other.sp.welcome(), 'another branch, player, or world'); other.sp.dispose();
  }
  // 점심에 세 명씩 와도 폰의 착석 손님은 여덟 명 이하. 이미 들어온 일행의 자리는 누를 수 없다.
  const busy = visit({ low: true, J: { ...J, crowd: { food: [[0, 24, .95]], party: { food: [0, 0, 1] } } } });
  assert.equal(busy.sp.info().seated, 8);
  assert.ok(!busy.sp.taken(...s), 'other tables were available at opening');
  const used = busy.room.seats.find(a => busy.sp.taken(...a));
  assert.equal(busy.sp.sit(...used), false);
  busy.sp.dispose();
}
// 4. 연결: city-interact가 real 모드와 손님 메시를 실내 그리기에 넣는다
{
  const src = fs.readFileSync(new URL('../public/interact/city-interact.js', import.meta.url), 'utf8');
  assert.match(src, /orderSeat\(/); assert.match(src, /T\.exitPay/); assert.match(src, /tabShort/);
  assert.match(src, /shopPeople\(/); assert.match(src, /rs\.add\(m\)/); assert.match(src, /people\?\.taken/);
  assert.match(fs.readFileSync(new URL('../public/npc/npc.js', import.meta.url), 'utf8'), /guestOnly \|\|/);
}

// Search with the same player clearance as the indoor movement controller.
// Check the actual approach to each display, including both split islands.
function bakeryRoute(room) {
  const seen = new Set(), q = [[0, Math.round((room.door[1] - .8)*10)]];
  for (let i=0; i<q.length; i++) {
    const [u,v] = q[i], key = u*1000+v;
    if (seen.has(key)) continue;
    const x=u/10, z=v/10;
    if (Math.abs(x)>room.W/2-.35 || Math.abs(z)>room.D/2-.35 ||
        room.solid.some(([a,b,c,d]) => x>a-.3 && x<c+.3 && z>b-.3 && z<d+.3)) continue;
    seen.add(key);
    q.push([u-1,v],[u+1,v],[u,v-1],[u,v+1]);
  }
  assert.deepEqual([...new Set(room.spots.map(s=>s[4]))].sort(), J.shelf.bakery.map((_,i)=>i));
  for (const [x,z] of [room.door,room.counter,...room.spots]) {
    assert.ok(seen.has(Math.round(x*10)*1000+Math.round(z*10)), 'unreachable bakery fixture '+[x,z]);
  }
  const goods=room.group.children.find(o=>o.isMesh && o.geometry.attributes.color && !o.isInstancedMesh);
  assert.ok(goods?.geometry.index && goods.layers.isEnabled(LAYER));
  assert.ok(goods.geometry.attributes.position.array.every(Number.isFinite));
  const triangles=room.group.children.reduce((n,o)=>n+(o.isMesh?o.geometry.index.count/3*(o.isInstancedMesh?o.count:1):0),0);
  return triangles;
}

// Storefront coordinates, not the visitor's position or device, select the fit-out.
for (const sk of ['food','cafe','conv','meat','bakery']) {
  const kind = J.rooms[sk], build = (x, low) => buildInterior(THREE, kind, '단골집', J.menu[kind], sk,
    { shop: { x, z: 125 }, real: true, low });
  const layouts = new Set();
  for (let x = 0; x < 24; x++) {
    const a = build(x, true), b = build(x, false);
    assert.deepEqual(a.seats, b.seats);
    assert.deepEqual(a.solid, b.solid);
    assert.equal(a.group.children.filter(o => o.isMesh).length, { cafe: 6, conv: 4, rest: 8, bakery: 6 }[kind]);
    if (sk==='bakery') {
      assert.deepEqual(a.spots,b.spots);
      assert.deepEqual(a.counter,b.counter);
      const mobile=bakeryRoute(a), desktop=bakeryRoute(b);
      assert.ok(mobile < 10500 && desktop < 19000 && mobile < desktop, [mobile,desktop].join('/'));
    }
    layouts.add(JSON.stringify(a.solid));
    for (const [px, pz] of [a.door, a.counter, ...a.seats]) {
      assert.ok(!a.solid.some(([l,t,r,d]) => px > l && px < r && pz > t && pz < d), sk+' blocked interaction');
    }
    a.dispose(); b.dispose();
  }
  assert.equal(layouts.size, 3, sk+' distinct furniture layouts');
}
console.log('shop-people ok');
