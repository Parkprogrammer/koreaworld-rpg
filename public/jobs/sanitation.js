// The player drives the fleet truck. Only its exterior is borrowed from traffic.
// Both crews claim the same curb registry, so a bag can only be paid out once.
import { single } from '../traffic-ext/tow-kit.js';
import { buildDepot, depotFor } from './refuse-depot.js';
import { loader, TRUCK_CAPACITY } from '../traffic-ext/collection.js';
import { works } from './wear.js';
import { worth, SEC } from './pay.js';

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const near = (a, b, r) => distance(a, b) <= r && Math.abs(a.y - b.y) < 1.2;
const size = { w: .49, h: .42, d: .45, bag: true };
const counts = ['야간 수거 · 0/3', '야간 수거 · 1/3', '야간 수거 · 2/3'];
const patrol = '밤에 수거차로 골목을 돌아보세요';

function truck(T, fleet, agent, source) {
  const root = new T.Group();
  root.rotation.y = Math.PI;
  fleet.root.add(root);
  const body = agent && single(T, root, agent.im, agent.slot, 'my-garbage-truck', false);
  const hopper = loader(T, root, source);
  const child = () => fleet.root.children.find(o => o.userData.fleetId || o.userData.ph);
  let wheel = 0;
  return {
    draw(car, dt, cargo, lift, first, dump) {
      const model = child();
      root.visible = !first;
      if (body) {
        if (model) model.visible = first;
        wheel = (wheel + (car.speed || 0) * dt / (2 * Math.PI * (agent.im.wR || .45)) + 10) % 1;
        body.light((car.braking ? 4 : 0) + (Math.floor(wheel * 64) + .5) / 64);
      }
      hopper.draw(cargo, lift, null, dump);
    },
    dispose() {
      const model = child();
      if (model && body) model.visible = true;
      body?.dispose(); hopper.dispose(); root.removeFromParent();
    }
  };
}

export function create({ THREE: T, scene, st, agents }, D) {
  const g = globalThis.__game, car = st.car, cargo = [];
  const mine = () => g.fleet?.currentId === 'truck_1t' && !car.wrecked;
  const rear = () => ({ x: car.pos.x + Math.sin(car.yaw) * 2.65, y: car.pos.y, z: car.pos.z + Math.cos(car.yaw) * 2.65 });
  const parked = () => mine() && Math.abs(car.speed) < .2;
  const walking = () => st.mode === 'walk' && !st.seat && parked();
  let held, rig, target, last, busy = false, stopped = false, press = 0, scan = 0;
  let depot, removeDepot, unloading = 0, retry = 0;
  const full = () => cargo.length >= TRUCK_CAPACITY;
  const title = () => full() ? '쓰레기 처리장 · 3/3' : counts[cargo.length];
  const height = (x, z) => g.surfaceAt?.(x, z, g.heightAt(x, z) + .5, .2) ?? g.heightAt(x, z);
  const inBay = () => {
    if (!depot || st.mode !== 'drive' || !parked() || Math.abs(car.pos.y - height(depot.x, depot.z)) > 1.6) return false;
    const x = car.pos.x - depot.x, z = car.pos.z - depot.z;
    return Math.abs(x * depot.dx + z * depot.dz) <= 2.2 &&
      Math.abs(x * depot.dz - z * depot.dx) <= Math.max(2, depot.w / 2 - .6);
  };
  function empty() {
    if (!stopped && full() && !unloading && inBay()) unloading = .001;
  }
  function deliver(dt) {
    if (!depot && (retry -= dt) <= 0) {
      depot = depotFor(g, car.pos);
      retry = 2;
    }
    if (!depot) return show('처리장을 찾으려면 큰길로 이동하세요');
    if (unloading) {
      if (!inBay()) unloading = 0;
      else if ((unloading += dt / 2.4) >= 1) {
        cargo.length = 0;
        unloading = scan = retry = 0;
        last = target = null;
        D.say('수거차를 비웠어요. 다시 수거하러 가세요');
        return show(patrol);
      } else return show('비우는 중 · 정차 상태를 유지하세요', depot);
    }
    if (inBay()) return show('반입구에 도착했어요', depot, ['empty', '수거차 비우기', empty]);
    if (st.mode !== 'drive') return show('가득 찼어요. 수거차에 타세요', car.pos);
    show(distance(car.pos, depot) < 12 ? '처리장 반입구 중앙에 정차하세요' : '처리장까지 수거차를 운전하세요', depot);
  }
  function finish(item, loaded) {
    if (held !== item) return;
    held = null;
    if (g.loose.load === item.mesh) g.loose.letGo();
    item.mesh.removeFromParent(); item.mesh.dispose();
    item.curb.release(item.bag, loaded);
    if (loaded) {
      cargo.push(item.bag);
      press = 1;
      D.done({ base: worth('sanitation', SEC.sanitation()), xp: 70, text: '쓰레기봉투 적재 완료' });
    }
    last = target = null;
  }
  const free = () => g.loose && !g.loose.busy && !g.loose.load && !g.loose.held;
  const canPick = b => walking() && free() && near(st.pos, b, 1.65) && near(car.pos, b, 16);
  async function pick() {
    const curb = scene.userData.curbBags, bag = target;
    if (busy || stopped || full() || held || !bag || bag.player || !canPick(bag) || !curb?.take(bag)) return;
    busy = true;
    const source = curb.bagSource(), mesh = new T.InstancedMesh(source.geometry, source.material, 1);
    mesh.setColorAt(0, bag.color);
    mesh.setMatrixAt(0, new T.Matrix4().makeTranslation(0, -size.h / 2, 0).scale(new T.Vector3(bag.s, bag.sy, bag.s)));
    mesh.position.set(bag.x, bag.y + size.h / 2, bag.z); scene.add(mesh);
    const item = held = { bag, mesh, curb };
    try {
      await g.loose.lift(mesh, size);
    } finally {
      busy = false;
      if (stopped || !walking() || g.loose.load !== mesh) finish(item, false);
      if (stopped && g.loose.load === mesh) g.loose.letGo();
    }
  }
  const canLoad = () => walking() && near(st.pos, rear(), 1.85);
  async function load() {
    if (stopped || busy || full() || !held || !canLoad() || g.loose.busy || g.loose.load !== held.mesh) return;
    const item = held, at = rear();
    busy = true;
    try {
      await g.loose.put({ ...at, y: at.y + .98 }, car.yaw);
      if (!stopped && canLoad() && item.curb.held.has(item.bag.id) && !g.loose.load) finish(item, true);
    } finally {
      busy = false;
      if (held === item) finish(item, false);
    }
  }
  function show(line, at, action) {
    if (line === last) { if (at) D.move(at.x, at.z); return; }
    last = line;
    D.show({ name: title(), line, x: at?.x, z: at?.z, acts: action ? [action] : [] });
  }
  function step(dt) {
    if (stopped) return;
    if (busy) return show('봉투를 옮기는 중');
    const curb = scene.userData.curbBags;
    if (held && (!walking() || held.curb !== curb || !curb.held.has(held.bag.id) || g.loose.load !== held.mesh)) finish(held, false);
    if (unloading && !mine()) unloading = 0;
    if (!mine()) return show('수거차가 없어요. 퇴근 후 다시 출근하세요');
    if (full()) return deliver(dt);
    if (held) return canLoad() ? show('뒤쪽 적재대에 실으세요', rear(), ['load', '수거차에 싣기', load])
      : show('봉투를 들고 수거차 뒤로 가세요', rear());
    if (!curb) return show(patrol);
    const p = D.me();
    scan -= dt;
    if (scan <= 0 || (target && curb.available.get(target.id) !== target)) {
      scan = .45;
      let best = Infinity;
      target = null;
      for (const b of curb.available.values()) {
        if (b.player || Math.abs(b.y - p.y) > 5) continue;
        const d = distance(p, b);
        if (d < best) { best = d; target = b; }
      }
    }
    if (!target) return show(patrol);
    if (!near(car.pos, target, 16)) return show('수거차를 몰고 배출 장소로 가세요', target);
    if (!walking()) return show('수거차를 세우고 내리세요', target);
    if (!free()) return show('먼저 양손을 비우세요', target);
    if (!canPick(target)) return show('길가의 봉투로 걸어가세요', target);
    show('봉투를 집어 수거차로 가져가세요', target, ['pick', '봉투 집기', pick]);
  }
  return {
    wear: works({ cloth: '#145446', vest: '#b4de49', gloves: '#e6e2cf', boots: true }),
    rest: () => ({ name: title(), line: patrol }), step,
    frame(dt) {
      if (depot) {
        const d = distance(D.me(), depot);
        if (!removeDepot && d < 110) removeDepot = buildDepot(T, scene, depot, height, g.streamer.collider.extra);
        if (d > 145 && removeDepot) { removeDepot(); removeDepot = null; }
        if (!full() && d > 145) depot = null;
      }
      const curb = scene.userData.curbBags;
      if (!mine() || !curb || !g.fleet.root) { rig?.dispose(); rig = null; return; }
      rig ??= truck(T, g.fleet, agents.find(a => a.kind === 'garbage' && a.im?.sigA), curb.bagSource());
      press = Math.max(0, press - dt);
      rig.draw(car, dt, cargo, Math.sin(Math.PI * (unloading || press)), !!g.cj?.fp, unloading);
    },
    stop() { stopped = true; removeDepot?.(); if (held) finish(held, false); rig?.dispose(); }
  };
}
