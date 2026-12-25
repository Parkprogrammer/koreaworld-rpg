// Pangyo Inno Valley, Woorim W-City and the slabs beside it. The buildings are in innovalley/.
import { createArea, saveArea } from '../site.mjs';
import * as cluster from './innovalley/cluster.mjs';
import { wcity, twin } from './innovalley/edu-park.mjs';

export default async function () {
  const a = createArea({ id: 'pangyo1-innovalley', origin: [10880, 18030], seed: 8101 }), buildings = [];
  const add = (id, name, title, lot, build) => buildings.push({ id: `pangyo1-${id}`, name, title, lot, ...build(a) });
  add('wcity', '우림W시티', 'Woorim W-City', wcity.lot, wcity.build);
  add('255-21', '판교로255번길 21 업무동', 'Pangyo-ro 255beon-gil 21 Offices', twin.lot, twin.build);
  for (const k of 'abcdef') add('innovalley-' + k, `판교이노밸리 ${k.toUpperCase()}동`, `Pangyo Inno Valley ${k.toUpperCase()}`, cluster.lots[k], cluster.build[k]);
  return saveArea(a, {
    name: '판교이노밸리', title: 'Pangyo Inno Valley', buildings,
    notes: 'Offices of the first Pangyo Techno Valley on mapped outlines (OpenStreetMap, ODbL). Inno Valley A to C follow the architect\'s photographs, D (the POSCO office) to F repeat their pattern. Woorim W-City and the slabs at Pangyo-ro 255beon-gil 21 follow the architect\'s renderings of 2007, not a photograph of the finished building. Block letters except E and F, storey heights, small openings, the bridge between E and F, levels and lights are estimated. No logos or tenant signs.',
  });
}
