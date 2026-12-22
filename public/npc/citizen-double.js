// 거리 시민과 같은 아바타 한 벌 (번들 밖 모듈). 차에서 내려 뛰어 쫓는 경찰관(traffic-ext/police-foot.js)이 쓴다.
// 끌려 나온 운전자와 검문 경찰관(carjack/carjack.js loadCitizen)과 같은 규칙: 이름(uuid)으로 얼굴과 체형을 고르고, 근무복이면
//   윗옷과 아래옷 색만 바꾼다. 모양과 재질은 아바타 관리자가 거리 시민과 함께 쓰므로 dispose()는 이 사람 몫만 놓는다.
export const POLICE_TOP = '#283e60', POLICE_BOTTOM = '#222c3d';

// n.o(THREE.Group)에 아바타를 붙인다. 다 되면 n.d(step, dispose), n.foot, n.height, n.head가 생기고, 못 받으면 n.failed.
// wear: { arch, colors, acc } 체형과 옷 종류, 옷 색과 모자 같은 소지품만 정한다(북쪽 자전거를 탄 사람, app-ext/north-cycles.js).
export function loadCitizen(n, uuid, uniform, wear) {
  async function load() {
    const game = globalThis.__game || {};
    const [mgr, look] = await Promise.all([game.avatar?.makeDouble ? game.avatar : game.ensureAvatar?.(), import('../avatar/look.js')]);
    if (n.closed) return;
    if (!mgr?.makeDouble) { n.failed = true; return; }
    const seed = look.hashOf(uuid), age = 21 + seed % 42;
    const arch = wear?.arch || 'kr-' + (uniform || age >= 34 ? 'office' : 'youth') + (seed & 256 ? '-f' : '-m');
    const profile = look.archAvatar({ uuid, age }, arch, { ht: (seed >>> 10) % 3 - 1 });
    if (uniform) Object.assign(profile.colors, { top: uniform, bottom: POLICE_BOTTOM });
    if (wear) { Object.assign(profile.colors, wear.colors); if (wear.acc) profile.acc = { ...profile.acc, ...wear.acc }; }
    const d = await mgr.makeDouble(profile);
    if (n.closed) { d?.dispose(); return; }
    if (!d) { n.failed = true; return; }
    n.d = d;
    n.foot = d.obj.position.y;
    n.height = look.baseHeight(profile.body) * look.heightScale(profile);
    n.head = d.obj.getObjectByName('Head');
    n.o.add(d.obj);
  }
  return load().catch(() => {
    // 부품 하나를 못 받아도 한 번 더 받아 보고, 그래도 안 되면 부르는 쪽이 대신할 몸을 쓴다.
    if (!n.closed) return load().catch(() => { n.failed = true; });
  });
}

export function releaseCitizen(n) {
  if (!n || n.closed) return;
  n.closed = true;
  n.o?.removeFromParent();
  n.d?.dispose();
  n.d = null;
}
