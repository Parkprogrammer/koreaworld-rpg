// The road legend can be the only visible user of the shared atlas.
import assert from 'node:assert/strict';
import { getSignAtlas, getSignMaterial, disposeSignAtlas, GLYPH_CELL as cell } from '../src/sign-glyphs.js';
import { bakeGlyphSign, countSignVerts } from '../src/signs.js';

const img = new Uint8ClampedArray(cell*cell*4);
img[(32*cell + 32)*4 + 3] = 213;
const original = globalThis.OffscreenCanvas;
globalThis.OffscreenCanvas = class {
  getContext() {
    return {
      fillText() {},
      getImageData: () => ({ data: img }),
      measureText: ch => ch === 'f'
        ? { width: 16, actualBoundingBoxLeft: 7, actualBoundingBoxRight: 13 }
        : { width: 46, actualBoundingBoxLeft: 22, actualBoundingBoxRight: 23 },
    };
  }
};
try {
  const a = getSignAtlas(), mat = getSignMaterial();
  const placements = [[[0,0,0,0,0,0,1,0,0,-1], 0, 4, 1, 1, 2, 1, 0, '서울 f']];
  countSignVerts(placements);
  assert.equal(a.count, 1, 'counting geometry must not rasterise a cold district');
  const glyph = a.glyph('서'), uv = a.uv(glyph, []);
  const width = a.texture.image.width;
  assert.equal(a.texture, mat.map);
  assert.equal(a.adv(glyph), 48/50, 'advance uses the font size, excluding cell padding');
  assert.equal(a.adv(a.glyph('f')), 28/50, 'respect asymmetric side bearings');
  assert.equal(a.adv(a.glyph(' ')), .3);
  assert.equal(a.texture.image.data[32*width+32], 255, 'solid panel swatch');
  assert.equal(a.texture.image.data[32*width+cell-1], 0, 'no leakage into the first character');
  assert.equal(a.texture.image.data[32*width+cell+32], 213);
  const uploads = [];
  const renderer = {
    getContextAttributes: () => ({ antialias:true }),
    copyTextureToTexture(src, dst, { min, max }, offset) {
      assert.equal(dst, a.texture);
      assert.equal(src.image.data, dst.image.data);
      assert.equal(src.format, dst.format);
      assert.deepEqual(offset, min);
      uploads.push([min.x, min.y, max.x, max.y, dst.source.dataReady]);
    },
  };
  a.flush();
  mat.onBeforeRender(renderer);
  assert.equal(mat.alphaToCoverage, true);
  assert.deepEqual(uploads[0], [0, 0, 4*cell, cell, false]);
  assert.equal(a.texture.source.dataReady, true);
  assert.equal(a.glyph('서'), glyph);
  assert.equal(a.flush(), false);
  mat.onBeforeRender(renderer);
  assert.equal(uploads.length, 1);
  a.glyph('울');
  a.flush();
  mat.onBeforeRender(renderer);
  assert.deepEqual(uploads[1], [4*cell, 0, 5*cell, cell, true]);
  let cp = 0x4e00;
  while (a.count <= 1024) a.glyph(String.fromCodePoint(cp++));
  a.flush();
  mat.onBeforeRender(renderer);
  assert.deepEqual(uploads[2], [0, 0, width, 17*cell, false]);
  assert.equal(a.texture.source.dataReady, true);
  assert.equal(mat.userData.uSgVScale.value, 2);
  assert.deepEqual(a.uv(glyph, []), uv);
  assert.equal(a.texture.image.data[32*width+cell+32], 213);
  while (a.count < 4096) a.glyph(String.fromCodePoint(cp++));
  assert.equal(a.glyph('한'), 0);
  const B = {v:0,i:0}, [v,i] = countSignVerts(placements);
  for (const k of ['pos','norm','uv','col','em','idx']) B[k] = new Float32Array(3*v + i);
  const p = placements[0];
  bakeGlyphSign(B, [...p.slice(0,8),'서'], a);
  const known = B.v;
  B.v = B.i = 0;
  bakeGlyphSign(B, [...p.slice(0,8),'서한'], a);
  assert.equal(B.v, known, 'a full atlas must not turn an unknown letter into a solid square');
  console.log('[PASS] Shared sign ink, partial texture uploads, atlas growth and exhaustion');
} finally {
  disposeSignAtlas();
  if (original) globalThis.OffscreenCanvas = original; else delete globalThis.OffscreenCanvas;
}
