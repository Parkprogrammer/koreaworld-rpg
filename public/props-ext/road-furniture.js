// Stop signs, height bars, parking entrances and speed humps outside Seoul (public/data/road-furniture, OpenStreetMap, ODbL,
// scripts/bake-road-furniture.mjs). sign-extras.js loads this file the first time the player stands outside the Seoul tables.
//   The places come from the map, the shapes are the ones of Seoul (stop-signs.js, height-bars.js, parking-entrances.js) and
//   are estimates like there, as is the side a sign faces.
//   All three kinds share two meshes here (frames; signs and lettering), so a town pays two draws, not five.
//   Humps are not drawn here: speed-humps.js asks scene.userData.mappedHumpRows for the mapped ones of a chunk.
import { signPlates } from './sign-plates.js';
import { stopShapes } from './stop-signs.js';
import { barShapes } from './height-bars.js';
import { entranceShapes } from './parking-entrances.js';
import { createFurnitureTiles } from './road-furniture-tiles.js';

const R = 800, INK = [.05, .05, .06], PALE = [.97, .97, .95], WAY = [.05, .22, .6]; // the inks of the Seoul signs

const read = f => fetch(new URL('data/' + f, document.baseURI)).then(r => { if (!r.ok) throw Error(f + ' ' + r.status); return f.endsWith('.json') ? r.json() : r.arrayBuffer(); });

export function createRoadFurniture(deps, scene, heightAt, get = read) {
  const { THREE, atlas } = deps;
  let meshes = [], key = '', version = 1, dead = false, shown = true;
  const tiles = createFurnitureTiles(get, () => { version++; key = ''; });
  const frameMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .1, side: THREE.DoubleSide });
  const clear = () => { for (const m of meshes) { m.removeFromParent(); m.geometry.dispose(); } meshes = []; };

  function build(px, pz) {
    const G = globalThis.__game, near = kind => tiles.rows(kind, px - R, pz - R, px + R, pz + R) || [];
    const stops = near('stop'), bars = near('bar'), doors = near('entrance');
    clear();
    if (!stops.length && !bars.length && !doors.length) return;
    const B = signPlates(deps), F = { SP: [], SC: [], SI: [], P: [], U: [], I: [], words: [] };
    // the lettering of bars and entrances goes into the mesh of the stop signs
    const write = (ink, light) => ({ atlas, line: (a, uv, P, U, I, s, x, z, nx, nz, half, y, h) => B.text({ x, z, nx, nz }, y, 0, s, half, h, ink, light) });
    stopShapes(B, G, heightAt, stops, px, pz);
    barShapes(write(INK, 0), G, heightAt, bars.map(([x, z, h]) => [x, z, h / 10]), px, pz, F);
    entranceShapes(write(PALE, .25), G, heightAt, doors.flat(), px, pz, F);
    const blue = write(WAY, 0);
    for (const w of F.words) blue.line(null, null, null, null, null, ...w);
    if (F.SP.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(F.SP, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(F.SC, 3));
      g.setIndex(F.SI); g.computeVertexNormals();
      meshes.push(Object.assign(new THREE.Mesh(g, frameMaterial), { name: 'road-furniture-frames' }));
    }
    const signs = B.mesh('road-furniture-signs');
    if (signs) meshes.push(signs);
    for (const m of meshes) { m.visible = shown; scene.add(m); }
  }

  const api = {
    update(px, pz) {
      const st = globalThis.__game?.streamer;
      if (dead || !st?.roadWaysAround) return;
      tiles.follow(px, pz);
      const k = Math.round(px / 120) + ',' + Math.round(pz / 120) + ',' + Math.round((st.committedCount || 0) / 4);
      if (k === key) return;
      key = k;
      build(px, pz);
    },
    // for measurements: the same scene with and without the signs
    show(on) { shown = on; for (const m of meshes) m.visible = on; },
    get counts() { return { meshes: meshes.length, tiles: tiles.size }; },
    dispose() { dead = true; clearInterval(tick); clear(); frameMaterial.dispose(); tiles.dispose(); if (scene.userData.roadFurniture === api) { delete scene.userData.roadFurniture; delete scene.userData.mappedHumpRows; } },
  };
  // mapped humps of a 500 m chunk: rows, null while they are on their way
  scene.userData.mappedHumpRows = Object.assign((tx, tz) => tiles.rows('hump', tx * 500, tz * 500, tx * 500 + 500, tz * 500 + 500), { version: () => version });
  scene.userData.roadFurniture = api;
  const tick = setInterval(() => { const st = globalThis.__game?.st, P = st?.mode === 'drive' && st.car?.pos || st?.pos; if (P) api.update(P.x, P.z); }, 1000);
  return api;
}
