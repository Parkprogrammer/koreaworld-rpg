// 농촌과 항만 장비 모델 (Vite 번들 밖 모듈). farm-vehicles.js와 harbour-yards.js가 부른다. scripts/bake-work-vehicles.mjs가 굽는다.
// 가까운 몇 대는 work-vehicles.fmb(처음 가까이 갔을 때 한 번 받음), 그 밖은 크기, 색, 윤곽이 같은 가벼운 work-vehicles-far.fmb로 그린다. 부른 쪽의 단순한 상자 모양은 받는 동안과 받지 못했을 때만 쓴다.
// Draw call: 종류마다 가까운 것 1, 먼 것 1, 있을 때만. 흰 무채색(R=G=B) 꼭짓점만 인스턴스 색으로 칠하고, 유리(R이 낮은 짙은 청록)는 매끄럽게 빛난다.
import { iba } from './vehicle-geometry.js';
const packs = new Map();
export function parseWorkPack(ab) {
  const dv = new DataView(ab); if (dv.getUint32(0, true) !== 0x31424d46) throw Error('FMB1');
  const jl = dv.getUint32(4, true), meta = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 8, jl))), out = {};
  for (const [name, id] of Object.entries(meta.models)) {
    const [vc, ic, , off] = meta.geos[id]; let o = 8 + jl + off;
    const pos = Float32Array.from(new Int16Array(ab, o, vc * 3), v => v * 5e-4); o += vc * 6; const idx = new Uint16Array(ab, o, ic).slice(); o += ic * 2;
    const norm = new Int8Array(ab, o, vc * 3).slice(); o += vc * 3; out[name] = { pos, idx, norm, col: Float32Array.from(new Uint8Array(ab, o, vc * 3), v => (v / 255) ** 2.2) };
  }
  return out;
}
const load = url => { if (!packs.has(url)) packs.set(url, fetch(url).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(parseWorkPack).catch(e => { packs.delete(url); throw e; })); return packs.get(url); };

// kinds: 팩 안 이름들(번호 = 종류), dist: 정밀 모델로 그리는 거리(m), cap: 종류마다 정밀 모델의 최대 대수, farCap: 먼 모델의 최대 대수
export function workDetail({ THREE, scene, assetUrl, kinds, dist, cap = 10, farCap = 72 }) {
  let dead = false, near = 0; const meshes = [], far = [], all = () => [...meshes, ...far].filter(Boolean);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .12 });
  mat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vPane;')
      .replace('#include <color_vertex>', '#include <color_vertex>\nvPane = color.b > color.r * 1.3 && abs(color.g - color.b) < .01 && color.b < .25 ? 1. : 0.;\n#ifdef USE_INSTANCING_COLOR\nif (abs(color.r - color.g) > .0004 || abs(color.g - color.b) > .0004) vColor.rgb = color.rgb;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPane;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .1, vPane);');
  };
  mat.customProgramCacheKey = () => 'work-detail';
  const source = (file, to, max, shadow) => { let asked = false, retry = 0; return () => {
    if (asked || dead || performance.now() < retry) return; asked = true;
    load(assetUrl(file)).then(P => {
      if (dead) return;
      kinds.forEach((name, k) => {
        const m = P[name], g = new THREE.BufferGeometry(); if (!m) return;
        g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.norm, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(m.col, 3)); g.setIndex(new THREE.BufferAttribute(m.idx, 1));
        const im = new THREE.InstancedMesh(g, mat, max); im.name = 'work-' + name + (shadow ? '' : '-far'); im.count = 0; im.visible = false; im.frustumCulled = false; im.castShadow = shadow; im.receiveShadow = true; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        im.instanceColor = iba(THREE, new Float32Array(max * 3).fill(1), 3); scene.add(im); to[k] = im;
      });
    }).catch(e => { asked = false; retry = performance.now() + 15000; console.warn('[work-models]', e); });
  }; };
  const askNear = source('models/work-vehicles.fmb', meshes, cap, true), askFar = source('models/work-vehicles-far.fmb', far, farCap, false);
  const add = (m, M, c) => { if (!m || m.count >= m.instanceMatrix.count) return false; m.setMatrixAt(m.count, M); m.instanceColor.setXYZ(m.count++, c[0], c[1], c[2]); return true; };
  return {
    meshes, far,
    begin() { near = 0; for (const m of all()) m.count = 0; },
    // 여기서 그렸으면 true: 부른 쪽은 그 차의 단순한 모양을 접는다
    put(k, M, c, d) {
      askFar(); if (d <= dist) { near++; askNear(); if (add(meshes[k], M, c)) return true; }
      return add(far[k], M, c);
    },
    end() { for (const m of all()) { m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } } },
    get near() { return near; },
    dispose() { dead = true; for (const m of all()) { scene.remove(m); m.geometry.dispose(); m.dispose(); } mat.dispose(); },
  };
}
