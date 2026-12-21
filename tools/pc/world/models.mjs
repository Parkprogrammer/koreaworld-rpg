// Bake the actual game's model packs for the editor. Use the shipping FMB
// decoder and the crowd's 20-bone weights, never another traffic simulation.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Color, Euler, Matrix3, Matrix4, Quaternion, Vector3 } from 'three';
import { Document, NodeIO } from '@gltf-transform/core';
import { loadFleetPack, loadTrafficPack, parkedGeometry } from '../../../src/fleet/models.js';

const read = path => readFileSync(new URL('../../../public/' + path, import.meta.url));
const json = path => JSON.parse(read(path));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const io = new NodeIO();

// A single merged mesh for the default visible parts of each vehicle.
// Keep transformed normals and vertex colours. Wheels, panels and lamps are
// fixed in their default poses in this fallback. Native tiers can rig them.
function vehicle(root, meshFor) {
  const xyz = [], normals = [], colours = [], indices = [];
  const materials = json('data/streamer-shaders.json').ui.fltM;
  function visit(part,parent) {
    if (part.v === 0) return;
    const m = parent.clone().multiply(new Matrix4().compose(
      new Vector3(...(part.p || [0,0,0])), new Quaternion().setFromEuler(new Euler(...(part.r || [0,0,0]))),
      new Vector3(...(part.s || [1,1,1]))));
    if (part.g != null) {
      const geo = meshFor(part.g), pos = geo.getAttribute('position'), n = geo.getAttribute('normal');
      const rgb = geo.getAttribute('color'), mat = materials[part.m || 0] ?? materials[0];
      const colour = new Color(mat.c ?? 0xffffff), v = new Vector3();
      const normalMatrix = new Matrix3().getNormalMatrix(m);
      const offset = xyz.length/3;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos,i).applyMatrix4(m);
        xyz.push(v.x,v.y,v.z);
        v.fromBufferAttribute(n,i).applyNormalMatrix(normalMatrix);
        normals.push(v.x,v.y,v.z);
        if (rgb) colours.push(rgb.getX(i)*colour.r,rgb.getY(i)*colour.g,rgb.getZ(i)*colour.b);
        else colours.push(colour.r,colour.g,colour.b);
      }
      const count = geo.index?.count ?? pos.count, flip = m.determinant() < 0;
      for (let i = 0; i < count; i++) {
        const j = flip && i%3 ? i + (i%3 === 1 ? 1 : -1) : i;
        indices.push(offset + (geo.index ? geo.index.getX(j) : j));
      }
    }
    for (const child of part.c || []) visit(child,m);
  }
  visit(root,new Matrix4());
  if (!indices.length) throw Error('Missing vehicle fallback');
  const doc = new Document(), buffer = doc.createBuffer();
  const attr = a => doc.createAccessor().setBuffer(buffer).setType('VEC3').setArray(Float32Array.from(a));
  const prim = doc.createPrimitive().setAttribute('POSITION',attr(xyz)).setAttribute('NORMAL',attr(normals))
    .setAttribute('COLOR_0',attr(colours)).setIndices(doc.createAccessor().setBuffer(buffer).setType('SCALAR')
      .setArray(Uint32Array.from(indices)));
  return [doc.createNode('vehicle'),prim];
}

async function cars(add) {
  const previous = globalThis.fetch;
  globalThis.fetch = async path => {
    if (!['models/traffic-pack.fmb','models/fleet-pack.fmb','data/fleet-meta.json'].includes(path))
      return new Response(null,{ status: 404 });
    return new Response(read(path));
  };
  try {
    const fleet = await loadFleetPack('models/fleet-pack.fmb');
    await loadTrafficPack('models/traffic-pack.fmb');
    const license = { credit: 'gwanak-rpg and KO-OP, scripts/bake-fleet-models.mjs', license: 'Review LICENSE-DATA.md and NOTICE' };
    const source = digest(read('models/fleet-pack.fmb')), traffic = digest(read('models/traffic-pack.fmb'));
    for (const [name,model] of Object.entries(fleet.models))
      add('fleet/' + name, source, license, ...vehicle(model, fleet.getGeo));
    for (const [name,id,finish] of json('data/traffic-meta.json').agentSpec) {
      const g = parkedGeometry(id,finish);
      add('traffic/' + name, traffic, license, ...vehicle({g:0}, () => g));
    }
  } finally {
    globalThis.fetch = previous;
  }
}

async function citizens(add) {
  const manifest = json('models/citizens/manifest.json'), bones = manifest.boneAnimation;
  const poses = read(bones.file);
  if (digest(poses) !== bones.sha256 || bones.framesPerArchetype !== 48 ||
      bones.format !== 'int16-3x4-rowmajor' || bones.bones !== 20 ||
      poses.length !== manifest.archetypes.length * bones.framesPerArchetype * bones.bones * 24)
    throw Error('Unknown citizen pose pack');
  for (const [index,body] of manifest.archetypes.entries()) {
    const glb = read(body.file);
    if (digest(glb) !== body.sha256) throw Error('Citizen mesh changed ' + body.id);
    const root = (await io.readBinary(glb)).getRoot();
    const node = root.listNodes()[0], prim = node.getMesh().listPrimitives()[0];
    const xyz = prim.getAttribute('POSITION').getArray(), normals = prim.getAttribute('NORMAL').getArray();
    const rest = xyz.slice(), normal = normals.slice(), uv = prim.getAttribute('TEXCOORD_0').getArray();
    // UV0 is a pair of joint numbers and a weight. Do not let a prop
    // material interpret them as a surface texture after skinning.
    prim.setAttribute('TEXCOORD_0',null);
    const info = { credit: manifest.sourceAttribution, license: body.license };
    for (let frame = 0; frame < bones.framesPerArchetype; frame++) {
      const row = (index*bones.framesPerArchetype+frame)*bones.bones*12;
      for (let i = 0, j = 0; i < rest.length; i += 3, j += 2) {
        const joint = Math.round(uv[j]), weight = uv[j+1];
        const a = joint >>> 8, b = joint & 255;
        if (a >= bones.bones || b >= bones.bones || !(weight >= 0 && weight <= 1)) throw Error('Bad skin');
        for (let axis = 0; axis < 3; axis++) {
          const at = row + axis*4;
          const v = col => (weight*poses.readInt16LE((at+a*12+col)*2) +
            (1-weight)*poses.readInt16LE((at+b*12+col)*2)) / bones.quantScale;
          const x = v(0), y = v(1), z = v(2);
          xyz[i+axis] = x*rest[i] + y*rest[i+1] + z*rest[i+2] + v(3);
          normals[i+axis] = x*normal[i] + y*normal[i+1] + z*normal[i+2];
        }
      }
      add('crowd/' + body.id + '_' + frame, digest(Buffer.from(body.sha256+bones.sha256+':'+frame)), info, node,prim);
    }
  }
}

export async function stageActors(encode, save) {
  const groups = [];
  function add(id, sourceHash, info, node,prim) {
    const bytes = encode(node,prim);
    const part = { sourceNode: id, material: 'prop', vertices: bytes.readUInt32LE(4), indices: bytes.readUInt32LE(8),
      twoSided: true, recalcNormals: false, roughness: id.startsWith('crowd/') ? .72 : .36,
      metal: 0, specular: .45, emission: [0,0,0], nanite: false };
    save(part,bytes);
    groups.push({ id, category:'actor', variants:[{ tier:'base', ...info, sourceHash, parts:[part] }] });
  }
  await cars(add);
  await citizens(add);
  return groups;
}
