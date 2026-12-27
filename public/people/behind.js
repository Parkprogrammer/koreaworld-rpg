// Is somebody at x, y, z hidden by the buildings, seen from the eye at ex, ez? Asks the skyline of src/horizon.js, which never guesses:
// true only for what is wholly behind a wall. The skyline belongs to the last picture, so a step of the eye is allowed for by the
// margin (m round the person, metres) and after a jump nothing is hidden until the next picture. In front of a street of buildings
// three walkers in four stand behind one (Myeongdong, December 2026: 600 of the 800 inside the picture).
const TALL = 2.4, STEP = 2; // metres: a person under an umbrella, and how far the eye may have moved since
export function behind(x, y, z, m, ex, ez) {
  const h = globalThis.__koopHorizon, e = h?.eye;
  if (!e || !(Math.abs(e[0] - ex) < STEP && Math.abs(e[2] - ez) < STEP) || y + TALL < e[1] - 4) return false; // stairs and halls can run under a building
  return h.box(x - m, y, z - m, x + m, y + TALL, z + m);
}
