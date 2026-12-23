import { SRGBColorSpace } from 'three/webgpu';

// The card's side of public/lib/picture-stream.js: a picture of a palace hall of which only the levels the screen can show
// are on the card. Its textures never carry an image, so for Three they are pictures that have not arrived yet, and Three
// asks for its shared stand-in. Here such a texture gets the levels that are there, and all of them move on together
// when finer or coarser ones arrive.
const formatOf = t => t.colorSpace === SRGBColorSpace ? 'rgba8unorm-srgb' : 'rgba8unorm';
const blockSize = f => f.startsWith('astc') ? 1 : 4;
const sizeOf = t => { let s = 0; for (let l = 0; l < t.mipLevelCount; l++) { const a = Math.max(1, t.width >> l), b = Math.max(1, t.height >> l); s += blockSize(t.format) === 1 ? (a + 3 >> 2) * (b + 3 >> 2) * 16 : a * b * 4; } return s; };

export function streamPictures(renderer, shares, packer) {
  const { backend, _textures: textures } = renderer, { device } = backend, { createDefaultTexture, destroyTexture } = backend, { updateTexture } = textures;
  const held = new WeakMap(), owner = new WeakMap(); // source -> format -> picture, texture -> picture
  const pause = () => new Promise(done => setTimeout(done, 60)), stats = { count: 0, bytes: 0 };
  // Something drawn earlier in this frame may still show it.
  const drop = card => { if (!card) return; stats.count--; stats.bytes -= sizeOf(card); setTimeout(() => card.destroy(), 1000); };
  // Copies are born with a version above zero. Three would then look for an image, find none and give them nothing to show.
  textures.updateTexture = function (texture, options) { if (texture.source?.streamed) texture.version = 0; return updateTexture.call(this, texture, options); };
  backend.createDefaultTexture = function (texture) {
    const picture = held.get(texture.source)?.get(formatOf(texture));
    if (!picture) return createDefaultTexture.call(this, texture);
    Object.assign(this.get(texture), { texture: picture.card, format: picture.card.format });
    picture.textures.add(texture); owner.set(texture, picture);
  };
  backend.destroyTexture = function (texture, standIn) {
    const picture = owner.get(texture);
    if (picture) {
      owner.delete(texture); picture.textures.delete(texture);
      if (!picture.textures.size) { drop(picture.card); picture.all.delete(picture.format); }
    }
    destroyTexture.call(this, texture, standIn);
  };
  // The levels of a picture from `skip` on, packed if the card can and little is lost.
  async function build(bitmap, format, skip, alive) {
    const { width, height } = bitmap, U = GPUTextureUsage, usage = U.TEXTURE_BINDING | U.COPY_SRC | U.COPY_DST | U.RENDER_ATTACHMENT, count = Math.floor(Math.log2(Math.max(width, height))) + 1;
    let card = device.createTexture({ label: 'streamed', size: [width, height], format, mipLevelCount: count, usage });
    device.queue.copyExternalImageToTexture({ source: bitmap }, { texture: card }, [width, height]);
    if (count > 1) backend.textureUtils._generateMipmaps(card);
    if (skip) {
      const size = l => [Math.max(1, width >> l), Math.max(1, height >> l)], whole = card, encoder = device.createCommandEncoder();
      card = device.createTexture({ label: 'streamed', size: size(skip), format, mipLevelCount: count - skip, usage });
      for (let l = skip; l < count; l++) encoder.copyTextureToTexture({ texture: whole, mipLevel: l }, { texture: card, mipLevel: l - skip }, size(l));
      device.queue.submit([encoder.finish()]); whole.destroy();
    }
    if (packer?.encode && card.width % 4 === 0 && card.height % 4 === 0) try {
      const { texture } = await packer.encode(card, { rest: pause });
      if (texture) { card.destroy(); card = texture; }
    } catch (e) { if (alive()) console.warn('[webgpu]', e.message); }
    return card;
  }
  // bitmap: the picture, whole or already small. Resolves to the bytes on the card, or to 0 when the hall left meanwhile.
  async function send(maps, bitmap, skip, alive) {
    const groups = new Map(); let bytes = 0;
    for (const t of maps) { const f = formatOf(t); if (!groups.has(f)) groups.set(f, []); groups.get(f).push(t); }
    for (const [format, list] of groups) {
      const card = await build(bitmap, format, skip, alive);
      if (!alive()) { card.destroy(); return 0; }
      const { source } = list[0]; let all = held.get(source), picture;
      if (!all) held.set(source, all = new Map());
      picture = all.get(format);
      const old = picture?.card;
      if (!picture) all.set(format, picture = { format, all, textures: new Set(), card });
      picture.card = card; stats.count++; stats.bytes += sizeOf(card);
      for (const t of list) {
        renderer.initTexture(t);
        if (owner.get(t) !== picture) { picture.textures.add(t); owner.set(t, picture); }
      }
      shares.point(renderer, picture.textures, card, card.format); drop(old);
      bytes += sizeOf(card);
    }
    return bytes;
  }
  return Object.assign(stats, { send, get packs() { return !!packer?.encode; } });
}
