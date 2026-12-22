// The player's own body with the realistic people. avatar-motion.js still decides what the player is doing (its `mo`: in the
// air, landing, sitting, swimming, fidgeting); this turns that into recorded clips and gestures.
import { getStage } from './stage.js';

export async function createPlayer(host) {
  const stage = await getStage(); let body = null, turn = 0, key = '', cue = '', landed = 0, hit = 0; const held = new Set();
  // gestures that last as long as their reason
  const keep = (name, on, options) => { if (on) { body.acts.start(name, options); held.add(name); } else if (held.delete(name)) body.acts.stop(name); };
  const c = { gaitMode: 0, hdY: 0, eyeYaw: 0, chatGaze: { head: 0, eye: 0 }, sit: false, st: { seatHeight: .45 }, talkT: 0, chat: false };
  return {
    get body() { return body; },
    async wear(profile) {
      const k = JSON.stringify(profile); if (k === key) return; key = k; const mine = ++turn, next = await stage.solo(profile);
      if (mine !== turn) return next.dispose(); next.obj.name = 'seoul-quaternius-avatar'; body?.dispose(); body = next; held.clear(); cue = ''; host.add(next.obj); next.step(0);
    },
    // speed in m/s over the ground. gait: 0 standing, 1 walking, 2 running
    update(dt, mo, state, { speed, gait, wave, air }) {
      if (!body) return false; const falling = mo.fallW > .3, sitting = mo.sitW > .02, swim = mo.swW > .1, fly = state.mode === 'fly';
      keep('jump', mo.jumpW > .15 && !falling, { arg: { v: (mo.vy || 0) / 5 } }); keep('fall', falling && !air); keep('parachute', air); keep('fly', fly && speed > 4, { arg: { pitch: Math.min(1.35, speed / 14) } }); keep('hover', fly && speed <= 4);
      keep('tread', swim && mo.swB < .5 && mo.swC < .5); keep('breaststroke', swim && mo.swB >= .5); keep('crawl', swim && mo.swC >= .5); keep('reach', mo.reach > .3); keep('book', (mo.readF || 0) > .2);
      if (mo.landT > 0 && landed <= 0) body.acts.start('land', { arg: { force: mo.landS } }); landed = mo.landT; if (mo.hitT > 0 && hit <= 0) body.acts.start('hit'); hit = mo.hitT;
      const now = mo.fid ? mo.fid.k : ''; if (now !== cue) { if (cue) body.acts.stop(cue); if (now) body.acts.start(now, { side: mo.fid.s > 0 ? 'R' : 'L' }); cue = now; }
      const still = swim || fly || air || falling; c.gaitMode = still || sitting ? 0 : gait; c.sit = mo.sitW > .02 && !!mo.seatHeight; if (c.sit) { c.st.seatHeight = mo.seatHeight; c.st.table = mo.tableYaw != null ? .72 : undefined; }
      const chat = state.lifeChat; c.hdY = (mo.listenYaw || 0) + (mo.idleW > .1 ? mo.lookC[0] * mo.idleW : 0) + mo.turn * .3; c.chatGaze.head = (mo.listenPitch || 0) + (mo.idleW > .1 ? mo.lookC[1] * mo.idleW : 0); c.eyeYaw = chat?.yaw || 0; c.chatGaze.eye = chat?.eye || 0; c.chat = !!chat;
      body.step(dt, still || sitting ? 0 : speed, wave ? 'wave' : undefined, c, chat?.line || ''); return true;
    },
    shadow(on) { body?.person.group.traverse(o => { if (o.isMesh && /^(skin|hair|props)$|^cloth-/.test(o.name)) o.castShadow = on; }); },
    dispose() { turn++; body?.dispose(); body = null; },
  };
}
