// Bound the startup wait, never the lifetime of an image request. Commit each dependent
// pair together so a slow layer cannot suppress an unrelated wall, shop or road map.
export function installPbrTextures({ ui, load, mats, uniforms, street, normalMap, register }, timeout = 4000) {
  const maps = ui.pbr.map(name => load('textures/' + name + '.webp', name.endsWith('o'), name.startsWith('b') ? 2.5 : 1));
  const bind = (material, slot, tex) => {
    if (!tex) return;
    material[slot] = tex;
    material.needsUpdate = true;
    register(tex);
  };
  const pair = (i, j, apply) => Promise.all([maps[i], maps[j]]).then(([a, b]) => {
    if (a && b) apply(a, b);
    else { a?.dispose(); b?.dispose(); }
  });
  const jobs = ui.pbrM.map(([key, slot, i]) => maps[i].then(tex => bind(mats[key], slot, tex)));
  for (const [id, name] of [['StreetGrain', 'street_grain'], ['StreetWear', 'street_wear'], ['Exterior', 'exterior_finishes'], ['Turf', 'turf']]) {
    jobs.push(maps[ui.pbr.indexOf(name)].then(tex => {
      street['t' + id].value = tex;
      street['u' + id].value = tex ? 1 : 0;
      if (tex && id !== 'StreetGrain') register(tex); // Grain already belongs to the road material.
    }));
  }
  // Keep the original procedural materials until both halves have arrived.
  jobs.push(pair(ui.pbr.indexOf('scan_tint'), ui.pbr.indexOf('scan_relief'), (tint, relief) => {
    street.tScanTint.value = tint;
    street.tScanRelief.value = relief;
    street.uScans.value = 1;
    register(tint);
    register(relief);
  }));
  for (const [set, flag, color, relief, i, j] of ui.pbrB) {
    jobs.push(pair(i, j, (a, b) => {
      const u = uniforms[set];
      u[color].value = a;
      u[relief].value = b;
      u[flag].value = 1;
      register(a);
      register(b);
    }));
  }
  jobs.push(pair(11, 12, (a, b) => {
    mats.trunk.color.setRGB(1.06, 1.16, 1.23);
    mats.trunk.normalScale.set(.74, .74);
    bind(mats.trunk, 'map', a);
    bind(mats.trunk, normalMap, b);
  }));

  return new Promise(resolve => {
    const timer = setTimeout(resolve, timeout);
    Promise.allSettled(jobs).then(() => { clearTimeout(timer); resolve(); });
  });
}
