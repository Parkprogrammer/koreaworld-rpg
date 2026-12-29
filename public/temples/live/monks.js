// The mesh of the monks of one temple: figures.js on the bones of public/visit/rig.js, moved by gait.js. One draw call, none while nobody is to be seen.
import { puppet, shapes } from '../../visit/rig.js';
import { BONES, monk } from './figures.js';
import { calm, handwork, knock, sweep } from './gait.js';

const REACH = 220;
const LOOK = 6; // times a second the ground under somebody is read

export function createMonks(THREE, scene, place, groups, { winter, low, ground }) {
  const T = shapes(THREE);
  const all = [];
  for (const g of groups) for (const w of g.walkers) {
    const i = all.length;
    monk(T, i * BONES, i * 7 + place.x, { dress: g.dress, tool: g.tool, winter, low, sect: place.sect || 'jogye' });
    all.push({ g, w, i, y: 0, wait: i % LOOK / LOOK / LOOK, high: null });
  }
  const base = ground(place.x, place.z);
  const rig = puppet(THREE, T, all.length * BONES, { name: 'temple-monks', x: place.x, y: base, z: place.z, reach: REACH });
  rig.mesh.visible = false;
  scene.add(rig.mesh);
  const at = { x: 0, z: 0, face: 0, going: false, step: 0 }; // the walker in the frame of the mesh

  return {
    rig, all,
    /** dt: seconds, t: seconds of the pose, since: seconds since the last stroke of the wooden bell */
    step(dt, t, since, snow) {
      let seen = 0;
      for (const m of all) {
        const { g, w } = m;
        w.move(dt);
        if (!w.seen) { rig.hide(m.i * BONES, BONES); m.high = null; continue; }
        seen++;
        w.turn(dt, g.what === 'kitchen' ? w.want : undefined);
        if (m.high === null || (m.wait -= dt) < 0) {
          m.wait = 1 / LOOK;
          m.goal = ground(w.x, w.z, m.high ?? undefined) - base;
          m.high ??= m.goal + base;
          if (m.high === m.goal + base) m.y = m.goal;
          m.high = m.goal + base;
        }
        m.y += (m.goal - m.y) * Math.min(1, dt * 9);
        at.x = w.x - place.x;
        at.z = w.z - place.z;
        at.face = w.face;
        at.going = w.going;
        at.step = w.step;
        const b = m.i * BONES;
        if (g.what === 'round') knock(rig, b, m.i, at, m.y, since);
        else if (g.what === 'sweep') sweep(rig, b, m.i, at, m.y, t, snow);
        else if (g.what === 'kitchen' && !w.going) handwork(rig, b, m.i, at, m.y, t);
        else calm(rig, b, m.i, at, m.y, g.dress === 'robe');
      }
      rig.mesh.visible = seen > 0;
      if (seen) rig.flush();
      return seen;
    },
    dispose() {
      rig.mesh.removeFromParent();
      rig.mesh.geometry.dispose();
      rig.mat.dispose();
      rig.free();
    },
  };
}
