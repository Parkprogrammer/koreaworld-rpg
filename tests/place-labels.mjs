import assert from 'node:assert/strict';
import { PerspectiveCamera, Scene } from 'three';
import { createZeroHitch } from '../src/zero-hitch.js';
import { buildingLabels } from '../src/place-labels.js';

const groups = buildingLabels([
  [0, 0, 80, '한빛아파트 101동'], [20, 0, 90, '한빛아파트 102동'], [40, 0, 70, '한빛아파트 103동'],
  [3000, 0, 120, '한빛아파트'], [0, 0, 85, '101'], [0, 0, 86, '시립도서관'], [0, 0, 145, '중앙타워'],
]);
assert.deepEqual(groups.map(p => p.kind), ['apartment', 'apartment', 'civic', 'building']);
assert.equal(groups[0].x, 20);
assert.equal(groups[0].h, 90);

const context = new Proxy({ measureText: t => ({ width: t.length * 14 }) }, {
  get: (o, k) => o[k] ?? (() => {}),
});
Object.assign(globalThis, {
  document: { createElement: () => ({ getContext: () => context }) },
  window: {}, innerWidth: 1280, innerHeight: 720, Path2D: class {},
});
const scene = new Scene(), regional = [];

const cam = new PerspectiveCamera(65, 1280/720, .3, 24000);
const zh = createZeroHitch({ renderer: null, scene, camera: cam });
const { labels } = zh.createPlaceLabels([{ name: '구청', x: 0, z: 500, kind: 'campus' }], () => 0, [], [], null, () => regional);
cam.position.set(0, 28, 0);
cam.updateMatrixWorld();
const station = { x: 1300, z: -2600, name: '서울역', kind: 'station' };
labels.addPlace(station);
labels.addPlace({ ...station, name: '겹친역' });
assert.equal(labels.update(cam, 10, false), 0);
assert.equal(labels.update(cam, 10, true), 1);
const sprite = scene.children.find(s => s.visible);
assert.equal(sprite.userData.name, '서울역');
assert.equal(sprite.material.depthTest, false);
const version = sprite.material.map.version;
labels.update(cam, 10, true);
assert.equal(sprite.material.map.version, version);
scene.children.push({ name: 'news-marker', visible: true, position: sprite.position, scale: { x: .2, y: .075 } });
assert.equal(labels.update(cam, 10, true), 0);
regional.push({ x: -1300, z: -2600, name: '산성', kind: 'l' });
cam.position.y = 1100;
assert.ok(labels.update(cam, 10, true) > 0);
zh.updateLabels(labels, cam, true);
assert.ok(labels.every(s => !s.visible));
console.log('Place labels OK');
