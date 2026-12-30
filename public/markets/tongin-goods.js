// The goods on the counters of Tongin Market: heaps with relief from the picture sheets all markets share (kit/sheets.js), one mesh, one draw.
// What lies where comes from scripts/markets/tongin/mesh.py (tongin.json: goods); here each kind gets its picture.
import { goodsMaterial } from './kit/sheets.js';
import { maker } from './kit/build.js';
import { pause } from '../visit/pause.js';
export const SHEETS = ['tongin1', 'tongin2'];
// kind: pictures in the order of liking. The first one on the sheets is taken
export const KINDS = {
  namul: ['spinach'], lettuce: ['lettuce'], cabbage: ['cabbage'], pumpkin: ['cucumber'], carrot: ['carrot'], onion: ['onion'], potato: ['potato'], chilli: ['greenchilli'], radish: ['radish'], 'spring-onion': ['scallion'], mushroom: ['mushroom'], sprouts: ['sprout'],
  apple: ['apple'], mandarin: ['tangerine'], pear: ['pear'], persimmon: ['persimmon'], strawberry: ['apple'], grape: ['pear'], banana: ['tangerine'], tomato: ['persimmon'],
  anchovy: ['anchovy'], squid: ['pollack'], pollack: ['pollack'], laver: ['laver'], kelp: ['seaweed'], 'shrimp-dry': ['anchovy'], nuts: ['bean'], jujube: ['jujube'], egg: ['egg', 'eggroll', 'potato'], tofu: ['tofu', 'tteok', 'radish'], fishcake: ['fishcake', 'eggroll', 'mushroom'], muk: ['tofu', 'tteok', 'radish'], sikhye: ['sprout'],
  bean: ['bean'], salt: ['garlic'], sesame: ['bean'], rice: ['sprout'], 'namul-dry': ['seaweed'], 'chilli-dry': ['drychilli'], redbean: ['jujube'], 'chilli-powder': ['drychilli'], barley: ['bean'], millet: ['sprout'], blackbean: ['laver'], garlic: ['garlic'],
  kimchi: ['kimchi', 'drychilli'], jeotgal: ['kimchi', 'drychilli'], 'kimchi-radish': ['kimchi', 'redchilli', 'drychilli'], kkakdugi: ['kimchi', 'drychilli'], japchae: ['japchae', 'sprout'], 'namul-dish': ['spinach'], jorim: ['kimchi', 'jujube'], 'anchovy-fried': ['anchovy'], 'egg-roll': ['eggroll', 'potato'], braised: ['japchae', 'jujube'],
  gimbap: ['gimbap', 'laver'], yubu: ['eggroll', 'potato'], jeon: ['jeon', 'potato'], 'pumpkin-jeon': ['jeon', 'pear'], 'jeon-kimchi': ['jeon', 'jujube'], donggeurang: ['jeon', 'potato'], songpyeon: ['tteok', 'garlic'], injeolmi: ['tteok', 'potato'], sirutteok: ['tteok', 'garlic'], garae: ['tteok', 'radish'], jeolpyeon: ['tteok', 'garlic'],
  mandu: ['mandu', 'garlic'], donkatsu: ['jeon', 'potato'], jjinppang: ['mandu', 'garlic'], ginseng: ['radish'], bellflower: ['sprout'], honey: ['jujube'], chicken: ['chicken', 'pork', 'garlic'], duck: ['chicken', 'pork', 'garlic'], beef: ['beef', 'jujube'], bulgogi: ['beef', 'jujube'], pork: ['pork', 'persimmon'], samgyeop: ['pork', 'persimmon'],
  tteokbokki: ['tteokbokki', 'redchilli', 'carrot'], 'tteokbokki-soy': ['tteokbokki', 'carrot'], soup: ['kimchi', 'drychilli'], mackerel: ['mackerel'], hairtail: ['mackerel'], croaker: ['croaker'], 'squid-fresh': ['squid'], clam: ['squid'], shrimp: ['croaker'],
  shoes: ['shoes'], shoes2: ['shoes'], 'shoes-flat': ['shoes'], 'shoes2-flat': ['shoes'], rack: ['sleeves2'], rack2: ['sleeves2'], dress: ['dresses'], underwear: ['sleeves2'], socks: ['sleeves2'], shirt: ['dresses'], bags: ['shoes'], bags2: ['shoes'], umbrella: ['sleeves2'], pots: ['kitchen'], pots2: ['kitchen'], bowls: ['kitchen'], basins: ['kitchen'], basins2: ['kitchen'], plastics: ['kitchen'], gifts: ['kitchen'], gifts2: ['kitchen'], bedding: ['dresses'], bedding2: ['dresses'],
};
/** Builds in small steps. Gives the mesh, or null when the market has gone meanwhile */
export async function goods(K, list, origin) {
  const material = goodsMaterial(K, SHEETS); await material.ready; let m;
  try { m = maker(origin, SHEETS); } catch (e) { material.release(); throw e; }
  for (let i = 0; i < list.length; i++) {
    const q = list[i], cell = KINDS[q.n]?.find(k => m.cells[k]); if (i % 60 === 59 && !await pause(K.signal, 4)) { material.release(); return null; }
    if (!cell) continue; const s = q.r ? .84 : 1, c = m.cells[cell], tint = (q.n === 'tteokbokki-soy' ? [.72, .52, .36] : null);
    if (q.up) { if (c.view === 'front') m.card(cell, q.x, q.y, q.z, q.a, { w: q.w, h: q.d, lean: .1, lit: .12 }); }
    else if (c.view === 'top') m.tray(cell, q.x, q.y, q.z, q.a, { w: q.w * s, d: q.d * s, tilt: q.t * q.d, up: Math.min(1, q.w / .5) * .8, far: q.b, lit: .12, ...(tint && { col: tint }) });
  }
  const mesh = m.mesh(K.THREE, material); mesh.name = 'market-tongin-goods'; return mesh;
}
