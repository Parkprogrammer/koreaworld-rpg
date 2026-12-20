// Keep overview, streamed geometry and annotations on one world projection.
// These recorders observe drawing inputs, including the worker boundary.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { drawExitNumbers } from '../public/app-ext/subway.js';
import { makeMiniBase } from '../src/map-base.js';
import { paintStreets } from '../src/map-ink.js';
import { initTerrainOverview, getTerrainOverview } from '../src/streamer.js';
import { setSeoulHeroLandmarks } from '../src/districts.js';
import '../scripts/sync-station-anchors.mjs';

const json = (f) => JSON.parse(readFileSync('public/' + f + '.json'));
const m = json('chunks/manifest'),
  cfg = json('data/streamer-shaders').ui.map;
const { origin, terrain } = m;
initTerrainOverview(m.grid, Uint8Array.from(readFileSync('public/' + terrain.overview)).buffer);
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' != ' + b);

class Path {
  lines = [];
  moveTo(x, z) {
    this.lines.push([[x, z]]);
  }
  lineTo(x, z) {
    this.lines.at(-1).push([x, z]);
  }
  closePath() {}
}

class Surface {
  constructor() {
    this.width = this.height = 460;
    this.canvas = this;
    this.events = [];
  }
  addEventListener() {}
  removeEventListener() {}
  getContext() {
    return this;
  }
  createRadialGradient() {
    return { addColorStop() {} };
  }
  createImageData(w, h) {
    return { data: new Uint8ClampedArray(w * h * 4) };
  }
  putImageData() {}
  measureText(v) {
    return { width: Array.from(v).length * 22 };
  }
  strokeText() {}
  fillText(...args) {
    this.events.push(['text', ...args]);
  }
  translate(...args) {
    this.events.push(['origin', ...args]);
  }
  rotate(...args) {
    this.events.push(['angle', ...args]);
  }
  setTransform(...args) {
    this.events.push(['frame', ...args]);
  }
  drawImage(...args) {
    this.events.push(['image', ...args]);
  }
  beginPath() {
    this.path = new Path();
  }
  moveTo(...p) {
    this.path.moveTo(...p);
  }
  lineTo(...p) {
    if (!this.path.lines.length) this.moveTo(...p);
    else this.path.lineTo(...p);
  }
  stroke(p) {
    this.events.push(['stroke', p || this.path, this.lineWidth, this.strokeStyle]);
  }
  fill(p) {
    if (p) this.events.push(['fill', p]);
  }
  arc(...args) {
    this.events.push(['arc', ...args]);
  }
  setLineDash() {}
  clearRect() {}
  fillRect() {}
  rect() {}
  clip() {}
  save() {}
  restore() {}
  closePath() {}
}
const mini = new Surface(),
  big = new Surface();
const elements = {
  minic: mini,
  bigc: big,
  bigmap: {
    querySelector() {
      return {};
    },
  },
};
globalThis.document = {
  createElement: () => new Surface(),
  getElementById: (id) => elements[id] || null,
  querySelectorAll: () => [],
  body: {
    classList: {
      contains() {
        return false;
      },
      remove() {},
    },
  },
};
globalThis.window = {};
globalThis.Path2D = Path;

const { makeMap } = await import('../src/map.js');
const ifc = json('data/world-static').heroLandmarks.find((p) => p.id === 'ifc-parc1');
assert.ok(ifc);
setSeoulHeroLandmarks([ifc]);
const x = (ifc.lon - origin.lon) * origin.kx,
  z = (origin.lat - ifc.lat) * origin.kz;
const empty = [],
  streamer = { roadsOfChunk: () => empty, collider: { extra: empty, byChunk: new Map() } };
const map = makeMap({ ...m, places: [], mapRoads: [] }, streamer, cfg);
const grid = getTerrainOverview();
for (const [mode, radius] of [
  ['walk', 185],
  ['drive', 320],
  ['fly', 680],
]) {
  for (const miniUp of [true, false])
    for (const camYaw of [0, 0.6, Math.PI / 2, -1.9]) {
      mini.events.length = 0;
      const pos = { x: x + radius * 0.31, z: z - radius * 0.2 };
      const st = { mode, pos, miniUp, camYaw, yaw: camYaw + Math.PI };
      map.drawMini(st, null, true);
      const ppm = 230 / radius,
        ang = miniUp ? 0 : camYaw,
        oy = !miniUp && mode === 'drive' ? 230 * 0.32 : 0;
      const [, tx, ty] = mini.events.find((a) => a[0] === 'origin');
      close(tx, 230);
      close(ty, 230 + oy);
      close(mini.events.find((a) => a[0] === 'angle')[1], ang);
      const [, tile, ox, oz] = mini.events.find((a) => a[0] === 'image');
      assert.equal(tile.width, grid.nx);
      close(ox + (grid.cell * ppm) / 2, (grid.x0 - pos.x) * ppm);
      close(oz + (grid.cell * ppm) / 2, (grid.z0 - pos.z) * ppm);
      const dx = (x - pos.x) * ppm,
        dz = (z - pos.z) * ppm;
      const dot = mini.events.find((a) => a[0] === 'arc' && a[3] === 8);
      assert.ok(dot, 'no fixed landmark point');
      close(dot[1], tx + dx * Math.cos(ang) - dz * Math.sin(ang));
      close(dot[2], ty + dx * Math.sin(ang) + dz * Math.cos(ang));
    }
}
map.dispose();

// An entrance's visible number belongs to the rendered canopy, not the
// station centroid or its unadjusted source. Reserve the mission marker.
{
  const g = new Surface(),
    boxes = [[220, 220, 25, 25]];
  const stations = [{ x: 180, z: 250, exitX: 110, exitZ: 137, exits: [[1, 2, 0, '8']] }];
  const exits = [
    { x: 220, z: 220, e: [1, 2, 0, '9'] },
    { x: 312, z: 289, e: [1, 2, 0, '2-1'] },
  ];
  drawExitNumbers(g, (x, z) => [x, z], 230, boxes, false, stations, exits);
  const numbers = g.events.filter(([k]) => k === 'text');
  assert.equal(numbers.length, 2);
  assert.ok(numbers.some(([, label, u, v]) => label === '8' && u === 110 && v === 138));
  assert.ok(numbers.some(([, label, u, v]) => label === '2-1' && u === 312 && v === 290));
}

// Record messages before acknowledging them. Driving out of the current
// image, loading a national atlas and evicting a lot must be independent.
const pending = [];
let killed = 0,
  closed = 0;
globalThis.Worker = class {
  postMessage(data) {
    pending.push({
      data,
      finish: () =>
        this.onmessage({
          data: {
            close() {
              closed++;
            },
          },
        }),
    });
  }
  terminate() {
    killed++;
  }
};
globalThis.OffscreenCanvas = Surface;
const row = [
  {
    c: 4,
    w: 7.75,
    pts: [
      [4460, 7575],
      [4470, 7600],
    ],
  },
  {
    c: 7,
    w: 2.3,
    pts: [
      [4500, 7550],
      [4510, 7560],
    ],
  },
];
const lot = { k: 0, pts: [4420, 7580, 4428, 7580, 4428, 7590, 4420, 7590], x0: 4420, z0: 7580, x1: 4428, z1: 7590 };
const props = [{ ...lot, k: undefined, bx: 1 }, lot];
const source = {
  roadsOfChunk(i, j) {
    return i === 8 && j === 15 ? row : empty;
  },
  collider: { extra: [], byChunk: new Map([['8,15', props]]) },
};
const base = makeMiniBase(
  source,
  cfg,
  () => null,
  (x, z) => x < 18000,
  () => {}
);
const local = [1, 16, 4400, 7600, 4420, 7700],
  national = [0, 22, 4300, 7500, 4450, 7650];
base.index([local], 0);
base.index([national], 1);
const view = new Surface();
const draw = (x = 4450, z = 7590) => {
  view.events.length = 0;
  base.paint(view, x, z, 1, 230, false);
};
draw();
assert.equal(pending.length, 1);
assert.ok(
  view.events.some(([k, p]) => k === 'stroke' && p.lines[0][0][0] === -50),
  'first frame has a road'
);
assert.equal(pending[0].data.holes.length, 0, 'known empty cell is not missing');
assert.equal(pending[0].data.overview.size, 0);
const paint = new Surface();
paintStreets(paint, pending[0].data);
const segments = paint.events.filter((a) => a[0] === 'stroke' && a[1]?.lines?.length);
for (const r of row)
  assert.ok(
    segments.some(([, p, w]) => Math.abs(w - r.w) < 1e-5 && JSON.stringify(p.lines[0]) === JSON.stringify(r.pts)),
    'streamed road centre and width ' + r.c
  );
const buildings = paint.events.filter((a) => a[0] === 'fill');
assert.deepEqual(buildings[0][1].lines.flat(2), lot.pts);
pending.shift().finish();
draw(4456, 7589);
const [, image, left, top, w] = view.events.find((a) => a[0] === 'image');
assert.ok(image);
assert.equal(left + w / 2, -6);
assert.equal(top + w / 2, 1);
assert.equal(pending.length, 0, 'no raster rebuild for a short pan');
source.collider.byChunk.delete('8,15');
draw();
assert.equal(pending.length, 1, 'tile eviction invalidates the cached image');
draw(-4200, 4400);
assert.equal(view.events.filter((a) => a[0] === 'image').length, 0, 'old streets cannot follow a teleport');
pending.shift().finish();
source.roadsOfChunk = () => null;
draw();
const overview = pending[0].data.overview;
assert.ok(overview.has(local) && !overview.has(national));
assert.ok(pending[0].data.holes.length);
pending.shift().finish();
base.dispose();
assert.equal(killed, 1);
assert.equal(closed, 3);
console.log(
  '[PASS] Minimap terrain samples, world anchors, 24 camera poses, exits, streets, eviction and worker hand-off'
);
