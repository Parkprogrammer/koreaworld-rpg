// Interior and family simulations supply destinations. The same citizen profile,
// measured stride and seat-height rows drive both levels of detail.
import { hashString, pickCitizenArchetype, realHs } from './core.js';
import { lookFor } from './citizen-avatar.js';
import { stepGait } from './gait.js';

export function stepGuest(q, slots, dt) {
  let a = q.actor;
  if (!a) {
    const npc = q.citizen || { uuid: String(q.uid || q.id), age: q.age || (q.kid ? 9 : 40), sex: q.sex || '여자' };
    const arch = pickCitizenArchetype(npc), hs0 = hashString(npc.uuid), slot = slots.get(arch);
    if (!slot) return;
    const h = slot.h || 1.68, hs = realHs(npc, hs0, h), hM = h * hs;
    a = q.actor = { npc, arch, hs0, hs, hM, ...lookFor(npc, arch, hs0, hM),
      host: q.host, layer: q.layer, p: q.p || 0, x: q.x, z: q.z, chair: {}, wt: 1 };
    // Put the bag down indoors. Keep staff uniforms off the saved outfit.
    if (q.host) a.carry = undefined;
    if (q.col != null) {
      a.c = q.col;
      a.avatar = { ...a.avatar, colors: { ...a.avatar.colors, top: '#' + q.col.toString(16).padStart(6,'0') } };
    }
  }
  const walking = q.mode === 'walk';
  const distance = walking ? Math.min(dt * 4, Math.hypot(q.x - a.x, q.z - a.z)) : 0;
  a.x = q.x; a.z = q.z; a._gy = q.y; a.yaw = q.yaw || 0;
  a.sit = q.mode === 'sit';
  a.st = a.sit ? a.chair : null;
  a.chair.seatHeight = q.seatHeight || .462;
  a.gesture = q.an === -1 ? 'phone' : 'none';
  a.hdY = q.hdY || 0;
  a.smile = q.smile ?? .3;
  a.bite = a.sit ? q.bite : null;
  a.pq = a.sit && q.lean ? .5 + q.lean / .44 : 0;
  const stride = q.an === 2 ? dt * 3 : distance;
  a.phase = stepGait(a, stride, dt, walking, a.sit ? -2 : q.an ?? 0);
  return a;
}
