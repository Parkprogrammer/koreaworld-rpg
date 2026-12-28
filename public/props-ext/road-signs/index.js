// Route number signs and green boards outside Seoul (public/data/road-signs/, scripts/bake-road-signs.mjs; OpenStreetMap, ODbL)
// and the direction signs before large junctions (public/data/guide-boards/, scripts/bake-guide-boards.mjs).
// route-shields.js asks for this module the first time the player stands outside the Seoul map, and fills its own mesh
// from here, so the provinces cost the one draw the Seoul route signs use. Tiles come and go with the player (tiles.js).
import { createSignTiles } from './tiles.js';
import { board } from './boards.js';
import { guideBoard, GUIDE_REACH, GUIDE_CAP } from './guide-boards.js';
import { decodeGuides } from './guide-codec.js';
import { kerbFoot } from '../sign-plates.js';

const R = 1000, CAP = 60;

export function createRegionalSigns() {
  const stop = new AbortController();
  const from = dir => f => fetch(new URL(dir + f, document.baseURI), { signal: stop.signal }).then(r => r.ok ? r.json() : Promise.reject(Error(f)));
  const tiles = createSignTiles(from('data/road-signs/')), guides = createSignTiles(from('data/guide-boards/'), Date.now, (id, t) => [decodeGuides(id, t)]);
  return {
    get version() { return tiles.version + '|' + guides.version; },
    // shield(B, G, heightAt, row) is the drawing of route-shields.js, mast that of app-ext/guide-signs.js. Returns how many signs went in
    fill(B, G, heightAt, px, pz, shield, mast) {
      const near = [], d2 = (x, z) => (x - px) ** 2 + (z - pz) ** 2;
      tiles.near(px, pz, R, (shields, boards) => {
        for (const s of shields) { const d = d2(s[0], s[1]); if (d < R * R) near.push([d, s, 0]); }
        for (const b of boards) { const d = d2(b.x, b.z); if (d < R * R) near.push([d, b, 1]); }
      });
      // the densest place has under 30 signs in reach (tests/road-signs-bake.mjs). The cap holds the cost if the data grows
      if (near.length > CAP) near.sort((a, b) => a[0] - b[0]).length = CAP;
      const ground = (x, z) => G?.surfaceAt?.(x, z) ?? heightAt(x, z);
      const edge = (x, z, rx, rz, hw) => { const [ex, ez] = kerbFoot(G, heightAt, x, z, rx, rz, hw * .5, hw + 6, 0); return Math.hypot(ex - x, ez - z); };
      for (const [, row, isBoard] of near) if (isBoard) board(B, row, edge, ground, heightAt); else shield(B, G, heightAt, row);
      const ahead = [];
      if (mast) guides.near(px, pz, GUIDE_REACH, rows => { for (const s of rows) { const d = d2(s.x, s.z); if (d < GUIDE_REACH ** 2) ahead.push([d, s]); } });
      if (ahead.length > GUIDE_CAP) ahead.sort((a, b) => a[0] - b[0]).length = GUIDE_CAP;
      for (const [, s] of ahead) guideBoard(B, mast, s, G, heightAt);
      return near.length + ahead.length;
    },
    dispose() { stop.abort(); tiles.dispose(); guides.dispose(); },
  };
}
