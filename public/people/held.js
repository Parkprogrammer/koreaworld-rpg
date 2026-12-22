// Things in the hands of the people of the street: phones, bags, canes, skewers, trays. One draw for each kind of thing,
// however many people hold one. Only people with joints of their own (the closest few dozen) hold anything.
import { measure } from './poser.js';

export function createHeld({ THREE, props, group }) {
  const kinds = new Map(), root = new THREE.Matrix4(), turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), size = new THREE.Vector3(), at = new THREE.Vector3(), out = new THREE.Matrix4();
  function kind(key, object) {
    let k = kinds.get(key); if (!k) kinds.set(key, k = { mesh: null, n: 0, room: 0 });
    if (k.n >= k.room) {
      const old = k.mesh, m = k.mesh = new THREE.InstancedMesh(object.geometry, object.material, k.room = Math.max(8, k.room * 2)); m.name = 'held-' + key; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.layers.mask = group.children[0]?.layers.mask ?? 1; m.raycast = () => {};
      if (old) { m.instanceMatrix.array.set(old.instanceMatrix.array); old.removeFromParent(); old.dispose(); } group.add(m);
    }
    k.mesh.geometry = object.geometry; return k;
  }
  return {
    // the hands of one person. list: [{ name, side, colour }]; call hold() when it changes and place() after the pose was written
    hands(bones, list, look) {
      const bind = Object.fromEntries(list.map(b => [b.name, { p: [...b.bindP], q: [...b.bindQ], parent: b.parent || null }])), person = { bones, bind, look, marks: measure(bind) }, now = new Map(); let key = '';
      return {
        hold(want) {
          const k = want.map(x => `${x.name}.${x.side}.${x.colour || ''}`).join(); if (k === key) return; key = k; const names = new Set(k.split(','));
          for (const [n, h] of now) if (!names.has(n)) { h.dispose(); now.delete(n); }
          for (const x of want) { const n = `${x.name}.${x.side}.${x.colour || ''}`; if (!now.has(n)) now.set(n, props.hold(person, x.name, { side: x.side, colour: x.colour, parent: null })); }
        },
        place(p, dt) {
          if (!now.size) return; const s = p.info.scale; root.compose(at.copy(p.position).sub(group.position), turn.setFromAxisAngle(up, p.yaw), size.set(s, s, s));
          for (const [n, h] of now) { h.update(dt); h.object.updateMatrix(); const k = kind(n, h.object); k.mesh.setMatrixAt(k.n++, out.multiplyMatrices(root, h.object.matrix)); }
        },
        drop() { for (const h of now.values()) h.dispose(); now.clear(); key = ''; },
      };
    },
    begin() { for (const k of kinds.values()) k.n = 0; },
    end() { for (const k of kinds.values()) { const m = k.mesh; m.visible = k.n > 0; if (k.n || m.count) { m.count = k.n; m.instanceMatrix.needsUpdate = true; } } },
    get count() { let n = 0; for (const k of kinds.values()) n += k.n; return n; }, get draws() { let n = 0; for (const k of kinds.values()) n += k.n ? 1 : 0; return n; },
    dispose() { for (const k of kinds.values()) { k.mesh.removeFromParent(); k.mesh.dispose(); } kinds.clear(); },
  };
}
