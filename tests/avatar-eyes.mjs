import * as THREE from 'three';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { makeGeo, getSh, lruG } from '../src/streamer.js';

const data = path => JSON.parse(fs.readFileSync(new URL('../public/data/' + path, import.meta.url)));
const ui = data('world-static.json').avatarUi;
const element = () => ({ style: {}, classList: { toggle() {} }, querySelector: element, remove() {}, appendChild() {}, addEventListener() {} });
globalThis.document = { getElementById: element, body: element(), head: element(), createElement: element };
const read = p => fs.readFileSync(new URL('../public/' + p, import.meta.url));
globalThis.fetch = async p => new Response(read(p));
class FileLoader extends GLTFLoader {
  async loadAsync(p) { const b = read(p); return this.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), ''); }
}
const { Vector4: unused, ...gameThree } = THREE; // src/three-ns.js omits Vector4
globalThis.__koopLib = { THREE: gameThree, GLTFLoader: FileLoader, lruG, getSh, makeGeo, ldJ: () => null, mkEl: element };
const AV = await import('../public/avatar/avatar.js');
await AV.loadAvatarMeta();
AV.setAvatarUi(ui);

// Saved face IDs stay stable even for colours that no longer have separate UI chips.
const mgr = AV.createAvatarManager({ st: {}, skins: { casual: new THREE.Group() } });
assert.ok(await mgr.ensureReady());
const seen = new Set();
for (const face of [1, 11, 12, 13, 16, 17, 18, 19, 20, 21]) {
  const item = { ...mgr.profile, face, brow: 1, eyeGap: -2, eyeTilt: 2, eyeSize: 2, irisSize: 2, irisColor: '#528ACB' };
  const d = await mgr.makeDouble(item);
  assert.equal(d.profile.face, face);
  assert.equal(d.profile.irisColor, '#528acb');
  const token = mgr.tok(d.profile);
  assert.match(token, /^v[0-9a-z]{15}$/);
  assert.equal(mgr.untok(token).face, face);
  let mesh;
  d.obj.traverse(o => { if (o.userData?.face) mesh = o; });
  assert.equal(mesh.userData.blink.eyes.length, 2);
  assert.ok(mesh.userData.face.gap() > .02, 'brows clear the upper lid ' + face);
  const pos = mesh.geometry.attributes.position.array;
  assert.ok(pos.every(Number.isFinite));
  if (face >= 16) seen.add(Buffer.from(pos.buffer).toString('base64'));
  d.dispose();
}
assert.equal(seen.size, 6, 'all six added shapes have distinct geometry');
// A wide iris used to hit a single cap on both positive steps.
const sizes = new Set();
for (const irisSize of [-2, -1, 0, 1, 2]) {
  const d = await mgr.makeDouble({ ...mgr.profile, face: 18, irisSize });
  d.obj.traverse(o => {
    if (o.userData?.face) sizes.add(Buffer.from(o.geometry.attributes.position.array.buffer).toString('base64'));
  });
  d.dispose();
}
assert.equal(sizes.size, 5, 'each iris adjustment changes the rendered geometry');
const bad = await mgr.makeDouble({ ...mgr.profile, eyeGap: 7, irisColor: 'broken', eyeSize: NaN });
assert.deepEqual([bad.profile.eyeGap, bad.profile.irisColor, bad.profile.eyeSize], [2, null, 0]);
bad.dispose();
console.log('[PASS] eye shapes, blink, brow clearance, profile validation and 16-character tokens');

// Exercise the sender and the same GLB reconstruction path used by nearby peers.
const { collection } = await import('../public/avatar/collection.js');
const legacy = 'v22010zz3p4f43g0';
assert.equal(mgr.untok(legacy).face, 16);
assert.equal(mgr.tok(mgr.untok(legacy)), legacy);
for (const badToken of ['w', 'w' + 'z'.repeat(15), 'w' + '1'.repeat(16), {}, null]) {
  assert.equal(mgr.untok(badToken), null);
}
const codes = new Set();
for (const [i, look] of collection.entries()) {
  const item = { ...look, face: i === 9 ? 21 : 16, brow: 5, mouth: 9, cheek: 4, fs: 4, ns: 2, bd: 4,
    bw: 2, ht: 2, hs: 2, eyeSize: 2, eyeTilt: 2, eyeGap: i === 0 ? -2 : 2, irisSize: 2,
    irisColor: ['#45dab3', '#000000', null][i] ?? (i === 2 ? null : '#ffffff'),
    colors: { ...look.colors, skin: i === 9 ? '#ffffff' : '#f6d7bd' } };
  if (i === 9) item.hair = 'f-layer';
  assert.ok(await mgr.apply(item, false));
  const code = mgr.onlineToken();
  assert.match(code, /^w[0-9a-z]{15}$/);
  assert.equal(mgr.onlineToken(), code);
  codes.add(code);
  const peer = await mgr.makeDouble(mgr.untok(code));
  assert.deepEqual(peer.profile, mgr.profile, look.label[0]);
  peer.dispose();
}
assert.equal(codes.size, 10);
const pastel = { preset: 'pastel-hoodie' };
assert.ok(await mgr.apply(pastel, false));
const reset = mgr.profile;
assert.equal(reset.colors.top, '#f7c6d9');
delete reset.colors.top;
assert.ok(await mgr.apply(reset, false));
assert.deepEqual(mgr.profile.colors, reset.colors, 'cleared dye stays off when the profile is normalized again');
assert.equal(mgr.onlineToken(), mgr.tok(), 'classic parts keep their original token');
console.log('[PASS] multiplayer collection looks, face adjustments, legacy dye reset and token compatibility');

// The playable heads have a loose wedge over the cheeks in the source files.
// Check the shared skin after fitting, including both forehead registrations.
// The two fully enclosed helmets do not have an exposed face.
{
  const {bridge} = data('avatar-meta.json'), source = JSON.parse(read('avatar-assets/manifest.json'));
  let heads = 0, welded = 0;
  for (const part of source.parts.filter(p=>p.slot==='head')) {
    const enclosed = ['m-spacesuit-head','m-swat-head'].includes(part.id);
    if (enclosed) continue;
    const depths = [];
    for (const [ns,fs] of [[1,2],[0,0],[2,4]]) {
      const d = await mgr.makeDouble({preset:part.body==='m'?'casual':'casual-f',body:part.body,head:part.id,face:1,fs,ns});
      let g;
      d.obj.traverse(o=>{
        if (o.isSkinnedMesh && o.geometry.userData.bty && o.geometry.index.count>1000) g=o.geometry;
      });
      assert.ok(g, 'missing head skin ' + part.id);
      const {position:p,normal:n,skinIndex:si} = g.attributes;
      const patch = bridge.tri[part.id==='m-casual2-head'?14:12], t=g.index.array;
      const ids = new Map(), edges = new Map(), key = (a,b)=>a*65536+b;
      for (let j=0; j<t.length; j+=3) {
        for (let k=0;k<3;k++) {
          const e=key(t[j+k],t[j+(k+1)%3]);
          edges.set(e,(edges.get(e)||0)+1);
        }
      }
      for (let i=0; i<patch.length;i++) {
        const j=t.length-patch.length+i, a=t[j], b=t[j+(i%3===2?-2:1)];
        if (!ids.has(patch[i])) ids.set(patch[i],a);
        assert.equal(ids.get(patch[i]),a,'triangle uses the welded patch on '+part.id);
        assert.equal(edges.get(key(a,b)),1,part.id+' no duplicate skin');
        assert.equal(edges.get(key(b,a)),1,part.id+' flush with the existing skin');
        assert.ok(Math.hypot(n.getX(a),n.getY(a),n.getZ(a))>.99);
      }
      assert.equal(new Set(ids.values()).size,ids.size);
      const bone = si.getX(ids.get(0));
      for (const id of ids.values()) assert.equal(si.getX(id),bone,'whole surface follows the same bone');
      const projected = Array.from(ids,([slot,id])=>[slot,new THREE.Vector3().fromBufferAttribute(p,id)]);
      const vertex = new Map(projected);
      const tip = bridge.points.findIndex(([,y])=>y===-489);
      const v = vertex.get(tip), left=vertex.get(tip+3), right=vertex.get(tip+4);
      depths.push(v.distanceTo(left.clone().lerp(right,.5))/left.distanceTo(right));
      const faceDir = new THREE.Vector3().fromBufferAttribute(n,ids.get(0));
      for (let j=0;j<patch.length;j+=3) {
        const [a,b,c]=patch.slice(j,j+3).map(i=>vertex.get(i));
        assert.ok(b.clone().sub(a).cross(c.clone().sub(a)).dot(faceDir)>0,'no fold at '+part.id+' shape '+ns);
      }
      d.dispose(); welded++;
    }
    assert.ok(depths.every(Number.isFinite) && depths[0]<depths[1] && depths[1]<depths[2],
      part.id+' respects all three profile settings '+depths);
    heads++;
  }
  assert.ok(heads>=19);
  console.log('[PASS] Shared skin continuity, topology and shape on',heads,'heads,',welded,'fitted faces');
}

// Sight lines in the head bone frame, including the two long cuts that used to
// hide the entire ear cup. Both the pad and the band should be in front of hair.
const fits = [
  ['f', 'f-scifi-head', 0], ['f', 'f-adventurer-head', -2], ['f', 'f-layer', 1], ['f', 'f-curl', 2],
  ['m', 'm-volume', 1], ['m', 'm-crop', -2], ['m', 'm-wolf', 0],
];
for (const [body, hair, bw] of fits) {
  const item = collection.find(p => p.body === body && p.acc.ear?.[0] === 'phones');
  const d = await mgr.makeDouble({ ...item, hair, bw, hs: -bw });
  assert.equal(d.profile.hair, hair);
  d.obj.updateMatrixWorld(true);
  const pads = d.obj.getObjectByName('avatar-acc'), meshes = [];
  d.obj.traverseVisible(o => { if (o.isMesh) meshes.push(o); });
  assert.ok(pads && meshes.includes(pads), 'missing headphones for ' + hair);
  const g = pads.geometry;
  assert.ok((g.index?.count ?? g.attributes.position.count) / 3 <= 344, 'stay within the old headset triangle count');
  g.computeBoundingBox();
  const box = g.boundingBox, size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  const ray = new THREE.Raycaster();
  for (const side of [-1, 1]) {
    const visible = (y, z) => {
      ray.ray.origin.set(c.x + side * size.x, box.min.y + y * size.y, c.z + z * size.z).applyMatrix4(pads.matrixWorld);
      ray.ray.direction.set(-side, 0, 0).transformDirection(pads.matrixWorld);
      return ray.intersectObjects(meshes, false)[0]?.object === pads;
    };
    for (const y of [.075, .13, .185]) for (const z of [-.21, 0, .21]) {
      assert.ok(visible(y, z), `hidden ear pad on ${hair}, side ${side} at ${y},${z}`);
    }
    for (let i = 3; i <= 9; i++) {
      assert.ok(visible(i / 10, 0), `broken headband on ${hair}, side ${side} at ${i / 10}`);
    }
  }
  d.dispose();
}
console.log('[PASS] headphone clearance across both ears, seven cuts and varied builds');

// Exercise the renderer path too. A blink used to rebind the multisampled
// target and upload every face vertex on every step until the eyes opened.
let target = null, offscreen = 0, released = 0;
const portraits = [];
const renderer = {
  capabilities: {isWebGL2:true}, shadowMap:{autoUpdate:true}, autoClear:false,
  getClearAlpha:()=>1, getClearColor:c=>c.set(0x123456), setClearColor(){}, clear(){},
  getRenderTarget:()=>target, setRenderTarget:t=>{ target=t; },
  render(scene,camera) {
    assert.ok(target && target.samples >= 2 && target.width*target.height <= 256*384);
    assert.ok(target.texture.generateMipmaps);
    target.addEventListener('dispose',()=>released++);
    offscreen++;
    const brush = scene.children[0];
    const shader = {...THREE.ShaderLib.basic,uniforms:{}};
    brush.material.onBeforeCompile(shader);
    assert.ok(!brush.geometry.index, 'vertex ids address the expanded eye ranges');
    const ranges = Array.from(shader.uniforms.uEyes.value), p = brush.geometry.attributes.position;
    const iris = Array.from(shader.uniforms.uIris.value);
    for (let j=0;j<4;j+=2) {
      assert.ok(iris[j] > ranges[j] && iris[j] < iris[j+1] && iris[j+1] < ranges[j+1],
        'each iris sits between the sclera and lashes');
      for (let i=ranges[j];i<ranges[j+1];i++) {
        const v = new THREE.Vector3().fromBufferAttribute(p,i).project(camera);
        assert.ok(Math.abs(v.y-.4/2.1)<.47, 'whole lid fits inside the strip');
        if (i>=iris[j] && i<iris[j+1]) assert.ok(Math.abs(v.y-.4/2.1)<.39,'iris fits inside the third strip');
      }
    }
    portraits.push({texture:target.texture,ranges});
  }
};
globalThis.__game = { renderer, env:{tod:'noon'} };
const pair=[];
for (const [body,face,tilt,mouth] of [['casual',16,2,1],['casual-f',18,-2,7]]) {
  const actor = await mgr.makeDouble({preset:body,face,brow:2,eyeSize:2,eyeTilt:tilt,irisSize:2,cheek:2,mouth});
  let head, mesh;
  actor.obj.traverse(o=>{
    if(o.userData.face) mesh=o;
    if(o.isMesh) for (const m of [].concat(o.material)) if(m.userData.ft) head=m;
  });
  assert.equal(mesh.visible,false);
  const sh = {...THREE.ShaderLib.toon,uniforms:{}};
  head.onBeforeCompile(sh);
  assert.equal(sh.uniforms.uFT.value,portraits.at(-1).texture);
  assert.ok(sh.uniforms.uFinish && sh.uniforms.uBlink);
  const {eyes}=mesh.userData.blink;
  assert.deepEqual(portraits.at(-1).ranges,eyes.flatMap(e=>[e.vs[0],e.vs.at(-1)+1]));
  pair.push({actor,blink:sh.uniforms.uBlink,pos:mesh.geometry.attributes.position,
    gaze:sh.uniforms.uGaze.value,speech:sh.uniforms.uSpeech.value});
}
assert.notEqual(pair[0].blink,pair[1].blink);
assert.notEqual(portraits[0].texture,portraits[1].texture);
assert.notEqual(pair[0].gaze,pair[1].gaze);
assert.notEqual(pair[0].speech,pair[1].speech);
for(const {actor,blink,pos,gaze,speech} of pair) {
  const version=pos.version;
  // The random 1 to 3 s delay can put a later blink on frame 210.
  // Require a complete cycle in the window and time each lid movement.
  let shut=false, cycles=0, frames=0;
  function blinkFrame() {
    actor.step(1/60,0);
    assert.ok(blink.value>=.099 && blink.value<=1);
    if(blink.value<1) {
      assert.ok(++frames<=10,'a blink lasts at most 160 ms plus one frame');
      if(blink.value<.2) shut=true;
    } else if(frames) {
      assert.ok(shut,'the lids must close before they reopen');
      cycles++;
      frames=0;
      shut=false;
    }
  }
  for(let i=0;i<210;i++) blinkFrame();
  assert.ok(cycles>0,'blink closes and reopens within 3.5 seconds');
  for(let i=0;i<10 && frames;i++) blinkFrame();
  assert.equal(blink.value,1,'any subsequent blink must also finish');
  const a = {yaw:0,hdY:0,eyeYaw:1,gesture:'none'};
  for (let i=0;i<12;i++) actor.step(1/60,0,undefined,a);
  assert.ok(gaze[0]>.02 && gaze[0]<=.0261,'eyes lead a right turn, within the opening');
  a.eyeYaw = -1;
  for (let i=0;i<12;i++) actor.step(1/60,0,undefined,a);
  assert.ok(gaze[0]<-.02,'attention can turn both ways');
  a.eyeYaw = 0;
  const say = (line, n, dt=1/60) => {
    for (let i=0;i<n;i++) actor.step(dt,0,undefined,a,line);
    assert.ok(speech.every(Number.isFinite));
  };
  a.chatGaze = {eye:.04};
  say('…',12);
  assert.equal(speech[0],0,'no speech for a silent pause');
  assert.ok(gaze[1]>.036,'eyes follow the taller listener');
  a.chatGaze.eye = -.04;
  say('마',2);
  assert.equal(speech[1],0,'lips meet for the initial consonant');
  say('마',6);
  assert.ok(speech[1]>.6,'release into the vowel');
  say('아',6);
  assert.ok(gaze[1]<-.036,'eyes follow the shorter listener');
  assert.ok(speech[0]===1 && speech[1]>.7 && speech[1]<=1);
  const wide=speech[2];
  say('우',6);
  assert.ok(speech[2]>.06 && speech[2]<wide*.7,'rounded vowel');
  say('우',22);
  assert.equal(speech[0],0,'a short visible line does not loop');
  say('아, 네',17);
  assert.ok(speech[1]<.06,'pause between words');
  say('아'.repeat(40),3,.1);
  assert.ok(speech[1]>.8,'speech remains visible at ten frames per second');
  say('',10);
  assert.equal(speech[0],0,'yield the bubble');
  a.chatGaze = null;
  a.gesture = 'phone';
  for (let i=0;i<75;i++) actor.step(1/60,0,undefined,a);
  assert.ok(gaze[1]<-.04 && Math.abs(gaze[0])<.001,'look down at the raised phone');
  a.gesture = 'none';
  for (let i=0;i<40;i++) actor.step(1/60,1,undefined,a);
  assert.ok(Math.hypot(...gaze)<.001,'clear attention on leaving');
  assert.equal(pos.version,version,'static face buffer');
  assert.equal(offscreen,2,'one render per portrait across turns, speech and phone use');
  assert.equal(target,null);
  assert.ok(!renderer.autoClear && renderer.shadowMap.autoUpdate);
  actor.dispose();
}
assert.equal(released,2);
console.log('[PASS] Separate blinking eyelids on two faces, zero extra renders and full target disposal');
