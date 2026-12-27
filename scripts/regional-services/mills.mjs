import { boundaryTowns } from '../lib/country/town-boundaries.mjs';

// SEMAS shop names encoded by upgrade-korea-signs.mjs, not a registry of
// operating mills. Reuse the scan made for other shops. Only the small
// candidate set survives until existing destinations have been collected.
export function* collectMills(signs, candidates) {
  for (const sign of signs) {
    const { name, category } = sign;
    if (typeof name === 'string' && ((category === 0 && name.endsWith('떡방앗간')) ||
        (category === 1 && name.endsWith('정미소')))) candidates.push(sign);
    yield sign;
  }
}

function ruralSign({ name, category, x, z }, locate) {
  if (!Number.isFinite(x) || !Number.isFinite(z) || typeof name !== 'string') return;
  // The regional renderer hides all shop labels containing 서울. A plain
  // 방앗간 can also be a café or pub, even in the food category.
  if (!/^[가-힣 ]{5,11}$/.test(name)) return;
  const key = name.replaceAll(' ', '');
  if (/서울|카페|커피|주점|포차|참새|식당|호프/.test(key)) return;
  const rounded = { x: Math.round(x), z: Math.round(z) };
  const area = locate(x, z);
  if (!area || area.startsWith('서울|') || !/[읍면]$/.test(area) ||
      locate(rounded.x, rounded.z) !== area) return;
  // Some businesses use a former mill as their café or exhibition name.
  // Accept 정미소 only as a retail sign named for this exact township.
  const town = area.split('|')[2];
  if (!(category === 0 && /^.+떡방앗간$/.test(key)) &&
      !(category === 1 && town && key === town.slice(0, -1) + '정미소')) return;
  return { ...rounded, name, key };
}

// Index candidates, not the entire national catalog. A nearby destination
// can be on the other side of a slot or tile boundary.
const gap = 15;
const cell = n => Math.floor(n / gap);
export function* mills(candidates, groups, locate = boundaryTowns()) {
  const cells = new Map(), signs = [];
  for (const candidate of candidates) {
    const sign = ruralSign(candidate, locate);
    if (!sign) continue;
    signs.push(sign);
    for (let i = cell(sign.x) - 1; i <= cell(sign.x) + 1; i++) {
      for (let j = cell(sign.z) - 1; j <= cell(sign.z) + 1; j++) {
        const key = i + ',' + j;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(sign);
      }
    }
  }
  for (const rows of groups.values()) {
    for (const [, x, z] of rows) {
      const near = cells.get(cell(x) + ',' + cell(z));
      if (!near) continue;
      for (const sign of near) if (Math.hypot(x - sign.x, z - sign.z) <= gap) sign.blocked = true;
    }
  }
  const emitted = new Map();
  for (const { name, key, x, z, blocked } of signs) {
    if (blocked) continue;
    const prior = emitted.get(key) ?? [];
    if (prior.some(p => Math.hypot(p.x - x, p.z - z) <= 80)) continue;
    prior.push({ x, z });
    emitted.set(key, prior);
    yield { name, x, z, kind: 'mill', source: 'semas' };
  }
}
