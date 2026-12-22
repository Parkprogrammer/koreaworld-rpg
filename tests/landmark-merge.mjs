// 휴대폰 랜드마크 부품 합치기(src/landmarks/merge-glb.js): 같은 셰이더 부품만 한 메시로, 위치,부품 값은 그대로
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { joinShadows, mergeLandmarkGlb, mergeReady } from '../src/landmarks/merge-glb.js';
import { facade } from '../src/surface-highlights.js';

assert.ok(mergeReady(), 'shader hooks found');
const g = new THREE.Group(), mats = new Set();
const box = () => { const b = new THREE.BoxGeometry(1, 1, 1); b.clearGroups(); return b; };
const mk = (r, x, f) => { const m = new THREE.MeshStandardMaterial({ roughness: r, metalness: r / 2 }); if (f) m.onBeforeCompile = facade; mats.add(m); const o = new THREE.Mesh(box(), m); o.position.x = x; g.add(o); return o; };
mk(.3, 0); mk(.6, 3, 1); const t = mk(.9, 6); t.scale.x = -1;
const glow = mk(.5, 9); glow.castShadow = true; // 그림자 설정이 다르면 따로 둔다
const before = new THREE.Box3().setFromObject(g);
assert.equal(mergeLandmarkGlb(g, mats), 2);
assert.equal(g.children.length, 2);
const m = g.children.find(o => o.material.name === 'lm-merged');
assert.deepEqual(m.userData.lmParts.length, 3);
assert.ok(new THREE.Box3().setFromObject(g).equals(before), 'same bounds');
// 부품 번호, 뒤집힌 부품은 감기 방향을 바꿈
const L = m.geometry.attributes.lmI.array;
assert.deepEqual([L[0], L[24], L[48]], [0, 1, 2]);
const sh = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader };
m.material.onBeforeCompile(sh);
for (const s of ['lmT[li]', 'lmTe[li]']) assert.ok(THREE.ShaderChunk.uv_vertex.includes('mapTransform') && sh.vertexShader.includes('#include <uv_vertex>') === false || sh.vertexShader.includes(s), s);
for (const s of ['lmP[li].x', 'lmP[li].y', 'emissive * lmE[li]', 'if (lmP[li].z > .5)']) assert.ok(sh.fragmentShader.includes(s), s);
assert.deepEqual(Array.from(sh.uniforms.lmP.value.slice(0, 12)).map(v => +v.toFixed(3)), [.3, .15, 0, 0, .6, .3, 1, 0, .9, .45, 0, 0]);
assert.equal(mats.size, 2);

// One caster per landmark: same triangles as the parts, shown only while the shadow maps are drawn.
{
  const s = new THREE.Group(), box = x => { const o = new THREE.Mesh(new THREE.BoxGeometry(1, 2, 3), new THREE.MeshStandardMaterial()); o.position.x = x; o.castShadow = true; s.add(o); return o; };
  const a = box(0), b = box(4), leaf = box(8); b.scale.x = -1; leaf.material.alphaTest = .5;
  let during; const pass = { render() { during = s.children.at(-1).material.visible; } };
  assert.equal(joinShadows(s, {}), 0, 'renderers without the hook keep their parts');
  assert.ok(a.castShadow);
  const whole = new THREE.Box3().setFromObject(a).union(new THREE.Box3().setFromObject(b));
  assert.equal(joinShadows(s, pass), 1);
  const c = s.children.at(-1);
  assert.deepEqual([a.castShadow, b.castShadow, leaf.castShadow, c.castShadow, c.material.visible], [false, false, true, true, false]);
  assert.ok(new THREE.Box3().setFromObject(c).equals(whole), 'caster bounds');
  // Signed volume is positive only if every part, mirrored or not, still faces outward.
  const P = c.geometry.attributes.position, I = c.geometry.index, v = [0, 1, 2].map(() => new THREE.Vector3());
  let volume = 0; for (let i = 0; i < I.count; i += 3) { v.forEach((q, k) => q.fromBufferAttribute(P, I.getX(i + k))); volume += v[0].dot(v[1].clone().cross(v[2])) / 6; }
  assert.ok(Math.abs(volume - 12) < 1e-4, 'winding ' + volume);
  pass.render(); assert.equal(during, true); assert.equal(c.material.visible, false);
}
console.log('landmark merge ok');
