// Gyeongdong Market and Seoul Yangnyeongsi (경동시장, 서울약령시): the herb street with its gate, shops and lanterns, the entrances of the market, the canopies over
//   the pavements, and the merchants. Two halves 200 m apart, only the nearer one is loaded. Models: public/models/markets/gyeongdong-*.glb.
import { keepers } from './keepers.js';
import { herbs } from './gyeongdong-herbs.js';
import { gates } from './gyeongdong-gates.js';

export function create(K) {
  const lanes = keepers(K, 'gyeongdong'); let site = null, wait = 0;
  const HALF = [[5211, -1560, herbs], [5400, -1540, gates]];
  return {
    near: (x, z, out) => (lanes.near?.(x, z, out), site?.near?.(x, z, out)),
    step(dt) {
      lanes.step?.(dt); site?.step(dt); if ((wait -= dt) > 0) return; wait = .5;
      const P = K.G().st.pos, d = HALF.map(([x, z]) => Math.hypot(P.x - x, (P.z - z) * .2)), i = d.indexOf(Math.min(...d));
      if (site && site.make !== HALF[i][2]) { site.dispose(); site = null; } if (!site) { site = HALF[i][2](K); site.make = HALF[i][2]; }
    },
    dispose() { site?.dispose(); lanes.dispose?.(); },
  };
}
