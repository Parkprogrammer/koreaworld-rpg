// One local show, driven by the simulation clock in seconds. The audience is
// ordered along the semicircle, from the performer's right to their left.
export function createAudienceWave() {
  let stage, grounded = 0, side = 0, start, again, invite, encore;
  function reset() {
    grounded = side = 0;
    start = -Infinity;
    again = invite = 0;
    encore = false;
    if (stage) {
      for (const a of stage.fans) a.buskLift = 0;
      const host = stage.host;
      if (host?.buskLine && host.gm === host.buskLine) host.gm = 0;
    }
  }
  function cast(next) {
    if (stage?.id !== next?.id) reset();
    stage = next;
  }
  function say(host, text, now, duration) {
    host.gl = text;
    host.buskLine = host.gm = now + duration;
  }
  function step(now, dt, pos, player, onFoot) {
    const { host, fans } = stage;
    const dx = pos.x - host.x, dz = pos.z - host.z;
    if (!onFoot || dx*dx + dz*dz > 12*12 || !Number.isFinite(host.y) ||
        Math.abs(pos.y - host.y) > 2.4 || host.ab || host.kdT > 0) {
      if (invite || grounded) reset();
      return;
    }
    const across = dx * stage.cos - dz * stage.sin;
    const front = dx * stage.sin + dz * stage.cos;
    const close = front >= .5 && dx*dx + dz*dz <= 9*9;
    const standing = close && player.onGround && Math.abs(pos.y - host.y) < 1.4;
    // A real takeoff, after both feet were down. Walking off a ledge,
    // approaching while airborne and holding jump cannot trigger a run.
    const jump = grounded >= .2 && close && player.onGround === false && player.vy > 1;
    grounded = standing ? grounded + dt : 0;
    if (now >= again && jump) {
      encore = side !== 0 && now - start < 18 && side * across < -1.2;
      side = encore ? 0 : across < 0 ? -1 : 1;
      start = now;
      again = now + (encore ? 4 : 2.4);
      invite = now + 18;
      say(host, encore ? '이번엔 다 같이!' : '반대편에서 한 번 더 뛰어 봐요!', now, encore ? 2 : 6);
    } else if (standing && grounded >= .25 && now >= invite && !(host.gm > now)) {
      invite = now + 18;
      say(host, '여기서 뛰면 파도가 시작돼요!', now, 6);
    }
    const t = now - start;
    if (t > 2.4 + dt) return;
    for (let i = 0; i < fans.length; i++) {
      const a = fans[i], rank = side < 0 ? i : fans.length - 1 - i;
      a.buskLift = 0;
      if (a.ab || a.kdT > 0 || a.sit || a.st || a.talkT > 0) continue;
      const beat = t - (encore ? 0 : rank * 1.45 / (fans.length - 1));
      if (beat < 0 || beat > .8) continue;
      a.wv = Math.max(a.wv || 0, .8 - beat);
      // A small hop with a staggered takeoff. Keep the collision foot on
      // the ground. Older listeners join with their arms alone.
      const air = beat - .12, flight = .34 + (a.hs0 % 5) * .02;
      if (air > 0 && air < flight && !(a.npc?.age >= 60))
        a.buskLift = 4.905 * air * (flight - air);
    }
  }
  return { cast, reset, step, get active() { return !!stage?.host && stage.fans.length >= 2; } };
}
