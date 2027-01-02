// Seven things that Three's node renderer keeps in memory for good and the game cannot afford.
import { isWebKit } from './webkit.js';

// 1. A shader builder leaves its notes on every node it visited, about half a megabyte for a wall. Some nodes keep
// a way back to their builder, so the notes stay alive with the material. Nothing reads them once the shader exists.
const empty = v => v instanceof Set ? new Set() : v instanceof WeakMap ? new WeakMap() : Array.isArray(v) ? [] : typeof v === 'string' ? null : {};
const NOTES = ['nodes', 'sequentialNodes', 'updateNodes', 'updateBeforeNodes', 'updateAfterNodes', 'hashNodes', 'vertexShader', 'fragmentShader', 'flowNodes', 'flowCode',
  'uniforms', 'structs', 'types', 'bindings', 'bindGroups', 'attributes', 'bufferAttributes', 'varyings', 'codes', 'vars', 'declarations', 'chaining', 'stacks', 'flowsData'];
export function forgetBuilders(nodes) {
  const make = nodes._createNodeBuilderState;
  nodes._createNodeBuilderState = function (builder) {
    const state = make.call(this, builder);
    for (const k of NOTES) if (builder[k]) builder[k] = empty(builder[k]);
    for (const c of [builder.cache, builder.globalCache]) c.nodesData = new WeakMap();
    return state;
  };
}

// 2. The game drops its copy of large still meshes in onUpload, which Three calls in WebGLRenderer only. Here a mesh
// may still be repacked by ports/life-buffers.js when it is first drawn, so the copy goes a little later.
const WAIT = 4000; // ms
// renderer: with it, still shapes rest outside the page's memory once the card has them (public/lib/geometry-rest.js).
export function releaseUploads(attributes, renderer = null, now = () => performance.now()) {
  const update = attributes.update, queue = [];
  const rest = a => { if (a.isInterleavedBufferAttribute) a = a.data; if (a._r !== undefined) { const d = renderer.backend.get(a); globalThis.__koopRest?.up(a, d.koopPlace ?? d.buffer, renderer.getContext()); } };
  attributes.update = function (attribute, type) {
    const known = this.has(attribute) && this.get(attribute).version !== undefined;
    // Three also sends anything marked as often changed to the GPU for every draw, changed or not. WebGLRenderer looks at
    // the version only. At Gangnam it was 15 MB in 190 parts a frame, a third of the time the renderer took.
    if (known && this.get(attribute).version >= attribute.version) return;
    update.call(this, attribute, type);
    if (renderer && type < 3) rest(attribute); // points and indices
    if (!known && Object.hasOwn(attribute, 'onUploadCallback')) queue.push([now() + WAIT, attribute]);
  };
  return () => { while (queue.length && queue[0][0] <= now()) queue.shift()[1].onUploadCallback(); };
}

// 3. Instanced meshes are made with room for the busiest street, and Three puts the whole room on the graphics card: 13 MB
// at Gangnam, of which .3 were drawn. Here a buffer holds what is drawn and a little more, and grows when a mesh draws more.
// scripts/vite-three-lean.mjs does the same for WebGL. An attribute whose onUpload drops the array stays whole, unless it
// says keepsArray.
const LATER = 1000; // ms until a buffer that was replaced is surely out of use
// Slots nobody has set are left empty by the build (lazyRooms in scripts/vite-webgpu.mjs) and stand for the identity matrix.
export function place(array, from, to) {
  for (let i = from; i < to; i += 16) {
    if (array[i + 15] !== 0) continue;
    let k = 0;
    while (k < 15 && array[i + k] === 0) k++;
    if (k === 15) array[i] = array[i + 5] = array[i + 10] = array[i + 15] = 1;
  }
}
export function snugInstances(renderer) {
  const { backend, _geometries: geometries } = renderer, { device } = backend, create = backend.createAttribute, update = backend.updateAttribute, destroy = backend.destroyAttribute, draw = backend.draw, refresh = geometries.updateForRender;
  const stats = { saved: 0, grown: 0 }, V = GPUBufferUsage;
  let count = -1; // copies of the mesh whose attributes are being asked for
  geometries.updateForRender = function (o) { count = o.object.isInstancedMesh === true ? o.object.count : -1; try { refresh.call(this, o); } finally { count = -1; } };
  const matrices = a => a.itemSize === 16 && a.isInstancedBufferAttribute === true && a.array instanceof Float32Array;
  const fits = a => a.isInstancedBufferAttribute === true && !a.isStorageInstancedBufferAttribute && a.meshPerAttribute === 1 && (a.keepsArray === true || !Object.hasOwn(a, 'onUploadCallback'));
  function hold(a, n) {
    const room = Math.min(a.count, Math.max(8, Math.ceil(n * 1.25))), size = a.itemSize * a.array.BYTES_PER_ELEMENT;
    if (matrices(a)) place(a.array, 0, room * 16);
    // A place in a shared buffer where the lists are shared (7 below), else a buffer of its own.
    const spot = renderer.lists?.lend(a, room * size), buffer = spot ? spot.buffer : device.createBuffer({ label: a.name, size: room * size, usage: V.VERTEX | V.COPY_SRC | V.COPY_DST });
    device.queue.writeBuffer(buffer, spot ? spot.at : 0, a.array, 0, room * a.itemSize);
    // This upload covers the whole allocation. When more instances
    // become visible, hold reads the longer prefix from the CPU again.
    a.clearUpdateRanges();
    stats.saved += (a.count - room - (a.koopRoom === undefined ? 0 : a.count - a.koopRoom)) * size;
    backend.get(a).buffer = buffer; a.koopRoom = room;
  }
  backend.createAttribute = function (attribute) {
    const a = this.getBufferAttribute(attribute);
    if (this.get(a).buffer === undefined) {
      const small = a.array.BYTES_PER_ELEMENT < 4, tight = a.itemSize * a.array.BYTES_PER_ELEMENT % 4 === 0;
      if (count >= 0 && tight && fits(a)) return hold(a, count);
      // Three widens small whole numbers to 32 bits, four times the size for the paint of the cars. A card reads them as they
      // are when a point fills whole groups of four bytes.
      if (small && tight && a === attribute && !a.normalized && !a.isStorageBufferAttribute && !a.isStorageInstancedBufferAttribute) {
        const spot = renderer.lists?.lend(a, a.array.byteLength), buffer = spot ? spot.buffer : device.createBuffer({ label: a.name, size: a.array.byteLength, usage: V.VERTEX | V.COPY_SRC | V.COPY_DST });
        device.queue.writeBuffer(buffer, spot ? spot.at : 0, a.array); this.get(a).buffer = buffer;
        return;
      }
      if (matrices(a)) place(a.array, 0, a.array.length);
    }
    create.call(this, attribute);
  };
  backend.updateAttribute = function (attribute) {
    const a = this.getBufferAttribute(attribute), room = a.koopRoom;
    if (room === undefined) { if (matrices(a)) place(a.array, 0, a.array.length); return update.call(this, attribute); }
    const { buffer, koopPlace: spot } = this.get(a), { array, itemSize, updateRanges: ranges } = a, end = room * itemSize, bytes = array.BYTES_PER_ELEMENT, base = spot ? spot.at : 0;
    const send = (from, to) => {
      if (itemSize === 16) { from -= from % 16; place(array, from, to); }
      const per = 4 / bytes; from -= from % per; to = Math.ceil(to / per) * per;
      if (to > from) device.queue.writeBuffer(buffer, base + from * bytes, array, from, to - from);
    };
    if (ranges.length) { for (const r of ranges) send(r.start, Math.min(end, r.start + r.count)); a.clearUpdateRanges(); } else send(0, end);
  };
  backend.destroyAttribute = function (attribute) { destroy.call(this, attribute); this.getBufferAttribute(attribute).koopRoom = undefined; };
  backend.draw = function (o, info) {
    if (o.object.isInstancedMesh === true) {
      const n = o.object.count, list = o.getVertexBuffers();
      for (let i = 0; i < list.length; i++) if (list[i].koopRoom < n) {
        const a = list[i], { buffer: old, koopPlace: spot } = this.get(a);
        if (a.koopRoom >= a.count) continue;
        hold(a, n); stats.grown++; if (spot) renderer.lists.back(spot); else setTimeout(() => old.destroy(), LATER);
        // The pass remembers which lists are set by their attribute, which is still the same one.
        const { currentSets: sets } = this.get(o.context); if (sets) sets.attributes = {};
      }
    }
    return draw.call(this, o, info);
  };
  return stats;
}

// 4. Three lists every object it has drawn, with its shape, until its material is thrown away. The signs, fences and rails of a street
// share one material for the whole visit, so the old ones stayed listed after the street was gone: about 250 MB for each trip around
// Seoul, on and on. WebGLRenderer keeps no such list. Here an object that hangs in no scene and was not drawn for a while is forgotten.
// If it comes back it is listed again, with the same shader (keep-pipelines.js holds it for a while longer).
const LOOSE = 15000, LOOK = 48, MOST = 6; // ms without a scene, objects looked at and forgotten in one picture
export function forgetStrays(objects, backend, now = () => performance.now(), wait = LOOSE) {
  const list = objects._renderObjects, draw = backend.draw, stats = { forgotten: 0 };
  let clock = now(), at = list.values();
  backend.draw = function (o, info) { o.koopSeen = clock; o.koopOwn ??= !hangs(o); return draw.call(this, o, info); };
  const hangs = o => {
    let top = o.object;
    while (top.parent) top = top.parent;
    return top.isScene === true;
  };
  // Called once a picture, between two draws.
  function sweep() {
    clock = now();
    for (let looked = 0, gone = 0; looked < LOOK && gone < MOST; looked++) {
      const { value: o, done } = at.next();
      if (done) { at = list.values(); break; }
      // Shadow batches and steps over the picture never hang in a scene: they stay until their shape is thrown away.
      if (o.koopOwn && o.attributes !== null || hangs(o)) { o.koopLoose = undefined; continue; }
      o.koopLoose ??= clock;
      if (clock - Math.max(o.koopLoose, o.koopSeen ?? 0) > wait) { o.dispose(); stats.forgotten++; gone++; }
    }
  }
  return { sweep, stats };
}

// 5. Three keeps the module of every shader for as long as the shader lives, and a browser keeps the read text of a module
// (its whole tree, some seventy times the size of the text) for as long as the page holds the module: 380 modules, 8 MB of
// text, 620 MB in the graphics process of Chrome at Gangnam. A pipeline that is built keeps what it needs by itself. So the
// page lets go of a module a little after the last pipeline was made from it, and asks again with the same text when a
// new pipeline wants it, which is rare after the start: the browser knows the text and reads it again only then.
// Put this on before anything else wraps createProgram, so that it sees the text that is really sent. Not in Safari: a text
// that is sent again goes through the narrow queue of webkit.js, and what its modules cost there is not measured.
const LENT = 5000; // ms
export function lendModules(backend, hold = LENT, now = () => performance.now()) {
  const make = backend.createProgram, drop = backend.destroyProgram, lent = new Map(), stats = { again: 0, held: 0 };
  let next = 0;
  backend.createProgram = function (program) {
    make.call(this, program);
    const data = this.get(program), { device } = this, { entryPoint } = data.module, code = program.code, state = { module: data.module.module, used: now() }, label = state.module.label;
    // Three copies the own fields into what it asks a pipeline with, so the module is one of them.
    data.module = Object.defineProperty({ entryPoint }, 'module', { enumerable: true, get() {
      state.used = now();
      if (state.module === null) { state.module = device.createShaderModule({ label, code }); stats.again++; stats.held++; }
      return state.module;
    } });
    lent.set(program, state); stats.held++;
  };
  backend.destroyProgram = function (program) {
    const state = lent.get(program);
    if (state) { lent.delete(program); if (state.module !== null) stats.held--; }
    drop.call(this, program);
  };
  // Called once a picture.
  function sweep() {
    const t = now();
    if (t < next) return;
    next = t + 1000;
    for (const state of lent.values()) if (state.module !== null && t - state.used > hold) { state.module = null; stats.held--; }
  }
  return { sweep, stats };
}

// 6. Three gives every block of values its own buffer, and Direct3D cannot make a buffer smaller than 64 KB: 1,620 blocks with
// .7 MB of values took 100 MB of the graphics card at Gangnam, and as much again in the graphics process. Here the small ones
// are places in shared buffers of 64 KB, and a group is bound to its place. A place that is given back is taken again, emptied,
// by a block of the same size.
const SLAB = 65536, SMALL = 4096;
export function shareBlocks(backend, slabSize = SLAB, most = SMALL) {
  const { device, bindingUtils: utils } = backend, step = device.limits?.minUniformBufferOffsetAlignment || 256;
  const create = backend.createUniformBuffer, destroy = backend.destroyUniformBuffer, update = utils.updateBinding, group = utils.createBindGroup, bind = device.createBindGroup;
  const free = new Map(), stats = { slabs: 0, places: 0, bytes: 0 }, nothing = new Uint8Array(most);
  let last = null, at = slabSize, asked = null;
  function take(size) {
    const list = free.get(size);
    // Three sends only the values that differ from the nothing a new buffer holds, so a place starts as empty as one.
    if (list?.length) { const place = list.pop(); device.queue.writeBuffer(place.buffer, place.at, nothing, 0, size); return place; }
    if (at + size > slabSize) { last = device.createBuffer({ label: 'blocks', size: slabSize, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }); at = 0; stats.slabs++; }
    const place = { buffer: last, at, size };
    at += size;
    return place;
  }
  backend.createUniformBuffer = function (block) {
    const data = this.get(block), size = Math.ceil(block.byteLength / step) * step;
    if (data.buffer !== undefined) return;
    if (!(size > 0 && size <= most)) return create.call(this, block);
    const place = take(size);
    data.buffer = place.buffer; data.koopPlace = place; stats.places++; stats.bytes += size;
  };
  backend.destroyUniformBuffer = function (block) {
    const place = this.get(block).koopPlace;
    if (place === undefined) return destroy.call(this, block);
    let list = free.get(place.size);
    if (!list) free.set(place.size, list = []);
    list.push(place); stats.places--; stats.bytes -= place.size;
    this.delete(block);
  };
  utils.updateBinding = function (binding) {
    const place = backend.get(binding).koopPlace;
    if (place === undefined) return update.call(this, binding);
    // Never past the place: the next block starts there.
    const array = binding.buffer, ranges = binding.updateRanges, bytes = array.BYTES_PER_ELEMENT || 1, room = Math.min(place.size, array.byteLength) / bytes;
    if (ranges.length === 0) { device.queue.writeBuffer(place.buffer, place.at, array, 0, room); return; }
    // The ranges come sorted and apart, as in Three: ones that touch are sent as one.
    for (let i = 0, start = ranges[0].start; i < ranges.length; i++) {
      const end = Math.min(room, ranges[i].start + ranges[i].count), then = ranges[i + 1];
      if (then !== undefined && then.start === end) continue;
      if (end > start) device.queue.writeBuffer(place.buffer, place.at + start * bytes, array, start, end - start);
      if (then !== undefined) start = then.start;
    }
  };
  // Three names the whole buffer when it binds a block. Its list of entries is in the order of the group's bindings.
  utils.createBindGroup = function (bindGroup, layout) { asked = bindGroup; try { return group.call(this, bindGroup, layout); } finally { asked = null; } };
  device.createBindGroup = function (d) {
    if (asked !== null) for (const e of d.entries) {
      const b = asked.bindings[e.binding], place = b?.isUniformBuffer === true ? backend.get(b).koopPlace : undefined;
      if (place !== undefined) e.resource = { buffer: place.buffer, offset: place.at, size: place.size };
    }
    return bind.call(this, d);
  };
  return stats;
}

// 7. Three gives every list of points and every list of indices a buffer of its own. Chrome on Direct3D keeps a buffer that is
// smaller than 4 MB in a place whose size is a power of two, 64 KB at least: at Gangnam 1,900 buffers with 384 MB of numbers
// took 526 MB of the graphics card. Here the lists of at most LIST bytes lie one after the other in shared buffers, and a draw
// sets each by where it lies. A place that is given back is taken again only a second later, as a buffer that was replaced is
// destroyed above: a shadow drawn in the middle of a picture must not write over what the picture has already drawn from.
// A list that Three lays out anew for every change (three small numbers a point) keeps its own.
const SHARED = [1 << 18, 1 << 20, 1 << 22], LIST = 1 << 20;
const patched = new WeakSet();
let drawing = null, drawer = null; // the draw under way, for the encoders
function placeLists(kinds) {
  for (const kind of kinds) {
    const P = kind?.prototype;
    if (!P || patched.has(P)) continue;
    patched.add(P);
    const vertex = P.setVertexBuffer, index = P.setIndexBuffer;
    // The list notes its place itself, which is quicker to read than the renderer's note of it. Another renderer that draws the
    // same list has another place, in a buffer of its own.
    const where = (list, buffer) => { const place = list?.koopSpot; return place !== undefined && place.buffer === buffer ? place : list ? drawer.get(list).koopPlace : undefined; };
    P.setVertexBuffer = function (slot, buffer, offset, size) {
      if (drawing === null || offset !== undefined || buffer.koopShared !== true) return vertex.call(this, slot, buffer, offset, size);
      const place = where(drawing.getVertexBuffers()[slot], buffer);
      return place === undefined ? vertex.call(this, slot, buffer) : vertex.call(this, slot, buffer, place.at, place.size);
    };
    P.setIndexBuffer = function (buffer, format, offset, size) {
      if (drawing === null || offset !== undefined || buffer.koopShared !== true) return index.call(this, buffer, format, offset, size);
      const place = where(drawing.getIndex(), buffer);
      return place === undefined ? index.call(this, buffer, format) : index.call(this, buffer, format, place.at, place.size);
    };
  }
}
export function shareLists(backend, sizes = SHARED, most = LIST, kinds = [globalThis.GPURenderPassEncoder, globalThis.GPURenderBundleEncoder], now = () => performance.now(), wait = LATER) {
  const { device, attributeUtils: utils } = backend, U = GPUBufferUsage, PLAIN = U.VERTEX | U.INDEX | U.COPY_SRC | U.COPY_DST;
  const create = utils.createAttribute, update = utils.updateAttribute, destroy = utils.destroyAttribute, make = device.createBuffer, draw = backend.draw;
  const slabs = [], back = [], tail = new Uint8Array(4), stats = { slabs: 0, places: 0, bytes: 0 };
  let asked = false;
  placeLists(kinds);
  function take(size) {
    for (const slab of slabs) for (let i = 0; i < slab.free.length; i++) {
      const f = slab.free[i];
      if (f[1] < size) continue;
      const at = f[0];
      f[0] += size; if (!(f[1] -= size)) slab.free.splice(i, 1);
      slab.used += size;
      return { buffer: slab.buffer, at, size, slab };
    }
    let bytes = sizes[Math.min(slabs.length, sizes.length - 1)];
    while (bytes < size) bytes *= 2;
    const buffer = make.call(device, { label: 'lists', size: bytes, usage: PLAIN }); buffer.koopShared = true;
    slabs.push({ buffer, free: [[0, bytes]], used: 0 }); stats.slabs++;
    return take(size);
  }
  function give({ at, size, slab }) {
    const { free } = slab;
    let i = free.findIndex(f => f[0] > at);
    if (i < 0) i = free.length;
    free.splice(i, 0, [at, size]);
    if (i + 1 < free.length && at + size === free[i + 1][0]) { free[i][1] += free[i + 1][1]; free.splice(i + 1, 1); }
    if (i && free[i - 1][0] + free[i - 1][1] === at) { free[i - 1][1] += free[i][1]; free.splice(i, 1); }
    if (!(slab.used -= size)) { slab.buffer.destroy(); slabs.splice(slabs.indexOf(slab), 1); stats.slabs--; }
  }
  // A place for list `a` of `size` bytes, a multiple of four, noted for the draws. None for one that is too long.
  const lend = (a, size) => {
    const data = backend.get(a), place = size > most ? undefined : take(size);
    data.koopPlace = a.koopSpot = place;
    if (place !== undefined) { data.buffer = place.buffer; stats.places++; stats.bytes += size; }
    return place;
  };
  const giveBack = place => { place.gone = now(); back.push(place); stats.places--; stats.bytes -= place.size; };
  // Three fills a new buffer through its mapped range. A small plain one gets a sheet of paper instead, the same one every
  // time, and what Three wrote on it, widened and rounded up as Three does it, goes to the place.
  const sheet = new Uint8Array(Math.ceil(most / 8) * 8), paper = { size: 0, getMappedRange: () => sheet.buffer, unmap() {}, destroy() {} };
  device.createBuffer = function (d) {
    if (!asked || d.mappedAtCreation !== true || !d.size || d.size > most || d.usage & ~PLAIN) return make.call(this, d);
    paper.size = d.size; sheet.fill(0, d.size - 4, d.size); // the end of the last group of four, which the numbers may not reach
    return paper;
  };
  utils.createAttribute = function (attribute, usage) {
    const a = backend.getBufferAttribute(attribute), data = backend.get(a);
    if (data.buffer !== undefined) return create.call(this, attribute, usage);
    asked = true;
    try { create.call(this, attribute, usage); } finally { asked = false; }
    if (data.buffer !== paper) return;
    const { size } = paper;
    if (data._paddedItemSize !== undefined) { device.queue.writeBuffer(data.buffer = make.call(device, { label: a.name, size, usage }), 0, sheet, 0, size); return; }
    const place = lend(a, size);
    device.queue.writeBuffer(place.buffer, place.at, sheet, 0, size);
  };
  utils.updateAttribute = function (attribute) {
    const a = backend.getBufferAttribute(attribute), place = backend.get(a).koopPlace;
    if (place === undefined) return update.call(this, attribute);
    const { array, updateRanges: ranges } = a, per = array.BYTES_PER_ELEMENT, length = array.byteLength;
    // Whole groups of four bytes, and never past the place: an array that grew would write over the next list. Numbers of four
    // bytes go as they are; smaller ones are read as bytes, which a list of positions that changes every picture does not pay.
    const bytes = per === 4 ? null : new Uint8Array(array.buffer, array.byteOffset, length);
    const send = (from, to) => {
      from -= from % 4; to = Math.min(Math.ceil(to / 4) * 4, place.size);
      const whole = Math.min(to, length - length % 4);
      if (whole > from) { if (bytes === null) device.queue.writeBuffer(place.buffer, place.at + from, array, from / 4, (whole - from) / 4); else device.queue.writeBuffer(place.buffer, place.at + from, bytes, from, whole - from); }
      // The last numbers of an array that does not end on a group of four.
      if (bytes !== null && to > whole && whole >= from && whole < length) { tail.fill(0); tail.set(bytes.subarray(whole)); device.queue.writeBuffer(place.buffer, place.at + whole, tail); }
    };
    if (ranges.length) { for (const r of ranges) send(r.start * per, (r.start + r.count) * per); a.clearUpdateRanges(); } else send(0, length);
  };
  utils.destroyAttribute = function (attribute) {
    const a = backend.getBufferAttribute(attribute), place = backend.get(a).koopPlace;
    if (place === undefined) return destroy.call(this, attribute);
    giveBack(place); backend.delete(a); if (a.koopSpot === place) a.koopSpot = undefined;
  };
  backend.draw = function (o, info) {
    drawing = o; drawer = this;
    try { return draw.call(this, o, info); } finally { drawing = null; }
  };
  // Called for every picture: the places that were given back long enough ago are free again.
  function sweep() { const t = now() - wait; while (back.length && back[0].gone <= t) give(back.shift()); }
  return { sweep, stats, lend, back: giveBack };
}

// 5, 6 and 7 go on the backend as soon as its device is there, before what init() of the renderer puts over them: a module is asked
// again with the text that was sent, which is the one lean-wgsl.js made. A backend that fails and is replaced gets none of them.
// Safari keeps its modules and its buffers: what they take there is not measured.
export function leanBackend(renderer, modules = !isWebKit()) {
  const { backend } = renderer, init = backend.init;
  backend.init = async function (...args) {
    await init.apply(this, args);
    if (!this.isWebGPUBackend) return;
    if (modules) renderer.lent = lendModules(this);
    renderer.blocks = shareBlocks(this);
    if (modules) renderer.lists = shareLists(this);
  };
}
