// Shadows cast by street lamps at night. A walker or a car standing under a lamp blocks it, so the ground behind, on the
// side away from the lamp, loses that lamp's light. One transparent batch, only while lamps are lit: the nearest lit
// walkers (with the player) and the nearest lit cars, each with its two strongest lamps.
//
// The lamps and their light are the ones the street glow map draws (app-ext/street-glow.js: glowSources and falloff), so a
// shadow lies where the paving is lit. Shop fronts light the map too but cast no shadow here.
//
// The geometry is exact for a point lamp H above the ground: a point at height z, a distance d from the lamp, lands
// d * z / (H - z) further out, and widths grow by (d + a) / d at a metres behind the feet. A shadow only removes the light
// of its own lamp, so it is as deep as that lamp's share of the light on the paving at the caster's feet. The rest is
// estimated: FLOOR (the light that is not from the lamps), DARK, the body outline, vehicle heights and the soft edge.
// Lamp heads are points here, the real luminaire is about half a metre long.
import { glowSources, falloff } from '../app-ext/street-glow.js';

export const PER = 2, WALKERS = 24, CARS = 12, QUADS = (WALKERS + CARS) * PER, NEAR = 48;
// Light on the paving that is not from these lamps (sky, shop fronts, traffic), against one street lamp at its foot:
// at night and at dusk (estimate).
export const FLOOR = [.15, .7];
export const DARK = .85, MIN_SHARE = .07, MIN_LIGHT = .1, MAX_LEN = 7, CAR_LEN = 9, RANGE = 26, CAR_RANGE = 40, REACH = 96, MOVE = 6;
// Vehicle roof heights in metres (estimates, the meshes carry no height).
export const tall = a => a.isBus ? 3.1 : a.wid < 1 ? 1.45 : /truck|van|box|delivery|suv|fire|ambul/.test(a.kind || '') ? 1.95 : 1.48;

const { min, max, abs, hypot, sqrt } = Math;
const _e = new Float32Array(NEAR), _src = [], _d = new Float32Array(NEAR);
// The lamps around (x, z), nearest first, as records of six: x, height of the light, z, strength, height above the foot
// and reach, the same sources the glow map is drawn from. Returns how many.
export function nearLamps(lights, x, z, out) {
  let n = 0;
  for (const s of glowSources(lights.lamps || [], lights.lowLamps || [], [], 1, _src)) {
    const d = (s.x - x) ** 2 + (s.z - z) ** 2;
    if (!(d < REACH * REACH) || n === NEAR && d >= _d[n - 1]) continue;
    let j = min(n, NEAR - 1);
    for (; j && _d[j - 1] > d; j--) { _d[j] = _d[j - 1]; out.copyWithin(j * 6, j * 6 - 6, j * 6); }
    _d[j] = d; out[j * 6] = s.x; out[j * 6 + 1] = s.y + s.h; out[j * 6 + 2] = s.z; out[j * 6 + 3] = s.k; out[j * 6 + 4] = s.h; out[j * 6 + 5] = s.r;
    if (n < NEAR) n++;
  }
  _src.length = 0;
  return n;
}
// Light from lamp i on the ground at (x, y, z), as the glow map adds it. A lamp on another deck gives none.
export function light(L, i, x, y, z) {
  const o = i * 6, H = L[o + 1] - y;
  if (!(H > 1.5 && H < 16)) return 0;
  const r2 = (x - L[o]) ** 2 + (z - L[o + 2]) ** 2, edge = 1 - r2 / (L[o + 5] * L[o + 5]);
  return edge > 0 ? L[o + 3] * edge * edge * falloff(sqrt(r2), L[o + 4]) : 0;
}
// The lamps that light a caster of height h standing at (x, y, z), strongest first. Writes up to PER records of
// [unit direction away from the lamp x, z, distance to the lamp, shadow length, the lamp's share of the light] and
// returns how many. floor is the light there that no lamp gives.
export function casts(L, n, x, y, z, h, floor, out, limit = MAX_LEN) {
  let total = floor, count = 0;
  for (let i = 0; i < n; i++) total += _e[i] = light(L, i, x, y, z);
  for (let k = 0; k < PER; k++) {
    let best = -1, e = 0;
    for (let i = 0; i < n; i++) if (_e[i] > e) { e = _e[i]; best = i; }
    if (best < 0 || e / total < MIN_SHARE) break;
    _e[best] = 0;
    const o = best * 6, H = L[o + 1] - y, dx = x - L[o], dz = z - L[o + 2], d = hypot(dx, dz);
    // Straight under the lamp the shadow stays beneath the caster. A lamp no higher than the caster throws none that ends.
    if (d < .05 || H < h + .4) continue;
    const q = count++ * 5;
    out[q] = dx / d; out[q + 1] = dz / d; out[q + 2] = d; out[q + 3] = min(limit, h * d / (H - h)); out[q + 4] = e / total;
  }
  return count;
}
// Whether a lamp lights the point well enough for its caster to be worth a place in the batch.
export function lit(L, n, x, y, z) {
  for (let i = 0; i < n; i++) if (light(L, i, x, y, z) >= MIN_LIGHT) return true;
  return false;
}

const vertex = `
  attribute vec2 aQ;
  attribute vec4 aA, aB;
  varying vec2 q;
  varying vec4 A, B;
  void main(){
    q=aQ; A=aA; B=aB;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;
// B = (depth, roof scale). A.w is 0 for a standing figure: q = (across, behind the feet) and A = (length, lamp distance,
// height / 1.7). Otherwise a box in the car's own axes: A = (sweep of the roof outline x, z, half width, half length).
const fragment = `
  varying vec2 q;
  varying vec4 A, B;
  float box(vec2 p, vec2 e){ vec2 d=abs(p)-e+.22; return length(max(d,0.))+min(max(d.x,d.y),0.)-.22; }
  void main(){
    float a=0.;
    if(A.w==0.){
      float L=A.x, d=A.y, along=q.y;
      if(along>0.&&along<L){
        // height fraction of the body that lands here, then its half width at that height
        float t=along*(d+L)/(L*(d+along));
        float body=mix(.12,.215,smoothstep(.42,.56,t))*(1.-.62*smoothstep(.80,.86,t));
        float hd=(t-.935)/.065, head=.105*sqrt(max(0.,1.-hd*hd));
        float grow=(d+along)/d;
        float wide=max(body,head)*A.z*grow, soft=(.03+.10*t)*grow;
        a=(1.-smoothstep(wide-soft,wide+soft,abs(q.x)))*smoothstep(0.,.08,along);
      }
    }else{
      float m=9.;
      for(int i=0;i<6;i++){
        float u=float(i)*.2;
        m=min(m,box(q-A.xy*u,A.zw*(1.+u*(B.y-1.)))/(.07+.24*u));
      }
      a=1.-smoothstep(-1.,1.,m);
    }
    if(a<.004)discard;
    gl_FragColor=vec4(.006,.008,.016,a*B.x);
    #include <colorspace_fragment>
  }`;

export function lampShade(T, scene) {
  const geo = new T.BufferGeometry(), F = s => new T.BufferAttribute(new Float32Array(QUADS * 4 * s), s).setUsage(T.DynamicDrawUsage);
  const xyz = F(3), aQ = F(2), aA = F(4), aB = F(4), indices = [];
  for (let i = 0; i < QUADS; i++) { const j = 4 * i; indices.push(j, j + 2, j + 1, j, j + 3, j + 2); }
  geo.setIndex(indices);
  geo.setAttribute('position', xyz); geo.setAttribute('aQ', aQ); geo.setAttribute('aA', aA); geo.setAttribute('aB', aB);
  const mat = new T.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, transparent: true,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, toneMapped: false });
  const mesh = new T.Mesh(geo, mat);
  mesh.name = 'lamp-shade';
  mesh.visible = mesh.frustumCulled = false;
  mesh.renderOrder = 3; // after the contact shadows and anything else laid on the paving
  scene.add(mesh);
  const L = new Float32Array(NEAR * 6), hit = new Float32Array(PER * 5), stats = { lamps: 0, walkers: 0, cars: 0, quads: 0 };
  const nearW = new Float32Array(WALKERS * 6), distW = new Float32Array(WALKERS), nearC = new Array(CARS), distC = new Float32Array(CARS);
  const _a = [0, 0, 0, 0], _b = [0, 0, 0, 0];
  let count = 0, n = 0, floor = FLOOR[0], seen, lx = Infinity, lz = Infinity, low0, low1;
  function corner(i, x, y, z, qx, qz) {
    xyz.setXYZ(i, x, y, z); aQ.setXY(i, qx, qz);
    aA.setXYZW(i, _a[0], _a[1], _a[2], _a[3]); aB.setXYZW(i, _b[0], _b[1], _b[2], _b[3]);
  }
  // A standing figure: a strip from the feet, away from the lamp, following the ground where the terrain is known.
  function figure(x, y, z, h, alpha, ground) {
    const c = casts(L, n, x, y, z, h, floor, hit);
    for (let k = 0; k < c && count < QUADS; k++) {
      const o = k * 5, ux = hit[o], uz = hit[o + 1], d = hit[o + 2], len = hit[o + 3];
      const r = h / 1.7, w = (.26 * r + .16) * (d + len) / d, back = -.05, far = len + .05;
      let rise = 0;
      if (ground) {
        const g0 = ground(x, z), g1 = ground(x + ux * len, z + uz * len);
        if (abs(g0 - y) < .6 && Number.isFinite(g1)) rise = max(-.25 * len, min(.25 * len, g1 - g0));
      }
      _a[0] = len; _a[1] = d; _a[2] = r; _a[3] = 0;
      _b[0] = DARK * alpha * hit[o + 4]; _b[1] = 1; _b[2] = _b[3] = 0;
      const i = count++ * 4, px = uz * w, pz = -ux * w, y0 = y + .03 + rise * back / len, y1 = y + .03 + rise * far / len;
      corner(i, x + ux * back - px, y0, z + uz * back - pz, -w, back);
      corner(i + 1, x + ux * back + px, y0, z + uz * back + pz, w, back);
      corner(i + 2, x + ux * far + px, y1, z + uz * far + pz, w, far);
      corner(i + 3, x + ux * far - px, y1, z + uz * far - pz, -w, far);
    }
  }
  // A vehicle: its outline swept out to the outline of its roof as the lamp sees it, laid in the car's own plane
  // (the visible transform, so banked and pitched roads and bridges are followed).
  function chassis(m, k, wid, len, h, alpha) {
    const x = m[k + 12], y = m[k + 13], z = m[k + 14];
    if (m[k + 5] < .85) return;
    const c = casts(L, n, x, y, z, h, floor, hit, CAR_LEN);
    const Xx = m[k], Xy = m[k + 1], Xz = m[k + 2], Zx = m[k + 8], Zy = m[k + 9], Zz = m[k + 10], ex = wid * .5, ez = len * .5;
    for (let j = 0; j < c && count < QUADS; j++) {
      const o = j * 5, d = hit[o + 2], run = hit[o + 3], s = 1 + run / d;
      // sweep of the outline centre in the car's axes, and the box that holds every stage of it
      const vx = (hit[o] * Xx + hit[o + 1] * Xz) * run, vz = (hit[o] * Zx + hit[o + 1] * Zz) * run, pad = .45;
      const x0 = min(-ex, vx - ex * s) - pad, x1 = max(ex, vx + ex * s) + pad, z0 = min(-ez, vz - ez * s) - pad, z1 = max(ez, vz + ez * s) + pad;
      _a[0] = vx; _a[1] = vz; _a[2] = ex; _a[3] = ez;
      _b[0] = DARK * alpha * hit[o + 4]; _b[1] = s; _b[2] = _b[3] = 0;
      const i = count++ * 4;
      for (let v = 0; v < 4; v++) {
        const a = v === 0 || v === 3 ? x0 : x1, b = v < 2 ? z0 : z1;
        corner(i + v, x + a * Xx + b * Zx, y + .04 + a * Xy + b * Zy, z + a * Xz + b * Zz, a, b);
      }
    }
  }
  const fade = (d, r, f) => min(1, (r * r - d) / (r * r - f * f));
  // Keep the nearest lit walkers: x, y, z, height and fade, sorted by the squared distance d.
  let nw = 0;
  function walker(x, y, z, h, a, d) {
    if (!(d < RANGE * RANGE) || nw === WALKERS && d >= distW[nw - 1] || !lit(L, n, x, y, z)) return;
    let j = min(nw, WALKERS - 1);
    for (; j && distW[j - 1] > d; j--) { distW[j] = distW[j - 1]; nearW.copyWithin(j * 6, j * 6 - 6, j * 6); }
    distW[j] = d; nearW[j * 6] = x; nearW[j * 6 + 1] = y; nearW[j * 6 + 2] = z; nearW[j * 6 + 3] = h; nearW[j * 6 + 4] = a;
    if (nw < WALKERS) nw++;
  }
  // lights: the street lamp layer (lamps, lowLamps, glow, version). actors: detailed walkers. crowd: the ambient tier's
  // nearby walkers, with the whole simulation in crowd.sim when the tier publishes it. night: false at dusk.
  function update(lights, actors, player, showPlayer, night, game, crowd) {
    count = nw = stats.walkers = stats.cars = 0;
    const glow = lights?.glow || 0, px = player.x, pz = player.z, low = lights?.lowLamps;
    if (!(glow > .01)) return hide();
    // The list is drawn up again after a walk of MOVE metres or when lamps were placed anew.
    if (lights.version !== seen || (px - lx) ** 2 + (pz - lz) ** 2 > MOVE * MOVE || low?.[0] !== low0 || low?.[1] !== low1) {
      seen = lights.version; lx = px; lz = pz; low0 = low?.[0]; low1 = low?.[1];
      n = nearLamps(lights, px, pz, L);
    }
    stats.lamps = n;
    if (!n) return hide();
    // Lamps come up through dusk (glow squared, as the map) while the sky still lights the paving.
    floor = FLOOR[night ? 0 : 1] / max(.05, glow * glow);
    const ground = typeof game?.heightAt === 'function' ? game.heightAt : null;
    if (actors) for (const a of actors) {
      if (a._gy == null || a.ab || a.kdT || a.sit || a.dgT > 0 || a.buskLift) continue;
      walker(a.x, a._gy, a.z, a.hM || 1.7, 1, (a.x - px) ** 2 + (a.z - pz) ** 2);
    }
    const S = crowd?.length ? crowd.sim : null;
    if (S?.x && S.fade) {
      for (let i = 0; i < S.N; i++) if (S.ch[i] && S.fade[i] > 0) walker(S.x[i], S.y[i], S.z[i], 1.7, S.fade[i], (S.x[i] - px) ** 2 + (S.z[i] - pz) ** 2);
    } else if (crowd) for (const a of crowd) if (a.shade > 0) walker(a.x, a.y, a.z, 1.7, a.shade, (a.x - px) ** 2 + (a.z - pz) ** 2);
    if (showPlayer) figure(px, player.y, pz, 1.7, 1, ground);
    for (let i = 0; i < nw && count < WALKERS * PER; i++) {
      const o = i * 6;
      figure(nearW[o], nearW[o + 1], nearW[o + 2], nearW[o + 3], nearW[o + 4] * fade(distW[i], RANGE, 18), ground);
    }
    stats.walkers = count;
    const traffic = game?.traffic;
    let c = 0;
    for (const list of [traffic?.agents, traffic?.parked]) if (list) for (const car of list) {
      if (!(car.active || car.parked) || car.skid?.height || car.skid?.tip || !car.im || !(car.wid > 0 && car.len > 0)) continue;
      const M = car.im.instanceMatrix.array, k = car.slot * 16, d = (M[k + 12] - px) ** 2 + (M[k + 14] - pz) ** 2;
      if (!(d < CAR_RANGE * CAR_RANGE) || c === CARS && d >= distC[c - 1] || abs(M[k + 13] - player.y) > 9) continue;
      if (M[k] * M[k] + M[k + 2] * M[k + 2] < 1e-6 || !lit(L, n, M[k + 12], M[k + 13], M[k + 14])) continue; // a hidden slot
      let j = min(c, CARS - 1);
      for (; j && distC[j - 1] > d; j--) { nearC[j] = nearC[j - 1]; distC[j] = distC[j - 1]; }
      nearC[j] = car; distC[j] = d;
      if (c < CARS) c++;
    }
    const fleet = game?.fleet, own = game?.st?.car, body = fleet?.root;
    if (body?.visible && !fleet.isAircraft && own && !own.impactAir && !own.vy && fleet.currentSpec) {
      body.updateMatrix();
      chassis(body.matrix.elements, 0, fleet.currentSpec.width, fleet.currentSpec.length, fleet.currentSpec.height || 1.5, 1);
    }
    for (let i = 0; i < c; i++) {
      const car = nearC[i];
      chassis(car.im.instanceMatrix.array, car.slot * 16, car.wid, car.len, tall(car), fade(distC[i], CAR_RANGE, 28));
    }
    nearC.fill(undefined);
    stats.cars = count - stats.walkers; stats.quads = count;
    if (!count) return hide();
    geo.setDrawRange(0, count * 6);
    for (const a of [xyz, aQ, aA, aB]) { a.clearUpdateRanges(); a.addUpdateRange(0, count * 4 * a.itemSize); a.needsUpdate = true; }
    mesh.visible = true;
  }
  function hide() { mesh.visible = false; stats.quads = 0; }
  function dispose() { scene.remove(mesh); geo.dispose(); mat.dispose(); }
  return { update, hide, dispose, stats, mesh };
}
