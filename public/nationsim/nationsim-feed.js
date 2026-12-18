// NationSim tile feed: reference client decoder (ES module, no dependencies, NOT imported by the game).
// The client never simulates: it decodes trip segments and interpolates positions on demand.
// Wire format: research/nationsim/tiles.py. Frame: meters from SEOUL_ORIGIN, x east, z south, 1 km tiles.
// Intended to be copied to public/nationsim/ and loaded lazily only when a flag is on
// (URL ?nationsim=<ws-url or 1>, or localStorage 'nationsim').

const HEADER = 56, REC = 20, TILE = 1000;
export const ACT = ['home', 'work', 'school', 'shop', 'leisure', 'transit'];

/** Game milliseconds since the clock origin (clock.py): 90 real s per game hour = 25 real ms per game second. */
export function gameMsFromUtc(utcMs, { originUtcMs = 0, realMsPerGameSecond = 25 } = {}) {
  const step = Number.isFinite(realMsPerGameSecond) && realMsPerGameSecond > 0 ? realMsPerGameSecond : 25;
  const u = Number.isFinite(utcMs) ? utcMs : 0;
  const o = Number.isFinite(originUtcMs) ? originUtcMs : 0;
  return ((u - o) / step) * 1000;
}

/** World clock (clock.py): { day, hour, weekday (0 = Monday), weekend } at UTC ms; never the local time zone. */
export function gameClock(utcMs, clock = {}) {
  const s = gameMsFromUtc(utcMs, clock) / 1000, day = Math.floor(s / 86400), weekday = (((clock.originWeekday || 0) + day) % 7 + 7) % 7;
  return { day, hour: (s - day * 86400) / 3600, weekday, weekend: weekday >= 5 };
}

export const tileOf = (x, z) => [Math.floor(x / TILE), Math.floor(z / TILE)];

/** Decode one tile message. Positions in meters (absolute frame), times in game ms. With the identity block
 * (header flag 8) each record also has hx, hz (home), wx, wz (work or school) in meters and age (band 0..13).
 * With the path block (flag 16) a transit record may have path = [x, z, g, ...]: waypoints along roads, g = fraction
 * of [t0, t1] (first = position at t0), ending with tx, tz, 1. Flag 32: ug = [1 if underground from this waypoint on, 0].
 * Flag 64: path and ug from the compact block. */
export function decodeTile(buf) {
  if (!buf || buf.byteLength < HEADER) throw new Error('truncated NSIM tile');
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x4d49534e || dv.getUint8(4) !== 1 || dv.getUint16(6, true) !== REC) throw new Error('not an NSIM v1 tile');
  const tx = dv.getInt32(8, true), tz = dv.getInt32(12, true), snapMs = dv.getFloat64(16, true), count = dv.getUint32(24, true);
  const ox = tx * TILE, oz = tz * TILE, density = [], fl = dv.getUint8(5), io = HEADER + count * REC;
  if (io > buf.byteLength || (fl & 8 && io + count * 10 > buf.byteLength)) throw new Error('truncated NSIM tile records');
  const recs = new Array(count);
  let po = io + (fl & 8 ? count * 10 : 0), withPath = [];
  const T = [], S = [], vr = () => { let v = 0, s = 1, b; do { b = dv.getUint8(po++); v += (b & 127) * s; s *= 128; } while (b > 127); return v; };
  const zz = (v = vr()) => (v & 1 ? -(v + 1) / 2 : v / 2), mt = q => Math.floor((dv.getInt16(q, true) + 5) / 10);
  for (let k = 0; k < 6; k++) density.push(dv.getUint32(32 + 4 * k, true));
  for (let i = 0, o = HEADER; i < count; i++, o += REC) {
    const flags = dv.getUint8(o + 6), u = flags & 1 ? 10 : 0.1;
    recs[i] = {
      id: dv.getUint32(o, true), act: dv.getUint8(o + 4), arch: dv.getUint8(o + 5), flags, dest: dv.getUint8(o + 7),
      fx: ox + dv.getInt16(o + 8, true) * 0.1, fz: oz + dv.getInt16(o + 10, true) * 0.1,
      tx: ox + dv.getInt16(o + 12, true) * u, tz: oz + dv.getInt16(o + 14, true) * u,
      t0: snapMs + dv.getInt16(o + 16, true) * 1000, t1: snapMs + dv.getUint16(o + 18, true) * 1000,
    };
    if (fl & 8) {
      const q = io + i * 10, rc = recs[i];
      rc.hx = ox + dv.getInt16(q, true) * 10; rc.hz = oz + dv.getInt16(q + 2, true) * 10;
      rc.wx = ox + dv.getInt16(q + 4, true) * 10; rc.wz = oz + dv.getInt16(q + 6, true) * 10; rc.age = dv.getUint8(q + 8);
    }
    if (fl & 16) {
      const n = dv.getUint8(po++);
      if (n) { const r = recs[i], p = r.path = []; for (let k = 0; k < n; k++, po += 6) p.push(ox + dv.getInt16(po, true) * 0.1, oz + dv.getInt16(po + 2, true) * 0.1, dv.getUint16(po + 4, true) / 65535); p.push(r.tx, r.tz, 1); withPath.push(r); }
    }
    if (fl & 64) {
      const h = vr(), n = h >> 2, r = recs[i], p = [], d = [0];
      let x = mt(o + 8), z = mt(o + 10), q, L = 0, j, k, g = 0, e = 0;
      if (h & 1) { x += zz(); z += zz(); }
      for (k = 0; k < n; k++) {
        if (k) {
          const a = L-- > 0 ? 0 : vr(), lx = x, lz = z;
          if (a & 1) { x += zz(a >> 1); z += zz(); j = T.push([x, z]) - 1; } else if (a & 2) j = T.length - 1 - (a >> 2); else { if (a) L = a >> 2; j = S[q]; }
          S[q] = q = j; [x, z] = T[j]; d[k] = Math.floor(Math.sqrt((x - lx) ** 2 + (z - lz) ** 2) + 0.5);
          j = Math.min(65535, d[k - 1] ? g + Math.floor((g - e) * d[k] / d[k - 1] + 0.5) : g) + zz(); e = g; g = j;
        }
        p.push(ox + x, oz + z, g / 65535);
      }
      if (n) {
        p.push(r.tx, r.tz, 1); r.path = p;
        if (fl & 32) for (let v = 0, c, u = r.ug = []; u.length < n; v ^= 1) for (c = h & 2 ? vr() : n; c--;) u.push(v);
      }
    }
  }
  if (fl & 16 && fl & 32) for (const r of withPath) { const n = r.path.length / 3 - 1; r.ug = []; for (let k = 0; k < n; k++) r.ug.push(dv.getUint8(po + (k >> 3)) >> (k & 7) & 1); po += (n + 7) >> 3; }
  return { tx, tz, flags: fl, snapMs, agentScale: dv.getFloat32(28, true), density, recs };
}


/** Index an hour pack (bake_static.pack_hour: "NSPK" header, entries tx, tz, offset, length, then the tile blobs).
 * Returns Map "tx_tz" -> ArrayBuffer slice that decodeTile reads unchanged. */
export function unpackHour(buf) {
  if (!buf || buf.byteLength < 16) throw new Error('truncated NSPK hour pack');
  const dv = new DataView(buf), out = new Map();
  if (dv.getUint32(0, true) !== 0x4b50534e || dv.getUint8(4) !== 1) throw new Error('not an NSPK v1 hour pack');
  const size = dv.getUint16(6, true), count = dv.getUint32(8, true);
  if (size < 16 || 16 + count * size > buf.byteLength) throw new Error('truncated NSPK index');
  for (let i = 0, o = 16; i < count; i++, o += size) {
    const off = dv.getUint32(o + 8, true), len = dv.getUint32(o + 12, true);
    if (off + len > buf.byteLength) throw new Error('truncated NSPK tile entry');
    out.set(`${dv.getInt32(o, true)}_${dv.getInt32(o + 4, true)}`, buf.slice(off, off + len));
  }
  return out;
}

/** Position of a decoded record at game time nowMs (game milliseconds). Returns [x, z]. Follows the waypoints
 * (path block) when the record has them. */
export function positionAt(rec, nowMs) {
  const f = frac(rec, nowMs), p = rec.path;
  if (!p || p.length < 6) return [rec.fx + (rec.tx - rec.fx) * f, rec.fz + (rec.tz - rec.fz) * f];
  const i = seek(p, f), d = p[i + 5] - p[i + 2], u = d > 0 ? Math.min(1, Math.max(0, (f - p[i + 2]) / d)) : 1;
  return [p[i] + (p[i + 3] - p[i]) * u, p[i + 1] + (p[i + 4] - p[i + 1]) * u];
}
const frac = (rec, nowMs) => {
  if (!Number.isFinite(nowMs) || !Number.isFinite(rec?.t0) || !Number.isFinite(rec?.t1)) return 0;
  return Math.min(1, Math.max(0, (nowMs - rec.t0) / Math.max(rec.t1 - rec.t0, 1e-3)));
};
const seek = (p, f) => {
  let i = 0;
  const last = p.length - 6;
  while (i < last && p[i + 5] < f) i += 3;
  return Math.max(0, i);
};

/** True while the record's agent is underground (subway) at nowMs. */
export function underAt(rec, nowMs) {
  const f = frac(rec, nowMs);
  return !!rec.ug && !!rec.path && rec.path.length >= 6 && f < 1 && rec.ug[seek(rec.path, f) / 3] === 1;
}

function normWs(u) {
  let s = typeof u === 'string' ? u.trim() : '';
  if (!s || s === '0') return '';
  if (/^https:\/\//i.test(s)) s = 'wss://' + s.slice(8);
  else if (/^http:\/\//i.test(s)) s = 'ws://' + s.slice(7);
  else if (/^wss?:\/\//i.test(s)) s = s.replace(/^wss?:/i, p => p.toLowerCase());
  else return '';
  try {
    const p = new URL(s);
    return (p.protocol === 'ws:' || p.protocol === 'wss:') && p.host ? s : '';
  } catch {
    return '';
  }
}

function wsConnectUrl(wsStr, tok) {
  const t = typeof tok === 'string' ? tok.trim() : '';
  if (!t || !wsStr) return wsStr;
  try {
    const u = new URL(wsStr);
    if (!u.searchParams.has('token')) u.searchParams.set('token', t);
    return u.href;
  } catch {
    return wsStr;
  }
}

function httpOrigin(wsStr) {
  if (!wsStr) return '';
  try {
    const u = new URL(wsStr);
    if (u.protocol === 'ws:') u.protocol = 'http:';
    else if (u.protocol === 'wss:') u.protocol = 'https:';
    else return '';
    return u.origin;
  } catch {
    return '';
  }
}

function authHeaders(wsStr, tok) {
  let t = '';
  let hasUrlToken = false;
  if (wsStr) {
    try {
      const sp = new URL(wsStr).searchParams;
      if (sp.has('token')) {
        hasUrlToken = true;
        t = (sp.get('token') || '').trim();
      }
    } catch { /* ignore */ }
  }
  if (!hasUrlToken) t = typeof tok === 'string' ? tok.trim() : '';
  return t ? { Authorization: `Bearer ${t}` } : {};
}

/**
 * Subscribe to the 3x3 tiles around the player. Never throws into the caller.
 * opts: wsUrl, staticBase (`${staticBase}/nsim_${tx}_${tz}_${hour}.bin`, or with pack: true one hour pack
 * `${staticBase}/nsim_h${hour}.bin` fetched once per game hour and cached), getPlayerXZ() -> [x, z] or {x, z},
 * nowMs() -> UTC ms (default Date.now), clock: { originUtcMs, realMsPerGameSecond, originWeekday },
 * reconnect (default true when wsUrl is set), reconnectBaseMs (default 1000), reconnectMaxMs (default 30000),
 * token (optional bearer/query auth token for backbone.py --token).
 * Returns { segmentsNear(x, z, radiusM) -> [{ id, activity, archetype, x, z, hx, hz, wx, wz, age, path, under }],
 * agent(id) -> latest segment of one agent or null (for click or talk; scans the cached tiles, call it on demand only),
 * ask(id, ms = 4000) -> Promise of the server's facts about one agent (talk.py: archetype, region, today's plan, day
 * context) or null (static mode, no link, timeout, refused); one {"agent": id, "rid": n} text request per call,
 * status() -> { mode, wsUrl, connected, retries, tiles, lastSnapMs },
 * world(ms = 4000) -> Promise of server world snapshot over WS or GET /api/world fallback, or null,
 * chat(id, text, ms = 8000) -> Promise of citizen chat reply over WS or POST /api/chat fallback, or null,
 * setServer(newWsUrl, { persist = false, token } = {}) -> switch/reconnect/disconnect server at runtime and return status(),
 * clock() -> gameClock(now), busy() -> true while the first tiles of the current area are still on their way,
 * agentScale(), stop() }. hx, hz, wx, wz, age are undefined when the tile has no identity block, path without a path block,
 * under (true while in the subway) without an underground block.
 * Static hourly tiles hold one baked day; their times are shifted to the current game day.
 */
export function start({
  wsUrl = '',
  staticBase,
  pack = false,
  getPlayerXZ,
  nowMs = Date.now,
  clock = {},
  reconnect = true,
  reconnectBaseMs = 1000,
  reconnectMaxMs = 30000,
  token = '',
} = {}) {
  const tiles = new Map();
  const baseMs = Number.isFinite(reconnectBaseMs) && reconnectBaseMs > 0 ? reconnectBaseMs : 1000;
  const maxMs = Number.isFinite(reconnectMaxMs) && reconnectMaxMs >= baseMs ? reconnectMaxMs : Math.max(30000, baseMs);
  let activeToken = typeof token === 'string' ? token.trim() : '';
  let activeWsUrl = normWs(wsUrl);
  let ws = null, center = '', hour = -1, timer = 0, reconnTimer = 0, retries = 0, lastSnapMs = null, gen = 0;
  let logged = false, stopped = false, useStatic = !activeWsUrl, inflight = 0, subT = 0, packH = -1, packP = null, rid = 0;
  const pending = new Map();
  const aborts = new Set();

  const done = (r, v) => {
    const e = pending.get(r);
    if (!e) return;
    pending.delete(r);
    clearTimeout(e.t);
    e.ok(v);
  };
  const fail = () => { for (const r of [...pending.keys()]) done(r, null); };
  const sendReq = (payload, key, ms) => {
    const r = ++rid;
    const waitMs = Number.isFinite(ms) && ms > 0 ? ms : 4000;
    return new Promise((ok) => {
      const t = setTimeout(() => done(r, null), waitMs);
      pending.set(r, { key, ok, t });
      try {
        ws.send(JSON.stringify({ ...payload, rid: r }));
      } catch {
        done(r, null);
      }
    });
  };
  const httpJson = async (path, opts, ms, acceptStructured503 = false) => {
    if (stopped || !activeWsUrl || typeof fetch !== 'function') return null;
    const origin = httpOrigin(activeWsUrl);
    if (!origin) return null;
    const myGen = gen;
    const waitMs = Number.isFinite(ms) && ms > 0 ? ms : 4000;
    const ac = typeof AbortController === 'function' ? new AbortController() : null;
    if (ac) aborts.add(ac);
    const t = setTimeout(() => { try { ac?.abort(); } catch { /* ignore */ } }, waitMs);
    try {
      const headers = Object.assign({}, opts?.headers, authHeaders(activeWsUrl, activeToken));
      const r = await fetch(origin + path, Object.assign({}, opts, { headers, signal: ac?.signal }));
      if (!r || stopped || myGen !== gen || ac?.signal?.aborted) return null;
      if (r.ok) {
        const body = await r.json();
        if (stopped || myGen !== gen || ac?.signal?.aborted) return null;
        return body;
      }
      if (acceptStructured503 && r.status === 503) {
        const body = await r.json();
        if (stopped || myGen !== gen || ac?.signal?.aborted) return null;
        if (body && typeof body === 'object' && body.available === false) return body;
      }
      return null;
    } catch {
      return null;
    } finally {
      clearTimeout(t);
      if (ac) aborts.delete(ac);
    }
  };

  const log = (e) => { if (!logged) { logged = true; console.warn('[nationsim] feed disabled or degraded:', e?.message || e); } };
  const gameNow = () => gameMsFromUtc(nowMs(), clock);
  const around = () => {
    const p = getPlayerXZ(), [cx, cz] = tileOf(Array.isArray(p) ? p[0] : p.x, Array.isArray(p) ? p[1] : p.z), keys = [];
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) keys.push(`${cx + dx}_${cz + dz}`);
    return keys;
  };
  // shift: whole game days between the tile snapshot and now (static tiles are one baked day; live tiles 0)
  const put = (buf) => {
    const t = decodeTile(buf);
    t.shift = Math.round((gameNow() - t.snapMs) / 864e5) * 864e5;
    lastSnapMs = t.snapMs;
    tiles.set(`${t.tx}_${t.tz}`, t);
    subT = 0;
  };
  const seg = (rec, x, z, now) => ({ id: rec.id, activity: ACT[rec.act] || 'home', archetype: rec.arch, x, z, hx: rec.hx, hz: rec.hz, wx: rec.wx, wz: rec.wz, age: rec.age, path: rec.path, ...(rec.ug && { under: underAt(rec, now) }) });
  const prune = (keys) => { for (const k of tiles.keys()) if (!keys.includes(k)) tiles.delete(k); };
  const fetchStatic = (keys, h) => {
    if (!staticBase) return;
    const myGen = gen;
    if (pack) { // one request per game hour; a tile change inside the hour slices the cached pack
      if (packH !== h || !packP) {
        const ac = typeof AbortController === 'function' ? new AbortController() : null;
        if (ac) aborts.add(ac);
        packH = h;
        const p = fetch(`${staticBase}/nsim_h${h}.bin`, ac ? { signal: ac.signal } : undefined)
          .then(r => (!r || !r.ok || stopped || myGen !== gen || ac?.signal?.aborted ? null : r.arrayBuffer()))
          .then(b => {
            if (b && !stopped && myGen === gen && !ac?.signal?.aborted) return unpackHour(b);
            if (packP === p) { packH = -1; packP = null; }
            return null;
          })
          .catch((e) => {
            if (packP === p) { packH = -1; packP = null; }
            if (!stopped && myGen === gen && !ac?.signal?.aborted) log(e);
            return null;
          })
          .finally(() => {
            if (ac) aborts.delete(ac);
          });
        packP = p;
      }
      inflight++;
      packP.then(m => {
        if (m && !stopped && useStatic && myGen === gen && h === hour) {
          for (const k of keys) { const b = m.get(k); if (b) put(b); }
        }
      }).catch(log).finally(() => inflight--);
      return;
    }
    for (const k of keys) {
      const ac = typeof AbortController === 'function' ? new AbortController() : null;
      if (ac) aborts.add(ac);
      inflight++;
      fetch(`${staticBase}/nsim_${k}_${h}.bin`, ac ? { signal: ac.signal } : undefined)
        .then(r => (!r || !r.ok || stopped || myGen !== gen || ac?.signal?.aborted ? null : r.arrayBuffer()))
        .then(b => { if (b && !stopped && useStatic && myGen === gen && !ac?.signal?.aborted && h === hour) put(b); })
        .catch((e) => { if (!stopped && myGen === gen && !ac?.signal?.aborted) log(e); })
        .finally(() => {
          inflight--;
          if (ac) aborts.delete(ac);
        });
    }
  };
  const status = () => ({
    mode: stopped || !activeWsUrl ? 'static' : (ws && ws.readyState === 1 ? 'live' : (reconnTimer || ws?.readyState === 0 ? 'reconnecting' : 'static')),
    wsUrl: activeWsUrl,
    connected: !stopped && !!ws && ws.readyState === 1,
    retries,
    tiles: tiles.size,
    lastSnapMs,
  });
  const dropSocket = (err) => {
    ws = null;
    subT = 0;
    fail();
    if (err) log(err);
    useStatic = true;
    center = '';
    hour = -1;
    if (!stopped && staticBase) poll();
    if (!stopped && activeWsUrl && reconnect && !reconnTimer) {
      const exp = Math.min(maxMs, baseMs * (2 ** Math.min(retries, 10)));
      const jitter = 0.8 + Math.random() * 0.4;
      retries++;
      reconnTimer = setTimeout(() => {
        reconnTimer = 0;
        if (!stopped && activeWsUrl) connect();
      }, Math.max(10, Math.round(exp * jitter)));
    }
  };
  const connect = () => {
    if (stopped || !activeWsUrl) return;
    if (reconnTimer) { clearTimeout(reconnTimer); reconnTimer = 0; }
    let sock;
    try {
      sock = new WebSocket(wsConnectUrl(activeWsUrl, activeToken));
      ws = sock;
      sock.binaryType = 'arraybuffer';
    } catch (e) {
      dropSocket(e);
      return;
    }
    sock.onopen = () => {
      if (stopped || ws !== sock) return;
      retries = 0;
      logged = false;
      useStatic = false;
      center = '';
      subT = Date.now();
      poll();
    };
    sock.onmessage = (ev) => {
      if (stopped || ws !== sock) return;
      try {
        if (typeof ev.data !== 'string') {
          if (ev.data instanceof ArrayBuffer) put(ev.data);
          else if (ArrayBuffer.isView(ev.data)) put(ev.data.buffer.slice(ev.data.byteOffset, ev.data.byteOffset + ev.data.byteLength));
          return;
        }
        const m = JSON.parse(ev.data);
        if (!m || typeof m !== 'object' || m.rid === undefined) return;
        const e = pending.get(m.rid);
        if (e) done(m.rid, m[e.key] ?? null);
      } catch (e) {
        log(e);
      }
    };
    sock.onerror = () => {
      if (stopped || ws !== sock) return;
      dropSocket(new Error('websocket error'));
      try { sock.close(); } catch { /* ignore */ }
    };
    sock.onclose = () => {
      if (stopped || ws !== sock) return;
      dropSocket(null);
    };
  };
  function poll() {
    try {
      const keys = around(), c = keys[4], h = ((Math.floor(gameNow() / 3.6e6) % 24) + 24) % 24;
      if (useStatic) {
        if (c !== center || h !== hour) { center = c; hour = h; prune(keys); fetchStatic(keys, h); }
      } else if (ws && ws.readyState === 1 && c !== center) {
        center = c; prune(keys); subT = Date.now(); ws.send(JSON.stringify({ sub: keys }));
      }
    } catch (e) { log(e); }
  }
  try {
    if (!useStatic) connect();
    poll();
    timer = setInterval(poll, 1000);
  } catch (e) { log(e); }
  return {
    segmentsNear(x, z, radiusM) {
      const out = [];
      try {
        const now = gameNow(), r2 = radiusM * radiusM;
        for (const t of tiles.values()) {
          const ox = t.tx * TILE, oz = t.tz * TILE;
          if (x < ox - radiusM || x > ox + TILE + radiusM || z < oz - radiusM || z > oz + TILE + radiusM) continue;
          for (const rec of t.recs) {
            const [px, pz] = positionAt(rec, now - t.shift);
            if ((px - x) ** 2 + (pz - z) ** 2 <= r2) out.push(seg(rec, px, pz, now - t.shift));
          }
        }
      } catch (e) { log(e); return []; }
      return out;
    },
    agent(id) {
      try {
        let best = null, bt = null;
        for (const t of tiles.values()) for (const rec of t.recs) if (rec.id === id && (!bt || t.snapMs > bt.snapMs)) { best = rec; bt = t; }
        if (!best) return null;
        const n = gameNow() - bt.shift, [x, z] = positionAt(best, n);
        return Object.assign(seg(best, x, z, n), { dest: ACT[best.dest] || 'home', from: [best.fx, best.fz], to: [best.tx, best.tz], t0: best.t0 + bt.shift, t1: best.t1 + bt.shift, tile: `${bt.tx}_${bt.tz}`, snapMs: bt.snapMs, estimated: !!(bt.flags & 1) });
      } catch (e) { log(e); return null; }
    },
    ask(id, ms = 4000) {
      if (useStatic || stopped || ws?.readyState !== 1) return Promise.resolve(null);
      return sendReq({ agent: id }, 'agent', ms);
    },
    status,
    world(ms = 4000) {
      if (stopped || !activeWsUrl) return Promise.resolve(null);
      if (ws && ws.readyState === 1) return sendReq({ world: 1 }, 'world', ms);
      return httpJson('/api/world', { method: 'GET' }, ms, false);
    },
    chat(id, text, ms = 8000) {
      if (stopped || !activeWsUrl) return Promise.resolve(null);
      const payload = { id, text: String(text ?? '') };
      if (ws && ws.readyState === 1) return sendReq({ chat: payload }, 'chat', ms);
      return httpJson('/api/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      }, ms, true);
    },
    setServer(newWsUrl, { persist = false, token } = {}) {
      if (stopped) return status();
      gen++;
      if (reconnTimer) { clearTimeout(reconnTimer); reconnTimer = 0; }
      const prev = ws;
      ws = null;
      try { prev?.close(); } catch { /* ignore */ }
      fail();
      for (const ac of aborts) { try { ac.abort(); } catch { /* ignore */ } }
      aborts.clear();
      retries = 0;
      center = '';
      hour = -1;
      packH = -1;
      packP = null;
      subT = 0;
      logged = false;
      tiles.clear();
      lastSnapMs = null;
      if (token !== undefined) activeToken = typeof token === 'string' ? token.trim() : '';
      activeWsUrl = normWs(newWsUrl);
      useStatic = !activeWsUrl;
      if (persist) {
        try {
          if (typeof localStorage !== 'undefined') {
            if (activeWsUrl) localStorage.setItem('nationsim', activeWsUrl);
            else localStorage.removeItem('nationsim');
          }
        } catch { /* ignore */ }
      }
      if (activeWsUrl) connect();
      else poll();
      return status();
    },
    clock: () => gameClock(nowMs(), clock),
    busy: () => inflight > 0 || (!useStatic && (!ws || ws.readyState === 0 || (subT > 0 && Date.now() - subT < 3000))),
    agentScale: () => { for (const t of tiles.values()) return t.agentScale; return 1; },
    stop() {
      stopped = true;
      gen++;
      if (timer) { clearInterval(timer); timer = 0; }
      if (reconnTimer) { clearTimeout(reconnTimer); reconnTimer = 0; }
      const prev = ws;
      ws = null;
      try { prev?.close(); } catch { /* ignore */ }
      for (const ac of aborts) { try { ac.abort(); } catch { /* ignore */ } }
      aborts.clear();
      packH = -1;
      packP = null;
      tiles.clear();
      fail();
    },
  };
}
