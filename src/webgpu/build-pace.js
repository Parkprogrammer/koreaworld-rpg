// A new kind of object needs a shader, and Three makes it in the middle of the frame that first draws the object.
// Arriving in a new street could ask for a hundred at once. In the running game a frame gets a few milliseconds for
// this. What does not fit is left out of the picture and has its turn in the next frames.
const BUDGET = 6; // ms a frame. One shader always gets through, however long it takes.

export function paceBuilds(renderer) {
  const { _nodes: nodes, _objects: objects, backend } = renderer;
  // Objects left out so far. Three named each kind of shader when it first met the object. A mesh that got its colours
  // while it waited would store the coloured shader under the plain name, and the next plain mesh would fail with it.
  const waiting = new Set();
  let spent = 0;
  const timed = (host, name) => {
    const make = host[name];
    host[name] = function (...args) {
      const t = performance.now();
      try { return make.apply(this, args); } finally { spent += performance.now() - t; }
    };
  };
  // Building runs inside getForRender. Known shaders come back at once and cost nothing here.
  timed(nodes, 'getForRender'); timed(backend, 'createRenderPipeline');
  return {
    on: false, skipped: 0,
    next(scenes) {
      for (const o of waiting) if (objects._renderObjects.has(o) && !o._nodeBuilderState && o.initialCacheKey !== o.getCacheKey()) o.dispose();
      waiting.clear();
      spent = 0; this.skipped = 0; this.scenes = scenes;
    },
    // Asked before an object is drawn, with the arguments of _renderObjectDirect.
    waits(object, material, scene, camera, lights, group, clipping, pass) {
      // Stills drawn aside, such as portraits, are taken once and must be complete.
      if (!this.on || spent < BUDGET || !this.scenes.includes(scene)) return false;
      const o = objects.get(object, material, scene, camera, lights, renderer._currentRenderContext, clipping, pass);
      if (o._nodeBuilderState || nodes.get(o).nodeBuilderState || nodes.nodeBuilderCache.has(o.initialCacheKey)) return false;
      waiting.add(o);
      this.skipped++;
      return true;
    },
  };
}
