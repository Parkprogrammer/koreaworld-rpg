// Which module builds a kind of exhibit, and whether it can be stepped on (solids, edge).
const from = (load, name, more) => () => load().then(m => ({ build: m[name], solids: m.solids && (o => m.solids({ ...o, ...more })), edge: m.edge }));
const landing = () => import('./ships/landing-ship.js'), destroyer = () => import('./ships/destroyer.js'), wooden = () => import('./ships/turtle.js');
export const KINDS = {
  lst: from(landing, 'landingShip'), destroyer: from(destroyer, 'destroyer'), turtle: from(wooden, 'turtleShip', { roof: true }), panokseon: from(wooden, 'panokseon'),
};
/** Modules of all kinds of a place: { kind: { build, solids, edge } } */
export async function kindsOf(show) {
  const names = [...new Set(show.map(e => e.kind))], got = await Promise.all(names.map(n => KINDS[n]()));
  return Object.fromEntries(names.map((n, i) => [n, got[i]]));
}
