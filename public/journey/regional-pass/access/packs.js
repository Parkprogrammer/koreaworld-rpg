const sources = {
  gw: new URL('./packs/gw.json',import.meta.url),
  gg: new URL('./packs/gg.json',import.meta.url),
  cb: new URL('./packs/cb.json',import.meta.url),
  cn: new URL('./packs/cn.json',import.meta.url),
  jb: new URL('./packs/jb.json',import.meta.url),
  jn: new URL('./packs/jn.json',import.meta.url),
  gb: new URL('./packs/gb.json',import.meta.url),
  gn: new URL('./packs/gn.json',import.meta.url),
  jj: new URL('./packs/jj.json',import.meta.url),
};
export const kinds = ['parking','toilet','library','info'];
async function read(url,signal) {
  if (url.protocol==='file:' && globalThis.process?.getBuiltinModule) {
    const fs = globalThis.process.getBuiltinModule('fs/promises');
    return JSON.parse(await fs.readFile(url,{encoding:'utf8',signal}));
  }
  const response = await fetch(url,{signal});
  if (!response.ok) throw new Error('Facility pack unavailable');
  return response.json();
}

// Keep only the active district. Never cache a parsed province or promise.
export async function districtRows(region,district,{signal,load=read}={}) {
  if (!Object.hasOwn(sources,region?.id) || !region.districts.some(d=>d.id===district)) {
    throw new Error('Unknown district');
  }
  signal?.throwIfAborted();
  const data = await load(sources[region.id],signal);
  signal?.throwIfAborted();
  if (data?.version!==1 || !Array.isArray(data.rows)) {
    globalThis.dispatchEvent?.(new Event('koop:skew'));
    throw new Error('Unrecognized facility pack');
  }
  const rows = [];
  for (const row of data.rows) {
    if (!Array.isArray(row) || row[0]!==district) continue;
    const [,kind,name,lat,lon] = row;
    if (kinds.includes(kind) && typeof name==='string' && name.trim() &&
        Number.isFinite(lat) && Number.isFinite(lon) && lat>33 && lat<39 && lon>124 && lon<132) rows.push(row);
  }
  return rows;
}
