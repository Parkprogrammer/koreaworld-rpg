import { CITY_DATA } from '../../public/journey/city-data.js';
import { METRO_DATA } from '../../public/journey/metro-data.js';
import { RAIL_DATA } from '../../public/journey/rail-data.js';
import { MARKET_DATA } from '../../public/journey/market-data.js';

export function journeyLabels(o) {
  const names = [];
  function geo(name,kind,a,b) {
    names.push([name,kind,Math.round((b-o.lon)*o.kx),Math.round((o.lat-a)*o.kz)]);
  }
  for (const c of CITY_DATA.cities) {
    geo(c.name,'city',c.lat,c.lon);
    for (const [name,k,a,b] of c.spots) geo(name,k,a,b);
  }
  for (const [name,a,b] of RAIL_DATA.stations) geo(name,'rail',a,b);
  for (const [name,,a,b] of MARKET_DATA.markets) geo(name,'market',a,b);
  for (const [name,,lines,[x,z]] of METRO_DATA.stations)
    names.push([name.replace(/역?$/,'역'),'metro',x,z,lines]);
  return names;
}
