// Controlled synthetic geometry on both graph builders. Coordinates are
// projected world metres, dimensions and phases are test fixtures.
import assert from 'node:assert/strict';
import { buildRoadGraph, signalPhaseState } from '../src/traffic/index.js';
import { hdTraffic } from '../public/traffic-ext/hd-traffic.js';

function junction(x,z,regional) {
  const graph = buildRoadGraph([
    [2,12,x-100,z,x,z,x+100,z],
    [2,12,x,z-100,x,z,x,z+100]
  ],[],[],'00',undefined,regional ? {arms:1} : undefined);
  if (regional) for (const e of graph.edges) e.kr = 1;
  return graph;
}
const estimate = e => e.sr ??= 13;
const close = (a,b) => assert.ok(Math.abs(a-b)<1e-6, [a,b].join(' vs '));
const sample = (x,z) => ({
  links:[
    [x-87,z+3,x-74,z+3,1,20], [x-33,z+3,x-15,z+3,1,0],
    [x+29,z-3,x+14,z-3,1,0],
  ],
  stops:[
    [x-17,z+.5,x-17,z+6],
    [x+19,z+1,x+19,z+6], // wrong side for the westbound approach
    [x-12,z+3,x-6,z+3], // parallel to the carriageway
  ],
  crossings:[[x-9,z,1,0,6,2],[x+12,z,-1,0,6,2]],
  bumps:[[x-52,z+3,1,0,2.5,1.5]],
  signals:[[x+15,z+6,1],[x+15,z+6,1],[x-12,z-5,11]]
});
for (const [x,z,regional] of [[0,0,false],[175000,267000,true]]) {
  const g = junction(x,z,regional), L = g.lights[0], heads = structuredClone(L[5]);
  const forward = g.edges.find(e => e.el === 0 && e.dx1 === 1);
  const back = g.edges.find(e => e.el === 0 && e.dx1 === -1);
  const reverse = g.edges.find(e => e.v === forward.u);
  const transverse = g.edges.find(e => e.el === 0 && e.dz1 === 1);
  const phase = t => ({...signalPhaseState(L,t,forward.ea)});
  const before = [phase(0),phase(24)];
  let requests = 0, redraws = 0;
  const hd = hdTraffic(g,estimate,() => redraws++,async (u,v,r) => {
    requests++;
    assert.equal(r,500);
    if (u === x && v === z) return sample(x,z);
    throw new Error('offline');
  });
  await hd.update(x,z,0);
  close(forward.sr,17.4);
  close(back.sr,15); // crossing near edge + 1 m
  assert.ok(back.hd && !transverse.hd);
  assert.equal(g.lights.length,1);
  assert.deepEqual([phase(0),phase(24)],before);
  const moved = L.hd(L[5],() => true);
  assert.equal(moved.length,heads.length);
  assert.equal(moved.filter((h,i) => h !== L[5][i]).length,1);
  const pole = moved.find(h => Math.sin(h[3]) > .99);
  assert.equal(pole[0],forward.ea);
  close(pole[1],x+15.16);
  close(pole[2],z+8.35);
  assert.deepEqual(L.hd(L[5],() => false),heads);
  assert.deepEqual(L[5],heads);
  const speed = (e,s,v=15) => hd.speed({motion:[s],len:4},e,v);
  close(speed(forward,20),20/3.6);
  close(speed(reverse,80),15);
  assert.ok(speed(forward,38) < 10 && speed(forward,38) > speed(forward,48));
  close(speed(forward,48),15/3.6);
  close(speed(forward,50),15/3.6);
  close(speed(forward,48,2),2);
  close(speed(reverse,52),15);
  close(speed(forward,91),30/3.6);
  close(speed(transverse,90),15);
  // A short preceding edge must begin braking before the join.
  const prev = {L:30};
  assert.ok(hd.speed({motion:[25],len:4,nf:prev,nx:forward},prev,15) < 15);
  for (let i=0;i<100;i++) await hd.update(x+i,z,0);
  assert.equal(requests,1);
  await hd.update(x,z,1);
  assert.equal(requests,2);
  await hd.update(x+200,z,1);
  assert.equal(redraws,3);
  assert.ok(!forward.hd && !L.hd);
  close(forward.sr,13);
  close(speed(forward,48),15);
  for (let i=0;i<20;i++) await hd.update(x+200,z,1);
  assert.equal(requests,3);
  hd.dispose();
}

// A C1-only tile can place a nearby head without a new controller.
{
  const g = junction(0,0,true), L = g.lights[0];
  const hd = hdTraffic(g,estimate,() => {},async () => ({signals:[[11,5,2]]}));
  await hd.update(0,0,0);
  assert.equal(g.lights.length,1);
  assert.equal(L.hd(L[5],() => true).filter((p,i)=>p !== L[5][i]).length,1);
  assert.ok(g.edges.every(e => !e.hd));
  hd.dispose();
}

// Use the existing mid-block phase. No lights or forced red are added
// to an uncontrolled approach by a bar or crossing alone.
{
  const g = junction(0,0,false), e = g.edges[2];
  const q = [50,0,e.ea];
  e.ms = [q];
  const hd = hdTraffic(g,estimate,() => {},async () => ({
    stops:[[44,0,44,6],[79,0,79,6]], crossings:[[50,0,1,0,6,2]]
  }));
  await hd.update(0,0,0);
  assert.equal(e.el,-1);
  assert.equal(e.sr,undefined);
  assert.equal(g.lights.length,1);
  close(e.hd.mid.get(q),43.6);
  hd.dispose();
  assert.deepEqual(q,[50,0,e.ea]);
}

// Ignore stale requests after a graph rebuild, teleport or disposal. Keep
// a fork's larger setback, and never attach ground controls over a bridge.
{
  const g = junction(0,0,false), e = g.edges[0], pending = [];
  const hd = hdTraffic(g,estimate,() => {},() => new Promise(resolve => pending.push(resolve)));
  const old = hd.update(0,0,0), fresh = hd.update(0,0,1);
  pending[1]({stops:[[-22,0,-22,6]]});
  await fresh;
  pending[0](sample(0,0));
  await old;
  close(e.sr,22.4);
  const moved = hd.update(1000,1000,1);
  close(e.sr,13);
  e.forkExit = 0;
  e.sr = 25;
  const fork = hd.update(0,0,1);
  pending[3](sample(0,0));
  await fork;
  pending[2](null);
  await moved;
  close(e.sr,25);
  assert.ok(e.hd.zones.length);
  e.bridge = true;
  const bridge = hd.update(0,0,2);
  pending[4](sample(0,0));
  await bridge;
  assert.ok(!e.hd);
  e.bridge = false;
  e.c = 0;
  const viaduct = hd.update(0,0,3);
  pending[5](sample(0,0));
  await viaduct;
  assert.ok(!e.hd,'a riverside expressway must ignore controls on a street beneath it');
  e.c = 2;
  const offline = hd.update(0,0,4);
  hd.dispose();
  pending[6](sample(0,0));
  await offline;
  assert.ok(!e.hd);
}
console.log('[PASS] HD traffic approaches, signal anchors, braking, graph changes and fallback');
