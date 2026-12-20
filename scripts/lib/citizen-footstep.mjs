// Match the existing walking clips to the stride used by stepWalkPhase.
// All poses are fitted offline. Conserve the arm/leg timing and one common root.
import fs from 'node:fs';
import { Matrix4, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { getArchetypeCadence } from '../../public/npc/core.js';
import { joint, point, place as about, bagClip, caneClip } from './citizen-rig.mjs';
export { joint };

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
  if (bones !== 20 || walkFrames !== 16 || framesPerArchetype !== 48) throw Error('Unknown citizen skeleton');
  for (const [i, arch] of pack.archetypes.entries()) {
    const glb = fs.readFileSync(new URL('../../public/' + arch.file, import.meta.url));
    const { scene } = await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength), '');
    const at = (f, b) => ((i * framesPerArchetype + f) * bones + b) * 12;
    const matrix = (f, b) => {
      const o = at(f,b);
      return new Matrix4().set(...Array.from(data.subarray(o, o+12), n => n / quantScale), 0, 0, 0, 1);
    };
    const store = (f, b, matrix) => {
      const raw = matrix.transpose().elements.slice(0, 12).map(x => Math.round(x * quantScale));
      if (raw.some(x => !Number.isFinite(x) || x < -32768 || x > 32767)) throw Error('Invalid citizen walk pose');
      data.set(raw, at(f,b));
    };
    const poses = Array.from({ length: walkFrames }, (_, f) => Array.from({ length: bones }, (_, b) => matrix(f,b)));
    const held = arch.id === 'kr-senior-m' ? [] : null;
    const legs = [14, 17].map(b => {
      const vertices = [];
      scene.traverse(mesh => {
        if (!mesh.isMesh) return;
        const { position, uv } = mesh.geometry.attributes;
        for (let k = 0; k < uv.count; k++) {
          const tag = Math.round(uv.getX(k));
          const main = tag >> 8;
          if (held && b === 14 && main === 13) held.push(new Vector3().fromBufferAttribute(position, k));
          if (main === b+1 || main === b+2) vertices.push({ main, p: new Vector3().fromBufferAttribute(position, k), other: tag & 255, weight: uv.getY(k) });
        }
      });
      if (!vertices.length) throw Error('Missing citizen shoe');
      return { b, vertices, hip: joint(poses, 0, b), knee: joint(poses, b, b+1), ankle: joint(poses, b+1, b+2) };
    });
    // Blender centres the whole mesh including luggage. The avatar and
    // the Run clip use its skeleton's root. Align every standing clip to
    // that same root before planting feet, sticks or bags. Seated rows
    // already have a seat-relative anchor and should not shift.
    const center = legs[0].hip.clone().lerp(legs[1].hip, .5);
    const root = new Vector3();
    for (const [f, row] of poses.entries()) {
      root.add(point(matrix(32+f, 0), center)).sub(point(row[0], center));
    }
    const dx = Math.round(root.x * quantScale/walkFrames), dz = Math.round(root.z * quantScale/walkFrames);
    for (const row of poses) for (const m of row) {
      m.elements[12] += dx/quantScale;
      m.elements[14] += dz/quantScale;
    }
    for (let f=16; f<32; f++) {
      if (f>=24 && f<28) continue;
      for (let b=0; b<bones; b++) {
        const k = at(f,b);
        data[k+3] += dx;
        data[k+11] += dz;
      }
    }
    // The school uniform flares past the relaxed hands. Rotate the whole
    // hanging chain about the shoulder, preserving elbow and wrist angles.
    // The left hand is busy in the greeting and phone clips.
    if (arch.id === 'kr-child-girl') for (const b of [7,11]) {
      const pivot = joint(poses, b-1, b);
      const angle = b === 7 ? .14 : -.14;
      for (let f=0; f<32; f++) {
        if (f>=20 && (b === 7 || f>=24 && f<28)) continue;
        const shoulder = point(poses[f]?.[b-1] || matrix(f,b-1), pivot);
        const rotation = about(shoulder, shoulder, new Matrix4().makeRotationZ(angle));
        for (let j=b; j<b+3; j++) {
          if (poses[f]) poses[f][j].premultiply(rotation);
          else store(f, j, matrix(f,j).premultiply(rotation));
        }
      }
    }
    const stride = getArchetypeCadence(arch.id).strideLen;
    const hold = bagClip(poses, arch);
    const plant = held && caneClip(poses, held, stride, false);
    for (const leg of legs) fit(poses, leg, stride);
    for (const [f, pose] of poses.entries()) {
      const floor = Math.min(...legs.map(leg => bottom(shoe(pose, leg))));
      for (const matrix of pose) matrix.elements[13] -= floor;
      plant?.(pose, f);
      hold?.(pose);
      for (const [b, m] of pose.entries()) store(f, b, m);
    }
  }
}
