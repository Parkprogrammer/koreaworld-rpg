// Deliberately self-contained. This runs only inside the local PC game.
// The original gameplay loop owns motion, activities, weather and time.
// Return only rendering inputs, never a copy of the game singleton or saves.
export function worldFrame(g = globalThis.__game) {
  if (!g || !g.worldFrames) return null;
  const { st, camera } = g;
  if (!['walk', 'drive', 'fly'].includes(st.mode)) return null;
  const pos = st.mode === 'drive' ? st.car.pos : st.pos;
  const finite = (...v) => v.every(Number.isFinite);
  if (!finite(pos.x, pos.y, pos.z)) return null;
  const tile = [Math.floor(pos.x/1000), Math.floor(pos.z/1000)];
  const ox = tile[0]*1000, oz = tile[1]*1000;
  const point = (x, y, z) => [x-ox, y, z-oz];
  const origin = g.manifest.origin;
  const optional = v => Number.isFinite(v) ? v : null;
  const symbol = v => typeof v === 'string' && /^[a-z0-9_-]{1,40}$/i.test(v) ? v : null;
  // IDs persist only during this session. Keep vehicles and pedestrians
  // stable when arrays reorder without serialising a name or account ID.
  const state = globalThis.__koopLocalActors ??= { ids: new WeakMap(), next: 1 };
  const actors = [], seen = new Set();
  function actor(ref, type, model, x, y, z, yaw, speed, scale = 1) {
    // A citizen can belong to both live collections during a handoff.
    // Identity, never appearance or coordinates, determines this overlap.
    if (!finite(x,y,z,yaw) || seen.has(ref)) return;
    seen.add(ref);
    if (!state.ids.has(ref)) state.ids.set(ref, state.next++);
    actors.push([state.ids.get(ref), type, symbol(model), ...point(x,y,z), yaw, optional(speed), optional(scale)]);
  }
  for (const a of g.traffic?.agents ?? []) {
    if (!a?.active || !a.motion) continue;
    const m = a.motion;
    actor(a, 'traffic', a.kind, m[4], m[5], m[6], m[9], m[1]);
  }
  for (const group of [g.npc?.active,g.npc?.crowd]) for (const a of group?.[Symbol.iterator] ? group : []) {
    if (!a || a.ab) continue;
    // Same 48-row bone layout as npc/gait.js. Only a render model and a
    // pose index leave this page. The simulation owns speed and gait.
    const mode = a.gaitMode ?? 0, phase = (mode > 0 ? a.p : a.idlePhase) || 0;
    const row = (mode === 2 ? 32 : mode === 1 ? 0 : 16-mode*4) +
      Math.floor((phase - Math.floor(phase))*(mode > 0 ? 16 : 4));
    const arch = /^kr-[a-z-]+$/.test(a.arch) ? a.arch : 'kr-office-m';
    actor(a, 'citizen', arch + '_' + row, a.x, a.y, a.z, a.yaw, a.spd, a.hs);
  }
  const sun = g.env?.sun, moon = sun?.moon, weather = g.weather;
  // A night preset keeps the astronomical sun under the moon record.
  // The clock can advance even when the sky direction is below its redraw threshold.
  const clockHour = optional(g.clockH?.()) ?? optional(sun?.h);
  const wind = weather?.getWindVector?.(pos.x,pos.y,pos.z,{});
  const eye = camera.position, q = camera.quaternion;
  const yaw = st.mode === 'drive' ? st.car.yaw : st.yaw;
  const phase = (st.walkPhase || 0) / (2 * Math.PI);
  const moving = st.mode === 'walk' && ['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']
    .some(key => g.keys?.has(key));
  const row = moving ? (g.keys.has('ShiftLeft') || g.keys.has('ShiftRight') ? 32 : 0)
    + Math.floor(16 * (phase - Math.floor(phase))) : 16;
  if (!finite(eye.x,eye.y,eye.z,q.x,q.y,q.z,q.w,yaw,camera.fov)) return null;
  return {
    schema: 1, world: 'seoulworld-rpg', frame: g.worldFrames,
    // Boolean only. No form contents or DOM metadata ever leave the game.
    controlsBlocked: !!(globalThis.document?.activeElement?.matches('input,textarea,select,[contenteditable]') ||
      globalThis.document?.body?.classList.contains('ui-modal')),
    axes: ['east','up','south'], units: 'm', tile,
    lat: origin.lat - pos.z/origin.kz, lon: origin.lon + pos.x/origin.kx,
    player: { mode: st.mode, position: point(pos.x,pos.y,pos.z), yaw,
      model: st.mode === 'drive' ? null : 'kr-youth-m_' + row,
      pitch: st.mode === 'drive' ? optional(st.car.pitch) : 0,
      roll: st.mode === 'drive' ? optional(st.car.roll) : 0,
      inside: !!(g.home?.active || g.interact?.inside),
      vehicle: st.mode === 'drive' ? symbol(st.car.id) : null },
    camera: { position: point(eye.x,eye.y,eye.z), quaternion: [q.x,q.y,q.z,q.w],
      verticalFov: camera.fov, aspect: camera.aspect },
    sky: { hour: clockHour, altitude: optional(sun?.alt ?? moon?.sunAlt), azimuth: optional(sun?.az ?? moon?.sunAz),
      night: g.env?.tod === 'night', moonAltitude: optional(moon?.alt),
      moonAzimuth: optional(moon?.az), moonFraction: optional(moon?.frac),
      wind: wind && finite(wind.x,wind.y,wind.z) ? [wind.x,wind.y,wind.z] : [0,0,0],
      weather: symbol(weather?.mode), wet: optional(weather?.wet), snow: optional(weather?.snowCover),
      cloud: optional(weather?.cloudO) },
    actors,
  };
}
