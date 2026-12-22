// Points of the realistic people that live on the graphics chip alone (public/people/batch.js). Three makes the buffer of an
// attribute from its array and keeps both. Here the buffer is made first, at its full size, and Three takes it as it is; the
// array stays empty and only tells the kind of number. Small whole numbers also keep their size: Three would widen them to
// 32 bits, which only buffers read by compute shaders need.
const often = 0x88E8, writing = 0x8F37;

// attribute: a BufferAttribute with an empty array and its `count` set. Null when the renderer is not ready yet.
export function ownBuffer(renderer, attribute, index = false) {
  const { backend } = renderer, { device, gl } = backend, T = attribute.array.constructor, bytes = T.BYTES_PER_ELEMENT, size = attribute.count * attribute.itemSize * bytes;
  if (!renderer.initialized || !size) return null;
  if (attribute.itemSize * bytes % 4) throw new Error('people: a point must fill whole groups of four bytes');
  const fit = from => (from.constructor === T ? from : new T(from));
  if (device) {
    const buffer = device.createBuffer({ label: 'people', size, usage: (index ? GPUBufferUsage.INDEX : GPUBufferUsage.VERTEX) | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST });
    backend.get(attribute).buffer = buffer;
    return { write: (from, at) => device.queue.writeBuffer(buffer, at * bytes, fit(from)), free() { buffer.destroy(); backend.delete(attribute); } };
  }
  const bufferGPU = gl.createBuffer(), bufferType = index ? gl.ELEMENT_ARRAY_BUFFER : gl.ARRAY_BUFFER;
  if (index && backend.state.currentVAO !== null) backend.state.resetVertexState(); // binding an index buffer would change the open vertex array
  gl.bindBuffer(bufferType, bufferGPU); gl.bufferData(bufferType, size, often); gl.bindBuffer(bufferType, null);
  const type = { Float32Array: gl.FLOAT, Int8Array: gl.BYTE, Uint8Array: gl.UNSIGNED_BYTE, Int16Array: gl.SHORT, Uint16Array: gl.UNSIGNED_SHORT, Uint32Array: gl.UNSIGNED_INT }[T.name];
  backend.set(attribute, { bufferGPU, bufferType, type, byteLength: size, bytesPerElement: bytes, version: attribute.version, pbo: undefined, isInteger: type === gl.UNSIGNED_INT, id: 'people-' + ++made });
  return { write(from, at) { gl.bindBuffer(writing, bufferGPU); gl.bufferSubData(writing, at * bytes, fit(from)); gl.bindBuffer(writing, null); }, free() { gl.deleteBuffer(bufferGPU); backend.delete(attribute); } };
}
let made = 0;
