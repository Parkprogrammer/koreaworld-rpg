// 번들 밖 모듈(public/app-ext/fleet.js가 부름)
// 직접 모는 차의 세 형상. 거리 차량과 같은 기준이다(src/traffic/index.js): 중화질 이상은 25 m 안에서 디테일, 60 m 안에서 일반, 그 밖은 멀리.
// 저화질은 가까이도 일반을 쓴다. 가벼운 형상은 처음 필요할 때 그 차 것만 받고, 받기 전에는 디테일 형상으로 보인다.
import { wheelRig } from './fleet-wheels.js';

/** 0 디테일, 1 일반, 2 멀리. d는 카메라까지 거리(m), zoom은 시야각 60도에서 1 */
export const lightLevel = (d, low, zoom = 1) => (d > 60 * zoom ? 2 : low || d > 25 * zoom ? 1 : 0);

const PARTS = /^(body|door-\d|windscreen|glass|bus-door-\d-(-1|1)|shuttle-interior|soft-top|ambulance-kit|(patrol|em)-(red|blue))$/;

export function carLevels(THREE, model, load) {
  const meshes = [], none = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3));
  const near = wheelRig(model), own = [];
  model.traverse(o => { if (o.isMesh) meshes.push({ o, geo: [o.geometry] }); });
  let level = 0, state = load ? 0 : 3, rig, dead = false;
  const body = model.getObjectByName('body');
  if (near && body) own.push(body.geometry);
  const show = n => {
    if (n === level) return;
    level = n;
    for (const { o, geo } of meshes) o.geometry = geo[n];
  };
  return {
    get level() { return level; },
    move(travel, steer) { [near, rig][level]?.(travel, steer); },
    want(n) {
      if (state === 2 || !n) return show(state === 2 ? n : 0);
      if (state) return;
      state = 1;
      load().then(([std, far]) => {
        if (dead) return;
        rig = wheelRig(std);
        if (rig) own.push(std.getObjectByName('body').geometry);
        for (const { o, geo } of meshes) {
          const at = root => PARTS.test(o.name) && root.getObjectByName(o.name)?.geometry;
          geo.push(at(std) || geo[0], at(far) || none); // 순찰차 글자판, 추진 장치 같은 나머지는 일반까지 그대로, 멀리에서는 뺀다
        }
        state = 2;
      }, () => { state = 3; }); // 못 받으면 디테일 형상을 계속 쓴다
    },
    // 바퀴를 돌리려고 복제한 형상만 버린다. 나머지는 다음에 같은 차를 탈 때 다시 쓴다.
    dispose() { dead = true; show(0); for (const g of own) g.dispose(); },
  };
}
