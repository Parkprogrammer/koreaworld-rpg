// Fixed, little-endian rendering records for a local, opt-in second view.
// No script, file path, saved data, user identifier or message can be sent.
import { Quaternion, Vector3 } from 'three';
import { toUE } from '../unreal.mjs';
import { renameSync, writeFileSync } from 'node:fs';

const modes = ['walk', 'drive', 'fly'];
const skies = ['clear', 'haze', 'rain', 'snow', 'wind'];
export const frameSize = 192;
const vehicle = name => typeof name === 'string' && /^[a-z0-9_-]{1,31}$/i.test(name) ? name : '';
const unit = a => Math.min(1, Math.max(0, a ?? 0));
const dir = ({ x,y,z }) => [-z,x,y];
const toDegrees = -180/Math.PI;
export const keys = ['KeyW','KeyA','KeyS','KeyD','ShiftLeft','Space','ControlLeft','KeyF','KeyG','KeyE'];

export function publish(path, bytes) {
  const tmp = path + '.partial';
  writeFileSync(tmp, bytes, { mode: 0o600 });
  renameSync(tmp, path);
}

export function encodeFrame(frame, session, serial) {
  const { player, actors, camera, tile, sky } = frame;
  if (frame.schema !== 1 || frame.world !== 'seoulworld-rpg' || frame.units !== 'm' ||
      String(frame.axes) !== 'east,up,south' || !tile || tile.length !== 2 ||
      !tile.every(Number.isSafeInteger) || !session || !serial || !frame.frame || !modes.includes(player.mode) ||
      ![player.position,camera.position].every(v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite)) ||
      !Array.isArray(actors) || !Array.isArray(camera.quaternion) || camera.quaternion.length !== 4)
    throw Error('Invalid world frame');
  const q = new Quaternion(...camera.quaternion);
  if (!(camera.quaternion.every(Number.isFinite) && Math.abs(q.lengthSq()-1) < .001 && camera.aspect > 0 &&
        camera.verticalFov > 0 && camera.verticalFov < 180)) throw Error('Invalid camera');
  const forward = dir(new Vector3(0,0,-1).applyQuaternion(q));
  const up = dir(new Vector3(0,1,0).applyQuaternion(q));
  const room = frame.room;
  if (!!room !== !!player.inside || room && (!room.serial || !Array.isArray(room.lights) ||
      !(room.ambient >= 0 && room.ambient <= 1))) throw Error('Invalid room state');
  const out = Buffer.alloc(frameSize + actors.length*64 + (room ? 16 + 32*room.lights.length : 0));
  out.write('KWF2');
  const u = (at,v) => {
    if (!Number.isSafeInteger(v)) throw Error('Invalid integer');
    out.writeUInt32LE(v, at);
  };
  const f = (at, ...values) => {
    for (const value of values) {
      if (!Number.isFinite(value) || !Number.isFinite(Math.fround(value))) throw Error('Invalid coordinate');
      out.writeFloatLE(value, at);
      at += 4;
    }
  };
  u(4,session);
  u(8,serial);
  out.writeInt32LE(tile[0],12);
  out.writeInt32LE(tile[1],16);
  u(20,1+modes.indexOf(player.mode));
  u(24,actors.length);
  u(28,frame.frame);
  f(32,...toUE(...player.position),player.yaw*toDegrees);
  f(48,...toUE(...camera.position),...forward,...up,camera.verticalFov,camera.aspect);
  // Bit 0 distinguishes a real sun from a default lighting rig during startup.
  // Locking the sky to night leaves the citizen clock at e.g. noon. The
  // moon carries the true daytime sun for phase calculations in that case.
  const hasSun = Number.isFinite(sky.altitude) && Number.isFinite(sky.azimuth) &&
    !(sky.night && sky.altitude >= 0);
  f(92,hasSun ? sky.altitude : sky.night ? -18 : 35,hasSun ? sky.azimuth : 155,sky.hour ?? (sky.night ? 20 : 12),
    unit(sky.wet),unit(sky.snow),unit(sky.cloud));
  u(116,+hasSun);
  u(120,Math.max(0,skies.indexOf(sky.weather)));
  u(124,+(player.inside === true));
  out.write(vehicle(player.mode === 'drive' ? player.vehicle : player.model),128,'ascii');
  const [x,y,z] = sky.wind ?? [0,0,0];
  f(160,(player.pitch ?? 0)*-toDegrees,(player.roll ?? 0)*toDegrees,
    sky.moonAltitude ?? -90,sky.moonAzimuth ?? 0,unit(sky.moonFraction),-z,x,y);
  const ids = new Set();
  let at = frameSize;
  for (const [id,type,model,x,y,z,yaw,speed,scale] of actors) {
    if (!id || ids.has(id) || !['citizen','traffic'].includes(type) ||
        ![x,y,z,yaw].every(Number.isFinite) || !((scale ?? 1) > 0)) throw Error('Invalid actor');
    ids.add(id);
    u(at,id);
    u(at+4,type === 'citizen' ? 1 : 2);
    f(at+8,...toUE(x,y,z),yaw*toDegrees,speed ?? 0,scale ?? 1);
    out.write(vehicle(model),at+32,'ascii');
    at += 64;
  }
  if (room) {
    u(at,room.serial);
    u(at+4,room.lights.length);
    f(at+8,room.ambient);
    at += 16;
    for (const [x,y,z,r,g,b,power,radius] of room.lights) {
      if (![r,g,b,power].every(c => c >= 0) || !(radius > 0)) throw Error('Invalid room light');
      f(at,...toUE(x,y,z),r,g,b,power,100*radius);
      at += 32;
    }
  }
  return out;
}

// Input is a mask of movement keys for the isolated game window. Only a
// currently active session can drive it. A frozen or closed view releases keys.
export function inputState(session, emit, look = () => {}) {
  let last = 0, held = 0, time = -Infinity;
  let prevX = 0, prevY = 0;
  async function set(mask) {
    for (let i = 0; i < keys.length; i++) if (((held ^ mask) >>> i) & 1) {
      await emit(keys[i], Boolean((mask >>> i) & 1));
      held ^= 1 << i;
    }
  }
  return async function receive(bytes, now, allowed = true) {
    if (bytes?.length === 24 && bytes.toString('latin1', 0, 4) === 'KWI2' &&
        bytes.readUInt32LE(4) === session && bytes.readUInt32LE(8) > last &&
        bytes.readUInt32LE(12) < (1 << keys.length)) {
      last = bytes.readUInt32LE(8);
      time = now;
      await set(allowed ? bytes.readUInt32LE(12) : 0);
      // Cumulative pixel counts tolerate overwritten files. Signed subtraction
      // also handles rollover when looking around continuously.
      const x = bytes.readUInt32LE(16), y = bytes.readUInt32LE(20);
      const dx = (x-prevX)|0, dy = (y-prevY)|0;
      prevX = x;
      prevY = y;
      if (allowed && (dx || dy) && Math.max(Math.abs(dx),Math.abs(dy)) <= 8192) await look(dx,dy);
    } else if (!allowed || now - time >= 500) await set(0);
    return held;
  };
}
