// Read through an independent glTF loader so both morph names and the
// animation sampler must survive a real binary round trip.
import assert from 'node:assert/strict';
import { AnimationMixer } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { collection } from '../../../public/avatar/collection.js';
import { atelier } from './atelier.mjs';
import { faceRig,features,fitPortrait } from './portrait.mjs';
import { channels,expression,weights } from './expression.mjs';
import { portraitFile,readPortrait } from './portrait-file.mjs';
import { display } from './fitting.mjs';

const zero=weights();
for (const t of [-Infinity,-1,NaN,Infinity,0,18,36]) assert.deepEqual(expression(t),zero);
assert.deepEqual(weights(1,2),[0,1,1,0,0]);
assert.deepEqual(weights(.5,-2),[1,0,-1,0,0]);
const studio=await atelier();
try {
  const {label,...base}=collection[1];
  const model=await studio.dress(base);
  try {
    model.pose('idle',0);
    const portrait=fitPortrait(model,{eye:.28,tilt:-.25,smile:.23},'full',true);
    assert.ok(portrait);
    // The editor and the packer must use the very same landmark controls.
    // Exercise each adjustment in isolation on a rig made by the web wardrobe.
    const rig=values=>faceRig(portrait.bind,values,'draft');
    const neutral=rig({});
    const extremes={};
    for (const [key] of features) {
      const adjusted=rig({[key]:1});
      assert.deepEqual(adjusted.position,neutral.position,key);
      let different=false;
      for (const m of adjusted.children) {
        const rest=neutral.getObjectByName(m.name);
        for (const k of ['position','color','normal']) {
          const a=m.geometry.attributes[k].array,b=rest.geometry.attributes[k].array;
          if (a.length!==b.length) different=true;
          for (let j=0;j<a.length;j++) {
            if (!Number.isFinite(a[j])) assert.fail('Nonfinite '+key+' '+m.name+' '+k);
            if (Math.abs(a[j]-b[j])>1e-6) different=true;
          }
        }
        m.geometry.dispose();
        m.material.dispose();
      }
      assert.ok(different,key+' must change the fitted model');
      extremes[key]=1;
    }
    assert.deepEqual(readPortrait(portraitFile(extremes)),extremes);
    const old={jaw:-.37,arch:.1,eye:.18,smile:.53,tint:.17};
    assert.deepEqual(readPortrait(portraitFile(old)),old);
    assert.throws(()=>portraitFile({future:0}));
    for (const m of neutral.children) {m.geometry.dispose();m.material.dispose();}
    console.log('[PASS] Individual adjustments on the same head anchor',features.length);
    const load=async live=>{
      const bytes=await display(portrait.mesh,'full',live);
      return new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
    };
    const still=await load(false);
    assert.equal(still.animations.length,0);
    still.scene.traverse(m=>assert.ok(!m.morphTargetDictionary));
    const {scene,animations}=await load(true);
    assert.equal(animations.length,1);
    const [clip]=animations;
    assert.equal(clip.duration,18);
    const mixer=new AnimationMixer(scene);
    mixer.clipAction(clip).play();
    const layers=[];
    scene.traverse(m=>{
      if(!m.morphTargetDictionary) return;
      assert.ok(m.geometry.morphTargetsRelative);
      assert.equal(m.geometry.morphAttributes.position.length,m.geometry.morphAttributes.normal.length);
      for(const a of m.geometry.morphAttributes.position) {
        assert.equal(a.count,m.geometry.attributes.position.count);
        // The loader can interleave positions and normals in one array.
        for(let i=0;i<a.count;i++) for(let j=0;j<3;j++)
          assert.ok(Math.abs(a.getComponent(i,j))<.032);
      }
      layers.push(m);
    });
    assert.equal(layers.length,clip.tracks.length);
    assert.ok(layers.length>=5);
    let error=0,closed=0;
    const activity=new Set();
    for(let i=0;i<=18*60;i++) {
      const seconds=i/60,expected=expression(seconds);
      const [half,shut]=expected;
      assert.ok(half>=0 && shut>=0 && half+shut<=1.00001);
      if(shut>.99) closed++;
      mixer.setTime(seconds);
      for(const m of layers) for(const [name,j] of Object.entries(m.morphTargetDictionary)) {
        const value=m.morphTargetInfluences[j];
        if(Math.abs(value)>.1) activity.add(name);
        error=Math.max(error,Math.abs(value-expected[channels.indexOf(name)]));
      }
    }
    assert.deepEqual(activity,new Set(channels));
    assert.ok(error<.00008 && closed>=6 && closed<30);
    console.log('[PASS] still and animated GLB, 1081 samples,',layers.length,'tracks, maximum weight error',error);
    mixer.stopAllAction();
    mixer.uncacheRoot(scene);
  } finally {model.dispose();}
} finally {studio.dispose();}
