// 시민 외형(아키타입)이 프로필의 성별, 나이와 맞는지 검사 (2026-12-11: 군중 외형과 프로필이 따로 놀던 문제)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { setNpcTemplates, pickCitizenArchetype, arFits, fitLook, freeProfile, hashString, isKid } from '../public/npc/core.js';

const J = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const T = J('public/data/npc/templates.json'), C = J('public/data/npc/seoul-citizens.json').citizens;
setNpcTemplates(T);
const all = () => true, F = T.ch.sx[1];

// 1. 프로필로 고른 외형은 언제나 그 프로필과 맞는다 (여자는 남자 작업복을 입지 않는다)
for (const n of C) assert.ok(arFits(pickCitizenArchetype(n), n), `${n.sex} ${n.age} ${n.occupation} -> ${pickCitizenArchetype(n)}`);
assert.notEqual(pickCitizenArchetype({ sex: F, age: 40, occupation: '음식 판매원' }), 'kr-worker');
assert.equal(pickCitizenArchetype({ sex: T.ch.sx[0], age: 40, occupation: '음식 판매원' }), 'kr-worker');

// 2. 장소 규칙이 외형을 정해도, 그 자리에 서는 시민은 외형과 맞는다
let swapped = 0;
for (const a of T.ar) for (let s = 0; s < 400; s++) {
  const n = C[(s * 7) % C.length], [fa, fn] = fitLook(a, n, C, hashString(a + s), all);
  assert.ok(arFits(fa, fn), `${a} with ${n.sex} ${n.age} -> ${fa} ${fn.sex} ${fn.age}`);
  if (fn !== n) swapped++;
  if (/child/.test(a) && !isKid(n)) assert.ok(isKid(fn) && fn.guardianUuid === n.uuid, 'child look makes a child with the citizen as guardian');
}
assert.ok(swapped > 0);

// 3. 맞는 시민이 없고 그 외형 모델도 없으면 외형을 프로필에 맞춘다
const old = { uuid: 'x', sex: F, age: 80, occupation: '은퇴' }, [a3, n3] = fitLook('kr-youth-m', old, [], 1, all);
assert.equal(n3, old); assert.equal(a3, 'kr-senior-f');
console.log('npc-look ok', { swapped });

// A citizen next to a bus must not also appear in the boarding queue.
const double = { ...old, uuid:'second' };
const used = new Set([old.uuid]);
assert.equal(freeProfile(a3, old, [old,double], 0, used), double);
assert.equal(freeProfile(a3, old, [old], 0, used), null);
assert.equal(freeProfile(a3, {...old,npc_id:42}, [double], 0, used), null);
const kid = fitLook(T.ar[5], old, [], 1, all)[1];
const sibling = freeProfile(T.ar[5], kid, [old,double], 0, new Set([kid.uuid]));
assert.ok(isKid(sibling) && sibling.guardianUuid === double.uuid && sibling.uuid !== kid.uuid);

// Close avatars dye the whole civilian shirt, while a field vest keeps
// its high-visibility panels. Exercise the real crowd colour classifier.
{
  const THREE=await import('three'), {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
  const {create}=await import('../public/npc/npc-geo.js');
  const mesh=create(THREE), {archetypes}=J('public/models/citizens/manifest.json');
  const shader=T.ui.gl[1][1];
  assert.match(shader,/float _cl=float\(int\(aAnim\.z\)!=4&&int\(aAnim\.z\)!=7&&/);
  for(const [i,id] of [[4,'kr-worker'],[7,'kr-senior-m']]) {
    assert.equal(T.ar[i],id);
    const entry=archetypes[i];
    assert.equal(entry.id,id);
    const raw=Uint8Array.from(fs.readFileSync('public/'+entry.file));
    const {scene}=await new GLTFLoader().parseAsync(raw.buffer,'');
    const g=scene.getObjectByProperty('isMesh',true).geometry;
    const {color,position,uv}=g.attributes;
    // glb-lite uses linear, unpacked RGB in production.
    const rgb=new Float32Array(position.count*3);
    for(let v=0;v<position.count;v++)new THREE.Color().fromBufferAttribute(color,v).toArray(rgb,v*3);
    g.setAttribute('color',new THREE.BufferAttribute(rgb,3));
    const body=mesh.eyes(g),cls=body.attributes.aCls;
    const points=hex=>Array.from({length:position.count},(_,i)=>i).filter(v=>new THREE.Color().fromArray(rgb,v*3).getHex()===hex);
    assert.equal(raw.byteLength,entry.bytes);
    assert.equal(g.index.count,3*entry.tris);
    if(i===4){
      const bands=points(0xd8e63a), field=points(0xe06d1d);
      assert.ok(field.length>60 && points(0x2a3e5a).every(v=>cls.getX(v)===3));
      assert.ok([...bands,...field].every(v=>cls.getX(v)===0),'the orange and yellow stay fixed');
      // Three connected strips on the front panel, each attached to the moving torso.
      const ids=new Set(bands), count=Array.from(g.index.array).filter(v=>ids.has(v)).length;
      assert.equal(count,54);
      for(const v of bands){
        assert.ok(position.getY(v)>1 && position.getY(v)<1.4);
        assert.ok(uv.getY(v)>=.5 && uv.getY(v)<=1);
        assert.ok([1,2,3,6,10].includes(Math.round(uv.getX(v))>>8));
      }
    } else {
      assert.equal(points(0x4b5a46).length+points(0x394535).length,0,'no cap on this profile');
      assert.ok(points(0xe0dbd0).length>120 && points(0xe0dbd0).every(v=>cls.getX(v)===3),'one civilian shirt dye');
      assert.ok(points(0x593822).length>0 && points(0x756440).length>0,'keep cane and tan shoes');
    }
    body.dispose();
  }
}
