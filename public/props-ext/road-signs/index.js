// Route number signs and green boards outside Seoul (public/data/road-signs/, scripts/bake-road-signs.mjs; OpenStreetMap, ODbL).
// route-shields.js asks for this module the first time the player stands outside the Seoul map, and fills its own mesh
// from here, so the provinces cost the one draw the Seoul route signs use. Tiles come and go with the player (tiles.js).
import { createSignTiles } from './tiles.js';
import { board } from './boards.js';

const R = 1000, CAP = 160;

export function createRegionalSigns() {
  const stop = new AbortController();
  const tiles = createSignTiles(f => fetch(new URL('data/road-signs/' + f, document.baseURI), { signal: stop.signal }).then(r => r.ok ? r.json() : Promise.reject(Error(f))));
  return {
    get version() { return tiles.version; },
    // shield(B, G, heightAt, row) is the drawing of route-shields.js. Returns how many signs went in
    fill(B, G, heightAt, px, pz, shield) {
      const near = [], d2 = (x, z) => (x - px) ** 2 + (z - pz) ** 2;
      tiles.near(px, pz, R, (shields, boards) => {
        for (const s of shields) { const d = d2(s[0], s[1]); if (d < R * R) near.push([d, s, 0]); }
        for (const b of boards) { const d = d2(b.x, b.z); if (d < R * R) near.push([d, b, 1]); }
      });
      // an interchange in a city can hold a few dozen signs: the nearest CAP are drawn
      if (near.length > CAP) near.sort((a, b) => a[0] - b[0]).length = CAP;
      const ground = (x, z) => G?.surfaceAt?.(x, z) ?? heightAt(x, z);
      for (const [, row, isBoard] of near) if (isBoard) board(B, row, ground, heightAt); else shield(B, G, heightAt, row);
      return near.length;
    },
    dispose() { stop.abort(); tiles.dispose(); },
  };
}
