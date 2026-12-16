// Match the existing walking clips to the stride used by stepWalkPhase.
// All poses are fitted offline. Only the 16 walking rows of each rig change.
import fs from 'node:fs';
import { Matrix3, Matrix4, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { getArchetypeCadence } from '../../public/npc/core.js';

const point = (m, v) => v.clone().applyMatrix4(m);

// A joint is the rest-space point that the two adjacent bones carry to
// the same place in all poses. Least squares absorbs int16 quantisation.
export function joint(poses, a, b) {
  const normal = new Matrix3().multiplyScalar(.00001), rhs = new Vector3();
  for (const pose of poses) {
    const diff = pose[a].elements.map((x, i) => x - pose[b].elements[i]);
    for (let k = 0; k < 3; k++) {
      const v = new Vector3(diff[k], diff[k + 4], diff[k + 8]);
      rhs.addScaledVector(v, -diff[k + 12]);
      for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++)
        normal.elements[3 * y + x] += v.getComponent(x) * v.getComponent(y);
    }
  }
  return rhs.applyMatrix3(normal.invert());
}

function rotate(m, p, angle) {
  const r = new Matrix4().makeRotationX(angle);
  r.setPosition(p.clone().sub(point(r, p)));
  m.premultiply(r);
}

// Solve in the sagittal plane, keeping the clip's lateral sway, the angle
// of the shoe and both bone lengths. Never stretch a leg to reach a target.
function place(m, leg, dy, dz) {
  const { b, hip, knee, ankle } = leg;
  const h = point(m[b], hip), k = point(m[b], knee), a = point(m[b+1], ankle);
  const up = Math.hypot(k.z-h.z, k.y-h.y), low = Math.hypot(a.z-k.z, a.y-k.y);
  const z = a.z + dz - h.z, y = h.y - a.y - dy, d = Math.min(up + low, Math.hypot(y, z));
  const angle = Math.atan2(z, y);
  const bend = (l, r) => Math.acos(Math.max(-1, Math.min(1, (l*l + d*d - r*r) / (2*l*d))));
  rotate(m[b], h, Math.atan2(k.z-h.z, h.y-k.y) - angle - bend(up, low));
  rotate(m[b+1], k, Math.atan2(a.z-k.z, k.y-a.y) - angle + bend(low, up));
  const dk = point(m[b], knee).sub(k);
  m[b+1].elements[13] += dk.y;
  m[b+1].elements[14] += dk.z;
  const da = point(m[b+1], ankle).sub(a);
  m[b+2].elements[13] += da.y;
  m[b+2].elements[14] += da.z;
}

function shoe(pose, { vertices }) {
  return vertices.map(({ p, main, other, weight }) => point(pose[other], p).lerp(point(pose[main], p), weight));
}
const bottom = points => Math.min(...points.map(p => p.y));

function fit(poses, leg, stride) {
  // In this clip the left heel lands on row 1, the right on row 9.
  // Allow heel to toe roll: hold the same contact vertex across each
  // interval, not the shoe's centre. The airborne leg is free to swing.
  const phase = i => poses[(leg.b === 14 ? i : i + 8) % 16];
  const feet = poses.map((_, i) => shoe(phase(i), leg));
  const offset = [0, 0];
  for (let i = 1; i <= 8; i++) {
    const a = feet[i], b = feet[i + 1];
    let k = 0;
    for (let j = 1; j < a.length; j++) if (a[j].y + b[j].y < a[k].y + b[k].y) k = j;
    offset[i+1] = offset[i] + a[k].z - b[k].z - stride / 16;
  }
  const mean = offset.reduce((x, y) => x + y) / 9;
  for (let i = 1; i <= 16; i++) {
    const t = Math.max(0, (i-9) / 8);
    const dz = (i <= 9 ? offset[i] : offset[9] * (1 - t*t*(3-2*t))) - mean;
    // Estimated swing clearance, scaled with the size of the rig.
    const clearance = .05 * stride * Math.sin(Math.PI * t);
    const low = bottom(feet[i % 16]);
    place(phase(i), leg, i <= 9 ? -low : Math.max(0, clearance - low), dz);
  }
}

export async function fitCitizenWalk(pack, data) {
  const { quantScale, framesPerArchetype, bones, walkFrames } = pack.boneAnimation;
  if (bones !== 20 || walkFrames !== 16) throw Error('Unknown citizen skeleton');
  for (const [i, arch] of pack.archetypes.entries()) {
    const glb = fs.readFileSync(new URL('../../public/' + arch.file, import.meta.url));
    const { scene } = await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength), '');
    const at = (f, b) => ((i * framesPerArchetype + f) * bones + b) * 12;
    const poses = Array.from({ length: walkFrames }, (_, f) => Array.from({ length: bones }, (_, b) => {
      const o = at(f, b);
      return new Matrix4().set(...Array.from(data.subarray(o, o+12), n => n / quantScale), 0, 0, 0, 1);
    }));
    const legs = [14, 17].map(b => {
      const vertices = [];
      scene.traverse(mesh => {
        if (!mesh.isMesh) return;
        const { position, uv } = mesh.geometry.attributes;
        for (let k = 0; k < uv.count; k++) {
          const tag = Math.round(uv.getX(k));
          const main = tag >> 8;
          if (main === b+1 || main === b+2) vertices.push({ main, p: new Vector3().fromBufferAttribute(position, k), other: tag & 255, weight: uv.getY(k) });
        }
      });
      if (!vertices.length) throw Error('Missing citizen shoe');
      return { b, vertices, hip: joint(poses, 0, b), knee: joint(poses, b, b+1), ankle: joint(poses, b+1, b+2) };
    });
    for (const leg of legs) fit(poses, leg, getArchetypeCadence(arch.id).strideLen);
    for (const [f, pose] of poses.entries()) {
      const floor = Math.min(...legs.map(leg => bottom(shoe(pose, leg))));
      for (const [b, matrix] of pose.entries()) {
        matrix.elements[13] -= floor;
        const raw = matrix.transpose().elements.slice(0, 12).map(x => Math.round(x * quantScale));
        if (raw.some(x => !Number.isFinite(x) || x < -32768 || x > 32767)) throw Error('Invalid citizen walk pose');
        data.set(raw, at(f,b));
      }
    }
  }
}
