// Reuse the journey game's rail stations, intercity bays and ferry landing
// points. These are wayfinding targets, not claims of through ticketing.
import { RAIL_DATA } from '../../journey/rail-data.js';
import { TERMINALS } from '../../traffic-ext/terminals.js';
import { FERRIES } from '../../traffic-ext/ferries-data.js';

const stationKey = name => name.replace(/\s+/g, '').replace(/역$/, '');
// Only pair these local hall labels with the corresponding rail marker
// at the same site. The two Pangyo stations serve different lines.
const hallNames = new Map([
  ['판교(경기)', '판교'], ['판교(판교테크노밸리)', '판교'], ['판교(충남)', '판교(서천)'],
  ['진부(오대산)', '진부'], ['울산(통도사)', '울산'], ['여수EXPO', '여수엑스포'], ['경주', '신경주']
]);
const railDetails = RAIL_DATA.stations.map((_, i) =>
  RAIL_DATA.lines.filter(([, , calls]) => calls.includes(i)).map(([, title]) => title).join(', '));

export function connections(project, hubs = []) {
  const points = [], unique = new Set(), rail = new Map();
  function add(kind, name, [x, z], detail = '', reach) {
    if (!Number.isFinite(x) || !Number.isFinite(z) || !name) return;
    const key = JSON.stringify([kind, name, x, z]);
    if (unique.has(key)) return;
    unique.add(key);
    if (kind === 'station') {
      const station = stationKey(name);
      if (detail) {
        if (!rail.has(station)) rail.set(station, []);
        rail.get(station).push({ x, z, detail });
      } else {
        // A station hall may be closer than the route marker. Keep its
        // coordinates for navigation, but carry the rail lines across only
        // when both the name and location identify the same station.
        const match = rail.get(hallNames.get(station) ?? station)?.filter(s => Math.hypot(s.x - x, s.z - z) <= 180);
        if (match?.length === 1) detail = match[0].detail;
      }
    }
    const point = { kind, name, x, z, detail };
    if (reach != null) point.reach = reach;
    points.push(point);
  }
  for (const [i, [name, lat, lon]] of RAIL_DATA.stations.entries()) {
    add('station', name, project(lat, lon), railDetails[i]);
  }
  for (const bay of TERMINALS) add('coach', bay.n, project(bay.lat, bay.lon));
  for (const route of FERRIES.routes) {
    for (const berth of [route.a, route.b]) add('port', route.city, berth.land);
  }
  for (const [kind, name, lat, lon, , reach] of hubs) {
    if (['station', 'coach', 'port'].includes(kind)) add(kind, name, project(lat, lon), '', reach);
  }
  return points;
}

export function nearbyConnections(stop, points, radius = 650) {
  const byKind = new Map(), stations = [];
  for (const point of points) {
    const meters = Math.hypot(stop.x - point.x, stop.z - point.z);
    if (!Number.isFinite(meters) || meters > radius || meters > (point.reach ?? radius)) continue;
    if (point.kind === 'station' && point.detail) stations.push(point);
    if (meters >= (byKind.get(point.kind)?.meters ?? Infinity)) continue;
    byKind.set(point.kind, { point, meters });
  }
  // A large station can have its hall and line marker over 180 m apart.
  // Only borrow lines for an exact name if both points are reachable
  // from this stop and the reachable markers agree. Keep the nearer pin.
  const hall = byKind.get('station');
  if (hall && !hall.point.detail && stations.length) {
    const { name, x, z } = hall.point;
    const key = stationKey(name);
    const lines = new Set(stations.filter(p => stationKey(p.name) === key &&
      Math.hypot(p.x - x, p.z - z) <= 650).map(p => p.detail));
    if (lines.size === 1) hall.point = { ...hall.point, detail: lines.values().next().value };
  }
  return [...byKind.values()].sort((a, b) => a.meters - b.meters);
}
