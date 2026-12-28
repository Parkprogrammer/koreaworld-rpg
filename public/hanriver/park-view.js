// Matrix uploads happen before mesh.onBeforeRender. Cull in the scene hook,
// after camera changes, and chain the other city passes. Visits may overlap
// in tests, or another system may wrap our hook before we leave.
const watching = new WeakMap();
function beforePark(scene, draw) {
  let group = watching.get(scene);
  if (!group) {
    const before = scene.onBeforeRender, views = new Set();
    function render(renderer, target, cam, ...args) {
      before?.call(this, renderer, target, cam, ...args);
      for (const fn of views) fn(renderer, cam);
    }
    group = { before, views, render };
    watching.set(scene, group);
    scene.onBeforeRender = render;
  }
  group.views.add(draw);
  return () => {
    group.views.delete(draw);
    if (group.views.size || scene.onBeforeRender !== group.render) return;
    scene.onBeforeRender = group.before;
    watching.delete(scene);
  };
}

// Bank and plaza instances are placed directly in world coordinates.
// Every view of a tree keeps the same trunk, leaves and two colour rows.
export function watchPark(T, scene, views) {
  const frustum = new T.Frustum(), projection = new T.Matrix4();
  return beforePark(scene, (renderer, cam) => {
    const use = cam.isPerspectiveCamera && !cam.isArrayCamera && !renderer.isWebGPURenderer;
    const planes = use && frustum.setFromProjectionMatrix(projection.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).planes;
    const eye = use && cam.matrixWorld.elements;
    const shade = renderer.shadowMap?.enabled !== false;
    for (const v of views) v?.draw(planes, eye, shade);
  });
}

// Use the authored radius for reeds and willows. For trees derive a bound
// from the original models and each tree's own rotation and scale.
export function instanceView(meshes, radius, far = Infinity) {
  const source = meshes[0].instanceMatrix.array, all = new Float32Array(source.length);
  const seen = new Uint8Array(source.length / 16);
  const radii = radius ? null : new Float32Array(seen.length);
  const colors = meshes.map(m => m.instanceColor?.array.slice());
  let reach = 0, count = 0;
  for (const m of meshes) {
    m.frustumCulled = false;
    if (radii) {
      m.geometry.computeBoundingSphere();
      const b = m.geometry.boundingSphere;
      reach = Math.max(reach, b.radius + b.center.length() + .1); // leaf motion
    }
  }
  const limit = (far + (radius || 0)) ** 2;
  return {
    reset(n) {
      count = n;
      all.set(source.subarray(0, n * 16));
      seen.fill(1, 0, n);
      if (radii) for (let i = 0, j = 0; i < n; i++, j += 16) {
        // The three axes are orthogonal, only their lengths differ.
        const x = all[j] ** 2 + all[j + 1] ** 2 + all[j + 2] ** 2;
        const y = all[j + 4] ** 2 + all[j + 5] ** 2 + all[j + 6] ** 2;
        const z = all[j + 8] ** 2 + all[j + 9] ** 2 + all[j + 10] ** 2;
        radii[i] = reach * Math.sqrt(Math.max(x, y, z));
      }
    },
    draw(planes, eye, shade) {
      if (!count || !meshes.some(m => m.visible)) return;
      // Keep every shadow caster, including on frames that reuse the map.
      if (shade && meshes.some(m => m.castShadow)) planes = null;
      if (!planes && meshes[0].count === count) return;
      let changed = false, n = 0;
      for (let i = 0, j = 12; i < count; i++, j += 16) {
        let keep = 1;
        if (planes) {
          const x = all[j], y = all[j + 1], z = all[j + 2], r = radius || radii[i];
          if (limit < Infinity && (x - eye[12]) ** 2 + (y - eye[13]) ** 2 + (z - eye[14]) ** 2 > limit) keep = 0;
          else for (let k = 0; k < 6; k++) {
            const p = planes[k], normal = p.normal;
            if (x * normal.x + y * normal.y + z * normal.z + p.constant < -r) { keep = 0; break; }
          }
        }
        if (seen[i] !== keep) { changed = true; seen[i] = keep; }
        if (!keep) continue;
        // Until the first change, the compacted prefix is still in place.
        if (changed) for (let m = 0; m < meshes.length; m++) {
          const dst = meshes[m].instanceMatrix.array;
          for (let k = 0; k < 16; k++) dst[n * 16 + k] = all[i * 16 + k];
          if (colors[m]) for (let k = 0; k < 3; k++) meshes[m].instanceColor.array[n * 3 + k] = colors[m][i * 3 + k];
        }
        n++;
      }
      if (!changed) return;
      for (const m of meshes) {
        m.count = n;
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
      }
    },
  };
}
