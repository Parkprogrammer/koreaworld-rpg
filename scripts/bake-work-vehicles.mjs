#!/usr/bin/env node
// 농촌, 항만 장비의 가까운 모양 public/models/work-vehicles.fmb와, 멀리서 쓰는 같은 모양의 가벼운 판 work-vehicles-far.fmb (public/traffic-ext/work-models.js가 받는다).
// 모양: scripts/lib/fleet-bake/work.js. 농가 1톤 트럭은 길거리 화물차(truck_1t open)와 같은 모델이다. 형식은 fleet-pack과 같은 FMB1.
import fs from 'node:fs';
import zlib from 'node:zlib';
import { createPacker } from './lib/fleet-bake/packer.js';
import * as THREE from 'three';
import * as Work from './lib/fleet-bake/work.js';
import { lightTruck } from './lib/fleet-bake/light-truck.js';
import { setFleetSpecs } from '../src/fleet/specs.js';
setFleetSpecs(JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8')).fleetSpecs);
const FM = await import('./lib/fleet-bake/models.js'), near = createPacker(), far = createPacker(), N = {}, F = {};
N.truck = near.addGeo(FM.parkedGeometry('truck_1t', 'open'));
{ // 먼 화물차: 문짝까지 한 덩어리로 성기게
  const all = { p: [], n: [], c: [] }, g = new THREE.Group(), parts = [];
  lightTruck(g, 'open', () => [], FM.specs.truck_1t, { part(_, name, s) { parts.push(s); return { userData: {} }; } });
  for (const s of parts.map(s => Object.assign(new s.constructor(), s).cull(parts))) { const a = s.geometry({ far: true }).attributes; all.p.push(...a.position.array); all.n.push(...a.normal.array); all.c.push(...a.color.array); }
  const m = new THREE.BufferGeometry(); for (const [k, v] of [['position', all.p], ['normal', all.n], ['color', all.c]]) m.setAttribute(k, new THREE.Float32BufferAttribute(v, 3)); F.truck = far.addGeo(m);
}
for (const k of ['tractor', 'straddle', 'yardTruck', 'forklift']) { const s = Work[k]().cull(); N[k] = near.addGeo(s.geometry()); F[k] = far.addGeo(s.geometry({ far: true })); }
for (const [file, packer, models] of [['work-vehicles', near, N], ['work-vehicles-far', far, F]]) {
  const bin = packer.serialize(models), meta = JSON.parse(bin.subarray(8, 8 + bin.readUInt32LE(4))); fs.writeFileSync(`public/models/${file}.fmb`, bin);
  console.log(`public/models/${file}.fmb: ${(bin.length / 1024).toFixed(0)} KB (${(zlib.gzipSync(bin).length / 1024).toFixed(0)} KB gz)`, Object.entries(models).map(([k, i]) => `${k} ${meta.geos[i][1] / 3}`).join(', '));
}
