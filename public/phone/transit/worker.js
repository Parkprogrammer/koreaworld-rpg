// One instance serves one active area. The game keeps the stop labels,
// projected world coordinates, road geometry and player state on its side.
import { createPlanner } from '../../app-ext/regional-transit/planner.js';

let planner;
self.onmessage = ({ data }) => {
  if (data.positions) {
    const { positions, routes } = data;
    const stops = new Array(positions.length / 2);
    for (let i = 0; i < stops.length; i++) {
      stops[i] = { lat: positions[i * 2], lon: positions[i * 2 + 1] };
    }
    planner = createPlanner({ stops, routes });
    return;
  }
  const { id, from, to, minute } = data;
  self.postMessage({ id, journey: planner.plan(from, to, minute, data.options) });
};
