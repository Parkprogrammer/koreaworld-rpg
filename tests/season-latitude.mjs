// 땅과 활엽 가로수의 철 색이 플레이어 위도를 따라간다 (season.js treeSeason, streamer SG_U, sgSync)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { treeSeason } from '../src/season.js';
import { installTerrainDetail, SG_U, sgSync } from '../src/streamer.js';

const at = (m, d) => Date.UTC(2026, m - 1, d, 3);
// 10월 25일: 서울은 단풍이 드는 중, 제주는 아직 여름
assert.equal(sgSync(treeSeason(at(10, 25), 33.5)), 0);
assert.deepEqual(SG_U.uSgT.value.toArray(), [1, 1, 1]);
const a = sgSync(treeSeason(at(10, 25), 37.57));
assert.ok(a > .1 && a < .35, 'Seoul autumn tint is on its way: ' + a);
assert.deepEqual(SG_U.uSgT.value.toArray(), [1.35, 1, .55]);
// 12월 5일: 서울은 잎이 진 겨울 땅, 제주는 아직 단풍
assert.equal(sgSync(treeSeason(at(12, 5), 37.57)), .75);
assert.ok(sgSync(treeSeason(at(12, 5), 33.5)) < .75);

// 지형 셰이더 캐시 키는 철과 상관없이 하나 (철마다 다시 컴파일하지 않음), 유니폼은 공용 객체
const mat = new THREE.MeshStandardMaterial();
installTerrainDetail(mat);
const sh = { vertexShader: '#include <common>\n#include <project_vertex>', fragmentShader: ['common', 'color_fragment', 'roughnessmap_fragment', 'normal_fragment_begin', 'normal_fragment_maps', 'emissivemap_fragment'].map(c => '#include <' + c + '>').join('\n'), uniforms: {} };
mat.onBeforeCompile(sh);
assert.match(mat.customProgramCacheKey(), /^seoul-natural-terrain-v2(\+|$)/);
assert.equal(sh.uniforms.uSgA, SG_U.uSgA);
assert.equal(sh.uniforms.uSgT, SG_U.uSgT);
assert.match(sh.fragmentShader, /uniform vec3 uSgT;uniform float uSgA;/);
assert.ok(sh.fragmentShader.indexOf('*uSgT,sgN*uSgA') < sh.fragmentShader.indexOf('#include <emissivemap_fragment>'));

// streamer 2초 갱신이 플레이어 위도의 철로 땅(sgSync)과 활엽 가로수 재질 색을 바꾼다
const src = readFileSync(new URL('../src/streamer.js', import.meta.url), 'utf8');
assert.match(src, /ts = treeSeason\(Date\.now\(\), la\);[^\n]*sgSync\(ts\); const tt = seasonTint\(ts\); mats\.tree1\.color\.setRGB/);
console.log('[PASS] season tint follows player latitude (terrain uniforms, roadside tree colour)');
