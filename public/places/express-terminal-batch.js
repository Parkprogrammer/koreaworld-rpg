// One multi-draw of several shapes: the yards and every coach cost a single draw call together. The game leaves three's BatchedMesh out of
//   its bundle, so this fills the renderer's own path (isBatchedMesh, WEBGL_multi_draw) the way public/app-ext/campus-draw.js does.
//   batch(THREE, [geometry...], n, material) -> { mesh, set(i, matrix), shape(i, k), show(i, on), tint(i, color) }. Shapes: position, normal, color, uv, index.
export function batch(THREE, shapes, n, material) {
  const g = new THREE.BufferGeometry(), parts = []; let vertices = 0, indices = 0;
  for (const s of shapes) { s.computeBoundingSphere(); parts.push({ base: vertices, start: indices, count: s.index.count, ball: s.boundingSphere.clone() }); vertices += s.attributes.position.count; indices += s.index.count; }
  for (const [k, size] of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]]) { const a = new Float32Array(vertices * size); shapes.forEach((s, i) => a.set(s.attributes[k].array, parts[i].base * size)); g.setAttribute(k, new THREE.BufferAttribute(a, size)); }
  const index = new Uint32Array(indices); shapes.forEach((s, i) => { const a = s.index.array, { base, start } = parts[i]; for (let k = 0; k < a.length; k++) index[start + k] = a[k] + base; }); g.setIndex(new THREE.BufferAttribute(index, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity);
  const float = () => new THREE.DataTexture(new Float32Array(n * 16), 4, n, 1023, 1015), places = float(), order = new THREE.DataTexture(new Uint32Array(n), n, 1, 1029, 1014), tints = new THREE.DataTexture(new Float32Array(n * 4).fill(1), n, 1, 1023, 1015);
  const items = Array.from({ length: n }, () => ({ k: 0, on: false, ball: new THREE.Sphere(new THREE.Vector3(), 0) })), M = new THREE.Matrix4(), frustum = new THREE.Frustum(), c = new THREE.Color(); places.needsUpdate = order.needsUpdate = tints.needsUpdate = true;
  function list(camera) {
    frustum.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth); const ids = order.image.data; let k = 0, changed = false;
    for (let i = 0; i < n; i++) { const e = items[i]; if (!e.on || !frustum.intersectsSphere(e.ball)) continue; const p = parts[e.k]; if (ids[k] !== i) { ids[k] = i; changed = true; } mesh._multiDrawStarts[k] = p.start * 4; mesh._multiDrawCounts[k++] = p.count; }
    mesh._multiDrawCount = k; if (changed) order.needsUpdate = true;
  }
  const mesh = Object.assign(new THREE.Mesh(g, material), { isBatchedMesh: true, frustumCulled: false, raycast() {}, _matricesTexture: places, _indirectTexture: order, _colorsTexture: tints,
    _multiDrawStarts: new Int32Array(n), _multiDrawCounts: new Int32Array(n), _multiDrawCount: 0, onBeforeRender: (r, s, camera) => list(camera), onBeforeShadow: (r, o, camera, light) => list(light) });
  g.addEventListener('dispose', () => { places.dispose(); order.dispose(); tints.dispose(); });
  const ball = i => { const e = items[i]; e.ball.copy(parts[e.k].ball).applyMatrix4(M.fromArray(places.image.data, i * 16)); };
  return { mesh, items, parts,
    set(i, m) { m.toArray(places.image.data, i * 16); places.needsUpdate = true; ball(i); }, shape(i, k) { items[i].k = k; ball(i); }, show(i, on) { items[i].on = on; }, tint(i, hex) { c.set(hex); tints.image.data.set([c.r, c.g, c.b, 1], i * 4); tints.needsUpdate = true; } };
}
