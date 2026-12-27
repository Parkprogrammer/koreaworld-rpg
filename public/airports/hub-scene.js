// Joins a big terminal to the airport around it: builds the inside when somebody comes near its doors, hides the building seen
// from outside while they are in it, and moves the walk-in bridge, cabin and aircraft to the gate that is in use.
import { buildHub } from './hub-build.js';
import { hubs as hubWalk, ground } from './hub-walk.js';
import { hubOf, upcoming, atGate } from './hub-flights.js';
import { hubUi, placeName } from './hub-ui.js';
import { hubMap } from './hub-map.js';
import { gateDisplays } from './displays.js';
import { local, point } from './layout.js';
import { UPPER } from './hubs.js';
import { timetable } from './service.js';
import { elbow, jetZ, sill } from './boarding.js';
const NEAR = 170, FAR = 900;

/** The stand of a big terminal as boarding.js knows it. Its parts follow stand.t, the frame of a gate. */
export function hubStand(T, root, field, t, cabinMesh) {
  const hub = hubOf(field, t), stand = { t: hub.gates[0], hub, d: -10, f: 1 };
  hub.deck = UPPER;
  const at = (m, x = 0, y = 0, z = 0, turn = 1) => { const g = stand.t, [wx, wz] = point(g, x, z); m.set(turn * g.u, 0, -turn * g.v, wx - root.position.x, 0, 1, 0, y, turn * g.v, 0, turn * g.u, wz - root.position.z, 0, 0, 0, 1); return m; };
  stand.moveCheckpoint = () => {}; stand.barrier = {}; stand.sleeve = { visible: false };
  stand.cabin = cabinMesh(T); stand.cabin.matrixAutoUpdate = false; stand.cabin.visible = false; root.add(stand.cabin);
  gateDisplays(T, root, stand, (_, x, z, y) => [x, y, z], field); stand.screen.matrixAutoUpdate = false; stand.screen.visible = false;
  const shell = new T.Vector3(1, 1, 1);
  stand.extend = f => { stand.f = f; const s = stand.view?.sleeve; if (s) { s.scale.copy(shell).setX(Math.max(.05, f)); } };
  stand.move = frame => {
    stand.t = frame; const g = frame, [cx, cz] = point(g, stand.d, elbow);
    // The cabin's own frame runs from the door back to the tail: z of the cabin is -across.
    stand.cabin.matrix.set(g.u, 0, g.v, cx - root.position.x, 0, 1, 0, sill, g.v, 0, -g.u, cz - root.position.z, 0, 0, 0, 1); stand.cabin.matrixWorldNeedsUpdate = true;
    at(stand.screen.matrix); stand.screen.matrixWorldNeedsUpdate = true;
    if (stand.view) { at(stand.view.walkIn.matrix); stand.view.walkIn.matrixWorldNeedsUpdate = true; stand.view.stale = true; }
    stand.rehang?.();
  };
  stand.move(stand.t);
  return stand;
}

export function hubScene(T, root, scene, field, stands, gate, collider, time, shells) {
  const ui = hubUi(), maps = hubMap(), real = () => timetable(), list = stands.filter(s => s.hub);
  const standOf = h => list.find(s => s.hub === h);
  let hidden = [], shown = null, boardT = 0, jetT = 0, last = 0;
  for (const s of list) s.rehang = () => { if (!s.place) return; const was = s.away; if (!was) collider.removeExtra([s.hull]); s.place(); if (!was) collider.addExtra([s.hull]); s.show(!was); };
  function view(h) {
    const s = standOf(h); if (s.view) return s.view;
    const v = buildHub(T, h.t, h.plan, root); v.G = ground(h.plan, v.K); s.view = v; v.boardAt = 0; s.move(s.t); s.extend(s.f); boards(h);
    const jets = root.getObjectByName('parked-airliners');
    if (jets) { v.jets = new T.InstancedMesh(jets.geometry, jets.material, h.gates.length); v.jets.name = 'hub-jets'; v.jets.frustumCulled = false; v.lift = .06 - jets.geometry.boundingBox.min.y; v.group.add(v.jets); fleet(h); }
    return v;
  }
  function drop(s) { const v = s.view; if (!v) return; s.view = null; if (v.jets) { v.jets.removeFromParent(); v.jets.dispose(); } v.dispose(); }
  /** Aircraft at the other gates: gone for the minute after their departure, and never two on one spot. */
  function fleet(h) {
    const s = standOf(h), v = s.view; if (!v?.jets) return; const now = time.now() / 1000, free = [], zero = new T.Matrix4().makeScale(0, 0, 0);
    const mine = local(h.t, ...point(s.t, s.d, jetZ)); free.push(mine);
    h.gates.forEach((g, i) => { const p = local(h.t, ...point(g, -10, jetZ)), r = atGate(h, g, now, real()), away = r.at < now, close = free.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 37); if (g === s.t || away || close) v.jets.setMatrixAt(i, zero); else { free.push(p); v.put(v.jets, i, h.plan.gates[i].f, -10, -18.5 - jetZ, v.lift); } if (g === s.t) v.bridges.setMatrixAt(i, zero); else v.put(v.bridges, i, h.plan.gates[i].f, 0, 0, 0); });
    v.jets.instanceMatrix.needsUpdate = v.bridges.instanceMatrix.needsUpdate = true; v.stale = false;
  }
  const en = () => document.documentElement?.lang === 'en';
  function boards(h) {
    const v = standOf(h).view, now = time.now() / 1000, rows = upcoming(h, now, real(), 26, 4), e = en();
    for (const r of rows) r.dest = { ...r.dest, name: placeName(r.dest, false) };
    for (const r of rows) { r.note = r.open ? e ? 'Boarding' : '탑승 중' : r.left < 200 ? e ? 'Gate opens' : '탑승 준비' : e ? 'Check-in' : '수속 중'; r.tone = r.open ? '#65f3c1' : r.left < 200 ? '#ffd267' : '#cfe3f2'; }
    v.flights(rows, l => rows.filter((r, i) => r.letter === l && r.left > 180 && rows.findIndex(o => o.number === r.number) === i));
  }
  function show(h, on) {
    const s = standOf(h); if (on) { shown = h; view(h).group.visible = true; s.view.walkIn.visible = s.screen.visible = true; hide(h); }
    else { if (s.view) { s.view.group.visible = false; s.view.walkIn.visible = false; s.view.trail([]); } s.screen.visible = false; shown = null; for (const [o, p] of hidden) p.add(o); hidden = []; for (const m of shells.get(h.t) || []) m.visible = true; }
  }
  function hide(h) { for (const m of shells.get(h.t) || []) m.visible = false; const o = h.t.id && scene.getObjectByName('lm-near-' + h.t.id); if (o?.parent) { hidden.push([o, o.parent]); o.removeFromParent(); } }
  const walker = hubWalk(field, {
    view, show, gate, time, ui, real, ready: () => gate.ready() && !standOf(walker.on)?.away,
    aim(h, frame) { const s = standOf(h); if (s.t !== frame) { s.move(frame); jetT = 0; } },
    board(h, G, st) { const s = standOf(h), f = h.gates[h.plan.gates.indexOf(G)]; if (s.t !== f) s.move(f); if (gate.ready() && !s.away) gate.board(s, st); },
  });
  const out = {
    walker, ui, view, stands: list,
    /** Floor plan for the minimap (ui/indoor-map.js), null on the bridge and in the cabin. */
    map: (st, size) => walker.on && !gate.inside ? maps.plan(walker, view(walker.on), st, size) : null,
    pass() { const J = walker.trip; if (J?.flight) ui.pass(J, walker.on.plan, time.now() / 1000); },
    walk(p, x, z, st, toast, dt) { return walker.walk(p, x, z, st, toast, dt); },
    update(pos) {
      const t = time.now(), dt = Math.min(.1, Math.max(0, t - last) / 1000); last = t;
      if (walker.on && !gate.inside && globalThis.__game?.st && (__game.st.mode !== 'walk' || !__game.st.hallEye)) { const J = __game.st.airTrip; if (J && __game.st.mode === 'drive') { J.flight = null; J.stage = 0; } walker.leave(); }
      for (const s of list) {
        const [d, k] = local(s.hub.t, pos.x, pos.z), door = s.hub.plan.door.to(0, 0), far = Math.hypot(d - door[0], k - door[1]);
        if (!s.view && far < NEAR && gate.ready()) view(s.hub); else if (s.view && far > FAR && s.hub !== shown && Math.abs(d) > FAR) drop(s);
        if (s.view && s.hub === shown) { s.view.step(dt); if (t - boardT > 1000) { boardT = t; boards(s.hub); hide(s.hub); } if (t - jetT > 2000 || s.view.stale) { jetT = t; fleet(s.hub); } }
      }
    },
    visitors() { return walker.on && !gate.inside ? walker.visitors(time.now() / 1000) : undefined; },
    dispose() { walker.leave(); ui.dispose(); maps.clear(); for (const s of list) drop(s); },
  };
  return out;
}
