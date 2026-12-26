// The street layer owns the world tick in both quality modes. Register a group
// once per scene. It checks distance occasionally and wakes immediately on travel.
import { interruptVisitors } from './visitor.js';

const groups = new WeakMap(), actions = new WeakMap();

export function stepNearby(scene, dt, P) {
  const list = groups.get(scene);
  if (!list) return;
  // The loader may finish its first update while the passenger is below ground.
  if (globalThis.__game?.st?.metro) return leaveNearby(scene, P);
  for (const update of list) update(dt, P);
}

// 같은 장면에서 이미 열린 방문만 정리한다. 지하철에서는 입력과 지상 애니메이션을 멈춘다.
export function leaveNearby(scene, P) {
  const list = groups.get(scene);
  if (!list) return;
  interruptVisitors(globalThis.__game?.st);
  for (const update of list) update(0, P, true);
}

// interact.register can only append. Leave one empty forwarder when the
// last group goes to sleep, never a reference to a previous scene.
function prompts(service) {
  let current = actions.get(service);
  if (!current) {
    current = new Set();
    service.register({ near(x, z, out) { for (const ask of current) ask(x, z, out); } });
    actions.set(service, current);
  }
  return current;
}

export function followNearby(scene, { period, scan, near, step }) {
  let list = groups.get(scene);
  if (!list) groups.set(scene, list = new Set());
  let x = 0, z = 0, left = 0, live = false, input = null, bound = null, warned = false;
  function report(error) {
    if (!warned) { warned = true; console.warn('[nearby]', error); }
  }
  function ask(x, z, out) {
    const first = out.length;
    try { near(x, z, out); }
    catch (error) { out.length = first; report(error); }
  }
  function bind(service) {
    if (!near || input === service) return;
    bound?.delete(ask);
    input = service;
    bound = service?.register ? prompts(service) : null;
    bound?.add(ask);
  }
  function update(dt, P, below = false) {
    try {
      if (below) {
        left = 0;
        bind(null);
        if (live) live = scan(P, true);
        return;
      }
      if ((left -= dt) <= 0 || (x - P.x) ** 2 + (z - P.z) ** 2 > 40 ** 2) {
        left = period; x = P.x; z = P.z;
        live = scan(P);
        if (!live) bind(null);
      }
      if (live) {
        bind(globalThis.__game?.interact);
        step?.(Math.min(.1, dt), P);
      }
    } catch (error) {
      // A broken activity must not interrupt other sights or the street layer.
      live = false; bind(null);
      report(error);
    }
  }
  list.add(update);
  return () => { list.delete(update); bind(null); };
}
