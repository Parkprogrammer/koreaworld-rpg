// The one hand-made layer: a phone held in front of the chest with the head bent to it.
import { Matrix4, Quaternion, Vector3 } from 'three';
import { fk } from './pose.mjs';
import { legIK } from './ik.mjs';
const basis = (x, up) => { const X = x.clone().normalize(), Z = new Vector3().crossVectors(X, up).normalize(), Y = new Vector3().crossVectors(Z, X); return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(X, Y, Z)); };
const setWorld = (skel, pose, i, q) => { const W = fk(skel, pose), p = skel.parent[i]; pose.q[i] = W.Q[p].clone().invert().multiply(q).normalize(); };

export function holdScreen(S, pose, k = 1) {
  const { skel, restWorld, leg } = S, id = n => skel.names.indexOf(n), sh = id('UpperArm.L'), el = id('LowerArm.L'), wr = id('Wrist.L'), ch = id('Chest'), u = leg / .822;
  let W = fk(skel, pose);
  const body = W.Q[ch].clone().multiply(restWorld.Q[ch].clone().invert()), dir = (x, y, z) => new Vector3(x, y, z).applyQuaternion(body);
  const goal = W.P[ch].clone().add(dir(.09, .05, .31).multiplyScalar(u)); goal.lerp(W.P[wr], 1 - k);
  legIK(skel, pose, [sh, el, wr], goal); W = fk(skel, pose);
  // turn the elbow down and a little out, about the line from shoulder to wrist
  const ax = W.P[wr].clone().sub(W.P[sh]).normalize(), flat = v => v.addScaledVector(ax, -v.dot(ax)).normalize();
  const a = flat(W.P[el].clone().sub(W.P[sh])), b = flat(dir(.35, -1, -.15)), ang = Math.atan2(new Vector3().crossVectors(a, b).dot(ax), a.dot(b));
  setWorld(skel, pose, sh, new Quaternion().setFromAxisAngle(ax, ang * k).multiply(W.Q[sh]));
  // fingers up and inward, palm to the face (at rest the left fingers point to +X, the palm down)
  const rest = basis(new Vector3(1, 0, 0), new Vector3(0, 1, 0)), want = basis(dir(-.45, .8, .25), dir(0, -.35, .9));
  setWorld(skel, pose, wr, want.multiply(rest.invert()).multiply(restWorld.Q[wr]));
  for (const [n, r] of [['Neck', .16], ['Head', .3]]) { W = fk(skel, pose); setWorld(skel, pose, id(n), new Quaternion().setFromAxisAngle(dir(1, 0, 0), r * k).multiply(W.Q[id(n)])); }
}

// Finger curls as local rotations: each finger bone bends from its rest direction towards the palm.
export function handPoses(nodes, curls) {
  const out = {};
  for (const [pose, c] of Object.entries(curls)) {
    out[pose] = {};
    for (const n of nodes) {
      const m = /^(Index|Middle|Ring|Pinky|Thumb)(\d)\.([LR])$/.exec(n.name); if (!m) continue;
      const deg = m[1] === 'Thumb' ? c.thumb[+m[2] - 1] : +m[2] === 1 ? 0 : c.finger[+m[2] - 2] * (c.scale?.[m[1]] ?? 1);
      // the thumb first closes against the side of the hand
      const close = m[1] === 'Thumb' && m[2] === '1' && c.close, side = new Vector3(m[3] === 'L' ? 1 : -1, -.2, 0).normalize();
      if (!deg && !close) { out[pose][n.name] = n.rest.toArray().map(v => +v.toFixed(4)); continue; }
      const d = new Vector3(0, 1, 0).applyQuaternion(n.world), ax = new Vector3().crossVectors(d, close ? side : m[1] === 'Thumb' ? new Vector3(0, -.6, -1).normalize() : new Vector3(0, -1, 0)).normalize().applyQuaternion(n.world.clone().invert());
      out[pose][n.name] = n.rest.clone().multiply(new Quaternion().setFromAxisAngle(ax, (close || deg) * Math.PI / 180)).toArray().map(v => +v.toFixed(4));
    }
  }
  return out;
}
