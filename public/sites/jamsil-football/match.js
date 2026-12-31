// Coordinates relative to the centre spot, in the same metres as the stadium.
// No frame clock, renderer, time-of-day multiplier or network dependencies.
export const HZ = 25, HALF = 45 * 60 * HZ, REST = 15 * 60 * HZ, END = 2 * HALF + REST;
export const LIVE = 0, KICKOFF = 1, THROW = 2, CORNER = 3, SIX = 4, OFFSIDE = 5, FREE = 6, PENALTY = 7, GOAL = 8;
export const PASS = 1, SHOT = 2, CHIP = 3, TACKLE = 4;
export const roles = ['GK','RB','CB','CB','LB','DM','CM','CM','RW','ST','LW'];
export const shirts = [1,2,4,5,3,6,8,10,7,9,11];
const shape = [[0,-50],[-23,-27],[-8,-31],[8,-31],[23,-27],[0,-19],[-13,-10],[13,-10],[-22,-4],[0,-1],[22,-4]];
const { hypot, max, min, abs, sign, sqrt } = Math;
export const clip = (x, a, b) => max(a, min(x, b));
export const interval = s => s.tick >= HALF && s.tick < HALF + REST;
export const attack = (s, team) => (s.tick >= HALF + REST ? -1 : 1) * (team ? -1 : 1);
const dist = (a, b) => hypot(a.x - b.x, a.z - b.z);
const box = (p, d) => abs(p.x) <= 20.16 && p.z * d >= 36;
function random(s) {
  s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0;
  return s.seed / 4294967296;
}

export function match(seed = 1) {
  const players = Array.from({length:22}, (_, i) => ({
    i, team: +(i >= 11), role: i % 11, x:0, z:0, vx:0, vz:0, dx:0, dz:1, energy:1, cool:0, call:0, kick:0
  }));
  const s = { players, tick:-1, seed, score:[0,0], ball:{}, owner:-1, last:-1, held:0, off:0, restart:0, wait:0 };
  kickoff(s, 0);
  return s;
}
function setPiece(s, type, team, x, z) {
  const d = attack(s, team);
  let taker = s.players[team * 11 + (type === SIX ? 0 : 9)];
  if (type !== KICKOFF && type !== SIX && type !== PENALTY) {
    for (const p of s.players) if (p.team === team && p.role && dist(p,{x,z}) < dist(taker,{x,z})) taker = p;
  }
  s.owner = s.last = taker.i;
  s.held = s.off = 0;
  s.restart = type;
  s.wait = type === KICKOFF ? 5 * HZ : type === PENALTY ? 6 * HZ : 3 * HZ;
  Object.assign(s.ball, {x, z, y:.11, vx:0, vy:0, vz:0});
  Object.assign(taker, {x:x * 1.009, z:z - d * (type === CORNER ? -.84 : .94), vx:0, vz:0, dx:0, dz:d});
  for (const p of s.players) {
    if (p === taker) continue;
    if (type === PENALTY && !p.role && p.team !== team) { p.x = 0; p.z = 52.4*d; }
    else if (type === PENALTY && (box(p,d) || p.z*d > 41.5)) p.z = 35*d;
    if (p.team === team && type !== PENALTY) continue;
    const r = type === THROW ? 2 : type === SIX ? 12 : 9.15;
    if (dist(p,s.ball) < r) {
      const a = Math.atan2(p.x-x, p.z-z);
      p.x = clip(x + Math.sin(a)*r,-33.8,33.8);
      p.z = clip(z + Math.cos(a)*r,-52.3,52.3);
      if (dist(p,s.ball) < r-.01) p.z = z-sign(z)*r;
    }
  }
}
function kickoff(s, team) {
  for (const p of s.players) {
    const d = attack(s,p.team), [x,z] = shape[p.role];
    Object.assign(p, {x:x*d, z:z*d, vx:0, vz:0, dx:0, dz:d, cool:0, call:0, kick:0});
  }
  setPiece(s,KICKOFF,team,0,0);
}

// Remember positions at the kick. Only penalise involvement on the next touch.
function beyond(s, p) {
  if ([THROW,SIX,CORNER].includes(s.restart)) return 0;
  const d = attack(s,p.team);
  let first = 0, second = 0, mask = 0;
  for (const q of s.players) if (q.team !== p.team) {
    const z = q.z*d;
    if (z >= first) { second = first; first = z; } else second = max(second,z);
  }
  for (const q of s.players) if (q !== p && q.team === p.team && q.z*d > max(second,s.ball.z*d,0)+.03) mask |= 1 << q.i;
  return mask;
}
function target(s, p, human, off) {
  const d = attack(s,p.team);
  let best = human ? -Infinity : -9, choice;
  for (const q of s.players) {
    if (q === p || q.team !== p.team || (!human && (off >> q.i & 1))) continue;
    const x = q.x-p.x, z = q.z-p.z, len = hypot(x,z);
    if (len < 2 || len > 48) continue;
    const aim = (p.dx*x+p.dz*z)/len;
    if (human && aim < .7) continue;
    let space = 10, lane = 5;
    for (const e of s.players) if (e.team !== p.team) {
      space = min(space,dist(e,q));
      const t = clip(((e.x-p.x)*x+(e.z-p.z)*z)/(len*len),.1,1);
      lane = min(lane,hypot(e.x-p.x-t*x,e.z-p.z-t*z));
    }
    const score = human ? 70*aim-len*.26 : z*d*.37+space*.8+lane*1.3-abs(len-15)*.45+
      (q.call ? 23 : 0)+random(s)*6;
    if (score > best) { best = score; choice = q; }
  }
  return choice;
}

function kick(s,p,action,human) {
  const b = s.ball, d = attack(s,p.team), line = 52.5*d-p.z;
  s.off = beyond(s,p);
  let x = p.dx, z = p.dz, speed = 17, lift = 1;
  if (s.restart === THROW) { action = PASS; b.y = 2; }
  if (s.restart === PENALTY) action = SHOT;
  if (action === SHOT) {
    speed = 26;
    if (!human) {
      x = (random(s)-.5)*(5.5+abs(line)*.41) - p.x;
      z = line;
    }
    lift = clip(abs(line)*.19 + (human ? 1.2 : random(s)*3.8-1),1,8);
  } else {
    const q = target(s,p,human,s.off);
    if (q) {
      const t = min(dist(q,p)/17,1.45);
      x = clip(q.x+q.vx*t,-32,32)-b.x; z = clip(q.z+q.vz*t,-51,51)-b.z;
      speed = clip(9+hypot(x,z)*.36,10,24);
    } else if (!human) { x = -p.x*.4; z = d*14; }
    if (action === CHIP || s.restart === CORNER || s.restart === SIX) {
      speed = max(speed,18); lift = q ? clip(5.1*hypot(x,z)/speed,3,10) : 8;
    } else if (s.restart === THROW) { speed = min(15,speed); lift = 3; }
    if (s.restart === THROW || s.restart === CORNER) x = -sign(b.x)*max(abs(x),abs(z)*.2);
    if (s.restart === CORNER) z = -d*max(abs(z),abs(x)*.12);
  }
  const k = speed/(hypot(x,z) || 1);
  Object.assign(b, {vx:x*k, vz:z*k, vy:lift});
  p.cool = 9; p.kick = 8;
  s.last = p.i; s.owner = -1; s.held = s.wait = s.restart = 0;
}

function take(s,p) {
  if (s.off >> p.i & 1) return setPiece(s,OFFSIDE,1-p.team,p.x,p.z);
  s.off = s.held = 0;
  s.last = s.owner = p.i;
  s.ball.vx = s.ball.vz = s.ball.vy = 0;
}

function loose(s) {
  const b = s.ball, speed = hypot(b.vx,b.vz);
  // Substeps keep fast shots from skipping a keeper, a post or the goal line.
  for (let i=0;i<4;i++) {
    const dt = 1/(HZ*4);
    b.x += b.vx*dt; b.z += b.vz*dt; b.vy -= 9.81*dt; b.y += b.vy*dt;
    if (b.y < .11) { b.y = .11; b.vy = b.vy < -1 ? -b.vy*.52 : 0; }
    const drag = max(0,1-dt*(b.y > .11 ? .14 : 3.7/max(speed,.1)));
    b.vx *= drag; b.vz *= drag;
    if (abs(abs(b.z)-52.5)<.16 && b.vz*b.z>0 &&
      ((abs(abs(b.x)-3.66)<.16 && b.y<2.6) || (abs(b.x)<3.66 && abs(b.y-2.44)<.16))) {
      b.vz *= -.65; b.vx *= .8;
    }
    if (boundary(s)) return;
    for (const p of s.players) {
      if (p.cool || abs(p.x-b.x)>2.4 || abs(p.z-b.z)>2.4) continue;
      const keeper = !p.role && box(p,-attack(s,p.team)), diving = keeper && p.kick;
      if (b.y > (keeper ? 2.48 : 1.55) || dist(b,p) > (diving ? 2.27 : keeper ? 1.15 : speed>20 ? .53 : .94)) continue;
      if (keeper && speed>18 && random(s)<.47) {
        p.cool = 10; s.last = p.i; b.vz *= random(s) < .29 ? .18 : -.28; b.vx = sign(b.x || 1)*12; b.vy = 4;
        return;
      }
      return take(s,p);
    }
  }
}
function boundary(s) {
  const b = s.ball, last = s.players[s.last].team;
  if (abs(b.x)>34.11) {
    setPiece(s,THROW,1-last,sign(b.x)*34,clip(b.z,-52.4,52.4));
  } else if (abs(b.z)>52.61) {
    const d = sign(b.z), team = +(attack(s,0)!==d);
    if (abs(b.x)<3.55 && b.y<2.33) {
      s.score[team]++; s.restart = GOAL; s.owner = -1; s.wait = HZ*8;
      b.z = 53.5*d; b.y = .11; b.vx = b.vy = b.vz = 0;
    } else if (team !== last) setPiece(s,CORNER,team,sign(b.x || 1)*33.6,d*52.1);
    else setPiece(s,SIX,1-team,sign(b.x)*5.5,d*47);
  } else return false;
  return true;
}

function steer(p,x,z,speed,face) {
  const n = hypot(x,z), k = min(speed/(n || 1),HZ);
  p.vx += clip(x*k-p.vx,-.86,.86);
  p.vz += clip(z*k-p.vz,-.86,.86);
  p.x = clip(p.x+p.vx/HZ,-34,34); p.z = clip(p.z+p.vz/HZ,-52.5,52.5);
  if (face && n>.1) { p.dx = x/n; p.dz = z/n; }
  p.energy = clip(p.energy+(speed>6 && n>.1 ? -.02 : .012)/HZ,0,1);
}
function challenge(s,p,o,human) {
  if (p.cool) return;
  p.cool = HZ; p.kick = 9;
  if (!o || o.team === p.team || dist(p,o)>1.65 || (!o.role && box(o,-attack(s,o.team)))) return;
  const behind = (p.x-o.x)*o.dx+(p.z-o.z)*o.dz<-.5;
  if (random(s)<(behind ? .029 : .004)) {
    const d = attack(s,o.team);
    if (box(o,d)) setPiece(s,PENALTY,o.team,0,41.5*d);
    else setPiece(s,FREE,o.team,o.x,o.z);
  } else if (random(s)<(human ? .83 : behind ? .22 : .5)) {
    o.cool = 15;
    take(s,p);
  }
}
function position(s,p,o,chase) {
  const d = attack(s,p.team), b = s.ball;
  if (!p.role) {
    const rush = box(b,-d) && abs(b.x)<8 && b.z*d < -44;
    const line = clip(52.5+d*b.z,1,52);
    const x = rush ? b.x : clip(b.x*7/line,-3.45,3.45);
    if (!o && abs(b.vz)>15 && line<7 && !p.cool) p.kick = 9;
    const shot = !o && b.vz*d < -10 && line < 17;
    const meet = shot ? clip(b.x+b.vx*(p.z-b.z)/b.vz,-3.7,3.7) : x;
    steer(p,meet-p.x,(rush && !shot ? b.z : d*(-51+line*.11))-p.z,shot ? 7.4 : 5.6,false);
    return;
  }
  if (p === o) {
    const goal = 52.5-p.z*d;
    const wind = Math.sin(s.tick*.024+p.i*23);
    steer(p, -p.x*(goal<26 ? .84 : .36)+wind*6,d*12,4.56,true);
    return;
  }
  if (p === chase) {
    const lead = min(.56,dist(p,b)/14);
    steer(p,b.x+(o ? o.vx : b.vx)*lead-p.x,b.z+(o ? o.vz : b.vz)*lead-p.z,6.35+p.energy*.8,true);
    return;
  }
  const [u,v] = shape[p.role], up = o?.team===p.team;
  const wing = u*d*(up ? .96 : .72);
  const x = clip(wing+b.x*.23,-26,26);
  const z = clip(v+14+(up ? 7 : -6)+b.z*d*.64,-47,47);
  steer(p,x-p.x,z*d-p.z,up ? 5.45 : 5.95,true);
}

// Shoulder contact. Two opponents contesting a pass must not occupy the
// same spot. Split the correction so it never drags a player off the pitch.
function separate(players) {
  for (let i=0;i<players.length;i++) {
    const a = players[i];
    for (let j=i+1;j<players.length;j++) {
      const b = players[j], x = b.x-a.x, z = b.z-a.z;
      if (abs(x)>.58 || abs(z)>.58) continue;
      const n = hypot(x,z);
      if (n>=.58) continue;
      const gap = (.58-n)*.5;
      const dx = n ? gap*x/n : gap, dz = n ? gap*z/n : 0;
      a.x = clip(a.x-dx,-34,34); a.z = clip(a.z-dz,-52.5,52.5);
      b.x = clip(b.x+dx,-34,34); b.z = clip(b.z+dz,-52.5,52.5);
    }
  }
}

export function tick(s, inputs = []) {
  if (s.tick<0 || s.tick>=END) return;
  s.tick++;
  if (s.tick===HALF || s.tick===END) {
    s.restart = s.wait = 0; s.owner = -1;
    for (const p of s.players) { p.vx = p.vz = p.kick = 0; p.energy = 1; }
    return;
  }
  if (interval(s)) return;
  if (s.tick===HALF+REST) kickoff(s,1);
  const o = s.players[s.owner], b = s.ball;
  if (s.restart === GOAL) {
    if (!--s.wait) kickoff(s,+(attack(s,0)===sign(b.z)));
    return;
  }
  for (const p of s.players) {
    if (p.cool) p.cool--;
    if (p.kick) p.kick--;
    if (p.call) p.call--;
    const u = inputs[p.i];
    if (u) {
      p.dx = Math.sin(u.yaw); p.dz = Math.cos(u.yaw);
      if (p!==o && u.action===PASS) p.call = HZ*3;
    }
  }
  if (s.restart) {
    const u = inputs[o.i], a = u?.action;
    if (--s.wait<=0 || (a && a!==TACKLE)) kick(s,o,a || PASS,!!a);
    return;
  }
  const press = [null,null], closest = [Infinity,Infinity];
  let call = false;
  for (const p of s.players) {
    if (p.team===o?.team) { call ||= p.call>0; continue; }
    if (inputs[p.i] || !p.role || p.cool) continue;
    const r = dist(p,b);
    if (r < closest[p.team]) { closest[p.team] = r; press[p.team] = p; }
  }
  for (const p of s.players) {
    const u = inputs[p.i];
    if (!u) position(s,p,o,press[p.team]);
    else steer(p,u.x,u.z,u.sprint ? 6+p.energy*2 : 4.7,false);
  }
  separate(s.players);
  if (o) {
    s.held++;
    Object.assign(b, {x:o.x+.88*o.dx,z:o.z+.88*o.dz,y:.11});
    if (boundary(s)) return;
    const u = inputs[o.i];
    if (u) {
      if (u.action && u.action!==TACKLE) kick(s,o,u.action,true);
    } else {
      const goal = 52.5-attack(s,o.team)*o.z, gap = closest[1-o.team];
      if (o.role && goal < 22 && abs(o.x)<13 && s.held>14 && random(s)<.019) kick(s,o,SHOT,false);
      else if (s.held > 9 && (call || (gap<2.9 && random(s)<.195) || s.held>HZ*(o.role ? 4.5 : 1.6))) {
        kick(s,o,!o.role || random(s)<.08 ? CHIP : PASS,false);
      }
    }
  }
  for (const p of s.players) {
    if (p.i===s.owner || p.cool) continue;
    const u = inputs[p.i], holder = s.players[s.owner];
    if (u ? u.action===TACKLE : holder && p.team!==holder.team && dist(p,holder)<1.48 && s.held>6) {
      if (!p.role && !holder) p.kick = 11;
      else challenge(s,p,holder,!!u);
      if (s.restart) return;
    }
  }
  if (s.owner<0) loose(s);
}
