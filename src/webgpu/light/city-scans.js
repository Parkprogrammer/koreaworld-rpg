// The photographed brick, stone and concrete of walls and the measured day sky, which today's renderer loads with its picture
// passes (public/app-ext/street-ao.js). They cost no draw. About 100 MB of pictures before packing, so phones and the lower
// tiers go without, as they do there.
const WITH = new Set(['top', 'high']);

export function createCityScans({ THREE, renderer, env, cityLight, loadPbr }, handheld, fetchModule = () => import(/* @vite-ignore */ new URL('app-ext/skyline-light.js', document.baseURI).href)) {
  // The wall shader reads the reflected street from the slot of the old brick once the scans are there. Without one it stays unread, but a slot
  // can not be empty.
  const none = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  none.needsUpdate = true;
  let scans = null, wanted = false, loading = null;
  const settle = m => {
    if (wanted === !!scans) return;
    if (wanted) { cityLight.uBlock.value ??= none; scans = m.createCityScans(THREE, renderer, { env, cityLight, loadPbr }); }
    else { scans.dispose(); scans = null; }
  };
  return {
    // Call when the tier changes.
    follow(tier) {
      wanted = !handheld && WITH.has(tier);
      if (wanted === !!scans) return;
      loading ??= fetchModule();
      loading.then(settle).catch(e => { loading = null; console.warn('City scans', e); });
    },
  };
}
