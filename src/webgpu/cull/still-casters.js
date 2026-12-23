// Which casters stand still, so that their shadow can be drawn once and kept (light/sun-cascades.js).
//
// City tiles and landmarks carry userData.farShadow on their root, props in the street are known by the names their makers
// give them. Everything else, people, cars and swaying trees, is drawn in every picture of a box. A thing that changes
// again and again within a second, as while a street arrives, counts as moving for some seconds.
import { castersOf } from './casters.js';

const PROPS = /^(?!.*(-tree|cyclist|npc|crowd|hull|rider))(.+-levels|street-(boxes|clutter)|crossing-bollards|(bus-stops|speed-signs|conv-tables|ground-boxes)-(std|far|hi)|lm-shadow-batch)$/;
const CITY = /^clusters /; // the houses, chosen on the graphics chip by cull/pool.js
const RESTLESS = 6, SECOND = 60, CALM = 300; // pictures

function standsStill(scene, o) {
  if (!o.isMesh || o.isSkinnedMesh || o.customDepthMaterial) return false;
  if (CITY.test(o.name) || PROPS.test(o.name)) return true;
  for (let p = o; p !== null && p !== scene; p = p.parent) if (p.userData.farShadow || p.parent === scene && PROPS.test(p.name)) return true;
  return false;
}

// What would show in the map, as numbers. All zero while something above is hidden.
const now = new Float64Array(9);
function look(scene, o) {
  now.fill(0);
  for (let p = o; ; p = p.parent) { if (p === null || p.visible === false) return; if (p === scene) break; }
  const e = o.matrixWorld.elements, { geometry: g } = o;
  now[0] = 1; now[1] = o.count ?? 1; now[2] = o.instanceMatrix?.version ?? o._matricesTexture?.version ?? 0; now[3] = g.id; now[4] = g.index?.version ?? 0;
  if (CITY.test(o.name)) now[4] = scene.onShadowView?.revision() ?? 0;
  now[5] = e[12]; now[6] = e[13]; now[7] = e[14]; now[8] = o.castShadow ? 1 : 0;
}

export class StillCasters {
  marks = new Map(); calls = new WeakMap(); stamp = 0; tick = 0; city = false; parts = null; age = 0;
  // Once a frame. The stamp goes up when the kept shadows are out of date.
  update(scene) {
    const list = castersOf(scene);
    this.tick++;
    // The list is filled anew in place, so its length and age tell whether to go through the names again.
    if (this.parts !== list.length || ++this.age > 20) {
      this.parts = list.length; this.age = 0;
      const had = this.marks; this.marks = new Map();
      this.city = false;
      for (const o of list) {
        const c = this.calls.get(o);
        if (c && this.tick - c.tick > CALM) c.times = 0;
        if (c && c.times >= RESTLESS || !standsStill(scene, o)) continue;
        this.marks.set(o, had.get(o) || new Float64Array(9));
        this.city ||= CITY.test(o.name);
      }
      for (const [o, was] of had) if (was[0] && !this.marks.has(o)) this.stamp++;
    }
    for (const [o, was] of this.marks) {
      look(scene, o);
      let same = true;
      for (let i = 0; i < 9; i++) if (was[i] !== now[i]) { same = false; break; }
      if (same) continue;
      if (was[0] && now[0] && !CITY.test(o.name)) {
        const c = this.calls.get(o) || { times: 0, tick: -1e9 };
        c.times = this.tick - c.tick < SECOND ? c.times + 1 : 1; c.tick = this.tick; this.calls.set(o, c);
      }
      was.set(now); this.stamp++;
    }
  }
  has(o) { return this.marks.has(o); }
}
