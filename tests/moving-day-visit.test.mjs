import test from 'node:test';
import assert from 'node:assert/strict';
import { raster, camera, FLOOR } from '../public/journey/move/visit/raster.js';
import { house, route } from '../public/journey/move/visit/house.js';
import { shapes } from '../public/journey/move/visit/shape.js';
import { neighbours } from '../public/journey/move/stories.js';
import { roomPlan, floorState, neighbours as adjacent } from '../public/journey/move/room.js';

test('nearest surface wins independent of order and the next view clears every hit', () => {
  const view = camera(201, 201, 0);
  const screen = raster(201, 201);
  const scene = [];
  shapes(scene, [0, 1.08, 0], 3).box(0, -.2, 0, 1, .4, 1, '#995544');
  shapes(scene, [0, 1.08, 0], 5).box(0, -.1, 0, .5, .2, .5, '#449955');
  for (const order of [scene, scene.slice().reverse()]) {
    screen.draw(order, view, false);
    assert.equal(screen.pick(100, 100), 3);
    assert.equal(screen.pick(-1, 100), -1);
    assert.equal(screen.pick(201, 100), -1);
  }
  screen.draw([], view, true);
  assert.equal(screen.pick(100, 100), -1);
});

test('the model reflects the actual placement, including an item moved after unloading', () => {
  const room = roomPlan(0);
  const options = { at: room.door, path: [], turn: 0 };
  const view = camera(416, 416, 1, true);
  const screen = raster(416, 416);
  for (const [at, vertical] of [[0, false], [23, true]]) {
    const floor = floorState(room, [[0, at, vertical]]);
    const scene = house({ room, floor }, neighbours[0], 0, view, options);
    screen.draw(scene, view, false);
    const [x, y] = view.project(at % 7 - 3, .74, Math.floor(at / 7) - 3);
    assert.equal(screen.pick(x, y), 0);
  }
});

for (const [level, person] of neighbours.entries()) {
  test(person.id + ' has ten pickable models and a walk between consecutive items', () => {
    const room = roomPlan(level);
    const floor = floorState(room, room.solution);
    const state = { room, floor };
    const options = { at: room.door, path: [], turn: 0 };
    const seen = new Set();
    const screen = raster(320, 280);
    for (let q = 0; q < 4; q++) {
      const view = camera(320, 280, q, q % 2 === 0);
      const scene = house(state, person, level, view, options);
      const day = screen.draw(scene, view, false).slice();
      assert.notDeepEqual(screen.draw(scene, view, true), day);
      for (let y = 0; y < screen.height; y++) for (let x = 0; x < screen.width; x++) {
        const hit = screen.pick(x, y);
        if (hit >= 0 && hit < FLOOR) seen.add(hit);
      }
    }
    assert.deepEqual(seen, new Set(floor.placed.keys()));
    let at = room.door;
    for (const id of seen) {
      const path = route(state, at, id);
      assert.equal(path[0], at);
      for (const [i, cell] of path.entries()) {
        assert.equal(floor.grid[cell], null);
        if (i) assert.ok(adjacent(path[i - 1]).includes(cell));
      }
      at = path.at(-1);
      assert.ok(floor.placed.get(id).some(cell => adjacent(at).includes(cell)));
    }
    assert.equal(route(state, at, FLOOR + room.door).at(-1), room.door);
    assert.deepEqual(route(state, at, FLOOR + room.floor.indexOf('#')), []);
    assert.deepEqual(route(state, at, FLOOR + room.solution[0][1]), []);
  });
}
