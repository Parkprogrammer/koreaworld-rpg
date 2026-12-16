// Fit the four existing GPU sit rows to four seat heights, in rig space.
// All dimensions here are animation estimates in metres, not survey data.
import { Matrix4, Quaternion, Vector3 } from 'three';
import { joint } from './citizen-footstep.mjs';

const point = (m, v) => v.clone().applyMatrix4(m);
function place(from, to, rotation = new Matrix4()) {
  return rotation.setPosition(to.clone().sub(point(rotation, from)));
}
function align(from, to, a, b) {
  const q = new Quaternion().setFromUnitVectors(to.clone().sub(from).normalize(), b.clone().sub(a).normalize());
  return place(from, a, new Matrix4().makeRotationFromQuaternion(q));
}

// Keep both arm lengths, elbow behind the wrist and away from the torso.
// If the target is out of reach, stop short rather than stretching a bone.
function arm(m, n, [shoulder, elbow, wrist], target, orient, loaded) {
  const a = point(m[n-1], shoulder);
  const u = shoulder.distanceTo(elbow), l = elbow.distanceTo(wrist);
  const dir = target.clone().sub(a).normalize();
  const d = Math.min(a.distanceTo(target), u+l-.002);
  const t = (u*u + d*d - l*l) / (2*d);
  const bend = loaded ? new Vector3(-.68, -.36, -1) : new Vector3(n === 7 ? .23 : -.23, -.75, -1);
  bend.addScaledVector(dir, -dir.dot(bend)).normalize();
  const b = a.clone().addScaledVector(dir, t).addScaledVector(bend, Math.sqrt(Math.max(0, u*u-t*t)));
  const c = a.clone().addScaledVector(dir, d);
  m[n] = align(shoulder, elbow, a, b);
  m[n+1] = align(elbow, wrist, b, c);
  m[n+2] = place(wrist, c, orient);
}

// Rest the shoes on the ground at slightly different depths. On a high
// seat a shorter shin hangs naturally. The ankle stays level in both cases.
function leg(m, n, [hip, knee, ankle], right) {
  const a = point(m[0], hip), u = hip.distanceTo(knee), l = knee.distanceTo(ankle);
  const dx = right ? -.014 : .018, span = right ? .048 : -.058;
  const run = Math.sqrt(l*l - span*span);
  const dy = Math.min(u*.20, Math.max(-u*.34, ankle.y + run - a.y));
  const b = a.clone().add(new Vector3(dx, dy, Math.sqrt(u*u-dx*dx-dy*dy)));
  const drop = Math.min(run, b.y - ankle.y);
  const c = b.clone().add(new Vector3(0, -drop, Math.sign(span) * Math.sqrt(l*l-drop*drop)));
  m[n] = align(hip, knee, a, b);
  m[n+1] = align(knee, ankle, b, c);
  m[n+2] = place(ankle, c);
}

export function seatClip(poses, arch, P, U) {
  const pivot = (a, b) => joint(poses, a, b);
  const arms = [7, 11].map(n => [pivot(n-1, n), pivot(n, n+1), pivot(n+1, n+2)]);
  const legs = [14, 17].map(n => {
    // The nearly single-axis knee is ill-conditioned in the walk clip.
    // Approximate its centre just ahead of the line from hip to ankle.
    const h = pivot(0, n), a = pivot(n+1, n+2);
    const k = h.clone().lerp(a, .45);
    k.z += .035;
    return [h, k, a];
  });
  const hip = legs[0][0].clone().lerp(legs[1][0], .5);
  const s = arch.heightM / 1.72;

  // Blender attached the everyday props to the right wrist. Preserve
  // the handle and infer the base vector directly from those vertices.
  const held = [], support = [];
  P.forEach((p, i) => {
    for (let j = 0; j < p.length / 3; j++) {
      const tag = Math.round(U[i][2*j]), b = tag >> 8;
      const v = new Vector3().fromArray(p, j*3);
      if (b === 13) held.push(v);
      if (b === 0 || b === 1 || b === 14 || b === 17)
        support.push({ v, b, other: tag & 255, w: U[i][2*j+1] });
    }
  });
  const low = Math.min(...held.map(v => v.y));
  const carry = arms[1][2].y - low > .27, cane = low < .15;
  const base = held.filter(v => v.y < low + .025);
  const bottom = base.reduce((v, p) => v.add(p), new Vector3()).divideScalar(base.length);
  bottom.y = low;

  return poses.slice(16, 20).map((row, level) => {
    const seat = .37 + level * .09; // See stepGait, seated rows 24..27.
    const ahead = (arch.heightM < 1.4 ? .131 : .065) + Math.max(0, seat-.465) * .62;
    function fit(y) {
      const anchor = new Vector3(0, y, ahead);
      const move = place(point(row[0], hip), anchor, new Matrix4().makeRotationX(.115));
      const m = row.map(mat => mat.clone().premultiply(move));
      for (let i = 0; i < 2; i++) {
        leg(m, 14 + 3*i, legs[i], i);
        const loaded = i && carry;
        const orient = loaded && !cane ? new Matrix4().makeRotationZ(-.12)
          : new Matrix4().makeRotationX(loaded ? -.145 : -1.34);
        // Cane tip in front of the seat; bag on the outer slats; free hand on lap.
        const target = loaded ? arms[i][2].clone().sub(bottom).applyMatrix4(orient).add(cane ?
          new Vector3(-.285, .008, .497) : new Vector3(-.434, seat*1.04, .123)) :
          new Vector3((i ? -1 : 1) * .105*s, y + .107*s, ahead + .174*s);
        arm(m, 7 + 4*i, arms[i], target, orient, loaded);
      }
      return m;
    }
    // Measure the posed mesh (including the belt pouch), then solve a
    // second time so adjusting the hips doesn't also lift the feet or cane.
    const y = seat + .106, sample = fit(y);
    let underside = Infinity;
    for (const { v, b, other, w } of support) {
      const p = point(sample[other], v).lerp(point(sample[b], v), w);
      if (Math.abs(p.x) < .24 && p.z < .54*seat && p.z > -.17) underside = Math.min(underside, p.y);
    }
    const correction = Math.max(-.05, Math.min(.035, seat + .008 - underside));
    return fit(y + correction).map(q => q.transpose().elements.slice(0, 12));
  });
}
