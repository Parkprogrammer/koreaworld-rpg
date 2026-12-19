// 경찰 헬기 추적 (수배 ★ traffic-meta wanted.heli 이상, src/traffic/index.js가 불러 매 프레임 update를 부른다).
// 기체는 운전할 수 있는 헬기와 같은 저폴리 모형(public/app-ext/fleet-aircraft.js createHeli, 8인승 쌍발 경량 헬기 급)을 복제해 경찰 도색만 바꾼다.
//   도색(흰 동체, 파란 지붕과 띠)은 경찰청 항공대 헬기를 본뜬 추정이다.
// 높이 wanted.heliAlt m(지상 기준), 반지름 wanted.heliOrbit m로 플레이어 둘레를 천천히 돌며, 최고 wanted.heliSpeed m/s(약 220 km/h)로 따라온다.
// 밤에는 탐조등 빛줄기와 땅 위 빛 원(가산 혼합 두 장, 조명 추가 없음)을 플레이어에게 비춘다.
// 플레이어가 터널, 고가나 다리 아래에 있거나 수평으로 heliLose m 넘게 떨어지면 보지 못한다(시야 판정은 단순화: 건물에 가리는 것은 보지 않음).

const LIVERY = [[0x1e3a5f, 0xf2f4f7], [0xf59e0b, 0x1d4fa8], [0xeef1f6, 0x1d4fa8]];

export function createPoliceHeli({ THREE, scene, heightAt, spec = {}, lowSpec = false }) {
  const ALT = spec.heliAlt ?? 120, ORB = spec.heliOrbit ?? 75, VMAX = spec.heliSpeed ?? 62, LOSE = spec.heliLose ?? 340;
  const { sin, cos, atan2, hypot, min, max, abs, random, PI } = Math;
  const root = new THREE.Group();
  root.name = 'police-heli'; root.visible = false;
  const own = [];
  let model = null, rotorM = null, rotorT = null, beam = null, spot = null, asked = false;
  let on = false, x = 0, y = 0, z = 0, vx = 0, vz = 0, vy = 0, yaw = 0, pitch = 0, roll = 0, orb = random() * PI * 2, lpx = NaN, lpz = NaN, pvx = 0, pvz = 0;
  const col = new THREE.Color();

  // 운전용 헬기 모형을 받아 경찰 도색으로 바꾼다(정점 색만, 같은 재질)
  function load() {
    asked = true;
    const g = globalThis.__game;
    Promise.resolve(g?.ensureFleet?.()).then(f => f?.model?.('heli')).then(m => {
      if (!m || model) return;
      m.traverse(o => {
        if (!o.isMesh) return;
        const geo = o.geometry.clone(), c = geo.attributes.color;
        if (c) for (let i = 0; i < c.count; i++) {
          col.setRGB(c.getX(i), c.getY(i), c.getZ(i));
          for (const [a, b] of LIVERY) if (near(col, a)) { col.setHex(b); c.setXYZ(i, col.r, col.g, col.b); break; }
        }
        o.geometry = geo; own.push(geo); o.castShadow = !lowSpec;
      });
      rotorM = m.children[1] || null; rotorT = m.children[2] || null;
      model = m; root.add(m);
    }).catch(() => {});
  }
  const _c = new THREE.Color();
  const near = (c, hex) => { _c.setHex(hex); return abs(c.r - _c.r) + abs(c.g - _c.g) + abs(c.b - _c.b) < 0.03; };

  function lights() {
    const bm = new THREE.MeshBasicMaterial({ color: 0xfff4d6, transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: true });
    const bg = new THREE.CylinderGeometry(0, 1, 1, 18, 1, true).translate(0, -0.5, 0);
    beam = new THREE.Mesh(bg, bm); beam.frustumCulled = false; beam.renderOrder = 3;
    const sm = new THREE.MeshBasicMaterial({ color: 0xfff1cf, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
    const sg = new THREE.CircleGeometry(1, 28).rotateX(-PI / 2);
    spot = new THREE.Mesh(sg, sm); spot.renderOrder = 3;
    own.push(bg, bm, sg, sm);
    scene.add(beam, spot);
  }

  const _q = new THREE.Quaternion(), _d = new THREE.Vector3(), _dn = new THREE.Vector3(0, -1, 0);
  // 반환: 헬기가 지금 플레이어를 보고 있는가
  function update(dt, px, py, pz, want, night, hidden) {
    if (!dt) return false;
    if (want && !on) {
      on = true;
      if (!root.visible) {
        // 멀리(약 800 m) 하늘에서 들어온다
        const a = random() * PI * 2;
        x = px + sin(a) * 800; z = pz + cos(a) * 800; y = heightAt(px, pz) + ALT + 40; vx = vz = vy = 0;
        root.visible = true; if (!root.parent) scene.add(root);
      }
      if (!asked) load();
    } else if (!want) on = false;
    if (!root.visible) return false;
    // 플레이어 속도(앞질러 겨냥)
    if (lpx === lpx) { const k = min(1, dt * 2); pvx += ((px - lpx) / dt - pvx) * k; pvz += ((pz - lpz) / dt - pvz) * k; }
    lpx = px; lpz = pz;
    let tx, tz, ty;
    if (on) {
      orb += dt * 0.12;
      const lead = min(2.5, 120 / max(1, hypot(pvx, pvz)));
      tx = px + pvx * lead + sin(orb) * ORB; tz = pz + pvz * lead + cos(orb) * ORB;
      ty = max(heightAt(px, pz), py) + ALT;
    } else {
      // 수배가 내려가면 멀리 떠난다
      const a = atan2(x - px, z - pz);
      tx = x + sin(a) * 400; tz = z + cos(a) * 400; ty = y + 30;
      if (hypot(x - px, z - pz) > 1400) { root.visible = false; if (beam) beam.visible = spot.visible = false; return false; }
    }
    ty = max(ty, heightAt(x, z) + 60);
    // 원하는 속도로 가속 한도(약 6 m/s², 추정) 안에서 맞춘다
    let dvx = (tx - x) * 0.5, dvz = (tz - z) * 0.5;
    const dv = hypot(dvx, dvz), cap = on ? VMAX : VMAX * 0.7;
    if (dv > cap) { dvx *= cap / dv; dvz *= cap / dv; }
    const ax = dvx - vx, az = dvz - vz, aa = hypot(ax, az), lim = 6 * dt;
    const s = aa > lim ? lim / aa : 1;
    vx += ax * s; vz += az * s; vy += ((ty - y) * 0.4 - vy) * min(1, dt * 1.5);
    x += vx * dt; z += vz * dt; y += vy * dt;
    const sp = hypot(vx, vz);
    // 빠르면 진행 방향, 느리면 플레이어 쪽을 본다. 앞으로 갈수록 기수를 숙이고 돌 때 기운다
    const want2 = sp > 12 ? atan2(vx, vz) : atan2(px - x, pz - z);
    let dy = want2 - yaw; dy -= Math.round(dy / (PI * 2)) * PI * 2;
    yaw += dy * min(1, dt * 1.2);
    const fw = vx * sin(yaw) + vz * cos(yaw), lat = (ax * cos(yaw) - az * sin(yaw)) / max(dt, 1e-3);
    pitch += (min(0.28, max(-0.2, fw / VMAX * 0.26)) - pitch) * min(1, dt * 2);
    roll += (min(0.35, max(-0.35, -lat * 0.04)) - roll) * min(1, dt * 2);
    root.position.set(x, y, z);
    // 모형의 앞은 +z(fleet-aircraft 로프트 앞 z 2.62)
    root.rotation.set(0, 0, 0); root.rotateY(yaw); root.rotateX(pitch); root.rotateZ(roll);
    if (rotorM) rotorM.rotation.y += 26 * dt;
    if (rotorT) rotorT.rotation.x += 34 * dt;
    const hd = hypot(px - x, pz - z), sees = on && !hidden && hd < LOSE;
    // 밤 탐조등
    const lit = sees && night > 0.35;
    if (lit && !beam) lights();
    if (beam) {
      beam.visible = spot.visible = lit;
      if (lit) {
        const gy = max(heightAt(px, pz), py - 1) + 0.12;
        _d.set(px - x, gy - (y - 1.2), pz - z);
        const L = _d.length(), r = 3.5 + L * 0.045;
        beam.position.set(x, y - 1.2, z); beam.quaternion.copy(_q.setFromUnitVectors(_dn, _d.normalize())); beam.scale.set(r, L, r);
        spot.position.set(px, gy, pz); spot.scale.setScalar(r * 1.05);
      }
    }
    return sees;
  }

  return {
    update,
    get active() { return root.visible; },
    get pos() { return root.visible ? { x, y, z } : null; },
    dispose() {
      root.removeFromParent(); beam?.removeFromParent(); spot?.removeFromParent();
      for (const o of own) o.dispose?.();
      own.length = 0; model = null;
    },
  };
}
