// Keep the very same storeys, window bays and occupancy estimates used by
// the streaming game. A material cannot infer these from world position.
import { windowRatesForHour } from '../../../src/night-windows-lit.js';
import { isRestDay } from '../../../public/lib/kr-holidays.js';
import { sunTimes } from '../../../public/lib/sun-times.js';

export function windowCoordinates(group,source) {
  if (!source?.length || !['wall','glass','shop'].includes(group)) return;
  if (source.length%2) throw Error('Invalid facade coordinates');
  // Half UVs cannot represent fractions of a floor near 32784. Split the
  // block before interpolation, as in streamer.js. Never convert the
  // building or floor to an Unreal world origin / streaming tile offset.
  const uv=new Float32Array(source.length),tag=new Float32Array(source.length);
  for(let i=0;i<source.length;i+=2) {
    const u=source[i],v=source[i+1];
    if (!Number.isFinite(u+v)) throw Error('Invalid facade coordinates');
    const block=Math.floor(v/512);
    if (block<1 || block>64) {tag[i+1]=-1;continue;} // parapets, details and untagged faces
    uv[i]=u;
    uv[i+1]=v-block*512-16;
    tag[i]=block;
    tag[i+1]=group==='shop'?2:1;
  }
  return {uv,tag};
}

export function windowBlock({lat,lon,sky}) {
  const hour=sky?.hour;
  if (!Number.isFinite(hour) || !Number.isFinite(lat) || !Number.isFinite(lon)) return;
  const date=sky.utcMs??Date.now();
  if (!Number.isFinite(new Date(date).valueOf())) return;
  const rest=Number.isInteger(sky.weekday)?sky.weekday===0 || sky.weekday===6:isRestDay(date);
  const sun=sunTimes(lat,lon,date);
  const rates=windowRatesForHour(hour,rest,sun?.set,sun?.rise);
  const block=Buffer.alloc(16);
  for(let i=0;i<4;i++) {
    if (!(rates[i]>=0 && rates[i]<=1)) throw Error('Invalid occupancy estimate');
    block.writeFloatLE(rates[i],4*i);
  }
  return block;
}
