// Approximate manual road handling. At low speed the wheelbase sets the turn radius.
// At speed, smooth steering saturation limits lateral acceleration (m/s²).
// gk: road grip share of dry (app-ext/fleet.js roadGrip: wet, snow, ice)
export function steerRoad(c, spec, input, dt, slide, gk = 1) {
  if (!(dt > 0) || !Number.isFinite(dt) || !Number.isFinite(c.speed)) return 0;
  if (!Number.isFinite(c.steer)) c.steer = 0;
  const inp = Math.max(-1, Math.min(1, Number(input) || 0));
  const speed = Math.abs(c.speed), bus = spec.kind === 'bus';
  const base = Math.max(2, spec.length * (bus ? .62 : .61));
  const grip = (bus ? 5.2 : spec.height > 1.62 ? 8 : 9.5) * gk;
  // Retain the full input range at motorway speed. Without this limit even
  // a tenth of a turn would demand nearly all available cornering grip.
  const maxAngle = Math.min(spec.steer / (1 + speed / 38), Math.atan2(1.9 * grip * base, speed * speed));
  const rate = inp * c.steer < 0 ? 12 : inp ? 10 - Math.min(4, speed * .14) : 13;
  const target = inp * maxAngle;
  c.steer += (target - c.steer) * -Math.expm1(-dt * rate * (bus ? .78 : 1));
  const yaw = Math.tan(c.steer) * c.speed / base;
  // Smoothly approach the grip limit without flattening fine steering.
  const load = yaw * speed / grip;
  return yaw / Math.sqrt(1 + load * load) * (slide ? 1.55 : 1);
}
