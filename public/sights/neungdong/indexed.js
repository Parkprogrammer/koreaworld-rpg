// Sculpt emits independent triangles. Reuse identical corners within each
// primitive without joining two colours, hard normals, UV seams or joints.
export function indexCorners(T, geometry) {
  const attrs = Object.entries(geometry.attributes);
  const { position } = geometry.attributes,
    p = position.array;
  const other = attrs
    .filter(([k]) => k !== 'position')
    .map(([, a]) => new Uint32Array(a.array.buffer, a.array.byteOffset, a.array.byteLength / 4));
  // Normal, colour, UV and both skin attributes each take four bytes.
  const index = new Uint16Array(position.count);
  let count = 0;
  for (let i = 0; i < position.count; i++) {
    const first = Math.max(0, count - 64);
    let j = count - 1;
    search: for (; j >= first; j--) {
      if (p[3 * i] !== p[3 * j] || p[3 * i + 1] !== p[3 * j + 1] || p[3 * i + 2] !== p[3 * j + 2]) continue;
      for (const a of other) if (a[i] !== a[j]) continue search;
      index[i] = j;
      break;
    }
    if (j >= first) continue;
    p.copyWithin(3 * count, 3 * i, 3 * i + 3);
    for (const a of other) a[count] = a[i];
    index[i] = count++;
  }
  for (const [name, a] of attrs) {
    geometry.setAttribute(name, new T.BufferAttribute(a.array.slice(0, count * a.itemSize), a.itemSize, a.normalized));
  }
  geometry.setIndex(new T.BufferAttribute(index, 1));
}
