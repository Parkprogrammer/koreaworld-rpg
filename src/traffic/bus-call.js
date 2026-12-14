// Gameplay distances in metres, dwell in seconds. The ordinary boarding
// radius stays the same. Only a city bus with open doors can take a signal.
export const BOARD_RADIUS = 16, WAVE_RADIUS = 26;

export function canWaveToBus(st, bus, now = 0) {
  if (st?.mode !== 'walk' || st.bike || st.onGround === false ||
      !bus?.active || !bus.isBus || bus.doorAt == null || (bus.waitUntil && bus.waitUntil <= now) ||
      bus.hw || bus.off || bus.respawn || bus.edge?.dead) return false;
  const p = st.pos, m = bus.motion, stop = bus.edge?.stopS;
  if (!(stop > 0 && Math.abs(stop - m[0]) < 2 && m[2] > 0 && m[1] < .3)) return false;
  const dx = p.x - m[4], dz = p.z - m[6], d2 = dx * dx + dz * dz;
  // Door side, same level. A pedestrian across the road or above a tunnel
  // cannot hold the bus. Never stop moving traffic.
  return d2 >= BOARD_RADIUS ** 2 && d2 < WAVE_RADIUS ** 2 &&
    Math.abs(p.y - m[5]) < 2 && dz * m[7] - dx * m[8] > 0;
}

export function waveToBus(st, bus, now) {
  if (!canWaveToBus(st, bus, now)) return false;
  // One request per stop. Do not reset the deadline on repeated taps.
  if (!bus.waitUntil) bus.waitUntil = now + 6;
  return true;
}

// Count down normal boarding first, including any time NPC riders need.
// Keep the doors open only while waiting for the player. Once aboard, the
// player never has to sit through the unused part of the extra wait.
export function stepBusDoors(bus, dt, now) {
  const m = bus.motion;
  m[2] = Math.max(0, m[2] - dt);
  if (bus.waitUntil > now) {
    m[2] = Math.max(m[2], Math.min(dt, bus.waitUntil - now));
    m[3] = Math.max(m[3], m[2] + 4);
  }
  if (!m[2]) { bus.doorAt = null; bus.waitUntil = 0; }
}
