// node scripts/bake-avatar-wave.mjs [--write]
// Art direction for the CC0 Quaternius rigs, +Z forward. Only the two left
// arm rotations in Wave are baked. Keep the original axial twists, hand,
// shoulders, contacts, timings and end poses. No extra runtime tracks.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { AnimationMixer, LoopOnce, Quaternion, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const vec = (...v) => new Vector3(...v), quat = () => new Quaternion();
const ease = x => (x = Math.max(0, Math.min(x, 1)), x * x * (3 - 2 * x));
const mix = (a, b, t) => a + (b - a) * t;

async function bake(input) {
  const end = 20 + input.readUInt32LE(12), bin = end + 8;
  assert.equal(input.toString('ascii', 0, 4), 'glTF');
  assert.equal(input.readUInt32LE(4), 2);
  assert.equal(input.readUInt32LE(8), input.length);
  assert.equal(input.toString('ascii', end + 4, bin), 'BIN\0');
  const doc = JSON.parse(input.toString('utf8', 20, end)), out = Buffer.from(input);
  const { scene, animations } = await new GLTFLoader().parseAsync(input.buffer.slice(input.byteOffset, input.byteOffset + input.length), '');
  const wave = animations.find(a => a.name === 'Wave'), source = doc.animations.find(a => a.name === 'Wave');
  const outputs = doc.animations.flatMap(a => a.channels.map(c => a.samplers[c.sampler].output));
  const mixer = new AnimationMixer(scene), action = mixer.clipAction(wave);
  action.setLoop(LoopOnce, 1);
  action.clampWhenFinished = true;

  function track(name) {
    const channel = source.channels.find(c => c.target.path === 'rotation' && doc.nodes[c.target.node].name === name);
    const sampler = source.samplers[channel.sampler], attr = doc.accessors[sampler.output], view = doc.bufferViews[attr.bufferView];
    assert.equal(outputs.filter(o => o === sampler.output).length, 1);
    assert.ok(!view.buffer && !view.byteStride && !attr.sparse && !attr.min && !attr.max &&
      attr.type === 'VEC4' && attr.componentType === 5126 && attr.count === 51 && sampler.interpolation === 'LINEAR');
    const offset = attr.byteOffset || 0;
    assert.ok(offset + 16 * attr.count <= view.byteLength);
    const values = new Float32Array(out.buffer, out.byteOffset + bin + (view.byteOffset || 0) + offset, 4 * attr.count);
    const key = name.replace('.', ''), times = wave.tracks.find(t => t.name === key + '.quaternion').times;
    assert.ok(times.length === attr.count && times.every((t, i) => Math.abs(t - wave.duration * i / 50) < 1e-6));
    return { bone: scene.getObjectByName(key), write(i, q) {
      const old = quat().fromArray(values, 4 * i).normalize(), dot = q.dot(old);
      assert.ok(Number.isFinite(dot));
      if (1 - Math.abs(dot) < 1e-11) return; // Re-running on Float32 output must be byte-identical.
      q.toArray().forEach((v, k) => values[4 * i + k] = dot < 0 ? -v : v);
    } };
  }
  const upper = track('UpperArm.L'), lower = track('LowerArm.L');
  function pose(i) {
    action.reset().play();
    mixer.setTime(wave.duration * i / 50);
    scene.updateMatrixWorld(true);
    const a = upper.bone.getWorldQuaternion(quat()), b = lower.bone.getWorldQuaternion(quat());
    return { a, b, parent: upper.bone.parent.getWorldQuaternion(quat()),
      u: vec(0, 1, 0).applyQuaternion(a).normalize(), l: vec(0, 1, 0).applyQuaternion(b).normalize() };
  }
  const start = pose(0), finish = pose(50);
  for (let i = 1; i < 50; i++) {
    // Return the forearm in time for the player's 1.6 s cue and 0.16 s fade,
    // including the longer 2.08 s clip. Let the shoulder settle in its own time.
    const t = i / 50, p = t * wave.duration / Math.min(1.73, wave.duration), sample = pose(i);
    const lift = ease(p / .28) * ease((1 - p) / .33), turn = ease((p - .025) / .28) * ease((.97 - p) / .28);
    // Two sweeps, the second smaller and a little slower.
    const swing = -Math.cos((p - .32) * Math.PI * (10.1 - 1.55 * (p - .40))) *
      ease((p - .20) / .12) * ease((.78 - p) / .17) * (1 - .25 * ease((p - .44) / .22));
    const u = start.u.clone().lerp(finish.u, t).lerp(vec(.76 + .035 * swing, -.45 + .04 * swing, .27), lift);
    u.x += .13 * ease(p / .065) * ease((.22 - p) / .155); // Let a trailing hand pass outside the thigh.
    u.x += .14 * ease((p - .76) / .24) * ease((1 - t) / .17); // Clear the hip as the palm rolls back.
    u.normalize();
    // Lead with the elbow, bringing the hand up through a forward arc.
    const l = start.l.clone().lerp(finish.l, t).normalize();
    const angle = mix(Math.atan2(l.z, -l.y), 2.91, turn);
    const x = mix(l.x, -.03 + .25 * swing, turn) + .48 * turn * (1 - turn), r = Math.sqrt(1 - x * x);
    l.set(x, -r * Math.cos(angle), r * Math.sin(angle));
    const arm = quat().setFromUnitVectors(sample.u, u).multiply(sample.a);
    const forearm = quat().setFromUnitVectors(sample.l, l).multiply(sample.b);
    upper.write(i, sample.parent.invert().multiply(arm).normalize());
    lower.write(i, arm.invert().multiply(forearm).normalize());
  }
  return out;
}

const changes = [];
for (const body of ['m', 'f']) {
  const file = 'public/avatar-assets/anims-' + body + '.glb';
  const input = fs.readFileSync(file), output = await bake(input);
  if (!output.equals(input)) {
    assert.ok(process.argv.includes('--write'), file + ' needs --write');
    assert.ok(output.equals(await bake(output)), 'wave bake must be repeatable');
    changes.push([file, output]);
  }
  console.log(file, 'Wave', output.length, 'bytes');
}
for (const [file, output] of changes) fs.writeFileSync(file, output);
