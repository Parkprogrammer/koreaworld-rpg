// What a citizen is busy with right now, as gestures of gestures.js. Everything is read from the fields npc.js, the shops and
// the homes already set for today's figures (umbrella grips, bags, spoons, phones), so there is one decision for both.
// Pure: no THREE, no page. `spot(p)` turns a point of the world into the person's own space.
import { STY } from '../npc/walk-style.js';

const HAND = c => (c.carry && !c.sit ? 'L' : 'R'), CARRY = /office-m/, TOTE = /youth-f/;
const colour = n => (Number.isInteger(n) ? '#' + n.toString(16).padStart(6, '0') : n);
// A clip that already has a phone in it: which hand holds it.
export const phoneHand = clip => (/call|screen/i.test(clip?.name || '') ? clip.grip || (/R$/.test(clip.name) ? 'R' : 'L') : null);
const sideOf = (c, p) => (Math.cos(c.yaw) * (p.x - c.x) - Math.sin(c.yaw) * (p.z - c.z) >= 0 ? 'L' : 'R');

// c: the citizen. Returns [{ name, side, arg, prop: { name, colour } }]; the first ones win when hands are short.
export function doing(c, { spot = p => p, line = '', clip = null, skirt = false } = {}) {
  const out = [], free = { L: true, R: true }, moving = c.gaitMode > 0, run = c.gaitMode === 2;
  const add = (name, side, arg, prop, hands = side) => { for (const s of hands) if (!free[s]) return false; for (const s of hands) free[s] = false; out.push({ name, side: side === 'LR' ? 'R' : side, arg, prop }); return true; };
  if (c.kdT > 0) { add('knocked_down', 'LR'); return out; }

  // things that are drawn elsewhere and need a hand on them: the point is where the hand closes
  const dome = c.passGrip || c.sharedCanopy || c.soloCanopy || (!c.liftGrip?.blocked && c.liftGrip);
  if (dome && Number.isFinite(dome.x)) add('hold_at', sideOf(c, dome), { how: 'pole', k: dome.weight ?? 1, p: spot({ x: dome.x, y: dome.y - .77, z: dome.z }) });
  if (c.carry && !c.sit) add(c.carry.body && !c.carry.w ? 'cane' : 'bag', 'R', null, c.carry.w ? { name: CARRY.test(c.arch) ? 'briefcase' : 'handbag', colour: colour(c.carry.body) } : { name: 'cane', colour: colour(c.carry.body) });
  if (c.strl && !c.sit) add('stroller', 'LR');
  if (c.trl && !c.sit) add('trolley', 'L');
  if (c.hH) add('hold_at', c.hih ? 'R' : 'L', { how: 'hand', p: spot(c.hH) });
  else if (c.sbH) add('hold_at', 'L', { how: c.sbg >= 4 ? 'cup' : 'handle', p: spot(c.sbH) });
  else if (c.smH) add('hold_at', 'L', { how: 'cigarette', p: spot(c.smH) }, { name: 'cigarette' });

  // eating and drinking follow the table: the spoon and the cup are moved by the hand that holds them
  const s = c.spoon; if (s?.weight > 0) add('spoon', s.side > 0 ? 'L' : 'R', { ...s, tip: spot(s), dir: s.rest }, null, 'LR');
  const cup = c.cup; if (cup) add('drink', cup.side, { lift: cup.lift, near: cup.near, p: spot(cup) }, null, cup.side);
  if (c.snack > 0 && !moving) add('snack', HAND(c), null, { name: 'skewer' });

  // work behind a counter
  if (c.task === 'tray') add('carry_tray', 'LR', null, { name: 'tray' });
  else if (c.task === 'serve') add('give', 'R', null, null, 'LR');
  else if (c.task === 'prep') add('prep', 'LR', { height: c.taskY });
  else if (c.task === 'till') add('type', 'LR', { height: c.taskY });

  // phones: what the clip does not already show
  const held = phoneHand(clip); if (held) { if (free[held]) out.push({ prop: { name: 'phone' }, side: held }); free[held] = false; }
  else if (c.sit && c.sph && !c.spoon) add('text', 'LR', null, { name: 'phone' });
  else if (c.gesture === 'phone' && !moving) add('phone', free.L ? 'L' : 'R', null, { name: 'phone' });
  else if (moving && !run && c.ws === STY.call) add('call', free.L ? 'L' : 'R', null, { name: 'phone' });

  // weather and small habits need an empty hand
  if (moving && !run && !dome) { if (c.wet) add('rain_shield', free.R ? 'R' : 'L'); else if (c.vis) add('visor', free.R ? 'R' : 'L'); }
  if (c.sit && c.xl && !skirt && !c.spoon && !c.cup) add('cross_leg', c.xl === 1 ? 'L' : 'R', { free: !free.L || !free.R }, null, []);
  if ((c.talkT > 0 && c.say || line) && !moving) add('talk_hand', free.R ? 'R' : 'L'); else if (c.talkT > 0 || c.chat) out.push({ name: 'listen', side: 'R' });
  if (c.lauW > .05) out.push({ name: 'laugh', side: 'R', arg: { open: !free.R } });
  if (!moving && !c.sit && c.gesture && !/^(none|phone)$/.test(c.gesture)) add(c.gesture, free.R ? 'R' : 'L', null, null, /^(look|breathe|bounce|shrug)$/.test(c.gesture) ? [] : /^(rub|warm|stretch|hips|sleeve)$/.test(c.gesture) ? 'LR' : undefined);
  return out;
}

// Keeps the gestures of one person in step with doing(). Only what it started itself is stopped again.
export function createDoing(acts, known) {
  let mine = new Map();
  return list => {
    const now = new Map(); for (const g of list) if (g.name && known(g.name)) now.set(g.name, g);
    for (const [n] of mine) if (!now.has(n)) acts.stop(n);
    for (const [n, g] of now) { const was = mine.get(n); if (was && was.side === g.side && acts.playing(n)) { was.act.arg = g.arg; g.act = was.act; } else { if (was) acts.stop(n); g.act = acts.start(n, { side: g.side, arg: g.arg }); } }
    mine = now;
  };
}
