// 제설: 눈이 오거나 실황으로 눈이 쌓이면(weather.snowCover 0.3) 지방 도시 시청 주황 트럭(sweeper 칸)이 아무 시각에나 큰길을 돌고,
// 솔 대신 앞에 제설 날을 단다, 속도 PLOW_V (public/traffic-ext/night-services.js snowDuty, 추정)
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createNightServices, snowDuty, PLOW_V, PLOW_COVER, SV } from '../public/traffic-ext/night-services.js';

assert.equal(snowDuty({ mode: 'snow' }), true);
assert.equal(snowDuty({ mode: 'clear', snowCover: PLOW_COVER }), true, 'lying snow after it stops');
assert.equal(snowDuty({ mode: 'clear', snowCover: .1 }), false);
assert.equal(snowDuty({ mode: 'rain' }), false); assert.equal(snowDuty(null), false);
assert.ok(PLOW_V > SV * 2 && PLOW_V < 12);

const scene = new THREE.Scene(), NS = createNightServices({ THREE, scene });
const edge = { c: 1, L: 200 }, ag = { kind: 'sweeper', active: true, edge, slot: 1, len: 8, wid: 2.4, motion: new Float64Array([0, 5, 0, 0, 10, 0, 20, 1, 0]) };
const ctx = { agents: [ag], edgesNear: () => [], unseen: () => true, place: () => false };
const G = globalThis.__game = { weather: { mode: 'clear', snowCover: 0 } };
// 맑은 한낮: 쓸기 차도, 날도 없음
NS.update(.1, 100, 0, 0, 12, ctx);
assert.equal(NS.on('sweep'), false);
// 한낮에 눈: 제설 차가 나오고 앞에 날 하나, 큰길 속도 PLOW_V
G.weather = { mode: 'snow', snowCover: 0 };
NS.update(.1, 101, 0, 0, 12, ctx);
assert.equal(NS.on('sweep'), true); assert.equal(NS.stats.plows, 1);
const bl = scene.getObjectByName('regional-plough-blades');
assert.ok(bl && bl.visible && bl.count === 1, 'one blade');
{ const br = scene.getObjectByName('regional-sweeper-brushes'); assert.ok(!br || (br.count === 0 && !br.visible), 'no brushes while ploughing'); }
const p = new THREE.Vector3(), M = new THREE.Matrix4(); bl.getMatrixAt(0, M); p.setFromMatrixPosition(M);
assert.ok(Math.abs(p.x - (10 + 4.5)) < 1e-6 && Math.abs(p.z - 20) < 1e-6, 'blade in front of the truck');
ag.ns ||= { kind: 'sweeper', gd: 30, t: 0 };
assert.equal(NS.speed(ag, edge, 50, 15, .1, 101), PLOW_V);
// 눈 그친 뒤 쌓인 눈(실황): 그대로 제설
G.weather = { mode: 'clear', snowCover: .6 }; NS.update(.1, 102, 0, 0, 15, ctx); assert.equal(NS.on('sweep'), true);
// 눈이 녹으면: 새벽 쓸기 시간에는 솔, 날은 숨김, 속도 SV
G.weather = { mode: 'clear', snowCover: 0 }; NS.update(.1, 103, 0, 0, 5, ctx);
assert.equal(NS.on('sweep'), true); assert.equal(NS.stats.plows, 0); assert.equal(bl.visible, false);
assert.ok(scene.getObjectByName('regional-sweeper-brushes').visible);
assert.equal(NS.speed(ag, edge, 50, 15, .1, 103), SV);
NS.dispose(); assert.equal(scene.children.length, 0);
delete globalThis.__game;
console.log('snow-plough OK');
