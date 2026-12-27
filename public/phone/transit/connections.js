// Reuse the journey game's rail stations, intercity bays and ferry landing
// points. These are wayfinding targets, not claims of through ticketing.
import { RAIL_DATA } from '../../journey/rail-data.js';
import { TERMINALS } from '../../traffic-ext/terminals.js';
import { FERRIES } from '../../traffic-ext/ferries-data.js';

export function connections(project, hubs = []) {
  const points = [];
  function add(kind, name, [x, z], detail) {
    if (Number.isFinite(x) && Number.isFinite(z)) points.push({ kind, name, x, z, detail });
  }
  for (const [i, [name, lat, lon]] of RAIL_DATA.stations.entries()) {
    const lines = RAIL_DATA.lines.filter(([, , calls]) => calls.includes(i)).map(([, title]) => title);
    add('station', name, project(lat, lon), lines.join(', '));
  }
  for (const bay of TERMINALS) add('coach', bay.n, project(bay.lat, bay.lon), '');
  for (const route of FERRIES.routes) {
    for (const berth of [route.a, route.b]) add('port', route.city, berth.land, '');
  }
  for (const [kind, name, lat, lon] of hubs) {
    if (['station', 'coach', 'port'].includes(kind)) add(kind, name, project(lat, lon), '');
  }
  return points;
}

export function nearbyConnections(stop, points, radius = 650) {
  const byKind = new Map();
  for (const point of points) {
    const meters = Math.hypot(stop.x - point.x, stop.z - point.z);
    if (meters > radius || meters >= (byKind.get(point.kind)?.meters ?? Infinity)) continue;
    byKind.set(point.kind, { point, meters });
  }
  return [...byKind.values()].sort((a, b) => a.meters - b.meters);
}
