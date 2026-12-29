// One instance serves one active area. The game keeps the stop labels,
// road geometry and player state on its side.
import { createPlanner } from '../../app-ext/regional-transit/planner.js';
import { projectedX, projectedZ } from '../../app-ext/regional-transit/planner-walk.js';

let planner;
self.onmessage = ({ data }) => {
  if (data.positions) {
    const { positions, routes } = data;
    // Service offsets consume the survey coordinates synchronously. Only
    // the lazy walking grid needs positions afterwards, in game metres.
    const stops = { length: positions.length / 2, positions };
    planner = createPlanner({ stops, routes });
    const point = { lat: 0, lon: 0 };
    for (let i = 0; i < positions.length; i += 2) {
      point.lat = positions[i];
      point.lon = positions[i + 1];
      positions[i] = projectedX(point);
      positions[i + 1] = projectedZ(point);
    }
    const { shifts } = data;
    // Indices are unscaled in both formats. Divide rather than multiply
    // by 0.1 to recover the exact doubles used on the phone.
    const scale = shifts instanceof Int32Array ? 10 : 1;
    for (let k = 0; k < shifts?.length; k += 3) {
      const index = 2 * shifts[k];
      positions[index] = shifts[k + 1] / scale;
      positions[index + 1] = shifts[k + 2] / scale;
    }
    // serviceFor owns the normalized times and offsets. This worker's
    // private route copies only need stop order and provenance afterwards.
    for (const route of routes) {
      if (route.departures) route.departures = null;
      if (route.previousDepartures) route.previousDepartures = null;
      if (route.nextDepartures) route.nextDepartures = null;
      if (route.offsets) route.offsets = null;
    }
    return;
  }
  const { id, from, to, minute } = data;
  self.postMessage({ id, journey: planner.plan(from, to, minute, data.options) });
};
