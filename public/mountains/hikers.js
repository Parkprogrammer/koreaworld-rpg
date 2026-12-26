// People who rest on a summit: they sit on the rocks beside the name stone, drink, take a picture, stretch, and bow to whoever comes up. They are the
//   realistic people of the game (visit/kit.js person), at most three, by day; season.js resting says how many. Who sits where is an ESTIMATE.
import { hash } from '../nature/kit.js';
const { sin, cos, PI, hypot, atan2 } = Math, DOING = ['cup', 'eat', 'photo', 'stretch', 'selfie', 'cup'];
/** Places for n people round the top: on the gentle side, 3.4 to 5 m off, looking out over the slope. t: { x, z, i }, yaw: the gentle side */
export function places(t, yaw, n, day) {
  return Array.from({ length: n }, (_, i) => { const a = yaw + [-.95, 1.05, .35][i] + (hash(t.i, i, day) - .5) * .4, d = 3.6 + 1.4 * hash(t.i, i, day + 1); return { x: t.x + sin(a) * d, z: t.z + cos(a) * d, yaw: a, sit: i < 2, doing: DOING[Math.floor(hash(t.i, i, day + 2) * DOING.length)], age: 34 + Math.floor(hash(t.i, i, day + 3) * 34), body: hash(t.i, i, day + 4) < .5 ? 'f' : 'm' }; });
}
export function createHikers(K, t, yaw, free) {
  const all = []; let dead = false, busy = false;
  return {
    all,
    /** Brings the number to n: they come and go only while the player looks elsewhere or is far off (far: metres) */
    async want(n, day, far) {
      if (busy || dead) return; if (all.length > n && far > 45) { all.pop().leave(); return; } if (all.length >= n || far < 25) return;
      busy = true; const p = places(t, yaw, 3, day)[all.length], ok = free(p.x, p.z, .4); // blocked ground: nobody sits there today
      const A = ok ? await K.person({ id: `hiker-${t.id}-${day}-${all.length}`, age: p.age, body: p.body, x: p.x, z: p.z, yaw: p.yaw }).catch(() => null) : null; busy = false;
      if (!A) return; if (dead) return A.leave(); if (p.sit) { A.pose.sit = true; A.pose.st = { seatHeight: .42 }; } A.home = p; A.pose.gesture = p.doing; all.push(A);
    },
    step(dt, P) {
      for (const A of all) {
        const d = hypot(P.x - A.x, P.z - A.z); A.meet = d < 5 ? (A.meet || 0) + dt : d > 9 ? 0 : A.meet; const hello = A.meet > 0 && A.meet < 2.6;
        A.pose.gesture = hello ? (A.home.sit ? 'wave' : 'bow') : A.home.doing; if (!A.home.sit) A.yaw = hello ? atan2(P.x - A.x, P.z - A.z) : A.home.yaw; A.step(dt, 0);
      }
    },
    /** Nearest one within r of (x, z), or null */
    near(x, z, r) { return all.find(A => hypot(A.x - x, A.z - z) < r) || null; },
    dispose() { dead = true; for (const A of all.splice(0)) A.leave(); },
  };
}
