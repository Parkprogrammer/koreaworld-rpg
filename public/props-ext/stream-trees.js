// The rows of trees along Seongbukcheon: cherry trees above, ginkgos below, between the coping and the street. The rule for street trees only
// knows main streets, these stand beside lanes. They join the trees the streamer places, so they bloom, lose their leaves and are lit like the
// others and add no draw of their own. Places: public/data/seongbukcheon-trees.json (scripts/build-seongbukcheon.mjs).
import { TREES } from './bomun-park.js';
const hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
export const unpack = d => { const o = []; for (let i = 0; i < d.trees.length; i += 3) o.push([d.trees[i] / 10, d.trees[i + 1] / 10, d.trees[i + 2]]); return o; };
// args: what the streamer hands its tree rule ({ cx, cz, R, heightAt }), list: the trees of the rule
export function more(spots, { cx, cz, R, heightAt }, list) {
  const near = spots.filter(([x, z]) => (x - cx) ** 2 + (z - cz) ** 2 < R * R); if (!near.length) return list;
  const out = [...list], old = list.filter(t => near.some(([x, z]) => Math.abs(t.x - x) < 5 && Math.abs(t.z - z) < 5));
  for (const [x, z, k] of near) {
    if (old.some(t => (t.x - x) ** 2 + (t.z - z) ** 2 < 20)) continue;
    const r = hash(x, z), y = heightAt(x, z); if (Number.isFinite(y)) out.push({ x, y: y + .2, z, yaw: r * 6.283, c: 4, k, h: (k === 4 ? 6 : k === 2 ? 7 : 7.6) + r * 2, rot: r * 6.283 });
  }
  return out;
}
export function createStreamTrees() {
  let spots = null, dead = false, on = null;
  fetch(new URL('data/seongbukcheon-trees.json', document.baseURI)).then(r => r.ok ? r.json() : null).then(d => { if (d && !dead) spots = [...unpack(d), ...TREES]; }, () => {});
  const fn = (args, list) => more(spots, args, list), timer = setInterval(() => { const s = globalThis.__game?.streamer; if (spots && s?.setMoreTrees && on !== s) { on = s; s.setMoreTrees(fn); } }, 1000);
  return { dispose() { dead = true; clearInterval(timer); on?.setMoreTrees(null); } };
}
